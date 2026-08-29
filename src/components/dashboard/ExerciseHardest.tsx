interface ExercisesHardestProps {
    data: any[];
}

export function ExercisesHardest({
    data,
}: ExercisesHardestProps) {
    return (<div className="bg-card border border-border rounded-[var(--radius)] p-5 shadow-sm">
          <h3 className="font-serif text-lg text-foreground mb-1">Ejercicios más difíciles</h3>
          <p className="text-xs text-muted-foreground mb-4 font-mono">Por promedio de calificación</p>
          <div className="space-y-3">
            {data.map((ex, i) => (
              <div key={i} className="flex items-center gap-3">
                <span className="font-mono text-xs text-muted-foreground w-4">{i + 1}</span>
                <div className="flex-1 min-w-0">
                  <div className="flex justify-between items-center mb-1">
                    <span className="text-sm font-medium truncate">{ex.nombre}</span>
                    <span className="font-mono text-xs text-muted-foreground ml-2 shrink-0">{ex.promedio}/100</span>
                  </div>
                  <div className="h-1.5 bg-muted rounded-full overflow-hidden">
                    <div
                      className="h-full rounded-full transition-all"
                      style={{ width: `${ex.promedio}%`, backgroundColor: ex.promedio < 55 ? '#ef4444' : ex.promedio < 65 ? '#f59e0b' : '#2b3a8f' }}
                    />
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
    )
}
