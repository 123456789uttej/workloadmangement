import { useQuery } from "@tanstack/react-query";
import { motion } from "framer-motion";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import Sidebar from "@/components/layout/sidebar";
import Header from "@/components/layout/header";
import PatientConditionChart from "@/components/charts/patient-condition-chart";
import DoctorWorkloadChart from "@/components/charts/doctor-workload-chart";
import RoomOccupancyChart from "@/components/charts/room-occupancy-chart";
import { Download } from "lucide-react";
import type { Patient, Doctor, Room } from "@shared/schema";

export default function Reports() {
  const { data: patients = [] } = useQuery<Patient[]>({
    queryKey: ["/api/patients"],
  });

  const { data: doctors = [] } = useQuery<Doctor[]>({
    queryKey: ["/api/doctors"],
  });

  const { data: rooms = [] } = useQuery<Room[]>({
    queryKey: ["/api/rooms"],
  });

  const handleExportReport = () => {
    // Generate CSV data
    const reportData = {
      timestamp: new Date().toISOString(),
      totalPatients: patients.length,
      totalDoctors: doctors.length,
      totalRooms: rooms.length,
      patientsByCondition: {
        critical: patients.filter(p => p.condition === "Critical").length,
        moderate: patients.filter(p => p.condition === "Moderate").length,
        stable: patients.filter(p => p.condition === "Stable").length,
      },
      roomOccupancy: {
        occupied: rooms.filter(r => r.status === "Occupied").length,
        available: rooms.filter(r => r.status === "Available").length,
        maintenance: rooms.filter(r => r.status === "Maintenance").length,
      }
    };

    const csvContent = `Hospital Report - ${new Date().toLocaleDateString()}\n\n` +
      `Total Patients,${reportData.totalPatients}\n` +
      `Total Doctors,${reportData.totalDoctors}\n` +
      `Total Rooms,${reportData.totalRooms}\n\n` +
      `Patient Conditions:\n` +
      `Critical,${reportData.patientsByCondition.critical}\n` +
      `Moderate,${reportData.patientsByCondition.moderate}\n` +
      `Stable,${reportData.patientsByCondition.stable}\n\n` +
      `Room Status:\n` +
      `Occupied,${reportData.roomOccupancy.occupied}\n` +
      `Available,${reportData.roomOccupancy.available}\n` +
      `Maintenance,${reportData.roomOccupancy.maintenance}\n`;

    const blob = new Blob([csvContent], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `hospital-report-${new Date().toISOString().split('T')[0]}.csv`;
    a.click();
    window.URL.revokeObjectURL(url);
  };

  // Calculate KPIs
  const averageStay = 4.2; // Mock data - would be calculated from actual patient data
  const bedTurnover = 2.8; // Mock data
  const patientSatisfaction = 4.6; // Mock data
  const staffUtilization = 78; // Mock data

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
              <h2 className="text-2xl font-bold text-foreground">Reports & Analytics</h2>
              <div className="flex space-x-2">
                <Button 
                  onClick={handleExportReport}
                  variant="secondary"
                  data-testid="button-export-report"
                >
                  <Download className="w-4 h-4 mr-2" />
                  Export Report
                </Button>
                <Select defaultValue="7days">
                  <SelectTrigger className="w-32" data-testid="select-time-period">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="7days">Last 7 days</SelectItem>
                    <SelectItem value="30days">Last 30 days</SelectItem>
                    <SelectItem value="90days">Last 90 days</SelectItem>
                    <SelectItem value="year">This year</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            {/* Charts Grid */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Patient Condition Distribution */}
              <Card className="border-border">
                <CardContent className="p-6">
                  <h3 className="text-lg font-semibold text-foreground mb-4">Patient Condition Distribution</h3>
                  <PatientConditionChart patients={patients} />
                </CardContent>
              </Card>

              {/* Doctor Workload Distribution */}
              <Card className="border-border">
                <CardContent className="p-6">
                  <h3 className="text-lg font-semibold text-foreground mb-4">Doctor Workload Distribution</h3>
                  <DoctorWorkloadChart doctors={doctors} patients={patients} />
                </CardContent>
              </Card>

              {/* Room Occupancy Status */}
              <Card className="border-border">
                <CardContent className="p-6">
                  <h3 className="text-lg font-semibold text-foreground mb-4">Room Occupancy Status</h3>
                  <RoomOccupancyChart rooms={rooms} />
                </CardContent>
              </Card>

              {/* Key Performance Indicators */}
              <Card className="border-border">
                <CardContent className="p-6">
                  <h3 className="text-lg font-semibold text-foreground mb-4">Key Performance Indicators</h3>
                  <div className="space-y-6">
                    <div>
                      <div className="flex items-center justify-between mb-2">
                        <span className="text-sm text-muted-foreground">Average Length of Stay</span>
                        <span className="text-lg font-semibold text-foreground" data-testid="text-avg-stay">
                          {averageStay} days
                        </span>
                      </div>
                      <div className="w-full bg-muted rounded-full h-2">
                        <div className="bg-primary h-2 rounded-full" style={{ width: "70%" }}></div>
                      </div>
                    </div>

                    <div>
                      <div className="flex items-center justify-between mb-2">
                        <span className="text-sm text-muted-foreground">Bed Turnover Rate</span>
                        <span className="text-lg font-semibold text-foreground" data-testid="text-bed-turnover">
                          {bedTurnover}x/month
                        </span>
                      </div>
                      <div className="w-full bg-muted rounded-full h-2">
                        <div className="bg-secondary h-2 rounded-full" style={{ width: "65%" }}></div>
                      </div>
                    </div>

                    <div>
                      <div className="flex items-center justify-between mb-2">
                        <span className="text-sm text-muted-foreground">Patient Satisfaction</span>
                        <span className="text-lg font-semibold text-foreground" data-testid="text-patient-satisfaction">
                          {patientSatisfaction}/5.0
                        </span>
                      </div>
                      <div className="w-full bg-muted rounded-full h-2">
                        <div className="bg-success h-2 rounded-full" style={{ width: "92%" }}></div>
                      </div>
                    </div>

                    <div>
                      <div className="flex items-center justify-between mb-2">
                        <span className="text-sm text-muted-foreground">Staff Utilization</span>
                        <span className="text-lg font-semibold text-foreground" data-testid="text-staff-utilization">
                          {staffUtilization}%
                        </span>
                      </div>
                      <div className="w-full bg-muted rounded-full h-2">
                        <div className="bg-warning h-2 rounded-full" style={{ width: `${staffUtilization}%` }}></div>
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>
          </motion.div>
        </main>
      </div>
    </div>
  );
}
