import { useQuery } from "@tanstack/react-query";
import { motion } from "framer-motion";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import Sidebar from "@/components/layout/sidebar";
import Header from "@/components/layout/header";
import { Link } from "wouter";
import { 
  Users, 
  UserCheck, 
  Bed, 
  Heart, 
  TrendingUp, 
  Plus,
  UserPlus,
  BarChart3,
  Activity
} from "lucide-react";
import type { Patient, Doctor, Room } from "@shared/schema";

export default function Dashboard() {
  const { data: patients = [], isLoading: patientsLoading } = useQuery<Patient[]>({
    queryKey: ["/api/patients"],
  });

  const { data: doctors = [], isLoading: doctorsLoading } = useQuery<Doctor[]>({
    queryKey: ["/api/doctors"],
  });

  const { data: rooms = [], isLoading: roomsLoading } = useQuery<Room[]>({
    queryKey: ["/api/rooms"],
  });

  const totalPatients = patients.filter(patient => patient.status === "Active").length;
  const totalDoctors = doctors.length;
  const emptyRooms = rooms.filter(room => room.status === "Available").length;
  const criticalPatients = patients.filter(patient => patient.condition === "Critical" && patient.status === "Active").length;

  const recentActivities = patients
    .filter(patient => patient.status === "Active")
    .slice(0, 3)
    .map(patient => ({
      patientName: patient.name,
      action: `was admitted to Room ${patient.roomNumber}`,
      time: "2 minutes ago",
      type: "admission"
    }));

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
            {/* Summary Cards */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-6">
              <motion.div
                whileHover={{ scale: 1.02 }}
                transition={{ type: "spring", stiffness: 300 }}
              >
                <Card className="border-border hover:shadow-lg transition-shadow" data-testid="card-total-patients">
                  <CardContent className="p-6">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-muted-foreground text-sm font-medium">Total Patients</p>
                        <p className="text-3xl font-bold text-foreground mt-2" data-testid="text-total-patients">
                          {patientsLoading ? "..." : totalPatients}
                        </p>
                        <p className="text-success text-sm mt-1">
                          <TrendingUp className="inline w-4 h-4 mr-1" />
                          Active cases
                        </p>
                      </div>
                      <div className="w-12 h-12 bg-blue-100 dark:bg-blue-900 rounded-lg flex items-center justify-center">
                        <Users className="text-blue-600 dark:text-blue-400 text-xl" />
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </motion.div>

              <motion.div
                whileHover={{ scale: 1.02 }}
                transition={{ type: "spring", stiffness: 300 }}
              >
                <Card className="border-border hover:shadow-lg transition-shadow" data-testid="card-total-doctors">
                  <CardContent className="p-6">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-muted-foreground text-sm font-medium">Total Doctors</p>
                        <p className="text-3xl font-bold text-foreground mt-2" data-testid="text-total-doctors">
                          {doctorsLoading ? "..." : totalDoctors}
                        </p>
                        <p className="text-success text-sm mt-1">
                          <TrendingUp className="inline w-4 h-4 mr-1" />
                          Available staff
                        </p>
                      </div>
                      <div className="w-12 h-12 bg-green-100 dark:bg-green-900 rounded-lg flex items-center justify-center">
                        <UserCheck className="text-green-600 dark:text-green-400 text-xl" />
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </motion.div>

              <motion.div
                whileHover={{ scale: 1.02 }}
                transition={{ type: "spring", stiffness: 300 }}
              >
                <Card className="border-border hover:shadow-lg transition-shadow" data-testid="card-empty-rooms">
                  <CardContent className="p-6">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-muted-foreground text-sm font-medium">Empty Rooms</p>
                        <p className="text-3xl font-bold text-foreground mt-2" data-testid="text-empty-rooms">
                          {roomsLoading ? "..." : emptyRooms}
                        </p>
                        <p className="text-muted-foreground text-sm mt-1">
                          Out of {rooms.length} total rooms
                        </p>
                      </div>
                      <div className="w-12 h-12 bg-purple-100 dark:bg-purple-900 rounded-lg flex items-center justify-center">
                        <Bed className="text-purple-600 dark:text-purple-400 text-xl" />
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </motion.div>

              <motion.div
                whileHover={{ scale: 1.02 }}
                transition={{ type: "spring", stiffness: 300 }}
              >
                <Card className="border-border hover:shadow-lg transition-shadow" data-testid="card-critical-patients">
                  <CardContent className="p-6">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-muted-foreground text-sm font-medium">Critical Patients</p>
                        <p className="text-3xl font-bold text-destructive mt-2" data-testid="text-critical-patients">
                          {patientsLoading ? "..." : criticalPatients}
                        </p>
                        <p className="text-destructive text-sm mt-1">
                          <Activity className="inline w-4 h-4 mr-1" />
                          Requires attention
                        </p>
                      </div>
                      <div className="w-12 h-12 bg-red-100 dark:bg-red-900 rounded-lg flex items-center justify-center">
                        <Heart className="text-red-600 dark:text-red-400 text-xl" />
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </motion.div>
            </div>

            {/* Recent Activity & Quick Actions */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              <div className="lg:col-span-2">
                <Card className="border-border">
                  <CardContent className="p-6">
                    <div className="flex items-center justify-between mb-4">
                      <h3 className="text-lg font-semibold text-foreground">Recent Patient Activities</h3>
                      <Link href="/patients">
                        <Button variant="ghost" size="sm" data-testid="link-view-all-activities">
                          View All
                        </Button>
                      </Link>
                    </div>
                    <div className="space-y-4">
                      {recentActivities.map((activity, index) => (
                        <motion.div
                          key={index}
                          initial={{ opacity: 0, x: -20 }}
                          animate={{ opacity: 1, x: 0 }}
                          transition={{ delay: index * 0.1 }}
                          className="flex items-start space-x-4 p-3 rounded-lg hover:bg-accent transition-colors"
                          data-testid={`activity-${index}`}
                        >
                          <div className="w-2 h-2 bg-success rounded-full mt-2"></div>
                          <div className="flex-1">
                            <p className="text-sm text-foreground">
                              <span className="font-medium">{activity.patientName}</span>
                              {" " + activity.action}
                            </p>
                            <p className="text-xs text-muted-foreground">{activity.time}</p>
                          </div>
                        </motion.div>
                      ))}
                      {recentActivities.length === 0 && (
                        <p className="text-muted-foreground text-center py-4">No recent activities</p>
                      )}
                    </div>
                  </CardContent>
                </Card>
              </div>

              <div>
                <Card className="border-border">
                  <CardContent className="p-6">
                    <h3 className="text-lg font-semibold text-foreground mb-4">Quick Actions</h3>
                    <div className="space-y-3">
                      <Link href="/patients">
                        <Button 
                          className="w-full justify-center" 
                          size="lg"
                          data-testid="button-add-patient"
                        >
                          <Plus className="w-4 h-4 mr-2" />
                          Add New Patient
                        </Button>
                      </Link>
                      <Link href="/doctors">
                        <Button 
                          variant="secondary" 
                          className="w-full justify-center" 
                          size="lg"
                          data-testid="button-add-doctor"
                        >
                          <UserPlus className="w-4 h-4 mr-2" />
                          Add New Doctor
                        </Button>
                      </Link>
                      <Link href="/reports">
                        <Button 
                          variant="outline" 
                          className="w-full justify-center" 
                          size="lg"
                          data-testid="button-view-reports"
                        >
                          <BarChart3 className="w-4 h-4 mr-2" />
                          View Reports
                        </Button>
                      </Link>
                    </div>
                  </CardContent>
                </Card>
              </div>
            </div>
          </motion.div>
        </main>
      </div>
    </div>
  );
}
