import { type User, type InsertUser, type Patient, type InsertPatient, type Doctor, type InsertDoctor, type Room, type InsertRoom } from "@shared/schema";
import { randomUUID } from "crypto";
import session from "express-session";
import createMemoryStore from "memorystore";
import { hashPassword } from "./security";

const MemoryStore = createMemoryStore(session);

export interface IStorage {
  // User methods
  getUser(id: string): Promise<User | undefined>;
  getUserByUsername(username: string): Promise<User | undefined>;
  createUser(user: InsertUser): Promise<User>;
  
  // Patient methods
  getAllPatients(): Promise<Patient[]>;
  getPatient(id: string): Promise<Patient | undefined>;
  createPatient(patient: InsertPatient): Promise<Patient>;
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
  
  sessionStore: session.Store;
}

export class MemStorage implements IStorage {
  private users: Map<string, User>;
  private patients: Map<string, Patient>;
  private doctors: Map<string, Doctor>;
  private rooms: Map<string, Room>;
  public sessionStore: session.Store;

  private _initialized = false;
  private _initPromise: Promise<void>;

  constructor() {
    this.users = new Map();
    this.patients = new Map();
    this.doctors = new Map();
    this.rooms = new Map();
    this.sessionStore = new MemoryStore({
      checkPeriod: 86400000,
    });
    
    // Initialize with some demo data
    this._initPromise = this.initializeDemoData();
  }

  async ready(): Promise<void> {
    return this._initPromise;
  }

  private async initializeDemoData() {
    // Create default admin user only in development and if not already exists
    if (process.env.NODE_ENV !== "production") {
      const existingAdmin = await this.getUserByUsername("admin");
      if (!existingAdmin) {
        await this.createUser({
          username: "admin",
          password: await hashPassword("password"),
        });
      }
    }
    
    // Create demo doctors
    const doctor1 = await this.createDoctor({
      name: "Dr. John Smith",
      specialization: "Cardiology",
      experience: 15,
    });
    
    const doctor2 = await this.createDoctor({
      name: "Dr. Emily Johnson",
      specialization: "Neurology",
      experience: 8,
    });
    
    const doctor3 = await this.createDoctor({
      name: "Dr. Michael Williams",
      specialization: "Orthopedics",
      experience: 12,
    });

    // Create demo rooms
    for (let i = 101; i <= 120; i++) {
      await this.createRoom({
        number: i.toString(),
        type: i <= 105 ? "ICU" : i <= 115 ? "General" : "Private",
        status: Math.random() > 0.3 ? "Occupied" : "Available",
        floor: Math.floor(i / 100),
      });
    }

    // Create demo patients
    await this.createPatient({
      name: "Sarah Johnson",
      age: 34,
      disease: "Pneumonia",
      condition: "Moderate",
      assignedDoctorId: doctor1.id,
      roomNumber: "203",
      status: "Active",
    });

    await this.createPatient({
      name: "Michael Chen",
      age: 67,
      disease: "Heart Disease",
      condition: "Critical",
      assignedDoctorId: doctor1.id,
      roomNumber: "101",
      status: "Active",
    });

    await this.createPatient({
      name: "Emma Davis",
      age: 28,
      disease: "Appendicitis",
      condition: "Stable",
      assignedDoctorId: doctor3.id,
      roomNumber: "305",
      status: "Active",
    });
  }

  // User methods
  async getUser(id: string): Promise<User | undefined> {
    return this.users.get(id);
  }

  async getUserByUsername(username: string): Promise<User | undefined> {
    return Array.from(this.users.values()).find(
      (user) => user.username === username,
    );
  }

  async createUser(insertUser: InsertUser): Promise<User> {
    const id = randomUUID();
    const user: User = { ...insertUser, id };
    this.users.set(id, user);
    return user;
  }

  // Patient methods
  async getAllPatients(): Promise<Patient[]> {
    return Array.from(this.patients.values());
  }

  async getPatient(id: string): Promise<Patient | undefined> {
    return this.patients.get(id);
  }

  async createPatient(insertPatient: InsertPatient): Promise<Patient> {
    const id = randomUUID();
    const patient: Patient = { 
      ...insertPatient, 
      id,
      createdAt: new Date(),
      status: insertPatient.status || "Active"
    };
    this.patients.set(id, patient);
    return patient;
  }

  async updatePatient(id: string, patientUpdate: Partial<InsertPatient>): Promise<Patient | undefined> {
    const existing = this.patients.get(id);
    if (!existing) return undefined;
    
    const updated: Patient = { ...existing, ...patientUpdate };
    this.patients.set(id, updated);
    return updated;
  }

  async deletePatient(id: string): Promise<boolean> {
    return this.patients.delete(id);
  }

  // Doctor methods
  async getAllDoctors(): Promise<Doctor[]> {
    return Array.from(this.doctors.values());
  }

  async getDoctor(id: string): Promise<Doctor | undefined> {
    return this.doctors.get(id);
  }

  async createDoctor(insertDoctor: InsertDoctor): Promise<Doctor> {
    const id = randomUUID();
    const doctor: Doctor = { 
      ...insertDoctor, 
      id,
      createdAt: new Date()
    };
    this.doctors.set(id, doctor);
    return doctor;
  }

  async updateDoctor(id: string, doctorUpdate: Partial<InsertDoctor>): Promise<Doctor | undefined> {
    const existing = this.doctors.get(id);
    if (!existing) return undefined;
    
    const updated: Doctor = { ...existing, ...doctorUpdate };
    this.doctors.set(id, updated);
    return updated;
  }

  async deleteDoctor(id: string): Promise<boolean> {
    return this.doctors.delete(id);
  }

  // Room methods
  async getAllRooms(): Promise<Room[]> {
    return Array.from(this.rooms.values());
  }

  async getRoom(id: string): Promise<Room | undefined> {
    return this.rooms.get(id);
  }

  async createRoom(insertRoom: InsertRoom): Promise<Room> {
    const id = randomUUID();
    const room: Room = { ...insertRoom, id, status: insertRoom.status || "Available" };
    this.rooms.set(id, room);
    return room;
  }

  async updateRoom(id: string, roomUpdate: Partial<InsertRoom>): Promise<Room | undefined> {
    const existing = this.rooms.get(id);
    if (!existing) return undefined;
    
    const updated: Room = { ...existing, ...roomUpdate };
    this.rooms.set(id, updated);
    return updated;
  }

  async deleteRoom(id: string): Promise<boolean> {
    return this.rooms.delete(id);
  }
}

export const storage = new MemStorage();
