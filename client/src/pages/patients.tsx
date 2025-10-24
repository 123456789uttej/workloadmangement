import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { motion } from "framer-motion";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import Sidebar from "@/components/layout/sidebar";
import Header from "@/components/layout/header";
import PatientModal from "@/components/modals/patient-modal";
import { Plus, Search, Edit, Trash2 } from "lucide-react";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import type { Patient, Doctor } from "@shared/schema";

export default function Patients() {
  const [activeTab, setActiveTab] = useState("active");
  const [searchTerm, setSearchTerm] = useState("");
  const [conditionFilter, setConditionFilter] = useState("all");
  const [doctorFilter, setDoctorFilter] = useState("all");
  const [sortBy, setSortBy] = useState("name");
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingPatient, setEditingPatient] = useState<Patient | null>(null);
  const { toast } = useToast();

  const { data: patients = [], isLoading: patientsLoading } = useQuery<Patient[]>({
    queryKey: ["/api/patients"],
  });

  const { data: doctors = [] } = useQuery<Doctor[]>({
    queryKey: ["/api/doctors"],
  });

  const deletePatientMutation = useMutation({
    mutationFn: async (id: string) => {
      await apiRequest("DELETE", `/api/patients/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/patients"] });
      queryClient.invalidateQueries({ queryKey: ["/api/rooms"] });
      toast({
        title: "Success",
        description: "Patient deleted successfully",
      });
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to delete patient",
        variant: "destructive",
      });
    },
  });

  const filteredPatients = patients
    .filter(patient => {
      const matchesStatus = activeTab === "active" ? patient.status === "Active" : patient.status === "Discharged";
      const matchesSearch = patient.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                           patient.disease.toLowerCase().includes(searchTerm.toLowerCase());
      const matchesCondition = conditionFilter === "all" || patient.condition === conditionFilter;
      const matchesDoctor = doctorFilter === "all" || patient.assignedDoctorId === doctorFilter;
      return matchesStatus && matchesSearch && matchesCondition && matchesDoctor;
    })
    .sort((a, b) => {
      switch (sortBy) {
        case "age":
          return a.age - b.age;
        case "condition":
          return a.condition.localeCompare(b.condition);
        case "room":
          return (a.roomNumber || "").localeCompare(b.roomNumber || "");
        default:
          return a.name.localeCompare(b.name);
      }
    });

  const getConditionColor = (condition: string) => {
    switch (condition) {
      case "Critical":
        return "bg-destructive/10 text-destructive";
      case "Moderate":
        return "bg-warning/10 text-warning";
      case "Stable":
        return "bg-success/10 text-success";
      default:
        return "bg-muted text-muted-foreground";
    }
  };

  const handleEdit = (patient: Patient) => {
    setEditingPatient(patient);
    setIsModalOpen(true);
  };

  const handleDelete = (patient: Patient) => {
    if (confirm(`Are you sure you want to delete ${patient.name}?`)) {
      deletePatientMutation.mutate(patient.id);
    }
  };

  const handleCloseModal = () => {
    setIsModalOpen(false);
    setEditingPatient(null);
  };

  return (
    <div className="min-h-screen bg-background flex">
      <Sidebar />
      <div className="flex-1 ml-64">
        <Header />
        <main className="p-6 space-y-6">
          <Tabs value={activeTab} onValueChange={setActiveTab}>
            <TabsList>
              <TabsTrigger value="active">Active Patients</TabsTrigger>
              <TabsTrigger value="discharged">Discharged Patients</TabsTrigger>
            </TabsList>
            <TabsContent value="active">
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5 }}
              >
                {/* Header */}
                <div className="flex items-center justify-between">
                  <h2 className="text-2xl font-bold text-foreground">Active Patients</h2>
                  <Button 
                    onClick={() => setIsModalOpen(true)}
                    data-testid="button-add-patient"
                  >
                    <Plus className="w-4 h-4 mr-2" />
                    Add Patient
                  </Button>
                </div>

                {/* Search and Filter Controls */}
                <Card className="border-border">
                  <CardContent className="p-4">
                    <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                      <div className="relative">
                        <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                        <Input
                          placeholder="Search patients..."
                          value={searchTerm}
                          onChange={(e) => setSearchTerm(e.target.value)}
                          className="pl-10"
                          data-testid="input-search-patients"
                        />
                      </div>
                      <Select value={conditionFilter} onValueChange={setConditionFilter}>
                        <SelectTrigger data-testid="select-condition-filter">
                          <SelectValue placeholder="All Conditions" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="all">All Conditions</SelectItem>
                          <SelectItem value="Critical">Critical</SelectItem>
                          <SelectItem value="Moderate">Moderate</SelectItem>
                          <SelectItem value="Stable">Stable</SelectItem>
                        </SelectContent>
                      </Select>
                      <Select value={doctorFilter} onValueChange={setDoctorFilter}>
                        <SelectTrigger data-testid="select-doctor-filter">
                          <SelectValue placeholder="All Doctors" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="all">All Doctors</SelectItem>
                          {doctors.map(doctor => (
                            <SelectItem key={doctor.id} value={doctor.id}>
                              {doctor.name}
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
                          <SelectItem value="age">Sort by Age</SelectItem>
                          <SelectItem value="condition">Sort by Condition</SelectItem>
                          <SelectItem value="room">Sort by Room</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  </CardContent>
                </Card>

                {/* Patients Table */}
                <Card className="border-border">
                  <CardContent className="p-0">
                    <div className="overflow-x-auto">
                      <table className="w-full">
                        <thead className="bg-muted">
                          <tr>
                            <th className="px-6 py-3 text-left text-xs font-medium text-muted-foreground uppercase tracking-wider">Patient</th>
                            <th className="px-6 py-3 text-left text-xs font-medium text-muted-foreground uppercase tracking-wider">Age</th>
                            <th className="px-6 py-3 text-left text-xs font-medium text-muted-foreground uppercase tracking-wider">Disease</th>
                            <th className="px-6 py-3 text-left text-xs font-medium text-muted-foreground uppercase tracking-wider">Condition</th>
                            <th className="px-6 py-3 text-left text-xs font-medium text-muted-foreground uppercase tracking-wider">Doctor</th>
                            <th className="px-6 py-3 text-left text-xs font-medium text-muted-foreground uppercase tracking-wider">Room</th>
                            <th className="px-6 py-3 text-left text-xs font-medium text-muted-foreground uppercase tracking-wider">Actions</th>
                          </tr>
                        </thead>
                        <tbody className="bg-card divide-y divide-border">
                          {patientsLoading ? (
                            <tr>
                              <td colSpan={7} className="px-6 py-4 text-center text-muted-foreground">
                                Loading patients...
                              </td>
                            </tr>
                          ) : filteredPatients.length === 0 ? (
                            <tr>
                              <td colSpan={7} className="px-6 py-4 text-center text-muted-foreground">
                                No patients found
                              </td>
                            </tr>
                          ) : (
                            filteredPatients.map((patient) => {
                              const assignedDoctor = doctors.find(d => d.id === patient.assignedDoctorId);
                              return (
                                <motion.tr
                                  key={patient.id}
                                  initial={{ opacity: 0 }}
                                  animate={{ opacity: 1 }}
                                  className="hover:bg-accent transition-colors"
                                  data-testid={`row-patient-${patient.id}`}
                                >
                                  <td className="px-6 py-4 whitespace-nowrap">
                                    <div className="flex items-center">
                                      <div className="w-10 h-10 bg-primary/10 rounded-full flex items-center justify-center">
                                        <span className="text-primary font-medium">
                                          {patient.name.split(' ').map(n => n[0]).join('').toUpperCase()}
                                        </span>
                                      </div>
                                      <div className="ml-4">
                                        <div className="text-sm font-medium text-foreground">{patient.name}</div>
                                        <div className="text-sm text-muted-foreground">ID: {patient.id.substring(0, 8)}</div>
                                      </div>
                                    </div>
                                  </td>
                                  <td className="px-6 py-4 whitespace-nowrap text-sm text-foreground">{patient.age}</td>
                                  <td className="px-6 py-4 whitespace-nowrap text-sm text-foreground">{patient.disease}</td>
                                  <td className="px-6 py-4 whitespace-nowrap">
                                    <Badge className={getConditionColor(patient.condition)}>
                                      {patient.condition}
                                    </Badge>
                                  </td>
                                  <td className="px-6 py-4 whitespace-nowrap text-sm text-foreground">
                                    {assignedDoctor?.name || "Unassigned"}
                                  </td>
                                  <td className="px-6 py-4 whitespace-nowrap text-sm text-foreground">
                                    {patient.roomNumber || "No room"}
                                  </td>
                                  <td className="px-6 py-4 whitespace-nowrap text-sm text-muted-foreground">
                                    <div className="flex space-x-2">
                                      <Button
                                        variant="ghost"
                                        size="sm"
                                        onClick={() => handleEdit(patient)}
                                        data-testid={`button-edit-${patient.id}`}
                                      >
                                        <Edit className="w-4 h-4" />
                                      </Button>
                                      <Button
                                        variant="ghost"
                                        size="sm"
                                        onClick={() => handleDelete(patient)}
                                        className="text-destructive hover:text-destructive/80"
                                        data-testid={`button-delete-${patient.id}`}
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
            </TabsContent>
            <TabsContent value="discharged">
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5 }}
              >
                {/* Header */}
                <div className="flex items-center justify-between">
                  <h2 className="text-2xl font-bold text-foreground">Discharged Patients</h2>
                </div>

                {/* Search and Filter Controls */}
                <Card className="border-border">
                  <CardContent className="p-4">
                    <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                      <div className="relative">
                        <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                        <Input
                          placeholder="Search patients..."
                          value={searchTerm}
                          onChange={(e) => setSearchTerm(e.target.value)}
                          className="pl-10"
                          data-testid="input-search-patients"
                        />
                      </div>
                      <Select value={conditionFilter} onValueChange={setConditionFilter}>
                        <SelectTrigger data-testid="select-condition-filter">
                          <SelectValue placeholder="All Conditions" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="all">All Conditions</SelectItem>
                          <SelectItem value="Critical">Critical</SelectItem>
                          <SelectItem value="Moderate">Moderate</SelectItem>
                          <SelectItem value="Stable">Stable</SelectItem>
                        </SelectContent>
                      </Select>
                      <Select value={doctorFilter} onValueChange={setDoctorFilter}>
                        <SelectTrigger data-testid="select-doctor-filter">
                          <SelectValue placeholder="All Doctors" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="all">All Doctors</SelectItem>
                          {doctors.map(doctor => (
                            <SelectItem key={doctor.id} value={doctor.id}>
                              {doctor.name}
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
                          <SelectItem value="age">Sort by Age</SelectItem>
                          <SelectItem value="condition">Sort by Condition</SelectItem>
                          <SelectItem value="room">Sort by Room</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  </CardContent>
                </Card>

                {/* Patients Table */}
                <Card className="border-border">
                  <CardContent className="p-0">
                    <div className="overflow-x-auto">
                      <table className="w-full">
                        <thead className="bg-muted">
                          <tr>
                            <th className="px-6 py-3 text-left text-xs font-medium text-muted-foreground uppercase tracking-wider">Patient</th>
                            <th className="px-6 py-3 text-left text-xs font-medium text-muted-foreground uppercase tracking-wider">Age</th>
                            <th className="px-6 py-3 text-left text-xs font-medium text-muted-foreground uppercase tracking-wider">Disease</th>
                            <th className="px-6 py-3 text-left text-xs font-medium text-muted-foreground uppercase tracking-wider">Condition</th>
                            <th className="px-6 py-3 text-left text-xs font-medium text-muted-foreground uppercase tracking-wider">Doctor</th>
                            <th className="px-6 py-3 text-left text-xs font-medium text-muted-foreground uppercase tracking-wider">Room</th>
                          </tr>
                        </thead>
                        <tbody className="bg-card divide-y divide-border">
                          {patientsLoading ? (
                            <tr>
                              <td colSpan={6} className="px-6 py-4 text-center text-muted-foreground">
                                Loading patients...
                              </td>
                            </tr>
                          ) : filteredPatients.length === 0 ? (
                            <tr>
                              <td colSpan={6} className="px-6 py-4 text-center text-muted-foreground">
                                No patients found
                              </td>
                            </tr>
                          ) : (
                            filteredPatients.map((patient) => {
                              const assignedDoctor = doctors.find(d => d.id === patient.assignedDoctorId);
                              return (
                                <motion.tr
                                  key={patient.id}
                                  initial={{ opacity: 0 }}
                                  animate={{ opacity: 1 }}
                                  className="hover:bg-accent transition-colors"
                                  data-testid={`row-patient-${patient.id}`}
                                >
                                  <td className="px-6 py-4 whitespace-nowrap">
                                    <div className="flex items-center">
                                      <div className="w-10 h-10 bg-primary/10 rounded-full flex items-center justify-center">
                                        <span className="text-primary font-medium">
                                          {patient.name.split(' ').map(n => n[0]).join('').toUpperCase()}
                                        </span>
                                      </div>
                                      <div className="ml-4">
                                        <div className="text-sm font-medium text-foreground">{patient.name}</div>
                                        <div className="text-sm text-muted-foreground">ID: {patient.id.substring(0, 8)}</div>
                                      </div>
                                    </div>
                                  </td>
                                  <td className="px-6 py-4 whitespace-nowrap text-sm text-foreground">{patient.age}</td>
                                  <td className="px-6 py-4 whitespace-nowrap text-sm text-foreground">{patient.disease}</td>
                                  <td className="px-6 py-4 whitespace-nowrap">
                                    <Badge className={getConditionColor(patient.condition)}>
                                      {patient.condition}
                                    </Badge>
                                  </td>
                                  <td className="px-6 py-4 whitespace-nowrap text-sm text-foreground">
                                    {assignedDoctor?.name || "Unassigned"}
                                  </td>
                                  <td className="px-6 py-4 whitespace-nowrap text-sm text-foreground">
                                    {patient.roomNumber || "No room"}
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
            </TabsContent>
          </Tabs>
        </main>
      </div>

      <PatientModal
        isOpen={isModalOpen}
        onClose={handleCloseModal}
        patient={editingPatient}
        doctors={doctors}
      />
    </div>
  );
}
