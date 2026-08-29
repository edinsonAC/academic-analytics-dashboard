import { useEffect, useState } from "react";

// ── Students Tab ───────────────────────────────────────────────────────────────
const allStudents = [
  { nombre: 'Sofía Alvarado', promedio: 91, ejercicios: 52, estado: 'excelente' as const },
  { nombre: 'Diego Ramos', promedio: 85, ejercicios: 50, estado: 'bien' as const },
  { nombre: 'Valeria Soto', promedio: 79, ejercicios: 48, estado: 'bien' as const },
  { nombre: 'Mateo Vargas', promedio: 73, ejercicios: 45, estado: 'regular' as const },
  { nombre: 'Camila Reyes', promedio: 68, ejercicios: 43, estado: 'regular' as const },
  { nombre: 'Juan Quispe', promedio: 34, ejercicios: 22, estado: 'riesgo' as const },
  { nombre: 'Ana Flores', promedio: 51, ejercicios: 31, estado: 'riesgo' as const },
  { nombre: 'Pedro Mamani', promedio: 38, ejercicios: 24, estado: 'riesgo' as const },
  { nombre: 'Lucía Torres', promedio: 49, ejercicios: 33, estado: 'riesgo' as const },
  { nombre: 'Carlos Huanca', promedio: 41, ejercicios: 27, estado: 'riesgo' as const },
]

const estadoColors = {
  excelente: 'text-green-600 bg-green-50 border-green-200',
  bien: 'text-blue-600 bg-blue-50 border-blue-200',
  regular: 'text-amber-600 bg-amber-50 border-amber-200',
  riesgo: 'text-red-600 bg-red-50 border-red-200',
}

export default function StudentsTab() {
  const [search, setSearch] = useState('')
  const filtered = allStudents.filter(s => s.nombre.toLowerCase().includes(search.toLowerCase()))

  return (
    <div className="bg-card border border-border rounded-[var(--radius)] shadow-sm overflow-hidden">
      <div className="p-5 border-b border-border flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h3 className="font-serif text-lg text-foreground">Lista de estudiantes</h3>
          <p className="text-xs text-muted-foreground font-mono mt-0.5">Programación I — 2026-II</p>
        </div>
        <input
          type="text"
          placeholder="Buscar estudiante..."
          value={search}
          onChange={e => setSearch(e.target.value)}
          className="border border-border rounded-lg px-3 py-2 text-sm bg-background focus:outline-none focus:ring-2 focus:ring-ring w-full sm:w-56"
        />
      </div>
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="bg-secondary text-secondary-foreground">
              <th className="text-left px-5 py-3 font-medium text-xs font-mono">Estudiante</th>
              <th className="text-right px-5 py-3 font-medium text-xs font-mono">Promedio</th>
              <th className="text-right px-5 py-3 font-medium text-xs font-mono">Ejercicios</th>
              <th className="text-center px-5 py-3 font-medium text-xs font-mono">Estado</th>
            </tr>
          </thead>
          <tbody>
            {filtered.map((s, i) => (
              <tr key={i} className="border-t border-border hover:bg-secondary/40 transition-colors cursor-pointer">
                <td className="px-5 py-3 font-medium">{s.nombre}</td>
                <td className="px-5 py-3 text-right font-mono text-sm">{s.promedio}</td>
                <td className="px-5 py-3 text-right font-mono text-sm">{s.ejercicios}/{54}</td>
                <td className="px-5 py-3 text-center">
                  <span className={`text-xs px-2 py-0.5 rounded-full border ${estadoColors[s.estado]}`}>
                    {s.estado}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}
