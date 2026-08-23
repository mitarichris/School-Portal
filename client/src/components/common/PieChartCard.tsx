import { PieChart, Pie, Cell, Tooltip, Legend, ResponsiveContainer } from 'recharts';

export interface ChartSlice {
  name: string;
  value: number;
  color: string;
}

interface PieChartCardProps {
  title: string;
  data: ChartSlice[];
  loading?: boolean;
}

const EMPTY_MSG = 'No data available yet';

export default function PieChartCard({ title, data, loading }: PieChartCardProps) {
  const filtered = data.filter((d) => d.value > 0);
  const total = filtered.reduce((sum, d) => sum + d.value, 0);

  return (
    <div className="bg-white rounded-xl shadow-sm flex flex-col">
      <div className="p-5 border-b border-slate-200">
        <h2 className="text-lg font-semibold text-slate-900">{title}</h2>
      </div>
      <div className="p-5 h-72">
        {loading ? (
          <div className="h-full animate-pulse bg-slate-100 rounded-lg" />
        ) : total === 0 ? (
          <div className="h-full flex items-center justify-center">
            <p className="text-sm text-slate-400">{EMPTY_MSG}</p>
          </div>
        ) : (
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie
                data={filtered}
                dataKey="value"
                nameKey="name"
                cx="50%"
                cy="50%"
                innerRadius={55}
                outerRadius={85}
                paddingAngle={2}
                strokeWidth={2}
              >
                {filtered.map((slice) => (
                  <Cell key={slice.name} fill={slice.color} />
                ))}
              </Pie>
              <Tooltip />
              <Legend verticalAlign="bottom" height={24} iconType="circle" />
            </PieChart>
          </ResponsiveContainer>
        )}
      </div>
    </div>
  );
}
