import { useEffect, useState } from "react";
import { getAllStudent } from "../../services/studentService";

// ── Students Tab ───────────────────────────────────────────────────────────────

const estadoColors = {
  excelente: 'text-green-600 bg-green-50 border-green-200',
  bien: 'text-blue-600 bg-blue-50 border-blue-200',
  regular: 'text-amber-600 bg-amber-50 border-amber-200',
  riesgo: 'text-red-600 bg-red-50 border-red-200',
}

export default function StudentsTab() {
  const [search, setSearch] = useState('')
  const [students, setStudents] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    getAllStudent().then(setStudents).finally(() => setLoading(false));
  }, [])
  const filtered = students.filter(s => s.nombre.toLowerCase().includes(search.toLowerCase()))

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
            {
              loading ? (
                <tr>
                  <td colSpan={4} className="py-16">
                    <div className="flex flex-col items-center justify-center gap-3">
                      <div className="w-7 h-7 border-2 border-primary border-t-transparent rounded-full animate-spin" />

                      <span className="text-sm text-muted-foreground">
                        Cargando estudiantes...
                      </span>
                    </div>
                  </td>
                </tr>
              ) :
                (filtered.map((s, i) => (
                  <tr key={i} className="border-t border-border hover:bg-secondary/40 transition-colors cursor-pointer">
                    <td className="px-5 py-3 font-medium">{s.nombre}</td>
                    <td className="px-5 py-3 text-right font-mono text-sm">{s.promedio}</td>
                    <td className="px-5 py-3 text-right font-mono text-sm">{s.ejercicios}/{54}</td>
                    <td className="px-5 py-3 text-center">
                      <span className={`text-xs px-2 py-0.5 rounded-full border ${estadoColors[s.estado?.toLowerCase()]}`}>
                        {s.estado}
                      </span>
                    </td>
                  </tr>
                )))}
          </tbody>
        </table>
      </div>
    </div>
  )
}
