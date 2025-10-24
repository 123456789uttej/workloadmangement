import { storage } from "./storage";
import { hashPassword } from "./security";

export async function seedAdmin() {
  try {
    const existingAdmin = await storage.getUserByUsername("admin");
    if (!existingAdmin) {
      await storage.createUser({
        username: "admin",
        password: await hashPassword("admin123"),
        role: "ADMIN",
      });
      console.log("Admin user seeded");
    }
  } catch (error) {
    console.error("Error seeding admin:", error);
  }
}

export async function seedDoctors() {
  try {
    // Create doctors in doctors table
    const doctorsData = [
      { name: "Alice Johnson", specialization: "Cardiology", experience: 10 },
      { name: "Bob Smith", specialization: "Neurology", experience: 8 },
    ];

    for (const doc of doctorsData) {
      const existingDoctor = (await storage.getAllDoctors()).find(d => d.name === doc.name);
      if (!existingDoctor) {
        await storage.createDoctor(doc);
      }
    }

    // Create users linked to doctors
    for (const doc of doctorsData) {
      const doctorRecord = (await storage.getAllDoctors()).find(d => d.name === doc.name);
      if (doctorRecord) {
        const existingUser = await storage.getUserByUsername(doc.name.toLowerCase().replace(" ", ""));
        if (!existingUser) {
          await storage.createUser({
            username: doc.name.toLowerCase().replace(" ", ""),
            password: await hashPassword("password123"),
            role: "DOCTOR",
            doctorId: doctorRecord.id,
          });
          console.log(`User for Dr. ${doc.name} seeded`);
        }
      }
    }
  } catch (error) {
    console.error("Error seeding doctors:", error);
  }
}

export async function seedPatients() {
  try {
    const doctors = await storage.getAllDoctors();
    if (doctors.length === 0) {
      console.log("No doctors found, skipping patient seeding");
      return;
    }

    const patientsData = [
      { name: "John Doe", age: 45, disease: "Heart Disease", condition: "Critical", mobile: "1234567890", assigned_doctor_id: doctors[0].id },
      { name: "Jane Smith", age: 30, disease: "Migraine", condition: "Moderate", mobile: "0987654321", assigned_doctor_id: doctors[1].id },
      { name: "Bob Wilson", age: 60, disease: "Stroke", condition: "Critical", mobile: "1122334455", assigned_doctor_id: doctors[1].id },
    ];

    for (const patient of patientsData) {
      // Check if patient already exists
      const existingPatients = await storage.getAllPatients();
      const exists = existingPatients.some(p => p.name === patient.name);
      if (!exists) {
        await storage.createPatient(patient);
        console.log(`Patient ${patient.name} seeded and assigned to doctor`);
      }
    }
  } catch (error) {
    console.error("Error seeding patients:", error);
  }
}
