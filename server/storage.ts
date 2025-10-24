import { type User, type InsertUser, type Patient, type InsertPatient, type Doctor, type InsertDoctor, type Room, type InsertRoom, users, patients, doctors, rooms } from "@shared/schema";
import { randomUUID } from "crypto";
import session from "express-session";
import createMemoryStore from "memorystore";
import { hashPassword } from "./security";
import { drizzle } from "drizzle-orm/mysql2";
import mysql from "mysql2/promise";
import { eq } from "drizzle-orm";
import { assignPatient } from "./ai-assignment";

const MemoryStore = createMemoryStore(session);

export interface IStorage {
  // User methods
  getUser(id: string): Promise<User | undefined>;
  getUserByUsername(username: string): Promise<User | undefined>;
  createUser(user: InsertUser): Promise<User>;
  
  // Patient methods
  getAllPatients(): Promise<Patient[]>;
  getPatient(id: string): Promise<Patient | undefined>;
  createPatient(patient: InsertPatient): Promise<{ patient: Patient; assignedDoctorId: string | null }>;
  updatePatient(id: string, patient: Partial<InsertPatient>): Promise<Patient | undefined>;
  deletePatient(id: string): Promise<boolean>;
  
  // Doctor methods
  getAllDoctors(): Promise<Doctor[]>;
  getDoctor(id: string): Promise<Doctor | undefined>;
  createDoctor(doctor: InsertDoctor): Promise<Doctor>;
  updateDoctor(id: string, doctor: Partial<InsertDoctor>): Promise<Doctor | undefined>;
  deleteDoctor(id: string): Promise<boolean>;
  
  // Room methods
  getAllRooms(): Promise<Room[]>;
  getRoom(id: string): Promise<Room | undefined>;
  createRoom(room: InsertRoom): Promise<Room>;
  updateRoom(id: string, room: Partial<InsertRoom>): Promise<Room | undefined>;
  deleteRoom(id: string): Promise<boolean>;
  initializeRooms(): Promise<void>;

  sessionStore: session.Store;
}

export class DbStorage implements IStorage {
  private db: ReturnType<typeof drizzle>;
  public sessionStore: session.Store;

  constructor() {
    this.sessionStore = new MemoryStore({
      checkPeriod: 86400000,
    });
    this.db = drizzle(mysql.createPool({
      uri: process.env.DATABASE_URL!,
      connectionLimit: 10,
    }));
  }

  async ready(): Promise<void> {
    // No special initialization needed for MySQL connection pool
    return Promise.resolve();
  }

  // New method to assign room atomically
  async assignRoomToPatient(patientId: string, roomId: string): Promise<Patient | undefined> {
    const patient = await this.getPatient(patientId);
    const room = await this.getRoom(roomId);
    if (!patient || !room) return undefined;

    // If patient had a previous room, free it
    if (patient.roomNumber) {
      const oldRoom = await this.db.select().from(rooms).where(eq(rooms.number, patient.roomNumber)).limit(1);
      if (oldRoom[0]) {
        await this.db.update(rooms).set({
          patientId: null,
          status: "Available"
        }).where(eq(rooms.id, oldRoom[0].id));
      }
    }

    // Check if new room is available
    if (room.status !== "Available") {
      throw new Error(`Room ${room.number} is not available`);
    }

    // Assign new room to patient and update room status
    await this.db.transaction(async (tx) => {
      await tx.update(patients).set({
        room_number: room.number,
        status: "Active"
      }).where(eq(patients.id, patientId));

      await tx.update(rooms).set({
        patientId: patientId,
        status: "Occupied"
      }).where(eq(rooms.id, roomId));
    });

    return this.getPatient(patientId);
  }

  // New method to discharge patient atomically
  async dischargePatient(patientId: string): Promise<Patient | undefined> {
    try {
      const patient = await this.getPatient(patientId);
      if (!patient) return undefined;

      // Free the room if assigned
      if (patient.roomNumber) {
        const room = await this.db.select().from(rooms).where(eq(rooms.number, patient.roomNumber)).limit(1);
        if (room[0]) {
          await this.db.update(rooms).set({
            patientId: null,
            status: "Available"
          }).where(eq(rooms.id, room[0].id));
        }
      }

      // Update patient status to discharged and clear room and doctor assignment
      await this.db.update(patients).set({
        status: "Discharged",
        room_number: null,
        assigned_doctor_id: null
      }).where(eq(patients.id, patientId));

      return this.getPatient(patientId);
    } catch (error) {
      console.error("Error in dischargePatient:", error);
      throw error;
    }
  }

  // User methods
  async getUser(id: string): Promise<User | undefined> {
    const user = await this.db.select().from(users).where(eq(users.id, id)).limit(1);
    return user[0];
  }

  async getUserByUsername(username: string): Promise<User | undefined> {
    const user = await this.db.select().from(users).where(eq(users.username, username)).limit(1);
    return user[0];
  }

  async createUser(insertUser: InsertUser): Promise<User> {
    const id = randomUUID();
    const user: User = { ...insertUser, id, role: insertUser.role ?? "DOCTOR", doctorId: insertUser.doctorId ?? null };
    await this.db.insert(users).values(user);
    return user;
  }

  // Patient methods

  private mapDbPatientToPatient(dbPatient: any): Patient {
    return {
      ...dbPatient,
      assignedDoctorId: dbPatient.assigned_doctor_id,
      roomNumber: dbPatient.room_number,
    };
  }

  async getAllPatients(): Promise<Patient[]> {
    const dbPatients = await this.db.select().from(patients);
    return dbPatients.map(this.mapDbPatientToPatient);
  }

  async getPatient(id: string): Promise<Patient | undefined> {
    const dbPatient = await this.db.select().from(patients).where(eq(patients.id, id)).limit(1);
    return dbPatient[0] ? this.mapDbPatientToPatient(dbPatient[0]) : undefined;
  }

  async createPatient(insertPatient: InsertPatient): Promise<{ patient: Patient; assignedDoctorId: string | null }> {
    // Auto-assign doctor and room if not provided
    let assignedDoctorId = insertPatient.assigned_doctor_id;
    let assignedRoomNumber = insertPatient.room_number;

    if (!assignedDoctorId || !assignedRoomNumber) {
      const allDoctors = await this.getAllDoctors();
      const allRooms = await this.getAllRooms();
      const allPatients = await this.getAllPatients();
      const assignment = assignPatient(insertPatient.disease, insertPatient.condition, allDoctors, allRooms, allPatients);
      assignedDoctorId = assignment.doctorId;
      assignedRoomNumber = assignment.roomNumber;
    }

    const id = randomUUID();
    const patientDb = {
      ...insertPatient,
      id,
      createdAt: new Date(),
      status: insertPatient.status || "Active",
      assigned_doctor_id: assignedDoctorId,
      room_number: assignedRoomNumber,
    };
    await this.db.insert(patients).values(patientDb);

    // Handle room assignment if room_number is assigned
    if (assignedRoomNumber) {
      const room = await this.db.select().from(rooms).where(eq(rooms.number, assignedRoomNumber)).limit(1);
      if (room[0]) {
        if (room[0].status !== "Available") {
          throw new Error(`Room ${assignedRoomNumber} is not available`);
        }
        await this.db.update(rooms).set({
          patientId: id,
          status: "Occupied"
        }).where(eq(rooms.id, room[0].id));
      } else {
        throw new Error(`Room ${assignedRoomNumber} not found`);
      }
    }

    return { patient: this.mapDbPatientToPatient(patientDb), assignedDoctorId };
  }

  async updatePatient(id: string, patientUpdate: Partial<InsertPatient>): Promise<Patient | undefined> {
    // Get current patient to check room changes
    const currentPatient = await this.getPatient(id);
    if (!currentPatient) return undefined;

    // Auto-assign doctor and room if disease or condition changed or doctor/room not provided
    // Skip auto-assignment for discharged patients
    let assignedDoctorId = patientUpdate.assigned_doctor_id ?? currentPatient.assignedDoctorId;
    let assignedRoomNumber = patientUpdate.room_number ?? currentPatient.roomNumber;

    const newStatus = patientUpdate.status ?? currentPatient.status;

    if (
      newStatus !== "Discharged" && (
        (patientUpdate.disease && patientUpdate.disease !== currentPatient.disease) ||
        (patientUpdate.condition && patientUpdate.condition !== currentPatient.condition) ||
        !assignedDoctorId ||
        !assignedRoomNumber
      )
    ) {
      const allDoctors = await this.getAllDoctors();
      const allRooms = await this.getAllRooms();
      const allPatients = await this.getAllPatients();
      const assignment = assignPatient(
        patientUpdate.disease ?? currentPatient.disease,
        patientUpdate.condition ?? currentPatient.condition,
        allDoctors,
        allRooms,
        allPatients
      );
      assignedDoctorId = assignment.doctorId;
      assignedRoomNumber = assignment.roomNumber;
    }

    // Handle room assignment changes
    if (assignedRoomNumber !== currentPatient.roomNumber) {
      // If patient had a room before, free it
      if (currentPatient.roomNumber) {
        const oldRoom = await this.db.select().from(rooms).where(eq(rooms.number, currentPatient.roomNumber)).limit(1);
        if (oldRoom[0]) {
          await this.db.update(rooms).set({
            patientId: null,
            status: "Available"
          }).where(eq(rooms.id, oldRoom[0].id));
        }
      }

      // If assigning a new room
      if (assignedRoomNumber) {
        const newRoom = await this.db.select().from(rooms).where(eq(rooms.number, assignedRoomNumber)).limit(1);
        if (newRoom[0]) {
          if (newRoom[0].status !== "Available") {
            throw new Error(`Room ${assignedRoomNumber} is not available`);
          }
          await this.db.update(rooms).set({
            patientId: id,
            status: "Occupied"
          }).where(eq(rooms.id, newRoom[0].id));
        } else {
          throw new Error(`Room ${assignedRoomNumber} not found`);
        }
      }
    }

    // Update patient with new assigned doctor and room
    const updatedData = {
      ...patientUpdate,
      assigned_doctor_id: assignedDoctorId,
      room_number: assignedRoomNumber,
    };

    await this.db.update(patients).set(updatedData).where(eq(patients.id, id));
    const updatedPatient = await this.getPatient(id);
    return updatedPatient;
  }

  async deletePatient(id: string): Promise<boolean> {
    // Get the patient to check if they have a room assigned
    const patient = await this.getPatient(id);
    if (patient && patient.roomNumber) {
      // Free the room if patient was assigned to one
      const room = await this.db.select().from(rooms).where(eq(rooms.number, patient.roomNumber)).limit(1);
      if (room[0]) {
        await this.db.update(rooms).set({
          patientId: null,
          status: "Available"
        }).where(eq(rooms.id, room[0].id));
      }
    }

    await this.db.delete(patients).where(eq(patients.id, id));
    return true;
  }

  // Doctor methods
  async getAllDoctors(): Promise<Doctor[]> {
    return await this.db.select().from(doctors);
  }

  async getDoctor(id: string): Promise<Doctor | undefined> {
    const doctor = await this.db.select().from(doctors).where(eq(doctors.id, id)).limit(1);
    return doctor[0];
  }

  async createDoctor(insertDoctor: InsertDoctor): Promise<Doctor> {
    const id = randomUUID();
    const doctor: Doctor = {
      ...insertDoctor,
      id,
      createdAt: new Date(),
    };
    await this.db.insert(doctors).values(doctor);
    return doctor;
  }

  async updateDoctor(id: string, doctorUpdate: Partial<InsertDoctor>): Promise<Doctor | undefined> {
    await this.db.update(doctors).set(doctorUpdate).where(eq(doctors.id, id));
    return this.getDoctor(id);
  }

  async deleteDoctor(id: string): Promise<boolean> {
    await this.db.delete(doctors).where(eq(doctors.id, id));
    return true;
  }

  // Room methods
  async getAllRooms(): Promise<Room[]> {
    return await this.db.select().from(rooms);
  }

  async getRoom(id: string): Promise<Room | undefined> {
    const room = await this.db.select().from(rooms).where(eq(rooms.id, id)).limit(1);
    return room[0];
  }

  async createRoom(insertRoom: InsertRoom): Promise<Room> {
    const id = randomUUID();
    const room: Room = {
      ...insertRoom,
      id,
      status: insertRoom.status || "Available",
      patientId: insertRoom.patientId ?? null,
    };
    await this.db.insert(rooms).values(room);
    return room;
  }

  async updateRoom(id: string, roomUpdate: Partial<InsertRoom>): Promise<Room | undefined> {
    await this.db.update(rooms).set({
      ...roomUpdate,
      patientId: roomUpdate.patientId ?? null,
    }).where(eq(rooms.id, id));
    return this.getRoom(id);
  }

  async deleteRoom(id: string): Promise<boolean> {
    await this.db.delete(rooms).where(eq(rooms.id, id));
    return true;
  }

  async initializeRooms(): Promise<void> {
    const existingRooms = await this.getAllRooms();
    if (existingRooms.length > 0) return;

    const roomTypes = ['ICU', 'ICU', 'General', 'General', 'General', 'General', 'General', 'Private', 'Private', 'Private'];

    for (let floor = 1; floor <= 10; floor++) {
      for (let roomNum = 1; roomNum <= 10; roomNum++) {
        const number = `${floor}${roomNum.toString().padStart(2, '0')}`;
        const type = roomTypes[roomNum - 1];
        await this.createRoom({ number, type, floor });
      }
    }
  }

  async synchronizeRoomStatuses(): Promise<void> {
    // Get all rooms and patients
    const allRooms = await this.getAllRooms();
    const allPatients = await this.getAllPatients();

    // Create a map of room numbers to active patients only
    const patientRoomMap = new Map<string, Patient>();
    allPatients.forEach(patient => {
      if (patient.roomNumber && patient.status === "Active") {
        patientRoomMap.set(patient.roomNumber, patient);
      }
    });

    // Check each room
    for (const room of allRooms) {
      const patientInRoom = patientRoomMap.get(room.number);
      const isOccupied = room.status === "Occupied";

      if (isOccupied && !patientInRoom) {
        // Room is occupied but no active patient assigned - fix it
        await this.db.update(rooms).set({
          status: "Available",
          patientId: null
        }).where(eq(rooms.id, room.id));
      } else if (!isOccupied && patientInRoom) {
        // Room is available but has an active patient - fix it
        await this.db.update(rooms).set({
          status: "Occupied",
          patientId: patientInRoom.id
        }).where(eq(rooms.id, room.id));
      }
    }
  }
}

export const storage = new DbStorage();
