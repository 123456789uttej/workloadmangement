import { useState, useEffect } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { motion, AnimatePresence } from "framer-motion";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Label } from "@/components/ui/label";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetDescription } from "@/components/ui/sheet";
import Sidebar from "@/components/layout/sidebar";
import Header from "@/components/layout/header";
import PatientModal from "@/components/modals/patient-modal";
import DoctorModal from "@/components/modals/doctor-modal";
import { Building, Bed, CheckCircle } from "lucide-react";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import type { Room, Patient, Doctor } from "@shared/schema";

export default function Rooms() {
  const [floorFilter, setFloorFilter] = useState("all");
  const [typeFilter, setTypeFilter] = useState("all");
  const [selectedPatient, setSelectedPatient] = useState("");
  const [selectedRoom, setSelectedRoom] = useState("");
  const [patientModalOpen, setPatientModalOpen] = useState(false);
  const [doctorModalOpen, setDoctorModalOpen] = useState(false);
  const [selectedPatientForModal, setSelectedPatientForModal] = useState<Patient | null>(null);
  const [selectedDoctorForModal, setSelectedDoctorForModal] = useState<Doctor | null>(null);
  const [isPanelOpen, setIsPanelOpen] = useState(false);
  const [selectedPatientForPanel, setSelectedPatientForPanel] = useState<Patient | null>(null);
  const [selectedDoctorForPanel, setSelectedDoctorForPanel] = useState<Doctor | null>(null);
  const [selectedRoomForPanel, setSelectedRoomForPanel] = useState<Room | null>(null);
  const { toast } = useToast();

  const { data: rooms = [], isLoading: roomsLoading } = useQuery<Room[]>({
    queryKey: ["/api/rooms"],
  });

  const { data: patients = [] } = useQuery<Patient[]>({
    queryKey: ["/api/patients"],
  });

  const { data: doctors = [] } = useQuery<Doctor[]>({
    queryKey: ["/api/doctors"],
  });


  const assignRoomMutation = useMutation<Patient, Error, { patientId: string; roomId: string }>({
    mutationFn: async ({ patientId, roomId }: { patientId: string; roomId: string }) => {
      // Call new atomic assign-room API endpoint
      const res = await apiRequest("PUT", `/api/patients/${patientId}/assign-room`, { roomId });
      const updatedPatient = await res.json();
      return updatedPatient;
    },
    onSuccess: (updatedPatient: Patient) => {
      // Invalidate both patients and rooms queries to ensure data consistency
      queryClient.invalidateQueries({ queryKey: ["/api/patients"] });
      queryClient.invalidateQueries({ queryKey: ["/api/rooms"] });
      setSelectedPatient("");
      setSelectedRoom("");
      toast({
        title: "Success",
        description: "Room assigned successfully",
      });
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to assign room",
        variant: "destructive",
      });
    },
  });

  const synchronizeRoomsMutation = useMutation({
    mutationFn: async () => {
      await apiRequest("POST", "/api/synchronize-rooms");
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/rooms"] });
      queryClient.invalidateQueries({ queryKey: ["/api/patients"] });
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to synchronize room statuses",
        variant: "destructive",
      });
    },
  });

  const dischargePatientMutation = useMutation<Patient, Error, { patientId: string; roomId: string }>({
    mutationFn: async ({ patientId, roomId }: { patientId: string; roomId: string }) => {
      // Call new atomic discharge API endpoint
      const res = await apiRequest("PUT", `/api/patients/${patientId}/discharge`);
      const updatedPatient = await res.json();
      return updatedPatient;
    },
    onSuccess: (updatedPatient: Patient) => {
      // Invalidate both patients and rooms queries to ensure data consistency
      queryClient.invalidateQueries({ queryKey: ["/api/patients"] });
      queryClient.invalidateQueries({ queryKey: ["/api/rooms"] });
      setIsPanelOpen(false);
      toast({
        title: "Success",
        description: "Patient discharged successfully",
      });
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to discharge patient",
        variant: "destructive",
      });
    },
  });

  // Synchronize room statuses on component mount to fix any inconsistencies
  useEffect(() => {
    synchronizeRoomsMutation.mutate();
  }, []);

  const totalRooms = rooms.length;
  const occupiedRooms = rooms.filter(room => room.status === "Occupied").length;
  const availableRooms = rooms.filter(room => room.status === "Available").length;
  const maintenanceRooms = rooms.filter(room => room.status === "Maintenance").length;

  const floors = ["all", ...Array.from(new Set(rooms.map(room => room.floor))).sort()];
  const roomTypes = ["all", ...Array.from(new Set(rooms.map(room => room.type)))];

  const filteredRooms = rooms.filter(room => {
    const matchesFloor = floorFilter === "all" || room.floor.toString() === floorFilter;
    const matchesType = typeFilter === "all" || room.type === typeFilter;
    return matchesFloor && matchesType;
  }).sort((a, b) => {
    if (a.floor !== b.floor) {
      return a.floor - b.floor;
    }
    return parseInt(a.number) - parseInt(b.number);
  });

  const unassignedPatients = patients.filter(patient =>
    !patient.roomNumber && patient.status === "Active"
  );

  const dischargedPatients = patients.filter(patient =>
    patient.status === "Discharged"
  );

  const dischargedPatientsCount = dischargedPatients.length;

  const availableRoomsForAssignment = rooms.filter(room => room.status === "Available");

  const getPatientInRoom = (roomNumber: string) => {
    return patients.find(patient => patient.roomNumber === roomNumber);
  };

  const handleRoomClick = (room: Room) => {
    const patient = getPatientInRoom(room.number) || null;
    const doctor = patient ? doctors.find(d => d.id === patient.assignedDoctorId) || null : null;
    setSelectedPatientForPanel(patient);
    setSelectedDoctorForPanel(doctor);
    setSelectedRoomForPanel(room);
    setIsPanelOpen(true);
  };

  const handleAssignRoom = () => {
    if (!selectedPatient || !selectedRoom) {
      toast({
        title: "Error",
        description: "Please select both a patient and a room",
        variant: "destructive",
      });
      return;
    }

    assignRoomMutation.mutate({
      patientId: selectedPatient,
      roomId: selectedRoom
    });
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
              <h2 className="text-2xl font-bold text-foreground">Rooms Management</h2>
              <div className="flex space-x-4 text-sm">
                <div className="flex items-center space-x-2">
                  <div className="w-3 h-3 bg-success rounded-full"></div>
                  <span className="text-muted-foreground">Available</span>
                </div>
                <div className="flex items-center space-x-2">
                  <div className="w-3 h-3 bg-destructive rounded-full"></div>
                  <span className="text-muted-foreground">Occupied</span>
                </div>
                <div className="flex items-center space-x-2">
                  <div className="w-3 h-3 bg-warning rounded-full"></div>
                  <span className="text-muted-foreground">Maintenance</span>
                </div>
              </div>
            </div>

            {/* Room Overview Cards */}
            <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
              <Card className="border-border hover:shadow-lg transition-shadow">
                <CardContent className="p-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-muted-foreground text-sm font-medium">Total Rooms</p>
                      <p className="text-3xl font-bold text-foreground mt-2" data-testid="text-total-rooms">
                        {totalRooms}
                      </p>
                    </div>
                    <div className="w-12 h-12 bg-blue-100 dark:bg-blue-900 rounded-lg flex items-center justify-center">
                      <Building className="text-blue-600 dark:text-blue-400 text-xl" />
                    </div>
                  </div>
                </CardContent>
              </Card>

              <Card className="border-border hover:shadow-lg transition-shadow">
                <CardContent className="p-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-muted-foreground text-sm font-medium">Occupied</p>
                      <p className="text-3xl font-bold text-destructive mt-2" data-testid="text-occupied-rooms">
                        {occupiedRooms}
                      </p>
                      <p className="text-sm text-muted-foreground mt-1">
                        {Math.round((occupiedRooms / totalRooms) * 100)}% occupancy
                      </p>
                    </div>
                    <div className="w-12 h-12 bg-red-100 dark:bg-red-900 rounded-lg flex items-center justify-center">
                      <Bed className="text-red-600 dark:text-red-400 text-xl" />
                    </div>
                  </div>
                </CardContent>
              </Card>

              <Card className="border-border hover:shadow-lg transition-shadow">
                <CardContent className="p-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-muted-foreground text-sm font-medium">Available</p>
                      <p className="text-3xl font-bold text-success mt-2" data-testid="text-available-rooms">
                        {availableRooms}
                      </p>
                      <p className="text-sm text-muted-foreground mt-1">Ready for patients</p>
                    </div>
                    <div className="w-12 h-12 bg-green-100 dark:bg-green-900 rounded-lg flex items-center justify-center">
                      <CheckCircle className="text-green-600 dark:text-green-400 text-xl" />
                    </div>
                  </div>
                </CardContent>
              </Card>

              <Card className="border-border hover:shadow-lg transition-shadow">
                <CardContent className="p-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-muted-foreground text-sm font-medium">Maintenance</p>
                      <p className="text-3xl font-bold text-warning mt-2" data-testid="text-maintenance-rooms">
                        {maintenanceRooms}
                      </p>
                      <p className="text-sm text-muted-foreground mt-1">Under repair</p>
                    </div>
                    <div className="w-12 h-12 bg-yellow-100 dark:bg-yellow-900 rounded-lg flex items-center justify-center">
                      <Building className="text-yellow-600 dark:text-yellow-400 text-xl" />
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>

            {/* Room Grid */}
            <Card className="border-border">
              <CardContent className="p-6">
                <motion.div
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.3, delay: 0.2 }}
                  className="flex items-center justify-between mb-6"
                >
                  <h3 className="text-lg font-semibold text-foreground">Room Status Grid</h3>
                  <motion.div
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    transition={{ duration: 0.3, delay: 0.4 }}
                    className="flex space-x-2"
                  >
                    <Select value={floorFilter} onValueChange={setFloorFilter}>
                      <SelectTrigger className="w-32" data-testid="select-floor-filter">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {floors.map(floor => (
                          floor === "all" ? (
                            <SelectItem key="all" value="all">All Floors</SelectItem>
                          ) : (
                            <SelectItem key={floor} value={floor.toString()}>
                              Floor {floor}
                            </SelectItem>
                          )
                        ))}
                      </SelectContent>
                    </Select>
                    <Select value={typeFilter} onValueChange={setTypeFilter}>
                      <SelectTrigger className="w-32" data-testid="select-type-filter">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {roomTypes.map(type => (
                          type === "all" ? (
                            <SelectItem key="all" value="all">All Types</SelectItem>
                          ) : (
                            <SelectItem key={type} value={type}>
                              {type}
                            </SelectItem>
                          )
                        ))}
                      </SelectContent>
                    </Select>
                  </motion.div>
                </motion.div>

                {roomsLoading ? (
                  <div className="text-center py-8 text-muted-foreground">
                    Loading rooms...
                  </div>
                ) : (
                  <div className="grid grid-cols-4 md:grid-cols-6 lg:grid-cols-8 gap-4">
                    {filteredRooms.map((room) => {
                      const patient = getPatientInRoom(room.number);
                      const isOccupied = room.status === "Occupied";
                      const isActivePatient = patient && patient.status === "Active";
                      const isDischargedPatient = patient && patient.status === "Discharged";
                      const isMaintenance = room.status === "Maintenance";

                      let buttonClass = "";
                      let animationClass = "";

                      if (isMaintenance) {
                        buttonClass = "bg-warning hover:bg-warning/90 text-warning-foreground";
                      } else if (isOccupied && isActivePatient) {
                        buttonClass = "bg-destructive hover:bg-destructive/90 text-destructive-foreground";
                        animationClass = "animate-pulse";
                      } else if (isOccupied && isDischargedPatient) {
                        buttonClass = "bg-destructive hover:bg-destructive/90 text-destructive-foreground";
                      } else {
                        buttonClass = "bg-success hover:bg-success/90 text-success-foreground shadow-lg shadow-green-500/50";
                      }

                      return (
                        <motion.div
                          key={room.id}
                          initial={{ opacity: 0, scale: 0.8 }}
                          animate={{ opacity: 1, scale: 1 }}
                          transition={{ duration: 0.3 }}
                          className="flex justify-center"
                        >
                          <Button
                            className={`w-16 h-16 text-lg font-bold ${buttonClass} ${animationClass}`}
                            onClick={() => handleRoomClick(room)}
                          >
                            {room.number}
                          </Button>
                        </motion.div>
                      );
                    })}
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Room Assignment */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.6 }}
            >
              <Card className="bg-black border-black text-white shadow-2xl">
                <CardContent className="p-6">
                  <motion.h3
                    className="text-lg font-semibold text-white mb-4"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    transition={{ duration: 0.3, delay: 0.8 }}
                  >
                    Room Assignment
                  </motion.h3>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <motion.div
                      initial={{ opacity: 0, x: -20 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ duration: 0.4, delay: 0.9 }}
                    >
                      <Label htmlFor="patient-select" className="text-sm font-medium text-white mb-2 block">
                        Select Patient
                      </Label>
                      <Select value={selectedPatient} onValueChange={setSelectedPatient}>
                        <SelectTrigger id="patient-select" className="bg-gray-800 border-gray-600 text-white" data-testid="select-patient-assignment">
                          <SelectValue placeholder="Choose patient..." />
                        </SelectTrigger>
                        <SelectContent className="bg-gray-800 border-gray-600">
                          {unassignedPatients.length === 0 ? (
                            <SelectItem value="none" disabled className="text-gray-400">No unassigned patients</SelectItem>
                          ) : (
                            unassignedPatients.map(patient => (
                              <SelectItem key={patient.id} value={patient.id} className="text-white hover:bg-gray-700">
                                {patient.name} - {patient.condition}
                              </SelectItem>
                            ))
                          )}
                        </SelectContent>
                      </Select>
                    </motion.div>
                    <motion.div
                      initial={{ opacity: 0, x: -20 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ duration: 0.4, delay: 1.0 }}
                    >
                      <Label htmlFor="room-select" className="text-sm font-medium text-white mb-2 block">
                        Available Room
                      </Label>
                      <Select value={selectedRoom} onValueChange={setSelectedRoom}>
                        <SelectTrigger id="room-select" className="bg-gray-800 border-gray-600 text-white" data-testid="select-room-assignment">
                          <SelectValue placeholder="Choose room..." />
                        </SelectTrigger>
                        <SelectContent className="bg-gray-800 border-gray-600">
                          {availableRoomsForAssignment.length === 0 ? (
                            <SelectItem value="none" disabled className="text-gray-400">No available rooms</SelectItem>
                          ) : (
                            availableRoomsForAssignment.map(room => (
                              <SelectItem key={room.id} value={room.id} className="text-white hover:bg-gray-700">
                                Room {room.number} - {room.type}
                              </SelectItem>
                            ))
                          )}
                        </SelectContent>
                      </Select>
                    </motion.div>
                    <motion.div
                      className="flex items-end"
                      initial={{ opacity: 0, x: -20 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ duration: 0.4, delay: 1.1 }}
                    >
                      <Button
                        onClick={handleAssignRoom}
                        disabled={!selectedPatient || !selectedRoom || assignRoomMutation.isPending}
                        className="w-full bg-red-600 hover:bg-red-700 text-white border-red-600 animate-pulse"
                        data-testid="button-assign-room"
                      >
                        {assignRoomMutation.isPending ? "Assigning..." : "Assign Room"}
                      </Button>
                    </motion.div>
                  </div>
                </CardContent>
              </Card>
            </motion.div>
          </motion.div>
        </main>
      </div>
      <PatientModal
        isOpen={patientModalOpen}
        onClose={() => setPatientModalOpen(false)}
        patient={selectedPatientForModal}
        doctors={doctors}
        viewOnly
      />
      <DoctorModal
        isOpen={doctorModalOpen}
        onClose={() => setDoctorModalOpen(false)}
        doctor={selectedDoctorForModal}
        viewOnly
      />

      <AnimatePresence>
        {isPanelOpen && (
          <Sheet open={isPanelOpen} onOpenChange={setIsPanelOpen}>
            <SheetContent side="right" className="w-[400px] sm:w-[540px]">
              <motion.div
                initial={{ x: 300, opacity: 0 }}
                animate={{ x: 0, opacity: 1 }}
                exit={{ x: 300, opacity: 0 }}
                transition={{ type: "spring", stiffness: 300, damping: 30 }}
              >
                <SheetHeader>
                  <SheetTitle>Room {selectedRoomForPanel?.number} Details</SheetTitle>
                  <SheetDescription>
                    Patient information and assigned doctor details
                  </SheetDescription>
                </SheetHeader>
                <div className="mt-6 space-y-4">
                  {selectedRoomForPanel?.status === "Occupied" ? (
                    selectedPatientForPanel ? (
                      <motion.div
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.3 }}
                        className="space-y-4"
                      >
                        <motion.div
                          initial={{ opacity: 0, scale: 0.95 }}
                          animate={{ opacity: 1, scale: 1 }}
                          transition={{ duration: 0.4, delay: 0.1 }}
                          className="p-6 bg-card rounded-lg border shadow-lg hover:shadow-xl transition-shadow"
                        >
                          <h3 className="text-lg font-semibold text-foreground mb-4 flex items-center">
                            <span className="mr-2">🏥</span> Patient Information
                          </h3>
                          <div className="space-y-3">
                            <p className="text-sm">
                              <span className="font-medium">Name:</span> {selectedPatientForPanel.name}
                            </p>
                            <p className="text-sm">
                              <span className="font-medium">Age:</span> {selectedPatientForPanel.age}
                            </p>
                            <p className="text-sm">
                              <span className="font-medium">Disease:</span> {selectedPatientForPanel.disease}
                            </p>
                            <p className="text-sm">
                              <span className="font-medium">Condition:</span>{" "}
                              <span className={`px-2 py-1 rounded text-xs font-medium ${
                                selectedPatientForPanel.condition === "Critical" ? "bg-destructive text-destructive-foreground" :
                                selectedPatientForPanel.condition === "Moderate" ? "bg-warning text-warning-foreground" :
                                "bg-success text-success-foreground"
                              }`}>
                                {selectedPatientForPanel.condition}
                              </span>
                            </p>
                            <p className="text-sm">
                              <span className="font-medium">Status:</span> {selectedPatientForPanel.status}
                            </p>
                            <p className="text-sm">
                              <span className="font-medium">Date of Join:</span> {new Date(selectedPatientForPanel.createdAt!).toLocaleDateString()}
                            </p>
                          </div>
                        </motion.div>

                        {selectedDoctorForPanel && (
                          <motion.div
                            initial={{ opacity: 0, scale: 0.95 }}
                            animate={{ opacity: 1, scale: 1 }}
                            transition={{ duration: 0.4, delay: 0.2 }}
                            className="p-6 bg-card rounded-lg border shadow-lg hover:shadow-xl transition-shadow"
                          >
                            <h3 className="text-lg font-semibold text-foreground mb-4 flex items-center">
                              <span className="mr-2">👨‍⚕️</span> Assigned Doctor
                            </h3>
                            <div className="space-y-3">
                              <p className="text-sm">
                                <span className="font-medium">Name:</span> {selectedDoctorForPanel.name}
                              </p>
                              <p className="text-sm">
                                <span className="font-medium">Specialization:</span> {selectedDoctorForPanel.specialization}
                              </p>
                              <p className="text-sm">
                                <span className="font-medium">Experience:</span> {selectedDoctorForPanel.experience} years
                              </p>
                            </div>
                          </motion.div>
                        )}

                        {!selectedDoctorForPanel && (
                          <motion.div
                            initial={{ opacity: 0, y: 10 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ duration: 0.3, delay: 0.3 }}
                            className="p-4 bg-muted rounded-lg"
                          >
                            <p className="text-sm text-muted-foreground">No doctor assigned to this patient.</p>
                          </motion.div>
                        )}

                        <motion.div
                          initial={{ opacity: 0, y: 20 }}
                          animate={{ opacity: 1, y: 0 }}
                          transition={{ duration: 0.3, delay: 0.4 }}
                          className="flex justify-end"
                        >
                          <Button
                            onClick={() => dischargePatientMutation.mutate({
                              patientId: selectedPatientForPanel.id,
                              roomId: selectedRoomForPanel!.id
                            })}
                            disabled={dischargePatientMutation.isPending}
                            variant="destructive"
                            className="bg-red-600 hover:bg-red-700"
                          >
                            {dischargePatientMutation.isPending ? "Discharging..." : "Discharge Patient"}
                          </Button>
                        </motion.div>
                      </motion.div>
                    ) : (
                      <motion.div
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.3 }}
                        className="p-4 bg-muted rounded-lg"
                      >
                        <p className="text-sm text-muted-foreground">Patient data not available for this occupied room.</p>
                      </motion.div>
                    )
                  ) : (
                    <motion.div
                      initial={{ opacity: 0, y: 20 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ duration: 0.3 }}
                      className="p-4 bg-muted rounded-lg"
                    >
                      <p className="text-sm text-muted-foreground">Room Available</p>
                    </motion.div>
                  )}
                </div>
              </motion.div>
            </SheetContent>
          </Sheet>
        )}
      </AnimatePresence>
    </div>
  );
}
