import { Doctor, Room, Patient } from "@shared/schema";

export interface AssignmentResult {
  doctorId: string | null;
  roomNumber: string | null;
}

// Disease to specialization mapping
const diseaseToSpecialization: Record<string, string[]> = {
  heart: ["Cardiologist"],
  cardiac: ["Cardiologist"],
  cardiovascular: ["Cardiologist"],
  lung: ["Pulmonologist"],
  respiratory: ["Pulmonologist"],
  pulmonary: ["Pulmonologist"],
  brain: ["Neurologist"],
  neurological: ["Neurologist"],
  stroke: ["Neurologist"],
  kidney: ["Nephrologist"],
  renal: ["Nephrologist"],
  liver: ["Hepatologist"],
  hepatic: ["Hepatologist"],
  cancer: ["Oncologist"],
  tumor: ["Oncologist"],
  oncology: ["Oncologist"],
  diabetes: ["Endocrinologist"],
  endocrine: ["Endocrinologist"],
  infection: ["Infectious Disease Specialist"],
  infectious: ["Infectious Disease Specialist"],
  orthopedic: ["Orthopedic Surgeon"],
  bone: ["Orthopedic Surgeon"],
  fracture: ["Orthopedic Surgeon"],
  mental: ["Psychiatrist"],
  psychiatric: ["Psychiatrist"],
  depression: ["Psychiatrist"],
  anxiety: ["Psychiatrist"],
  // Default fallback
  default: ["General Practitioner"]
};

// Condition to room type mapping
const conditionToRoomType: Record<string, string[]> = {
  Critical: ["ICU"],
  Moderate: ["Private", "General"],
  Stable: ["General"]
};

export function assignPatient(disease: string, condition: string, doctors: Doctor[], rooms: Room[], patients: Patient[]): AssignmentResult {
  // Normalize disease to lowercase for matching
  const normalizedDisease = disease.toLowerCase();

  // Find matching specializations
  let specializations = diseaseToSpecialization.default;
  for (const [key, specs] of Object.entries(diseaseToSpecialization)) {
    if (key !== 'default' && normalizedDisease.includes(key)) {
      specializations = specs;
      break;
    }
  }

  // Find available doctors with matching specialization
  const availableDoctors = doctors.filter(doctor =>
    specializations.includes(doctor.specialization) &&
    // For simplicity, consider all doctors available (could add workload check later)
    true
  );

  // Find preferred room types for condition
  const preferredRoomTypes = conditionToRoomType[condition] || ["General"];

  // Find available rooms of preferred types
  const availableRooms = rooms.filter(room =>
    preferredRoomTypes.includes(room.type) &&
    room.status === "Available"
  );

  // Select doctor with balanced workload
  let assignedDoctor: Doctor | null = null;
  if (availableDoctors.length > 0) {
    // Count active patients assigned to each doctor
    const doctorWorkload: Record<string, number> = {};
    for (const doctor of availableDoctors) {
      doctorWorkload[doctor.id] = 0;
    }

    // Count active patients per doctor
    for (const patient of patients) {
      if (patient.assignedDoctorId && patient.status === "Active") {
        if (doctorWorkload[patient.assignedDoctorId] !== undefined) {
          doctorWorkload[patient.assignedDoctorId]++;
        }
      }
    }

    // Sort doctors by workload (ascending) to balance load
    const sortedDoctors = availableDoctors.sort((a, b) => {
      const workloadA = doctorWorkload[a.id] || 0;
      const workloadB = doctorWorkload[b.id] || 0;
      return workloadA - workloadB;
    });

    assignedDoctor = sortedDoctors[0];
  } else {
    assignedDoctor = null;
  }

  // Select room (first available)
  const assignedRoom = availableRooms.length > 0 ? availableRooms[0] : null;

  return {
    doctorId: assignedDoctor?.id || null,
    roomNumber: assignedRoom?.number || null
  };
}
