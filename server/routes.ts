import type { Express } from "express";
import { createServer, type Server } from "http";
import { Server as SocketServer } from "socket.io";
import { setupAuth, authenticateToken, requireAdmin, AuthRequest } from "./auth";
import { storage } from "./storage";
import { insertPatientSchema, insertDoctorSchema, insertRoomSchema } from "@shared/schema";
import { z } from "zod";

export async function registerRoutes(app: Express): Promise<Server> {
  // Setup authentication routes
  setupAuth(app);

  // User endpoint to get authenticated user
  app.get("/api/user", authenticateToken, async (req: AuthRequest, res) => {
    res.json(req.user);
  });

  // Patient routes
  app.get("/api/patients", authenticateToken, async (req, res) => {
    try {
      const patients = await storage.getAllPatients();
      res.json(patients);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch patients" });
    }
  });

  app.post("/api/patients", authenticateToken, requireAdmin, async (req, res) => {
    try {
      const validatedData = insertPatientSchema.parse(req.body);
      const { patient, assignedDoctorId } = await storage.createPatient(validatedData);

      // Emit socket event to notify doctor of new patient assignment
      if (assignedDoctorId) {
        const io = app.locals.io;
        io.to(`doctor-${assignedDoctorId}`).emit('new-patient-assigned', patient);
      }

      res.status(201).json(patient);
    } catch (error) {
      if (error instanceof z.ZodError) {
        res.status(400).json({ message: "Invalid patient data", errors: error.errors });
      } else {
        res.status(500).json({ message: "Failed to create patient" });
      }
    }
  });

  app.put("/api/patients/:id", authenticateToken, async (req, res) => {
    try {
      const validatedData = insertPatientSchema.partial().parse(req.body);
      const patient = await storage.updatePatient(req.params.id, validatedData);

      if (!patient) {
        return res.status(404).json({ message: "Patient not found" });
      }

      res.json(patient);
    } catch (error) {
      if (error instanceof z.ZodError) {
        res.status(400).json({ message: "Invalid patient data", errors: error.errors });
      } else {
        res.status(500).json({ message: "Failed to update patient" });
      }
    }
  });

  app.delete("/api/patients/:id", authenticateToken, requireAdmin, async (req, res) => {
    try {
      const success = await storage.deletePatient(req.params.id);

      if (!success) {
        return res.status(404).json({ message: "Patient not found" });
      }

      res.sendStatus(204);
    } catch (error) {
      res.status(500).json({ message: "Failed to delete patient" });
    }
  });

  // Doctor routes
  app.get("/api/doctors", authenticateToken, async (req, res) => {
    try {
      const doctors = await storage.getAllDoctors();
      res.json(doctors);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch doctors" });
    }
  });

  app.post("/api/doctors", authenticateToken, requireAdmin, async (req, res) => {
    try {
      const validatedData = insertDoctorSchema.parse(req.body);
      const doctor = await storage.createDoctor(validatedData);
      res.status(201).json(doctor);
    } catch (error) {
      if (error instanceof z.ZodError) {
        res.status(400).json({ message: "Invalid doctor data", errors: error.errors });
      } else {
        res.status(500).json({ message: "Failed to create doctor" });
      }
    }
  });

  app.put("/api/doctors/:id", authenticateToken, async (req, res) => {
    try {
      const validatedData = insertDoctorSchema.partial().parse(req.body);
      const doctor = await storage.updateDoctor(req.params.id, validatedData);
      
      if (!doctor) {
        return res.status(404).json({ message: "Doctor not found" });
      }
      
      res.json(doctor);
    } catch (error) {
      if (error instanceof z.ZodError) {
        res.status(400).json({ message: "Invalid doctor data", errors: error.errors });
      } else {
        res.status(500).json({ message: "Failed to update doctor" });
      }
    }
  });

  app.delete("/api/doctors/:id", authenticateToken, requireAdmin, async (req, res) => {
    try {
      const success = await storage.deleteDoctor(req.params.id);
      
      if (!success) {
        return res.status(404).json({ message: "Doctor not found" });
      }
      
      res.sendStatus(204);
    } catch (error) {
      res.status(500).json({ message: "Failed to delete doctor" });
    }
  });

  // Room routes
  app.get("/api/rooms", authenticateToken, async (req, res) => {
    try {
      const rooms = await storage.getAllRooms();
      res.json(rooms);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch rooms" });
    }
  });

  // New endpoint to assign room atomically
  app.put("/api/patients/:id/assign-room", authenticateToken, async (req, res) => {
    try {
      const patientId = req.params.id;
      const { roomId } = req.body;
      if (!roomId) {
        return res.status(400).json({ message: "roomId is required" });
      }
      const updatedPatient = await storage.assignRoomToPatient(patientId, roomId);
      if (!updatedPatient) {
        return res.status(404).json({ message: "Patient or Room not found" });
      }
      res.json(updatedPatient);
    } catch (error) {
      res.status(500).json({ message: "Failed to assign room to patient" });
    }
  });

  // New endpoint to discharge patient atomically
  app.put("/api/patients/:id/discharge", authenticateToken, async (req, res) => {
    try {
      const patientId = req.params.id;
      const updatedPatient = await storage.dischargePatient(patientId);
      if (!updatedPatient) {
        return res.status(404).json({ message: "Patient not found" });
      }
      res.json(updatedPatient);
    } catch (error) {
      res.status(500).json({ message: "Failed to discharge patient" });
    }
  });

  app.put("/api/rooms/:id", authenticateToken, async (req, res) => {
    try {
      const validatedData = insertRoomSchema.partial().parse(req.body);
      const room = await storage.updateRoom(req.params.id, validatedData);

      if (!room) {
        return res.status(404).json({ message: "Room not found" });
      }

      res.json(room);
    } catch (error) {
      if (error instanceof z.ZodError) {
        res.status(400).json({ message: "Invalid room data", errors: error.errors });
      } else {
        res.status(500).json({ message: "Failed to update room" });
      }
    }
  });

  app.post("/api/synchronize-rooms", authenticateToken, async (req, res) => {
    try {
      await storage.synchronizeRoomStatuses();
      res.json({ message: "Room statuses synchronized successfully" });
    } catch (error) {
      res.status(500).json({ message: "Failed to synchronize room statuses" });
    }
  });

  // Doctor-specific routes
  app.get("/api/doctor/assigned-patients", authenticateToken, async (req: AuthRequest, res) => {
    if (!req.user || req.user.role !== 'DOCTOR') {
      return res.status(403).json({ message: 'Doctor access required' });
    }

    try {
      const patients = await storage.getAllPatients();
      const assignedPatients = patients.filter(p => p.assignedDoctorId === req.user!.doctorId);
      res.json(assignedPatients);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch assigned patients" });
    }
  });

  app.put("/api/doctor/patient/:id/mark-seen", authenticateToken, async (req: AuthRequest, res) => {
    if (!req.user || req.user.role !== 'DOCTOR') {
      return res.status(403).json({ message: 'Doctor access required' });
    }

    try {
      const patient = await storage.getPatient(req.params.id);
      if (!patient || patient.assignedDoctorId !== req.user!.doctorId) {
        return res.status(404).json({ message: "Patient not found or not assigned to you" });
      }

      const updatedPatient = await storage.updatePatient(req.params.id, { seen: 1 });
      res.json(updatedPatient);
    } catch (error) {
      res.status(500).json({ message: "Failed to mark patient as seen" });
    }
  });

  app.put("/api/doctor/patient/:id/notes", authenticateToken, async (req: AuthRequest, res) => {
    if (!req.user || req.user.role !== 'DOCTOR') {
      return res.status(403).json({ message: 'Doctor access required' });
    }

    try {
      const { notes } = req.body;
      const patient = await storage.getPatient(req.params.id);
      if (!patient || patient.assignedDoctorId !== req.user!.doctorId) {
        return res.status(404).json({ message: "Patient not found or not assigned to you" });
      }

      const updatedPatient = await storage.updatePatient(req.params.id, { notes });
      res.json(updatedPatient);
    } catch (error) {
      res.status(500).json({ message: "Failed to update patient notes" });
    }
  });

  const httpServer = createServer(app);

  // Socket.io setup
  const io = new SocketServer(httpServer, {
    cors: {
      origin: "http://localhost:5173", // Vite dev server
      methods: ["GET", "POST"]
    }
  });

  io.on('connection', (socket) => {
    console.log('User connected:', socket.id);

    socket.on('join-doctor-room', (doctorId: string) => {
      socket.join(`doctor-${doctorId}`);
    });

    socket.on('disconnect', () => {
      console.log('User disconnected:', socket.id);
    });
  });

  // Store io instance for use in patient creation
  app.locals.io = io;

  return httpServer;
}
