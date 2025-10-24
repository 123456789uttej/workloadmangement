import { useEffect, useState } from "react";
import { useAuth } from "@/hooks/use-auth";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { Redirect } from "wouter";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import { motion } from "framer-motion";
import { User, CheckCircle, MessageSquare, LogOut } from "lucide-react";
import { io, Socket } from "socket.io-client";
import { Patient } from "@shared/schema";

export default function DoctorDashboard() {
  const { user, logoutMutation } = useAuth();
  const queryClient = useQueryClient();
  const [socket, setSocket] = useState<Socket | null>(null);
  const [doctorName, setDoctorName] = useState<string>("");

  const { data: patients, isLoading } = useQuery<Patient[]>({
    queryKey: ["/api/doctor/assigned-patients"],
    enabled: !!user && user.role === "DOCTOR",
  });

  useEffect(() => {
    async function fetchDoctorName() {
      if (user && user.role === "DOCTOR") {
        try {
          const response = await apiRequest("GET", "/api/doctors");
          const doctors = await response.json();
          const doctor = doctors.find((d: any) => d.id === user.doctorId);
          if (doctor) {
            setDoctorName(doctor.name);
          }
        } catch (error) {
          console.error("Failed to fetch doctor name", error);
        }
      }
    }
    fetchDoctorName();
  }, [user]);

  useEffect(() => {
    if (user && user.role === "DOCTOR") {
      const newSocket = io("http://localhost:5000");
      setSocket(newSocket);

      newSocket.emit("join-doctor-room", user.doctorId);

      newSocket.on("new-patient-assigned", (patient: Patient) => {
        queryClient.invalidateQueries({ queryKey: ["/api/doctor/assigned-patients"] });
        // Show notification
        if (Notification.permission === "granted") {
          new Notification("New Patient Assigned", {
            body: `Patient ${patient.name} has been assigned to you.`,
          });
        }
      });

      return () => {
        newSocket.disconnect();
      };
    }
  }, [user, queryClient]);

  const markSeenMutation = useMutation({
    mutationFn: async (patientId: string) => {
      await apiRequest("PUT", `/api/doctor/patient/${patientId}/mark-seen`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/doctor/assigned-patients"] });
    },
  });

  const updateNotesMutation = useMutation({
    mutationFn: async ({ patientId, notes }: { patientId: string; notes: string }) => {
      await apiRequest("PUT", `/api/doctor/patient/${patientId}/notes`, { notes });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/doctor/assigned-patients"] });
    },
  });

  if (!user) {
    return <Redirect to="/doctor-login" />;
  }

  if (user.role !== "DOCTOR") {
    return <Redirect to="/" />;
  }

  const handleMarkSeen = (patientId: string) => {
    markSeenMutation.mutate(patientId);
  };

  const handleUpdateNotes = (patientId: string, notes: string) => {
    updateNotesMutation.mutate({ patientId, notes });
  };

  return (
    <div className="min-h-screen bg-gray-50 p-6">
      <div className="max-w-6xl mx-auto">
        <div className="flex justify-between items-center mb-6">
          <div>
            <h1 className="text-3xl font-bold text-gray-900">Doctor Dashboard</h1>
          <p className="text-gray-600">Welcome, Dr. {doctorName || user.username}</p>
          </div>
          <Button onClick={() => logoutMutation.mutate()} variant="outline">
            <LogOut className="w-4 h-4 mr-2" />
            Logout
          </Button>
        </div>

        <div className="grid gap-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center">
                <User className="w-5 h-5 mr-2" />
                Assigned Patients ({patients?.length || 0})
              </CardTitle>
            </CardHeader>
            <CardContent>
              {isLoading ? (
                <div className="text-center py-8">Loading patients...</div>
              ) : patients && patients.length > 0 ? (
                <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                  {patients.map((patient) => (
                    <motion.div
                      key={patient.id}
                      initial={{ opacity: 0, y: 20 }}
                      animate={{ opacity: 1, y: 0 }}
                      className="border rounded-lg p-4 bg-white shadow-sm"
                    >
                      <div className="flex justify-between items-start mb-3">
                        <div>
                          <h3 className="font-semibold text-lg">{patient.name}</h3>
                          <p className="text-sm text-gray-600">Age: {patient.age}</p>
                        </div>
                        <Badge variant={patient.condition === "Critical" ? "destructive" : patient.condition === "Moderate" ? "secondary" : "default"}>
                          {patient.condition}
                        </Badge>
                      </div>

                      <div className="space-y-2 text-sm">
                        <p><strong>Disease:</strong> {patient.disease}</p>
                        {patient.mobile && <p><strong>Mobile:</strong> {patient.mobile}</p>}
                        {patient.roomNumber && <p><strong>Room:</strong> {patient.roomNumber}</p>}
                        {patient.createdAt && (
                          <p><strong>Admitted:</strong> {new Date(patient.createdAt).toLocaleDateString()}</p>
                        )}
                      </div>

                      <div className="mt-4 space-y-3">
                        <div className="flex items-center justify-between">
                          <span className="text-sm font-medium">Status:</span>
                          <Badge variant={patient.seen ? "default" : "outline"}>
                            {patient.seen ? "Seen" : "Not Seen"}
                          </Badge>
                        </div>

                        {!patient.seen && (
                          <Button
                            onClick={() => handleMarkSeen(patient.id)}
                            size="sm"
                            className="w-full"
                            disabled={markSeenMutation.isPending}
                          >
                            <CheckCircle className="w-4 h-4 mr-2" />
                            Mark as Seen
                          </Button>
                        )}

                        <div>
                          <label className="text-sm font-medium block mb-1">Notes:</label>
                          <Textarea
                            placeholder="Add notes..."
                            defaultValue={patient.notes || ""}
                            onBlur={(e) => handleUpdateNotes(patient.id, e.target.value)}
                            className="min-h-[60px]"
                          />
                        </div>
                      </div>
                    </motion.div>
                  ))}
                </div>
              ) : (
                <div className="text-center py-8 text-gray-500">
                  No assigned patients at the moment.
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
