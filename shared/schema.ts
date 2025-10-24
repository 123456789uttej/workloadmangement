import { sql } from "drizzle-orm";
import { mysqlTable, text, varchar, int, timestamp } from "drizzle-orm/mysql-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

export const users = mysqlTable("users", {
  id: varchar("id", { length: 36 }).primaryKey(),
  username: varchar("username", { length: 255 }).notNull().unique(),
  password: varchar("password", { length: 255 }).notNull(),
  role: varchar("role", { length: 50 }).notNull().default("ADMIN"), // 'ADMIN' | 'DOCTOR'
  doctorId: varchar("doctor_id", { length: 36 }).references(() => doctors.id), // For doctors only
});

export const patients = mysqlTable("patients", {
  id: varchar("id", { length: 36 }).primaryKey(),
  name: varchar("name", { length: 255 }).notNull(),
  age: int("age").notNull(),
  disease: varchar("disease", { length: 255 }).notNull(),
  condition: varchar("condition", { length: 50 }).notNull(), // 'Critical' | 'Moderate' | 'Stable'
  mobile: varchar("mobile", { length: 20 }),
  assigned_doctor_id: varchar("assigned_doctor_id", { length: 36 }).references(() => doctors.id),
  room_number: varchar("room_number", { length: 50 }),
  status: varchar("status", { length: 50 }).notNull().default("Active"), // 'Active' | 'Discharged'
  seen: int("seen").notNull().default(0), // 0: not seen, 1: seen
  notes: text("notes"),
  createdAt: timestamp("created_at").defaultNow(),
});

export const doctors = mysqlTable("doctors", {
  id: varchar("id", { length: 36 }).primaryKey(),
  name: varchar("name", { length: 255 }).notNull(),
  specialization: varchar("specialization", { length: 255 }).notNull(),
  experience: int("experience").notNull(), // years
  createdAt: timestamp("created_at").defaultNow(),
});

export const rooms = mysqlTable("rooms", {
  id: varchar("id", { length: 36 }).primaryKey(),
  number: varchar("number", { length: 50 }).notNull().unique(),
  type: varchar("type", { length: 50 }).notNull(), // 'General' | 'ICU' | 'Private'
  status: varchar("status", { length: 50 }).notNull().default("Available"), // 'Available' | 'Occupied' | 'Maintenance'
  floor: int("floor").notNull(),
  patientId: varchar("patient_id", { length: 36 }).references(() => patients.id),
});

// Insert schemas
export const insertUserSchema = createInsertSchema(users).omit({
  id: true,
});

export const insertPatientSchema = createInsertSchema(patients).omit({
  id: true,
  createdAt: true,
});

export const insertDoctorSchema = createInsertSchema(doctors).omit({
  id: true,
  createdAt: true,
});

export const insertRoomSchema = createInsertSchema(rooms).omit({
  id: true,
});

// Types
export type User = typeof users.$inferSelect;
export type InsertUser = z.infer<typeof insertUserSchema>;

export type Patient = {
  id: string;
  name: string;
  age: number;
  disease: string;
  condition: string;
  mobile: string | null;
  assignedDoctorId: string | null;
  roomNumber: string | null;
  status: string;
  seen: number;
  notes: string | null;
  createdAt: Date | null;
};
export type InsertPatient = z.infer<typeof insertPatientSchema>;

export type Doctor = typeof doctors.$inferSelect;
export type InsertDoctor = z.infer<typeof insertDoctorSchema>;

export type Room = typeof rooms.$inferSelect;
export type InsertRoom = z.infer<typeof insertRoomSchema>;
