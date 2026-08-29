interface AtRiskStudentsProps {
    data: any[];
}

const riskColors = {
  alto: { dot: 'bg-danger', badge: 'bg-red-50 text-danger border-red-200' },
  medio: { dot: 'bg-warning', badge: 'bg-amber-50 text-amber-700 border-amber-200' },
}

export function AtRiskStudents({
    data,
}: AtRiskStudentsProps) {
    return (<div className="bg-card border border-border rounded-[var(--radius)] p-5 shadow-sm">
        <h3 className="font-serif text-lg text-foreground mb-1">Estudiantes en riesgo</h3>
        <p className="text-xs text-muted-foreground mb-4 font-mono">Requieren intervención inmediata</p>
        <div className="space-y-2">
            {data.map((s, i) => (
                <div key={i} className="flex items-center gap-3 py-1.5 border-b border-border last:border-0">
                    <span className={`w-2.5 h-2.5 rounded-full shrink-0 ${riskColors[s.nivel].dot}`} />
                    <span className="flex-1 text-sm font-medium">{s.nombre}</span>
                    <span className={`text-xs px-2 py-0.5 rounded-full border font-mono ${riskColors[s.nivel].badge}`}>{s.promedio}/100</span>
                    <span className="text-xs text-muted-foreground font-mono">{s.pendientes}p</span>
                </div>
            ))}
        </div>
    </div>
    )
}

