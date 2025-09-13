import { useState, useEffect } from "react";
import { useMutation } from "@tanstack/react-query";
import { motion, AnimatePresence } from "framer-motion";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { X } from "lucide-react";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import type { Patient, Doctor, InsertPatient } from "@shared/schema";

interface PatientModalProps {
  isOpen: boolean;
  onClose: () => void;
  patient?: Patient | null;
  doctors: Doctor[];
}

export default function PatientModal({ isOpen, onClose, patient, doctors }: PatientModalProps) {
  const [formData, setFormData] = useState<InsertPatient>({
    name: "",
    age: 0,
    disease: "",
    condition: "Stable",
    assignedDoctorId: "",
    roomNumber: "",
    status: "Active",
  });

  const { toast } = useToast();
  const isEditing = !!patient;

  useEffect(() => {
    if (patient) {
      setFormData({
        name: patient.name,
        age: patient.age,
        disease: patient.disease,
        condition: patient.condition as "Critical" | "Moderate" | "Stable",
        assignedDoctorId: patient.assignedDoctorId || "",
        roomNumber: patient.roomNumber || "",
        status: patient.status,
      });
    } else {
      setFormData({
        name: "",
        age: 0,
        disease: "",
        condition: "Stable",
        assignedDoctorId: "",
        roomNumber: "",
        status: "Active",
      });
    }
  }, [patient]);

  const createPatientMutation = useMutation({
    mutationFn: async (data: InsertPatient) => {
      const response = await apiRequest("POST", "/api/patients", data);
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/patients"] });
      toast({
        title: "Success",
        description: "Patient created successfully",
      });
      onClose();
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to create patient",
        variant: "destructive",
      });
    },
  });

  const updatePatientMutation = useMutation({
    mutationFn: async (data: InsertPatient) => {
      const response = await apiRequest("PUT", `/api/patients/${patient!.id}`, data);
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/patients"] });
      toast({
        title: "Success",
        description: "Patient updated successfully",
      });
      onClose();
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to update patient",
        variant: "destructive",
      });
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!formData.name || !formData.disease || formData.age <= 0) {
      toast({
        title: "Error",
        description: "Please fill in all required fields",
        variant: "destructive",
      });
      return;
    }

    // Convert "none" values to null for backend
    const submitData = {
      ...formData,
      assignedDoctorId: formData.assignedDoctorId === "none" ? null : formData.assignedDoctorId,
      roomNumber: formData.roomNumber || null,
    };

    if (isEditing) {
      updatePatientMutation.mutate(submitData);
    } else {
      createPatientMutation.mutate(submitData);
    }
  };

  const isPending = createPatientMutation.isPending || updatePatientMutation.isPending;

  return (
    <AnimatePresence>
      {isOpen && (
        <Dialog open={isOpen} onOpenChange={onClose}>
          <DialogContent className="sm:max-w-md" data-testid="modal-patient">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              transition={{ duration: 0.2 }}
            >
              <DialogHeader>
                <DialogTitle className="flex items-center justify-between">
                  {isEditing ? "Edit Patient" : "Add New Patient"}
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={onClose}
                    data-testid="button-close-modal"
                  >
                    <X className="w-4 h-4" />
                  </Button>
                </DialogTitle>
              </DialogHeader>

              <form onSubmit={handleSubmit} className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="name">Name *</Label>
                    <Input
                      id="name"
                      value={formData.name}
                      onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                      placeholder="Patient name"
                      required
                      data-testid="input-patient-name"
                    />
                  </div>
                  <div>
                    <Label htmlFor="age">Age *</Label>
                    <Input
                      id="age"
                      type="number"
                      value={formData.age || ""}
                      onChange={(e) => setFormData({ ...formData, age: parseInt(e.target.value) || 0 })}
                      placeholder="Age"
                      min="1"
                      max="120"
                      required
                      data-testid="input-patient-age"
                    />
                  </div>
                </div>

                <div>
                  <Label htmlFor="disease">Disease *</Label>
                  <Input
                    id="disease"
                    value={formData.disease}
                    onChange={(e) => setFormData({ ...formData, disease: e.target.value })}
                    placeholder="Disease or condition"
                    required
                    data-testid="input-patient-disease"
                  />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="condition">Condition</Label>
                    <Select 
                      value={formData.condition} 
                      onValueChange={(value: "Critical" | "Moderate" | "Stable") => 
                        setFormData({ ...formData, condition: value })
                      }
                    >
                      <SelectTrigger data-testid="select-patient-condition">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="Stable">Stable</SelectItem>
                        <SelectItem value="Moderate">Moderate</SelectItem>
                        <SelectItem value="Critical">Critical</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div>
                    <Label htmlFor="roomNumber">Room Number</Label>
                    <Input
                      id="roomNumber"
                      value={formData.roomNumber || ""}
                      onChange={(e) => setFormData({ ...formData, roomNumber: e.target.value })}
                      placeholder="Room number"
                      data-testid="input-patient-room"
                    />
                  </div>
                </div>

                <div>
                  <Label htmlFor="doctor">Assigned Doctor</Label>
                  <Select 
                    value={formData.assignedDoctorId || ""} 
                    onValueChange={(value) => setFormData({ ...formData, assignedDoctorId: value })}
                  >
                    <SelectTrigger data-testid="select-patient-doctor">
                      <SelectValue placeholder="Select a doctor" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="none">No doctor assigned</SelectItem>
                      {doctors.map(doctor => (
                        <SelectItem key={doctor.id} value={doctor.id}>
                          {doctor.name} - {doctor.specialization}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <DialogFooter className="flex gap-2">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={onClose}
                    disabled={isPending}
                    data-testid="button-cancel-patient"
                  >
                    Cancel
                  </Button>
                  <Button
                    type="submit"
                    disabled={isPending}
                    data-testid="button-save-patient"
                  >
                    {isPending ? "Saving..." : isEditing ? "Update Patient" : "Add Patient"}
                  </Button>
                </DialogFooter>
              </form>
            </motion.div>
          </DialogContent>
        </Dialog>
      )}
    </AnimatePresence>
  );
}
