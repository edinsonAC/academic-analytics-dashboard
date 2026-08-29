import {
  ResponsiveContainer,
  LineChart,
  Line,
  CartesianGrid,
  XAxis,
  YAxis,
  Tooltip,
} from "recharts";

interface AverageChartProps {
  data: any[];
}

export function AverageChart({
  data,
}: AverageChartProps) {
  return (
    <div className="bg-card border border-border rounded-[var(--radius)] p-5 shadow-sm">
      <h3 className="font-serif text-lg text-foreground mb-1">
        Promedio por estudiante
      </h3>

      <p className="text-xs text-muted-foreground mb-4 font-mono">
        Rendimiento académico de los estudiantes
      </p>

      <ResponsiveContainer width="100%" height={300}>
        <LineChart data={data}>
          <CartesianGrid
            strokeDasharray="3 3"
            stroke="#e2e6f0"
          />

          <XAxis
            dataKey="student_name"
            tick={{ fontSize: 11 }}
            tickLine={false}
            axisLine={false}
          />

          <YAxis
            domain={[0, 100]}
            tick={{ fontSize: 11 }}
            tickLine={false}
            axisLine={false}
          />

          <Tooltip />

          <Line
            type="monotone"
            dataKey="average"
            stroke="#2b3a8f"
            strokeWidth={2.5}
            dot={{
              fill: "#2b3a8f",
              r: 4,
            }}
            activeDot={{ r: 6 }}
          />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}