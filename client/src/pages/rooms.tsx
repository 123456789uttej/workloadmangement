import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { motion } from "framer-motion";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Label } from "@/components/ui/label";
import Sidebar from "@/components/layout/sidebar";
import Header from "@/components/layout/header";
import { Building, Bed, CheckCircle, Underline } from "lucide-react";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import type { Room, Patient } from "@shared/schema";

export default function Rooms() {
  const [floorFilter, setFloorFilter] = useState("all");
  const [typeFilter, setTypeFilter] = useState("all");
  const [selectedPatient, setSelectedPatient] = useState("");
  const [selectedRoom, setSelectedRoom] = useState("");
  const { toast } = useToast();

  const { data: rooms = [], isLoading: roomsLoading } = useQuery<Room[]>({
    queryKey: ["/api/rooms"],
  });

  const { data: patients = [] } = useQuery<Patient[]>({
    queryKey: ["/api/patients"],
  });

  const assignRoomMutation = useMutation({
    mutationFn: async ({ patientId, roomId }: { patientId: string; roomId: string }) => {
      const room = rooms.find(r => r.id === roomId);
      const patient = patients.find(p => p.id === patientId);
      
      if (!room || !patient) throw new Error("Room or patient not found");

      // Update room status
      await apiRequest("PUT", `/api/rooms/${roomId}`, {
        status: "Occupied",
        patientId: patientId
      });

      // Update patient room assignment
      await apiRequest("PUT", `/api/patients/${patientId}`, {
        roomNumber: room.number
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/rooms"] });
      queryClient.invalidateQueries({ queryKey: ["/api/patients"] });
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

  const totalRooms = rooms.length;
  const occupiedRooms = rooms.filter(room => room.status === "Occupied").length;
  const availableRooms = rooms.filter(room => room.status === "Available").length;
  const maintenanceRooms = rooms.filter(room => room.status === "Maintenance").length;

  const floors = Array.from(new Set(rooms.map(room => room.floor))).sort();
  const roomTypes = Array.from(new Set(rooms.map(room => room.type)));

  const filteredRooms = rooms.filter(room => {
    const matchesFloor = floorFilter === "all" || room.floor.toString() === floorFilter;
    const matchesType = typeFilter === "all" || room.type === typeFilter;
    return matchesFloor && matchesType;
  });

  const unassignedPatients = patients.filter(patient => 
    !patient.roomNumber && patient.status === "Active"
  );

  const availableRoomsForAssignment = rooms.filter(room => room.status === "Available");

  const getRoomStatusColor = (status: string) => {
    switch (status) {
      case "Available":
        return "bg-success hover:bg-success/90";
      case "Occupied":
        return "bg-destructive hover:bg-destructive/90";
      case "Maintenance":
        return "bg-warning hover:bg-warning/90";
      default:
        return "bg-muted hover:bg-muted/90";
    }
  };

  const getPatientInRoom = (roomNumber: string) => {
    return patients.find(patient => patient.roomNumber === roomNumber);
  };

  const handleRoomClick = (room: Room) => {
    const patient = getPatientInRoom(room.number);
    if (patient) {
      toast({
        title: `Room ${room.number}`,
        description: `Occupied by ${patient.name} (${patient.condition})`,
      });
    } else {
      toast({
        title: `Room ${room.number}`,
        description: `${room.status} - ${room.type}`,
      });
    }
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
                <div className="flex items-center justify-between mb-6">
                  <h3 className="text-lg font-semibold text-foreground">Room Status Grid</h3>
                  <div className="flex space-x-2">
                    <Select value={floorFilter} onValueChange={setFloorFilter}>
                      <SelectTrigger className="w-32" data-testid="select-floor-filter">
                        <SelectValue placeholder="All Floors" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="all">All Floors</SelectItem>
                        {floors.map(floor => (
                          <SelectItem key={floor} value={floor.toString()}>
                            Floor {floor}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <Select value={typeFilter} onValueChange={setTypeFilter}>
                      <SelectTrigger className="w-32" data-testid="select-type-filter">
                        <SelectValue placeholder="All Types" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="all">All Types</SelectItem>
                        {roomTypes.map(type => (
                          <SelectItem key={type} value={type}>
                            {type}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                <div className="grid grid-cols-10 gap-2">
                  {roomsLoading ? (
                    <div className="col-span-10 text-center py-8 text-muted-foreground">
                      Loading rooms...
                    </div>
                  ) : (
                    filteredRooms.map((room) => (
                      <motion.div
                        key={room.id}
                        whileHover={{ scale: 1.1 }}
                        whileTap={{ scale: 0.95 }}
                        className="relative group"
                        data-testid={`room-${room.number}`}
                      >
                        <Button
                          className={`w-12 h-12 rounded-lg flex items-center justify-center cursor-pointer transition-all ${getRoomStatusColor(room.status)}`}
                          onClick={() => handleRoomClick(room)}
                          variant="ghost"
                        >
                          <span className="text-white text-xs font-medium">{room.number}</span>
                        </Button>
                        <div className="absolute bottom-14 left-1/2 transform -translate-x-1/2 bg-card border border-border rounded-lg p-2 text-xs opacity-0 group-hover:opacity-100 transition-opacity z-10 whitespace-nowrap shadow-lg">
                          <p className="font-medium">Room {room.number} - {room.status}</p>
                          <p className="text-muted-foreground">{room.type}</p>
                          {room.status === "Occupied" && (
                            <p className="text-muted-foreground">
                              Patient: {getPatientInRoom(room.number)?.name || "Unknown"}
                            </p>
                          )}
                        </div>
                      </motion.div>
                    ))
                  )}
                </div>
              </CardContent>
            </Card>

            {/* Room Assignment */}
            <Card className="border-border">
              <CardContent className="p-6">
                <h3 className="text-lg font-semibold text-foreground mb-4">Room Assignment</h3>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div>
                    <Label htmlFor="patient-select" className="text-sm font-medium text-foreground mb-2 block">
                      Select Patient
                    </Label>
                    <Select value={selectedPatient} onValueChange={setSelectedPatient}>
                      <SelectTrigger id="patient-select" data-testid="select-patient-assignment">
                        <SelectValue placeholder="Choose patient..." />
                      </SelectTrigger>
                      <SelectContent>
                        {unassignedPatients.length === 0 ? (
                          <SelectItem value="none" disabled>No unassigned patients</SelectItem>
                        ) : (
                          unassignedPatients.map(patient => (
                            <SelectItem key={patient.id} value={patient.id}>
                              {patient.name} - {patient.condition}
                            </SelectItem>
                          ))
                        )}
                      </SelectContent>
                    </Select>
                  </div>
                  <div>
                    <Label htmlFor="room-select" className="text-sm font-medium text-foreground mb-2 block">
                      Available Room
                    </Label>
                    <Select value={selectedRoom} onValueChange={setSelectedRoom}>
                      <SelectTrigger id="room-select" data-testid="select-room-assignment">
                        <SelectValue placeholder="Choose room..." />
                      </SelectTrigger>
                      <SelectContent>
                        {availableRoomsForAssignment.length === 0 ? (
                          <SelectItem value="none" disabled>No available rooms</SelectItem>
                        ) : (
                          availableRoomsForAssignment.map(room => (
                            <SelectItem key={room.id} value={room.id}>
                              Room {room.number} - {room.type}
                            </SelectItem>
                          ))
                        )}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="flex items-end">
                    <Button
                      onClick={handleAssignRoom}
                      disabled={!selectedPatient || !selectedRoom || assignRoomMutation.isPending}
                      className="w-full"
                      data-testid="button-assign-room"
                    >
                      {assignRoomMutation.isPending ? "Assigning..." : "Assign Room"}
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>
          </motion.div>
        </main>
      </div>
    </div>
  );
}
