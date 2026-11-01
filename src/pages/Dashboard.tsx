import { useEffect, useState } from "react";
import { DashboardSkeleton } from "../components/utils/DashboardSkeleton";
import { getResults, getResultsDetails, getDashboardSummary, getGradeDistribution } from "../services/resultService";
import { getStudentAverages, getStudentRisk } from "../services/studentService";
import { getHardestExercises, getAllExercises } from "../services/exerciseService";
import { AverageChart } from "../components/AverageChart";
import { GradeDistribution } from "../components/dashboard/GradeDistribution";
import { ExercisesHardest } from "../components/dashboard/ExerciseHardest";
import { AtRiskStudents } from "../components/dashboard/AtRiskStudents";
import Header from "../components/Header";
import StudentsTab from "../components/dashboard/StudentsTab";

// ── Data ──────────────────────────────────────────────────────────────────────


const recommendations = [
  {
    tipo: 'advertencia',
    texto: 'El tema "Árboles Binarios" presenta un promedio de 48/100 — el más bajo del curso.',
    accion: 'Revisar material y programar sesión de refuerzo',
  },
  {
    tipo: 'alerta',
    texto: '8 estudiantes tienen más de 5 ejercicios pendientes esta semana.',
    accion: 'Enviar recordatorio personalizado',
  },
  {
    tipo: 'positivo',
    texto: 'El promedio general aumentó un 6% respecto a la semana anterior.',
    accion: 'Mantener estrategia actual',
  },
  {
    tipo: 'advertencia',
    texto: 'La tasa de intentos en ejercicios de grafos es 3× mayor al promedio.',
    accion: 'Simplificar enunciados y agregar hints',
  },
]

const navItems = ['Dashboard', 'Estudiantes', 'Ejercicios', 'Predicción', 'Reportes'] as const
type NavItem = typeof navItems[number]

// ── Sub-components ─────────────────────────────────────────────────────────────

function StatCard({ icon, value, label, sub }: { icon: string; value: string; label: string; sub?: string }) {
  return (
    <div className="bg-card rounded-[var(--radius)] border border-border p-5 flex flex-col gap-1 shadow-sm hover:shadow-md transition-shadow">
      <span className="text-2xl">{icon}</span>
      <span className="font-serif text-3xl text-foreground mt-1">{value}</span>
      <span className="text-sm font-medium text-muted-foreground">{label}</span>
      {sub && <span className="text-xs text-muted-foreground">{sub}</span>}
    </div>
  )
}

const recoIcons = { advertencia: '⚠️', alerta: '🔴', positivo: '✅' }
const recoBg = {
  advertencia: 'border-amber-200 bg-amber-50',
  alerta: 'border-red-200 bg-red-50',
  positivo: 'border-green-200 bg-green-50',
}

// ── Dashboard Tab ─────────────────────────────────────────────────────────────

function DashboardTab() {
  const [results, setResults] = useState([]);
  const [summary, setSummary] = useState([]);
  const [loading, setLoading] = useState(true);
  const [averages, setAverages] = useState([]);
  const [studentRisk, setStudentRisk] = useState([]);
  const [exercisesHardest, setExercisesHardest] = useState([]);
  const [gradeDistribution, setGradeDistribution] = useState([]);

  useEffect(() => {
    Promise.all([
      getDashboardSummary(),
      getStudentRisk(),
      getHardestExercises(),
      getResultsDetails(),
      getStudentAverages(),
      getGradeDistribution(),
    ])
      .then(([
        summaryData,
        studentRiskData,
        hardestExercisesData,
        resultsData,
        averagesData,
        gradeDistributionData,
      ]) => {
        setSummary(summaryData);
        setStudentRisk(studentRiskData);
        setExercisesHardest(hardestExercisesData);
        setResults(resultsData);
        setAverages(averagesData);
        setGradeDistribution(gradeDistributionData);
      })
      .catch((error) => {
        console.error(error);
      })
      .finally(() => {
        setLoading(false);
      });
  }, []);

  if (loading) {
    return <DashboardSkeleton />;
  }
  return (
    <div className="space-y-6">
      {/* Stat cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard icon="👨‍🎓" value={summary.students} label="Estudiantes" sub="Activos este ciclo" />
        <StatCard icon="⭐" value={summary.general_average} label="Promedio General" sub="" />
        <StatCard icon="⚠️" value={summary.at_risk} label="En Riesgo" sub="Requieren atención" />
        <StatCard icon="📝" value={summary.exercises} label="Ejercicios" sub="12 publicados esta semana" />
      </div>

      {/* Charts row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <AverageChart data={averages} />
        <GradeDistribution data={gradeDistribution} />
      </div>

      {/* Bottom row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Hardest exercises */}
        <ExercisesHardest data={exercisesHardest} />
        {/* At-risk students */}
        <AtRiskStudents data={studentRisk} />
      </div>

      {/* Recommendations */}
      <div className="bg-card border border-border rounded-[var(--radius)] p-5 shadow-sm">
        <h3 className="font-serif text-lg text-foreground mb-4">Recomendaciones del sistema</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {recommendations.map((r, i) => (
            <div key={i} className={`border rounded-lg p-4 ${recoBg[r.tipo as keyof typeof recoBg]}`}>
              <div className="flex gap-2 items-start mb-2">
                <span className="text-base">{recoIcons[r.tipo as keyof typeof recoIcons]}</span>
                <p className="text-sm text-foreground leading-snug">{r.texto}</p>
              </div>
              <button className="text-xs font-medium text-primary hover:underline transition-all">{r.accion} →</button>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}

// ── Exercises Tab ──────────────────────────────────────────────────────────────

function EjerciciosTab() {
  const [exercisesList, setExercisesList] = useState([]);

  const allEx = [
    { nombre: 'Árboles Binarios', tema: 'Estructuras de datos', promedio: 48, intentos: 142, publicado: '2026-07-28' },
    { nombre: 'Recursión Avanzada', tema: 'Algoritmos', promedio: 55, intentos: 128, publicado: '2026-07-21' },
    { nombre: 'Grafos BFS/DFS', tema: 'Grafos', promedio: 58, intentos: 115, publicado: '2026-07-14' },
    { nombre: 'Punteros y Memoria', tema: 'C/C++', promedio: 61, intentos: 98, publicado: '2026-07-07' },
    { nombre: 'Ordenamiento Merge', tema: 'Algoritmos', promedio: 64, intentos: 87, publicado: '2026-06-30' },
    { nombre: 'Listas Enlazadas', tema: 'Estructuras de datos', promedio: 71, intentos: 76, publicado: '2026-06-23' },
    { nombre: 'Pilas y Colas', tema: 'Estructuras de datos', promedio: 74, intentos: 65, publicado: '2026-06-16' },
    { nombre: 'Búsqueda Binaria', tema: 'Algoritmos', promedio: 80, intentos: 54, publicado: '2026-06-09' },
    { nombre: 'Funciones Básicas', tema: 'Fundamentos', promedio: 88, intentos: 42, publicado: '2026-06-02' },
    { nombre: 'Variables y Tipos', tema: 'Fundamentos', promedio: 92, intentos: 38, publicado: '2026-05-26' },
  ]

   useEffect(() => {

      getAllExercises().then()
   },[])

  return (
    <div className="bg-card border border-border rounded-[var(--radius)] shadow-sm overflow-hidden">
      <div className="p-5 border-b border-border">
        <h3 className="font-serif text-lg text-foreground">Banco de ejercicios</h3>
        <p className="text-xs text-muted-foreground font-mono mt-0.5">54 ejercicios publicados</p>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="bg-secondary text-secondary-foreground">
              <th className="text-left px-5 py-3 font-medium text-xs font-mono">Ejercicio</th>
              <th className="text-left px-5 py-3 font-medium text-xs font-mono hidden md:table-cell">Tema</th>
              <th className="text-right px-5 py-3 font-medium text-xs font-mono">Promedio</th>
              <th className="text-right px-5 py-3 font-medium text-xs font-mono hidden sm:table-cell">Intentos</th>
              <th className="text-right px-5 py-3 font-medium text-xs font-mono hidden lg:table-cell">Publicado</th>
            </tr>
          </thead>
          <tbody>
            {allEx.map((ex, i) => (
              <tr key={i} className="border-t border-border hover:bg-secondary/40 transition-colors cursor-pointer">
                <td className="px-5 py-3 font-medium">{ex.nombre}</td>
                <td className="px-5 py-3 text-muted-foreground hidden md:table-cell">{ex.tema}</td>
                <td className="px-5 py-3 text-right">
                  <span className={`font-mono text-sm px-2 py-0.5 rounded-full ${ex.promedio < 60 ? 'bg-red-50 text-danger' : ex.promedio < 70 ? 'bg-amber-50 text-amber-700' : 'bg-blue-50 text-primary'}`}>
                    {ex.promedio}
                  </span>
                </td>
                <td className="px-5 py-3 text-right font-mono text-sm text-muted-foreground hidden sm:table-cell">{ex.intentos}</td>
                <td className="px-5 py-3 text-right font-mono text-xs text-muted-foreground hidden lg:table-cell">{ex.publicado}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}

// ── Placeholder Tabs ───────────────────────────────────────────────────────────

function PlaceholderTab({ title, description }: { title: string; description: string }) {
  return (
    <div className="bg-card border border-border rounded-[var(--radius)] p-12 text-center shadow-sm">
      <p className="font-serif text-2xl text-muted-foreground mb-2">{title}</p>
      <p className="text-sm text-muted-foreground">{description}</p>
    </div>
  )
}

// ── App ────────────────────────────────────────────────────────────────────────

export default function App() {
  const [activeTab, setActiveTab] = useState<NavItem>('Dashboard')

  return (
    <div className="min-h-screen bg-background">
      {/* Top bar */}
      <Header>
      </Header>

      {/* Nav */}
      <nav className="bg-card border-b border-border shadow-sm sticky top-0 z-10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 overflow-x-auto">
          <div className="flex gap-0 min-w-max">
            {navItems.map(item => (
              <button
                key={item}
                onClick={() => setActiveTab(item)}
                className={`px-4 py-3.5 text-sm font-medium transition-all border-b-2 whitespace-nowrap ${activeTab === item
                  ? 'border-primary text-primary'
                  : 'border-transparent text-muted-foreground hover:text-foreground hover:border-border'
                  }`}
              >
                {item}
              </button>
            ))}
          </div>
        </div>
      </nav>

      {/* Content */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 py-6">
        {/* Course header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-6">
          <div>
            <h1 className="font-serif text-2xl text-foreground">Programación I</h1>
            <p className="text-sm text-muted-foreground font-mono mt-0.5">2026-II · Ciclo activo</p>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-xs bg-green-100 text-green-700 border border-green-200 px-3 py-1 rounded-full font-mono">● En curso</span>
            <button className="text-sm bg-primary text-primary-foreground px-4 py-1.5 rounded-lg hover:bg-primary/90 transition-colors font-medium">
              Exportar reporte
            </button>
          </div>
        </div>

        {activeTab === 'Dashboard' && <DashboardTab />}
        {activeTab === 'Estudiantes' && <StudentsTab />}
        {activeTab === 'Ejercicios' && <EjerciciosTab />}
        {activeTab === 'Predicción' && (
          <PlaceholderTab title="Módulo de predicción" description="Modelos ML para anticipar rendimiento académico. Próximamente disponible." />
        )}
        {activeTab === 'Reportes' && (
          <PlaceholderTab title="Generación de reportes" description="Exporta reportes PDF y CSV del curso. Próximamente disponible." />
        )}
      </main>
    </div>
  )
}