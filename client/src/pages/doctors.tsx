import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { motion } from "framer-motion";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Progress } from "@/components/ui/progress";
import Sidebar from "@/components/layout/sidebar";
import Header from "@/components/layout/header";
import DoctorModal from "@/components/modals/doctor-modal";
import { Plus, Search, Edit, Trash2 } from "lucide-react";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import type { Doctor, Patient } from "@shared/schema";

export default function Doctors() {
  const [searchTerm, setSearchTerm] = useState("");
  const [specializationFilter, setSpecializationFilter] = useState("all");
  const [sortBy, setSortBy] = useState("name");
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingDoctor, setEditingDoctor] = useState<Doctor | null>(null);
  const { toast } = useToast();

  const { data: doctors = [], isLoading: doctorsLoading } = useQuery<Doctor[]>({
    queryKey: ["/api/doctors"],
  });

  const { data: patients = [] } = useQuery<Patient[]>({
    queryKey: ["/api/patients"],
  });

  const deleteDoctorMutation = useMutation({
    mutationFn: async (id: string) => {
      await apiRequest("DELETE", `/api/doctors/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/doctors"] });
      toast({
        title: "Success",
        description: "Doctor deleted successfully",
      });
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to delete doctor",
        variant: "destructive",
      });
    },
  });

  const getPatientCount = (doctorId: string) => {
    return patients.filter(patient => patient.assignedDoctorId === doctorId && patient.status === "Active").length;
  };

  const getWorkloadLevel = (patientCount: number) => {
    if (patientCount <= 5) return { level: "Low", percentage: 30, color: "bg-success" };
    if (patientCount <= 10) return { level: "Medium", percentage: 60, color: "bg-primary" };
    return { level: "High", percentage: 85, color: "bg-warning" };
  };

  const specializations = Array.from(new Set(doctors.map(doctor => doctor.specialization)));

  const filteredDoctors = doctors
    .filter(doctor => {
      const matchesSearch = doctor.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                           doctor.specialization.toLowerCase().includes(searchTerm.toLowerCase());
      const matchesSpecialization = specializationFilter === "all" || doctor.specialization === specializationFilter;
      return matchesSearch && matchesSpecialization;
    })
    .sort((a, b) => {
      switch (sortBy) {
        case "experience":
          return b.experience - a.experience;
        case "workload":
          return getPatientCount(b.id) - getPatientCount(a.id);
        default:
          return a.name.localeCompare(b.name);
      }
    });

  const handleEdit = (doctor: Doctor) => {
    setEditingDoctor(doctor);
    setIsModalOpen(true);
  };

  const handleDelete = (doctor: Doctor) => {
    const patientCount = getPatientCount(doctor.id);
    if (patientCount > 0) {
      toast({
        title: "Cannot delete doctor",
        description: `Dr. ${doctor.name} has ${patientCount} assigned patients. Please reassign them first.`,
        variant: "destructive",
      });
      return;
    }

    if (confirm(`Are you sure you want to delete Dr. ${doctor.name}?`)) {
      deleteDoctorMutation.mutate(doctor.id);
    }
  };

  const handleCloseModal = () => {
    setIsModalOpen(false);
    setEditingDoctor(null);
  };

  return (
    <div className="min-h-screen bg-background flex">
      <Sidebar />
      <div className="flex-1 ml-64">
        <Header />
        <main className="p-6 space-y-6">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
          >
            {/* Header */}
            <div className="flex items-center justify-between">
              <h2 className="text-2xl font-bold text-foreground">Doctors Management</h2>
              <Button 
                onClick={() => setIsModalOpen(true)}
                data-testid="button-add-doctor"
              >
                <Plus className="w-4 h-4 mr-2" />
                Add Doctor
              </Button>
            </div>

            {/* Search and Filter Controls */}
            <Card className="border-border">
              <CardContent className="p-4">
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div className="relative">
                    <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                    <Input
                      placeholder="Search doctors..."
                      value={searchTerm}
                      onChange={(e) => setSearchTerm(e.target.value)}
                      className="pl-10"
                      data-testid="input-search-doctors"
                    />
                  </div>
                  <Select value={specializationFilter} onValueChange={setSpecializationFilter}>
                    <SelectTrigger data-testid="select-specialization-filter">
                      <SelectValue placeholder="All Specializations" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">All Specializations</SelectItem>
                      {specializations.map(specialization => (
                        <SelectItem key={specialization} value={specialization}>
                          {specialization}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <Select value={sortBy} onValueChange={setSortBy}>
                    <SelectTrigger data-testid="select-sort-by">
                      <SelectValue placeholder="Sort by" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="name">Sort by Name</SelectItem>
                      <SelectItem value="experience">Sort by Experience</SelectItem>
                      <SelectItem value="workload">Sort by Workload</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </CardContent>
            </Card>

            {/* Doctors Table */}
            <Card className="border-border">
              <CardContent className="p-0">
                <div className="overflow-x-auto">
                  <table className="w-full">
                    <thead className="bg-muted">
                      <tr>
                        <th className="px-6 py-3 text-left text-xs font-medium text-muted-foreground uppercase tracking-wider">Doctor</th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-muted-foreground uppercase tracking-wider">Specialization</th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-muted-foreground uppercase tracking-wider">Experience</th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-muted-foreground uppercase tracking-wider">Patients Assigned</th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-muted-foreground uppercase tracking-wider">Workload</th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-muted-foreground uppercase tracking-wider">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="bg-card divide-y divide-border">
                      {doctorsLoading ? (
                        <tr>
                          <td colSpan={6} className="px-6 py-4 text-center text-muted-foreground">
                            Loading doctors...
                          </td>
                        </tr>
                      ) : filteredDoctors.length === 0 ? (
                        <tr>
                          <td colSpan={6} className="px-6 py-4 text-center text-muted-foreground">
                            No doctors found
                          </td>
                        </tr>
                      ) : (
                        filteredDoctors.map((doctor) => {
                          const patientCount = getPatientCount(doctor.id);
                          const workload = getWorkloadLevel(patientCount);
                          return (
                            <motion.tr
                              key={doctor.id}
                              initial={{ opacity: 0 }}
                              animate={{ opacity: 1 }}
                              className="hover:bg-accent transition-colors"
                              data-testid={`row-doctor-${doctor.id}`}
                            >
                              <td className="px-6 py-4 whitespace-nowrap">
                                <div className="flex items-center">
                                  <div className="w-10 h-10 bg-secondary/10 rounded-full flex items-center justify-center">
                                    <span className="text-secondary font-medium">
                                      {doctor.name.split(' ').map(n => n[0]).join('').toUpperCase()}
                                    </span>
                                  </div>
                                  <div className="ml-4">
                                    <div className="text-sm font-medium text-foreground">{doctor.name}</div>
                                    <div className="text-sm text-muted-foreground">ID: {doctor.id.substring(0, 8)}</div>
                                  </div>
                                </div>
                              </td>
                              <td className="px-6 py-4 whitespace-nowrap text-sm text-foreground">{doctor.specialization}</td>
                              <td className="px-6 py-4 whitespace-nowrap text-sm text-foreground">{doctor.experience} years</td>
                              <td className="px-6 py-4 whitespace-nowrap text-sm text-foreground">{patientCount}</td>
                              <td className="px-6 py-4 whitespace-nowrap">
                                <div className="flex items-center space-x-2">
                                  <Progress value={workload.percentage} className="w-20" />
                                  <span className="text-sm text-muted-foreground">{workload.level}</span>
                                </div>
                              </td>
                              <td className="px-6 py-4 whitespace-nowrap text-sm text-muted-foreground">
                                <div className="flex space-x-2">
                                  <Button
                                    variant="ghost"
                                    size="sm"
                                    onClick={() => handleEdit(doctor)}
                                    data-testid={`button-edit-${doctor.id}`}
                                  >
                                    <Edit className="w-4 h-4" />
                                  </Button>
                                  <Button
                                    variant="ghost"
                                    size="sm"
                                    onClick={() => handleDelete(doctor)}
                                    className="text-destructive hover:text-destructive/80"
                                    data-testid={`button-delete-${doctor.id}`}
                                  >
                                    <Trash2 className="w-4 h-4" />
                                  </Button>
                                </div>
                              </td>
                            </motion.tr>
                          );
                        })
                      )}
                    </tbody>
                  </table>
                </div>
              </CardContent>
            </Card>
          </motion.div>
        </main>
      </div>

      <DoctorModal
        isOpen={isModalOpen}
        onClose={handleCloseModal}
        doctor={editingDoctor}
      />
    </div>
  );
}
