import {
    ResponsiveContainer,
    BarChart,
    Bar,
    CartesianGrid,
    XAxis,
    YAxis,
    Tooltip,
    Cell
} from "recharts";

interface GradeDistributionProps {
    data: {
        rango: string;
        cantidad: number;
    }[];
}

export function GradeDistribution({
    data,
}: GradeDistributionProps) {
    return (<div className="bg-card border border-border rounded-[var(--radius)] p-5 shadow-sm">
        <h3 className="font-serif text-lg text-foreground mb-1">Distribución de notas</h3>
        <p className="text-xs text-muted-foreground mb-4 font-mono">Cantidad de estudiantes por rango</p>
        <ResponsiveContainer width="100%" height={200}>
            <BarChart data={data} barSize={18}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e6f0" vertical={false} />
                <XAxis dataKey="rango" tick={{ fontSize: 9, fontFamily: 'JetBrains Mono' }} tickLine={false} axisLine={false} />
                <YAxis tick={{ fontSize: 11, fontFamily: 'JetBrains Mono' }} tickLine={false} axisLine={false} />
                <Tooltip content={<CustomTooltip />} />
                <Bar dataKey="cantidad" radius={[4, 4, 0, 0]}>
                    {data.map((entry, i) => (
                        <Cell key={i} fill={entry.rango.startsWith('0') || entry.rango.startsWith('1') || entry.rango.startsWith('2') || entry.rango.startsWith('3') || entry.rango.startsWith('4') ? '#ef4444' : entry.rango.startsWith('5') || entry.rango.startsWith('6') ? '#f59e0b' : '#2b3a8f'} />
                    ))}
                </Bar>
            </BarChart>
        </ResponsiveContainer>
    </div>
    )
}

function CustomTooltip({ active, payload, label }: any) {
    if (!active || !payload?.length) return null
    return (
        <div className="bg-card border border-border rounded-lg px-3 py-2 shadow-lg text-sm">
            <p className="font-medium text-foreground">{label}</p>
            <p className="text-primary font-mono">{payload[0].value}{payload[0].name === 'promedio' ? '/100' : ''}</p>
        </div>
    )
}