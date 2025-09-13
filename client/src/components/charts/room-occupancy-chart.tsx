import { PieChart, Pie, Cell, ResponsiveContainer, Legend, Tooltip } from "recharts";
import type { Room } from "@shared/schema";

interface RoomOccupancyChartProps {
  rooms: Room[];
}

const COLORS = {
  Occupied: "hsl(0 72% 51%)", // destructive
  Available: "hsl(122 39% 49%)", // success
  Maintenance: "hsl(32 95% 44%)", // warning
};

export default function RoomOccupancyChart({ rooms }: RoomOccupancyChartProps) {
  const statusCounts = rooms.reduce((acc, room) => {
    acc[room.status] = (acc[room.status] || 0) + 1;
    return acc;
  }, {} as Record<string, number>);

  const data = Object.entries(statusCounts).map(([status, count]) => ({
    name: status,
    value: count,
    percentage: Math.round((count / rooms.length) * 100),
  }));

  const CustomTooltip = ({ active, payload }: any) => {
    if (active && payload && payload.length) {
      const data = payload[0].payload;
      return (
        <div className="bg-card border border-border rounded-lg p-3 shadow-lg">
          <p className="font-medium">{data.name}</p>
          <p className="text-sm text-muted-foreground">
            {data.value} rooms ({data.percentage}%)
          </p>
        </div>
      );
    }
    return null;
  };

  if (rooms.length === 0) {
    return (
      <div className="flex items-center justify-center h-64 text-muted-foreground">
        No room data available
      </div>
    );
  }

  return (
    <div className="relative w-full h-64">
      <ResponsiveContainer width="100%" height="100%">
        <PieChart>
          <Pie
            data={data}
            cx="50%"
            cy="50%"
            innerRadius={40}
            outerRadius={80}
            paddingAngle={5}
            dataKey="value"
          >
            {data.map((entry, index) => (
              <Cell 
                key={`cell-${index}`} 
                fill={COLORS[entry.name as keyof typeof COLORS]} 
              />
            ))}
          </Pie>
          <Tooltip content={<CustomTooltip />} />
          <Legend 
            verticalAlign="bottom" 
            height={36}
            formatter={(value, entry) => {
              const dataItem = data.find(item => item.name === value);
              return (
                <span style={{ color: entry.color }}>
                  {value}: {dataItem?.value} ({dataItem?.percentage}%)
                </span>
              );
            }}
          />
        </PieChart>
      </ResponsiveContainer>
      
      {/* Summary in center */}
      <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
        <div className="text-center">
          <p className="text-2xl font-bold text-foreground">{rooms.length}</p>
          <p className="text-sm text-muted-foreground">Total Rooms</p>
        </div>
      </div>
    </div>
  );
}
