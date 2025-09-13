import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from "recharts";
import type { Doctor, Patient } from "@shared/schema";

interface DoctorWorkloadChartProps {
  doctors: Doctor[];
  patients: Patient[];
}

export default function DoctorWorkloadChart({ doctors, patients }: DoctorWorkloadChartProps) {
  const getPatientCount = (doctorId: string) => {
    return patients.filter(patient => patient.assignedDoctorId === doctorId).length;
  };

  const getWorkloadColor = (count: number) => {
    if (count <= 5) return "hsl(122 39% 49%)"; // success
    if (count <= 10) return "hsl(210 83% 53%)"; // primary
    return "hsl(32 95% 44%)"; // warning
  };

  const data = doctors.map(doctor => {
    const patientCount = getPatientCount(doctor.id);
    return {
      name: doctor.name.replace("Dr. ", ""),
      patients: patientCount,
      fill: getWorkloadColor(patientCount),
    };
  }).sort((a, b) => b.patients - a.patients);

  const CustomTooltip = ({ active, payload, label }: any) => {
    if (active && payload && payload.length) {
      const data = payload[0].payload;
      return (
        <div className="bg-card border border-border rounded-lg p-3 shadow-lg">
          <p className="font-medium">Dr. {label}</p>
          <p className="text-sm text-muted-foreground">
            {data.patients} patients assigned
          </p>
        </div>
      );
    }
    return null;
  };

  if (doctors.length === 0) {
    return (
      <div className="flex items-center justify-center h-64 text-muted-foreground">
        No doctor data available
      </div>
    );
  }

  return (
    <div className="w-full h-64">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart
          data={data}
          margin={{
            top: 20,
            right: 30,
            left: 20,
            bottom: 60,
          }}
        >
          <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
          <XAxis 
            dataKey="name" 
            stroke="hsl(var(--muted-foreground))"
            fontSize={12}
            angle={-45}
            textAnchor="end"
            height={80}
          />
          <YAxis 
            stroke="hsl(var(--muted-foreground))"
            fontSize={12}
          />
          <Tooltip content={<CustomTooltip />} />
          <Bar 
            dataKey="patients" 
            radius={[4, 4, 0, 0]}
          />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
