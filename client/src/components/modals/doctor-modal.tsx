import { useState, useEffect } from "react";
import { useMutation } from "@tanstack/react-query";
import { motion, AnimatePresence } from "framer-motion";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { X } from "lucide-react";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import type { Doctor, InsertDoctor } from "@shared/schema";

interface DoctorModalProps {
  isOpen: boolean;
  onClose: () => void;
  doctor?: Doctor | null;
  viewOnly?: boolean;
}

export default function DoctorModal({ isOpen, onClose, doctor, viewOnly = false }: DoctorModalProps) {
  const [formData, setFormData] = useState<InsertDoctor>({
    name: "",
    specialization: "",
    experience: 0,
  });

  const { toast } = useToast();
  const isEditing = !!doctor;

  useEffect(() => {
    if (doctor) {
      setFormData({
        name: doctor.name,
        specialization: doctor.specialization,
        experience: doctor.experience,
      });
    } else {
      setFormData({
        name: "",
        specialization: "",
        experience: 0,
      });
    }
  }, [doctor]);

  const createDoctorMutation = useMutation({
    mutationFn: async (data: InsertDoctor) => {
      const response = await apiRequest("POST", "/api/doctors", data);
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/doctors"] });
      toast({
        title: "Success",
        description: "Doctor created successfully",
      });
      onClose();
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to create doctor",
        variant: "destructive",
      });
    },
  });

  const updateDoctorMutation = useMutation({
    mutationFn: async (data: InsertDoctor) => {
      const response = await apiRequest("PUT", `/api/doctors/${doctor!.id}`, data);
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/doctors"] });
      toast({
        title: "Success",
        description: "Doctor updated successfully",
      });
      onClose();
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to update doctor",
        variant: "destructive",
      });
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!formData.name || !formData.specialization || formData.experience < 0) {
      toast({
        title: "Error",
        description: "Please fill in all required fields",
        variant: "destructive",
      });
      return;
    }

    if (isEditing) {
      updateDoctorMutation.mutate(formData);
    } else {
      createDoctorMutation.mutate(formData);
    }
  };

  const isPending = createDoctorMutation.isPending || updateDoctorMutation.isPending;

  return (
    <AnimatePresence>
      {isOpen && (
        <Dialog open={isOpen} onOpenChange={onClose}>
          <DialogContent className="sm:max-w-md" data-testid="modal-doctor">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              transition={{ duration: 0.2 }}
            >
              <DialogHeader>
                <DialogTitle className="flex items-center justify-between">
                  {viewOnly ? "View Doctor" : isEditing ? "Edit Doctor" : "Add New Doctor"}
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
                <div>
                  <Label htmlFor="name">Name *</Label>
                  <Input
                    id="name"
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    placeholder="Doctor name"
                    required
                    disabled={viewOnly}
                    data-testid="input-doctor-name"
                  />
                </div>

                <div>
                  <Label htmlFor="specialization">Specialization *</Label>
                  <Input
                    id="specialization"
                    value={formData.specialization}
                    onChange={(e) => setFormData({ ...formData, specialization: e.target.value })}
                    placeholder="Medical specialization"
                    required
                    disabled={viewOnly}
                    data-testid="input-doctor-specialization"
                  />
                </div>

                <div>
                  <Label htmlFor="experience">Experience (years) *</Label>
                  <Input
                    id="experience"
                    type="number"
                    value={formData.experience || ""}
                    onChange={(e) => setFormData({ ...formData, experience: parseInt(e.target.value) || 0 })}
                    placeholder="Years of experience"
                    min="0"
                    max="50"
                    required
                    disabled={viewOnly}
                    data-testid="input-doctor-experience"
                  />
                </div>

                {!viewOnly && (
                  <DialogFooter className="flex gap-2">
                    <Button
                      type="button"
                      variant="outline"
                      onClick={onClose}
                      disabled={isPending}
                      data-testid="button-cancel-doctor"
                    >
                      Cancel
                    </Button>
                    <Button
                      type="submit"
                      disabled={isPending}
                      data-testid="button-save-doctor"
                    >
                      {isPending ? "Saving..." : isEditing ? "Update Doctor" : "Add Doctor"}
                    </Button>
                  </DialogFooter>
                )}
              </form>
            </motion.div>
          </DialogContent>
        </Dialog>
      )}
    </AnimatePresence>
  );
}
