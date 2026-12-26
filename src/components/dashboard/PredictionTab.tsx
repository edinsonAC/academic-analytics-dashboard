import { useEffect, useState } from "react";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  ComposedChart,
  Line,
  CartesianGrid,
  XAxis,
  YAxis,
  Tooltip,
  Legend,
  ReferenceLine,
} from "recharts";
import {
  getCoursesList,
  getMiningDataAvailability,
  getMiningCandidateModels,
  getMiningPredictions,
  updateCourseMiningConfig,
  runMiningTraining,
  selectMiningModel,
  generateMiningPredictions,
} from "../../services/miningService";

const FEATURE_LABELS: Record<string, string> = {
  g1_valid_average: "Promedio válido inicial (G1)",
  g1_evaluated_avg: "Promedio calificados (G1)",
  g1_submission_rate: "Tasa real de entrega (G1)",
  g1_pending_rate: "Tasa de pendientes (G1)",
};

const RISK_BADGE_STYLES: Record<string, string> = {
  Alto: "bg-red-50 text-red-700 border-red-200",
  Medio: "bg-amber-50 text-amber-700 border-amber-200",
  Bajo: "bg-green-50 text-green-700 border-green-200",
};

const PARTICIPATION_BADGE_STYLES: Record<string, string> = {
  Activo: "bg-blue-50 text-blue-700 border-blue-200",
  "Abandono temprano": "bg-amber-50 text-amber-800 border-amber-300",
  "Sin actividad": "bg-red-50 text-red-800 border-red-300",
};

export default function PredictionTab() {
  const [courses, setCourses] = useState<any[]>([]);
  const [selectedCourseId, setSelectedCourseId] = useState<number>(1);
  const [trainingScope, setTrainingScope] = useState<"course" | "subject">("course");

  const [availability, setAvailability] = useState<any>(null);
  const [modelsData, setModelsData] = useState<any>(null);
  const [predictionsData, setPredictionsData] = useState<any>(null);

  const [loading, setLoading] = useState<boolean>(true);
  const [trainingLoading, setTrainingLoading] = useState<boolean>(false);
  const [configSaving, setConfigSaving] = useState<boolean>(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [statusBanner, setStatusBanner] = useState<string | null>(null);

  // Estado local del formulario de configuración Grupo 1 / Grupo 2
  const [showConfigPanel, setShowConfigPanel] = useState<boolean>(false);
  const [showExcludedModal, setShowExcludedModal] = useState<boolean>(false);
  const [splitMode, setSplitMode] = useState<"position_percent" | "position_count" | "explicit_ids">("position_percent");
  const [splitValue, setSplitValue] = useState<number>(50);
  const [passingThreshold, setPassingThreshold] = useState<number>(60);
  const [minValidG2, setMinValidG2] = useState<number>(12);
  const [minEvalG2, setMinEvalG2] = useState<number>(0);
  const [excludeZeroActivity, setExcludeZeroActivity] = useState<boolean>(true);
  const [explicitG1Ids, setExplicitG1Ids] = useState<number[]>([]);

  const [searchStudent, setSearchStudent] = useState<string>("");
  const [riskFilter, setRiskFilter] = useState<string>("Todos");

  const loadAllMiningData = async (courseId: number, scope: "course" | "subject") => {
    setLoading(true);
    setErrorMsg(null);
    try {
      const coursesRes = await getCoursesList().catch(() => []);
      const coursesList = Array.isArray(coursesRes) ? coursesRes : [];
      if (coursesList.length > 0) {
        setCourses(coursesList);
      }

      const activeCourse = coursesList.find((c: any) => c.cour_id === courseId);
      const sameSubjectCourseIds = activeCourse
        ? coursesList
            .filter((c: any) => c.subject_id === activeCourse.subject_id)
            .map((c: any) => c.cour_id)
        : [courseId];

      const [availRes, modelsRes, predsRes] = await Promise.all([
        getMiningDataAvailability({
          courseId,
          scope: scope === "subject" && sameSubjectCourseIds.length > 1 ? "subject" : "course",
          courseIds: scope === "subject" ? sameSubjectCourseIds : null,
        }),
        getMiningCandidateModels({
          courseId,
          trainingScope: scope,
        }),
        getMiningPredictions(courseId),
      ]);

      setAvailability(availRes);
      setModelsData(modelsRes);
      setPredictionsData(predsRes);

      if (availRes && availRes.scope === "course") {
        setSplitMode(availRes.split_mode || "position_percent");
        setSplitValue(availRes.split_value ?? 50);
        setPassingThreshold(availRes.passing_threshold ?? 60);
        setMinValidG2(availRes.min_valid_g2_exercises ?? 12);
        setMinEvalG2(availRes.min_evaluated_g2_exercises ?? 0);
        setExcludeZeroActivity(availRes.exclude_zero_course_activity ?? true);
        if (Array.isArray(availRes.group1_exercises)) {
          setExplicitG1Ids(availRes.group1_exercises.map((e: any) => e.exer_id));
        }
      }
    } catch (err: any) {
      setErrorMsg(err?.response?.data?.detail || "Error cargando información del módulo de minería de datos.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAllMiningData(selectedCourseId, trainingScope);
  }, [selectedCourseId, trainingScope]);

  const handleToggleExerciseInG1 = (exerId: number) => {
    setExplicitG1Ids((prev) =>
      prev.includes(exerId) ? prev.filter((id) => id !== exerId) : [...prev, exerId]
    );
  };

  const handleSaveConfig = async () => {
    setConfigSaving(true);
    setErrorMsg(null);
    setStatusBanner(null);
    try {
      const allExercises = [
        ...(availability?.group1_exercises || []),
        ...(availability?.group2_exercises || []),
      ];
      const allIds = allExercises.map((e: any) => e.exer_id);
      const g2Ids = allIds.filter((id: number) => !explicitG1Ids.includes(id));

      const payload: any = {
        split_mode: splitMode,
        split_value: splitMode === "explicit_ids" ? null : Number(splitValue),
        group1_exercise_ids: splitMode === "explicit_ids" ? explicitG1Ids : null,
        group2_exercise_ids: splitMode === "explicit_ids" ? g2Ids : null,
        passing_threshold: Number(passingThreshold),
        min_valid_g2_exercises: Number(minValidG2),
        min_evaluated_g2_exercises: Number(minEvalG2),
        exclude_zero_course_activity: Boolean(excludeZeroActivity),
      };

      await updateCourseMiningConfig(selectedCourseId, payload);
      await loadAllMiningData(selectedCourseId, trainingScope);
      setStatusBanner("Configuración de separación (Grupo 1 / Grupo 2) y elegibilidad guardada correctamente.");
    } catch (err: any) {
      setErrorMsg(err?.response?.data?.detail || "Error al guardar la configuración del curso.");
    } finally {
      setConfigSaving(false);
    }
  };

  const handleExecuteTraining = async () => {
    setTrainingLoading(true);
    setErrorMsg(null);
    setStatusBanner(null);
    try {
      const activeCourse = courses.find((c: any) => c.cour_id === selectedCourseId);
      const sameSubjectCourseIds =
        trainingScope === "subject" && activeCourse
          ? courses
              .filter((c: any) => c.subject_id === activeCourse.subject_id)
              .map((c: any) => c.cour_id)
          : [selectedCourseId];

      await runMiningTraining({
        training_scope: trainingScope,
        course_id: selectedCourseId,
        course_ids: sameSubjectCourseIds,
        desired_folds: 5,
      });
      await loadAllMiningData(selectedCourseId, trainingScope);
      setStatusBanner(
        "Entrenamiento autorizado de los 3 clasificadores (validación cruzada repetida) y actualización de alertas completados."
      );
    } catch (err: any) {
      setErrorMsg(err?.response?.data?.detail || "Error durante el entrenamiento de los modelos.");
    } finally {
      setTrainingLoading(false);
    }
  };

  const handleSelectCandidateModel = async (modelId: number) => {
    setTrainingLoading(true);
    setErrorMsg(null);
    try {
      await selectMiningModel(modelId, selectedCourseId);
      await loadAllMiningData(selectedCourseId, trainingScope);
      setStatusBanner("Modelo activo de clasificación actualizado y alertas regeneradas.");
    } catch (err: any) {
      setErrorMsg(err?.response?.data?.detail || "No se pudo cambiar el modelo seleccionado.");
    } finally {
      setTrainingLoading(false);
    }
  };

  const handleEvaluateCourse = async (useAllExercises: boolean) => {
    setTrainingLoading(true);
    setErrorMsg(null);
    setStatusBanner(null);
    try {
      await generateMiningPredictions({
        courseId: selectedCourseId,
        useAllExercisesAsInput: useAllExercises,
      });
      await loadAllMiningData(selectedCourseId, trainingScope);
      setStatusBanner(
        useAllExercises
          ? "Evaluación en vivo completada utilizando todos los ejercicios actuales del curso en progreso."
          : "Alertas tempranas actualizadas utilizando la separación configurada del curso."
      );
    } catch (err: any) {
      setErrorMsg(err?.response?.data?.detail || "Error al generar las predicciones de riesgo.");
    } finally {
      setTrainingLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="bg-card border border-border rounded-[var(--radius)] p-12 text-center shadow-sm">
        <div className="w-8 h-8 border-2 border-primary border-t-transparent rounded-full animate-spin mx-auto mb-3" />
        <p className="text-sm text-muted-foreground font-mono">
          Cargando módulo de clasificación, detección de riesgo y tasa de deserción...
        </p>
      </div>
    );
  }

  const classCandidates = modelsData?.classification_candidates || [];
  const selectedClassModel = modelsData?.selected_classification_model;
  const baselineMetrics = modelsData?.baseline_metrics || selectedClassModel?.baseline_metrics;
  const predictionsList = predictionsData?.predictions || [];
  const desertion = availability?.desertion_metrics || predictionsData?.desertion_metrics;

  // Buscar la interpretabilidad específica de Árbol de Decisión y Regresión Logística
  const treeModel = classCandidates.find((m: any) => m.algorithm_key === "decision_tree_classifier");
  const logRegModel = classCandidates.find((m: any) => m.algorithm_key === "logistic_regression");

  const filteredPredictions = predictionsList.filter((p: any) => {
    const matchesSearch = p.student_name?.toLowerCase().includes(searchStudent.toLowerCase());
    if (!matchesSearch) return false;
    if (riskFilter === "Todos") return true;
    if (riskFilter === "Deserción") {
      return p.participation_status !== "Activo";
    }
    return p.risk_level === riskFilter;
  });

  // Datos para gráfica comparativa de Clasificación + Línea Base (DummyClassifier)
  const classChartData = [
    ...classCandidates.map((m: any) => ({
      algoritmo: m.algorithm_name.split("(")[0].trim(),
      Accuracy: Number(((m.validation_metrics?.accuracy || 0) * 100).toFixed(1)),
      F1_Macro: Number(((m.validation_metrics?.f1_macro || 0) * 100).toFixed(1)),
      Recall_Riesgo: Number(((m.validation_metrics?.risk_recall || 0) * 100).toFixed(1)),
      Precision_Riesgo: Number(((m.validation_metrics?.risk_precision || 0) * 100).toFixed(1)),
    })),
    ...(baselineMetrics
      ? [
          {
            algoritmo: "Línea Base (Mayoría)",
            Accuracy: Number(((baselineMetrics.accuracy || 0) * 100).toFixed(1)),
            F1_Macro: Number(((baselineMetrics.f1_macro || 0) * 100).toFixed(1)),
            Recall_Riesgo: Number(((baselineMetrics.risk_recall || 0) * 100).toFixed(1)),
            Precision_Riesgo: Number(((baselineMetrics.risk_precision || 0) * 100).toFixed(1)),
          },
        ]
      : []),
  ];

  // Datos para gráfica de perfil de riesgo y entregas por estudiante
  const riskChartData = predictionsList.map((p: any) => {
    const g1 = p.g1_indicators || {};
    return {
      estudiante: p.student_name.split(" ").slice(0, 2).join(" "),
      promedioG1: Number(g1.g1_valid_average ?? 0),
      tasaEntregaPct: Number(((g1.g1_submission_rate ?? g1.g1_completion_rate ?? 0) * 100).toFixed(1)),
      riesgoPct: Number(((p.risk_probability ?? 0) * 100).toFixed(1)),
    };
  });

  const allCourseExercises = [
    ...(availability?.group1_exercises || []),
    ...(availability?.group2_exercises || []),
  ].sort((a: any, b: any) => a.position_index - b.position_index);

  const cm = selectedClassModel?.validation_metrics?.confusion_matrix;

  // Unificar advertencias metodológicas para transparencia total
  const combinedWarnings: string[] = Array.from(
    new Set([
      ...(availability?.methodological_notes || []),
      ...(availability?.warnings || []),
      ...(selectedClassModel?.methodological_limitations || []),
    ])
  );

  return (
    <div className="space-y-6">
      {/* Mensajes de estado o error */}
      {errorMsg && (
        <div className="border border-red-300 bg-red-50 text-red-800 rounded-lg p-4 text-sm flex justify-between items-center">
          <span>⚠️ {errorMsg}</span>
          <button onClick={() => setErrorMsg(null)} className="text-xs font-mono underline">
            Cerrar
          </button>
        </div>
      )}
      {statusBanner && (
        <div className="border border-green-300 bg-green-50 text-green-800 rounded-lg p-4 text-sm flex justify-between items-center">
          <span>✅ {statusBanner}</span>
          <button onClick={() => setStatusBanner(null)} className="text-xs font-mono underline">
            Cerrar
          </button>
        </div>
      )}

      {/* Barra de Control Principal (Enfocada en uso diario docente) */}
      <div className="bg-card border border-border rounded-[var(--radius)] p-5 shadow-sm">
        <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-4">
          <div>
            <h2 className="font-serif text-xl text-foreground">
              Clasificación de Desempeño, Alerta Temprana y Deserción
            </h2>
            <p className="text-xs text-muted-foreground font-mono mt-0.5">
              Metodología CRISP-DM · Clasificación supervisada sobre entregas de OnlineGDB (escala 0–100)
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <div className="flex items-center gap-2">
              <label className="text-xs font-mono text-muted-foreground">Curso:</label>
              <select
                value={selectedCourseId}
                onChange={(e) => setSelectedCourseId(Number(e.target.value))}
                className="border border-border rounded-lg px-3 py-1.5 text-sm bg-background font-mono"
              >
                {courses.length > 0 ? (
                  courses.map((c: any) => (
                    <option key={c.cour_id} value={c.cour_id}>
                      Curso #{c.cour_id} ({c.cour_year}-{c.cour_semester} · {c.cour_description || "Grupo"})
                    </option>
                  ))
                ) : (
                  <option value={1}>Curso #1 (2025-2 · Grupo A)</option>
                )}
              </select>
            </div>

            <div className="flex items-center gap-2">
              <label className="text-xs font-mono text-muted-foreground">Alcance:</label>
              <select
                value={trainingScope}
                onChange={(e) => setTrainingScope(e.target.value as "course" | "subject")}
                className="border border-border rounded-lg px-3 py-1.5 text-sm bg-background font-mono"
              >
                <option value="course">Curso individual</option>
                <option value="subject">Por asignatura</option>
              </select>
            </div>

            <button
              onClick={() => setShowConfigPanel(!showConfigPanel)}
              className="text-xs font-mono border border-border px-3 py-2 rounded-lg hover:bg-secondary transition-colors"
            >
              ⚙️ {showConfigPanel ? "Ocultar Corte G1/G2" : "Configurar Corte"}
            </button>

            <button
              onClick={() => handleEvaluateCourse(true)}
              disabled={trainingLoading || !modelsData?.has_trained_models}
              title="Evalúa todos los ejercicios cargados hasta hoy en un curso en progreso usando el modelo activo"
              className="text-xs font-mono border border-primary/40 text-primary px-3 py-2 rounded-lg hover:bg-blue-50 transition-colors disabled:opacity-40"
            >
              🩺 Evaluar Curso en Progreso
            </button>

            <button
              onClick={handleExecuteTraining}
              disabled={trainingLoading}
              className="text-sm bg-primary text-primary-foreground px-4 py-2 rounded-lg hover:bg-primary/90 transition-colors font-medium disabled:opacity-50"
            >
              {trainingLoading ? "Procesando..." : "⚡ Entrenar (3 Clasificadores)"}
            </button>
          </div>
        </div>

        {/* Tarjetas KPI de Disponibilidad, Limpieza OnlineGDB y Tasa de Deserción */}
        {availability && (
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3 mt-5 pt-4 border-t border-border">
            <div className="p-3 rounded-lg bg-secondary/40 border border-border">
              <span className="text-xs text-muted-foreground font-mono block">Ejercicios (G1 / G2)</span>
              <span className="font-serif text-xl text-foreground">
                {availability.group1_count ?? "—"} / {availability.group2_count ?? "—"}
              </span>
              <span className="text-[11px] text-muted-foreground block">
                Total: {availability.total_exercises ?? "—"} (Total Grade excl.)
              </span>
            </div>

            <div className="p-3 rounded-lg bg-secondary/40 border border-border">
              <span className="text-xs text-muted-foreground font-mono block">Muestra Elegible</span>
              <span className="font-serif text-xl text-foreground">
                {availability.eligible_students_count} / {availability.total_enrolled_students}
              </span>
              <button
                onClick={() => setShowExcludedModal(!showExcludedModal)}
                className="text-[11px] text-primary hover:underline block text-left"
              >
                {availability.excluded_students_count} excluidos (ver detalle)
              </button>
            </div>

            <div className="p-3 rounded-lg bg-secondary/40 border border-border">
              <span className="text-xs text-muted-foreground font-mono block">Balance de Clases</span>
              <span className="font-serif text-xl text-foreground">
                {availability.class_distribution?.Satisfactorio ?? 0} vs{" "}
                {availability.class_distribution?.["No satisfactorio"] ?? 0}
              </span>
              <span className="text-[11px] text-muted-foreground block">
                Sat. vs Riesgo (≥ {availability.passing_threshold ?? 60}/100)
              </span>
            </div>

            {/* NUEVA TARJETA: Tasa de Deserción / Abandono */}
            <div className="p-3 rounded-lg bg-amber-50/70 border border-amber-200">
              <span className="text-xs text-amber-900 font-mono block">Tasa de Deserción</span>
              <span className="font-serif text-xl text-amber-950">
                {desertion ? `${(desertion.desertion_rate * 100).toFixed(1)}%` : "—"}
              </span>
              <span className="text-[11px] text-amber-800 block">
                {desertion
                  ? `${desertion.early_dropout_count} abandono + ${desertion.inactive_students_count} sin activ.`
                  : "Sin calcular"}
              </span>
            </div>

            <div className="p-3 rounded-lg bg-secondary/40 border border-border">
              <span className="text-xs text-muted-foreground font-mono block">Retención Activa</span>
              <span className="font-serif text-xl text-foreground">
                {desertion ? `${(desertion.retention_rate * 100).toFixed(1)}%` : "—"}
              </span>
              <span className="text-[11px] text-muted-foreground block">
                {desertion ? `${desertion.active_students_count} estudiantes activos` : "—"}
              </span>
            </div>

            <div className="p-3 rounded-lg bg-secondary/40 border border-border">
              <span className="text-xs text-muted-foreground font-mono block">OnlineGDB (0–100)</span>
              <span className="font-serif text-sm font-mono text-foreground block mt-0.5">
                {availability.transformation_summary?.numeric_scores_kept ?? 0} notas ·{" "}
                {availability.transformation_summary?.not_submitted_to_zero ?? 0} → 0
              </span>
              <span className="text-[11px] text-muted-foreground block">
                {availability.transformation_summary?.pending_preserved ?? 0} pendientes (entregados)
              </span>
            </div>
          </div>
        )}
      </div>

      {/* Banner Transparente de Advertencias Metodológicas y Confiabilidad */}
      {combinedWarnings.length > 0 && (
        <div className="bg-blue-50/70 border border-blue-200 rounded-[var(--radius)] p-4 shadow-sm">
          <div className="flex items-start gap-2.5">
            <span className="text-base">ℹ️</span>
            <div className="space-y-1 text-xs text-blue-950">
              <p className="font-mono font-semibold uppercase tracking-wide text-[11px] text-blue-800">
                Notas Metodológicas y Confiabilidad del Modelo
              </p>
              <ul className="list-disc pl-4 space-y-0.5">
                {combinedWarnings.map((note, idx) => (
                  <li key={idx}>{note}</li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      )}

      {/* Detalle desplegable de estudiantes excluidos */}
      {showExcludedModal && availability?.excluded_students && (
        <div className="bg-amber-50/70 border border-amber-200 rounded-[var(--radius)] p-5 shadow-sm">
          <div className="flex justify-between items-center mb-3">
            <div>
              <h3 className="font-serif text-base text-foreground">
                Reporte de Estudiantes Excluidos del Entrenamiento ({availability.excluded_students.length})
              </h3>
              <p className="text-xs text-muted-foreground font-mono">
                Criterio activo: M = {availability.min_valid_g2_exercises} válidos en G2 · Excluir 0 entregas totales:{" "}
                {availability.exclude_zero_course_activity ? "Sí" : "No"}
              </p>
            </div>
            <button
              onClick={() => setShowExcludedModal(false)}
              className="text-xs font-mono text-muted-foreground hover:text-foreground"
            >
              ✕ Cerrar
            </button>
          </div>
          {availability.excluded_students.length === 0 ? (
            <p className="text-xs text-amber-900 font-mono">
              No hay estudiantes excluidos con la configuración actual.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-xs">
                <thead>
                  <tr className="border-b border-amber-200 text-left font-mono">
                    <th className="py-2 pr-3">ID</th>
                    <th className="py-2 pr-3">Estudiante</th>
                    <th className="py-2 pr-3">Estado</th>
                    <th className="py-2 pr-3">Entregas G1</th>
                    <th className="py-2 pr-3">Entregas G2</th>
                    <th className="py-2 pr-3">Motivo Documentado</th>
                  </tr>
                </thead>
                <tbody>
                  {availability.excluded_students.map((st: any) => (
                    <tr key={st.student_id} className="border-b border-amber-100">
                      <td className="py-2 pr-3 font-mono">{st.student_id}</td>
                      <td className="py-2 pr-3 font-medium">{st.student_name}</td>
                      <td className="py-2 pr-3 font-mono">{st.participation_status}</td>
                      <td className="py-2 pr-3 font-mono">
                        {st.g1_delivered_count ?? st.g1_evaluated_count}/{st.g1_total_exercises}
                      </td>
                      <td className="py-2 pr-3 font-mono">
                        {st.g2_delivered_count ?? st.g2_evaluated_count}/{st.g2_total_exercises}
                      </td>
                      <td className="py-2 pr-3 text-amber-900">{st.exclusion_reasons?.join(" | ")}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* Panel Desplegable de Configuración Grupo 1 / Grupo 2 */}
      {showConfigPanel && availability?.scope === "course" && (
        <div className="bg-card border border-border rounded-[var(--radius)] p-5 shadow-sm space-y-4">
          <div className="flex justify-between items-center border-b border-border pb-3">
            <div>
              <h3 className="font-serif text-lg text-foreground">
                Configuración de Separación de Ejercicios (Grupo 1 Iniciales vs. Grupo 2 Posteriores)
              </h3>
              <p className="text-xs text-muted-foreground font-mono">
                Garantía anti-fuga: ningún ejercicio puede estar simultáneamente en Grupo 1 y Grupo 2
              </p>
            </div>
            <button
              onClick={handleSaveConfig}
              disabled={configSaving}
              className="text-xs bg-primary text-primary-foreground px-4 py-2 rounded-lg font-medium hover:bg-primary/90 disabled:opacity-50"
            >
              {configSaving ? "Guardando..." : "Guardar Configuración"}
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-5 gap-4">
            <div>
              <label className="text-xs font-mono text-muted-foreground block mb-1">Modalidad de Corte</label>
              <select
                value={splitMode}
                onChange={(e) => setSplitMode(e.target.value as any)}
                className="w-full border border-border rounded-lg px-3 py-2 text-sm bg-background"
              >
                <option value="position_percent">Por porcentaje inicial (%)</option>
                <option value="position_count">Por primeros K ejercicios</option>
                <option value="explicit_ids">Por selección explícita de IDs</option>
              </select>
            </div>

            {splitMode !== "explicit_ids" && (
              <div>
                <label className="text-xs font-mono text-muted-foreground block mb-1">
                  {splitMode === "position_percent" ? "Porcentaje Grupo 1 (%)" : "Cantidad K Iniciales"}
                </label>
                <input
                  type="number"
                  value={splitValue}
                  min={1}
                  max={splitMode === "position_percent" ? 95 : (availability?.total_exercises || 47) - 1}
                  onChange={(e) => setSplitValue(Number(e.target.value))}
                  className="w-full border border-border rounded-lg px-3 py-2 text-sm bg-background font-mono"
                />
              </div>
            )}

            <div>
              <label className="text-xs font-mono text-muted-foreground block mb-1">
                Umbral Satisfactorio (0–100)
              </label>
              <input
                type="number"
                value={passingThreshold}
                min={1}
                max={100}
                onChange={(e) => setPassingThreshold(Number(e.target.value))}
                className="w-full border border-border rounded-lg px-3 py-2 text-sm bg-background font-mono"
              />
            </div>

            <div>
              <label className="text-xs font-mono text-muted-foreground block mb-1">Mín. Válidos en G2 (M)</label>
              <input
                type="number"
                value={minValidG2}
                min={1}
                max={availability?.group2_count || 24}
                onChange={(e) => setMinValidG2(Number(e.target.value))}
                className="w-full border border-border rounded-lg px-3 py-2 text-sm bg-background font-mono"
              />
            </div>

            <div>
              <label className="text-xs font-mono text-muted-foreground block mb-1">
                Filtro Deserción G2 (M_eval)
              </label>
              <input
                type="number"
                value={minEvalG2}
                min={0}
                max={availability?.group2_count || 24}
                onChange={(e) => setMinEvalG2(Number(e.target.value))}
                className="w-full border border-border rounded-lg px-3 py-2 text-sm bg-background font-mono"
              />
              <span className="text-[10px] text-muted-foreground">0 = incluye desertores en riesgo</span>
            </div>
          </div>

          {splitMode === "explicit_ids" && (
            <div className="pt-3 border-t border-border">
              <p className="text-xs font-mono text-muted-foreground mb-2">
                Marque los ejercicios del <strong>Grupo 1 (Entrada X)</strong>. Los demás pasarán al{" "}
                <strong>Grupo 2 (Objetivo Y)</strong> ({explicitG1Ids.length} en G1 /{" "}
                {allCourseExercises.length - explicitG1Ids.length} en G2):
              </p>
              <div className="max-h-56 overflow-y-auto grid grid-cols-1 md:grid-cols-2 gap-2 p-2 border border-border rounded-lg bg-secondary/20">
                {allCourseExercises.map((ex: any) => {
                  const inG1 = explicitG1Ids.includes(ex.exer_id);
                  return (
                    <label
                      key={ex.exer_id}
                      className={`flex items-center gap-2 p-2 rounded border text-xs cursor-pointer ${
                        inG1 ? "bg-blue-50/80 border-blue-200" : "bg-background border-border"
                      }`}
                    >
                      <input
                        type="checkbox"
                        checked={inG1}
                        onChange={() => handleToggleExerciseInG1(ex.exer_id)}
                      />
                      <span className="font-mono text-[11px] text-muted-foreground">#{ex.position_index}</span>
                      <span className="flex-1 truncate font-medium">{ex.exer_display_name}</span>
                      <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-secondary">
                        {inG1 ? "G1" : "G2"} · {ex.detected_topic}
                      </span>
                    </label>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Resumen del Modelo Seleccionado + Semáforo de Alertas del Curso */}
      {selectedClassModel && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          <div className="lg:col-span-2 bg-card border border-border rounded-[var(--radius)] p-5 shadow-sm">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
              <span className="text-xs font-mono uppercase tracking-wider text-primary bg-blue-50 px-2.5 py-1 rounded-full border border-blue-200">
                Modelo Activo Seleccionado
              </span>
              <span className="text-xs font-mono text-muted-foreground">
                Versión: {selectedClassModel.model_version}
              </span>
            </div>
            <h3 className="font-serif text-lg text-foreground">{selectedClassModel.algorithm_name}</h3>
            <p className="text-xs text-muted-foreground font-mono mt-1">
              Validación: {selectedClassModel.validation_strategy} · Muestra N={selectedClassModel.train_sample_size} ·
              Brecha Train-Val F1 Macro:{" "}
              <strong>
                {((selectedClassModel.validation_metrics?.overfitting_f1_gap ?? 0) * 100).toFixed(1)} pts
              </strong>
            </p>
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 mt-4 pt-3 border-t border-border text-center">
              <div>
                <span className="text-[11px] text-muted-foreground font-mono block">Accuracy</span>
                <span className="font-mono text-base font-semibold text-foreground">
                  {((selectedClassModel.validation_metrics?.accuracy || 0) * 100).toFixed(1)}%
                </span>
              </div>
              <div>
                <span className="text-[11px] text-muted-foreground font-mono block">F1 Macro</span>
                <span className="font-mono text-base font-semibold text-primary">
                  {((selectedClassModel.validation_metrics?.f1_macro || 0) * 100).toFixed(1)}%
                </span>
              </div>
              <div>
                <span className="text-[11px] text-muted-foreground font-mono block">Recall Riesgo</span>
                <span className="font-mono text-base font-semibold text-red-700">
                  {((selectedClassModel.validation_metrics?.risk_recall || 0) * 100).toFixed(1)}%
                </span>
              </div>
              <div>
                <span className="text-[11px] text-muted-foreground font-mono block">Precision Riesgo</span>
                <span className="font-mono text-base font-semibold text-foreground">
                  {((selectedClassModel.validation_metrics?.risk_precision || 0) * 100).toFixed(1)}%
                </span>
              </div>
              <div>
                <span className="text-[11px] text-muted-foreground font-mono block">vs. Baseline</span>
                <span
                  className={`font-mono text-xs px-2 py-0.5 rounded-full inline-block mt-1 ${
                    selectedClassModel.validation_metrics?.beats_baseline
                      ? "bg-green-100 text-green-800"
                      : "bg-amber-100 text-amber-800"
                  }`}
                >
                  {selectedClassModel.validation_metrics?.beats_baseline ? "Supera Base" : "Revisar"}
                </span>
              </div>
            </div>
          </div>

          {/* Semáforo Diario de Alertas */}
          <div className="bg-card border border-border rounded-[var(--radius)] p-5 shadow-sm flex flex-col justify-between">
            <div>
              <span className="text-xs font-mono uppercase tracking-wider text-muted-foreground">
                Semáforo de Alerta Docente
              </span>
              <h3 className="font-serif text-lg text-foreground mt-1">Resumen del Grupo Actual</h3>
            </div>
            <div className="grid grid-cols-3 gap-2 my-3 text-center">
              <div className="p-2.5 rounded-lg bg-red-50 border border-red-200">
                <span className="text-[11px] font-mono text-red-700 block">Riesgo Alto</span>
                <span className="font-serif text-2xl text-red-800">
                  {predictionsData?.high_risk_count ?? 0}
                </span>
              </div>
              <div className="p-2.5 rounded-lg bg-amber-50 border border-amber-200">
                <span className="text-[11px] font-mono text-amber-700 block">Riesgo Medio</span>
                <span className="font-serif text-2xl text-amber-800">
                  {predictionsData?.medium_risk_count ?? 0}
                </span>
              </div>
              <div className="p-2.5 rounded-lg bg-green-50 border border-green-200">
                <span className="text-[11px] font-mono text-green-700 block">Riesgo Bajo</span>
                <span className="font-serif text-2xl text-green-800">
                  {predictionsData?.low_risk_count ?? 0}
                </span>
              </div>
            </div>
            <p className="text-[11px] text-muted-foreground font-mono">
              Alto: Prob. riesgo ≥ 65% · Medio: 35–64% · Bajo: &lt; 35%
            </p>
          </div>
        </div>
      )}

      {/* Comparativa de los 3 Clasificadores + Interpretabilidad Diferenciada para el Docente */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Panel Izquierdo: Gráfica, Tabla y Matriz de Confusión */}
        <div className="bg-card border border-border rounded-[var(--radius)] p-5 shadow-sm space-y-4">
          <div>
            <h3 className="font-serif text-lg text-foreground">
              Comparación de Modelos de Clasificación vs. Línea Base
            </h3>
            <p className="text-xs text-muted-foreground font-mono">
              Evaluación Out-of-Fold (Validación Cruzada Repetida) · Enfoque en detección de riesgo académico
            </p>
          </div>

          <ResponsiveContainer width="100%" height={220}>
            <BarChart data={classChartData} barSize={16}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e6f0" vertical={false} />
              <XAxis dataKey="algoritmo" tick={{ fontSize: 10 }} />
              <YAxis domain={[0, 100]} tick={{ fontSize: 11 }} unit="%" />
              <Tooltip />
              <Legend wrapperStyle={{ fontSize: 11 }} />
              <Bar dataKey="Accuracy" name="Accuracy" fill="#2b3a8f" radius={[4, 4, 0, 0]} />
              <Bar dataKey="F1_Macro" name="F1 Macro" fill="#f59e0b" radius={[4, 4, 0, 0]} />
              <Bar dataKey="Recall_Riesgo" name="Recall Riesgo" fill="#ef4444" radius={[4, 4, 0, 0]} />
              <Bar dataKey="Precision_Riesgo" name="Precisión Riesgo" fill="#10b981" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>

          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead>
                <tr className="bg-secondary text-secondary-foreground font-mono">
                  <th className="text-left px-3 py-2">Algoritmo</th>
                  <th className="text-right px-2 py-2">Acc</th>
                  <th className="text-right px-2 py-2">F1 Macro</th>
                  <th className="text-right px-2 py-2">Rec. Riesgo</th>
                  <th className="text-right px-2 py-2">F1 Riesgo</th>
                  <th className="text-center px-2 py-2">Estado</th>
                </tr>
              </thead>
              <tbody>
                {classCandidates.map((m: any) => (
                  <tr key={m.model_id} className="border-t border-border">
                    <td className="px-3 py-2 font-medium">{m.algorithm_name.split("(")[0]}</td>
                    <td className="px-2 py-2 text-right font-mono">
                      {((m.validation_metrics?.accuracy || 0) * 100).toFixed(1)}%
                    </td>
                    <td className="px-2 py-2 text-right font-mono font-semibold">
                      {((m.validation_metrics?.f1_macro || 0) * 100).toFixed(1)}%
                    </td>
                    <td className="px-2 py-2 text-right font-mono text-red-700">
                      {((m.validation_metrics?.risk_recall || 0) * 100).toFixed(1)}%
                    </td>
                    <td className="px-2 py-2 text-right font-mono">
                      {((m.validation_metrics?.risk_f1_score || 0) * 100).toFixed(1)}%
                    </td>
                    <td className="px-2 py-2 text-center">
                      {m.is_selected ? (
                        <span className="text-[11px] bg-green-100 text-green-800 px-2 py-0.5 rounded-full font-mono">
                          Activo
                        </span>
                      ) : (
                        <button
                          onClick={() => handleSelectCandidateModel(m.model_id)}
                          className="text-[11px] text-primary hover:underline font-mono"
                        >
                          Elegir
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
                {baselineMetrics && (
                  <tr className="border-t border-border bg-secondary/30 text-muted-foreground">
                    <td className="px-3 py-2 font-mono">Línea Base (Mayoría)</td>
                    <td className="px-2 py-2 text-right font-mono">
                      {((baselineMetrics.accuracy || 0) * 100).toFixed(1)}%
                    </td>
                    <td className="px-2 py-2 text-right font-mono">
                      {((baselineMetrics.f1_macro || 0) * 100).toFixed(1)}%
                    </td>
                    <td className="px-2 py-2 text-right font-mono">
                      {((baselineMetrics.risk_recall || 0) * 100).toFixed(1)}%
                    </td>
                    <td className="px-2 py-2 text-right font-mono">
                      {((baselineMetrics.risk_f1_score || 0) * 100).toFixed(1)}%
                    </td>
                    <td className="px-2 py-2 text-center font-mono text-[10px]">Referencia</td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          {/* Matriz de Confusión explicada para el docente */}
          {cm && (
            <div className="pt-3 border-t border-border">
              <p className="text-xs font-mono text-muted-foreground mb-2">
                Matriz de Confusión Out-of-Fold ({selectedClassModel?.algorithm_name.split("(")[0]}):
              </p>
              <div className="grid grid-cols-2 gap-2 text-xs font-mono">
                <div className="p-2.5 rounded bg-green-50 border border-green-200 flex justify-between">
                  <span>Riesgo detectado (TN):</span>
                  <strong>{cm.tn}</strong>
                </div>
                <div className="p-2.5 rounded bg-red-50 border border-red-200 flex justify-between">
                  <span>Riesgo NO detectado (FP):</span>
                  <strong>{cm.fp}</strong>
                </div>
                <div className="p-2.5 rounded bg-amber-50 border border-amber-200 flex justify-between">
                  <span>Falsa alarma preventiva (FN):</span>
                  <strong>{cm.fn}</strong>
                </div>
                <div className="p-2.5 rounded bg-blue-50 border border-blue-200 flex justify-between">
                  <span>Satisfactorio acertado (TP):</span>
                  <strong>{cm.tp}</strong>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Panel Derecho: Lo que aporta cada algoritmo (Reglas + Factores + Importancia) */}
        <div className="bg-card border border-border rounded-[var(--radius)] p-5 shadow-sm space-y-4">
          <div>
            <h3 className="font-serif text-lg text-foreground">
              Interpretabilidad y Aporte de los Modelos para el Docente
            </h3>
            <p className="text-xs text-muted-foreground font-mono">
              Reglas explícitas (Árbol) + Dirección de factores (Regresión Logística) + Relevancia de indicadores
            </p>
          </div>

          {/* Importancia de las 4 variables limpias del modelo activo */}
          {selectedClassModel?.feature_importance && (
            <div>
              <p className="text-xs font-mono text-muted-foreground mb-2">
                Peso relativo de las 4 variables del Grupo 1 ({selectedClassModel.algorithm_name.split("(")[0]}):
              </p>
              <div className="space-y-1.5">
                {Object.entries(selectedClassModel.feature_importance).map(([key, val]: [string, any]) => {
                  const pct = Math.round((Number(val) || 0) * 100);
                  return (
                    <div key={key} className="flex items-center gap-2 text-xs">
                      <span className="w-48 truncate text-muted-foreground">
                        {FEATURE_LABELS[key] || key}
                      </span>
                      <div className="flex-1 h-2 bg-secondary rounded-full overflow-hidden">
                        <div className="h-full bg-primary rounded-full" style={{ width: `${pct}%` }} />
                      </div>
                      <span className="w-10 text-right font-mono text-[11px]">{pct}%</span>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Reglas legibles del Árbol de Decisión en escala 0-100 */}
          {treeModel?.interpretability?.rules_text && (
            <div className="pt-3 border-t border-border">
              <p className="text-xs font-mono text-muted-foreground mb-1.5">
                🌳 Reglas aprendidas por el Árbol de Decisión (escala real 0–100):
              </p>
              <pre className="text-[11px] font-mono bg-secondary/50 border border-border rounded-lg p-3 overflow-x-auto text-foreground leading-relaxed">
                {treeModel.interpretability.rules_text}
              </pre>
            </div>
          )}

          {/* Dirección de factores de Regresión Logística */}
          {logRegModel?.interpretability?.factors && (
            <div className="pt-3 border-t border-border">
              <p className="text-xs font-mono text-muted-foreground mb-1.5">
                📈 Influencia por indicador (Regresión Logística):
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {logRegModel.interpretability.factors.map((f: any) => (
                  <div
                    key={f.feature}
                    className="p-2 rounded border border-border bg-secondary/20 text-xs flex flex-col gap-0.5"
                  >
                    <div className="flex justify-between font-medium">
                      <span>{f.label}</span>
                      <span
                        className={`font-mono ${
                          f.coefficient >= 0 ? "text-green-700" : "text-red-700"
                        }`}
                      >
                        {f.coefficient >= 0 ? `+${f.coefficient.toFixed(2)}` : f.coefficient.toFixed(2)}
                      </span>
                    </div>
                    <span className="text-[11px] text-muted-foreground">{f.effect}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Gráfica de Perfil de Riesgo y Cumplimiento por Estudiante */}
      <div className="bg-card border border-border rounded-[var(--radius)] p-5 shadow-sm">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-4">
          <div>
            <h3 className="font-serif text-lg text-foreground">
              Perfil de Riesgo Académico y Cumplimiento Real por Estudiante
            </h3>
            <p className="text-xs text-muted-foreground font-mono">
              Promedio inicial (G1) y tasa real de entrega (incluye pendientes) vs. Probabilidad de Riesgo (%)
            </p>
          </div>
          <button
            onClick={() => handleEvaluateCourse(false)}
            disabled={trainingLoading}
            className="text-xs font-mono text-primary border border-primary/30 px-3 py-1.5 rounded-lg hover:bg-blue-50 transition-colors"
          >
            🔄 Recalcular Alertas
          </button>
        </div>

        <ResponsiveContainer width="100%" height={300}>
          <ComposedChart data={riskChartData}>
            <CartesianGrid strokeDasharray="3 3" stroke="#e2e6f0" />
            <XAxis dataKey="estudiante" tick={{ fontSize: 10 }} interval={0} angle={-20} textAnchor="end" height={55} />
            <YAxis domain={[0, 100]} tick={{ fontSize: 11 }} />
            <Tooltip />
            <Legend wrapperStyle={{ fontSize: 12 }} />
            <ReferenceLine
              y={65}
              stroke="#ef4444"
              strokeDasharray="4 4"
              label={{ value: "Alerta Riesgo Alto (65%)", fontSize: 10, fill: "#ef4444" }}
            />
            <Bar dataKey="promedioG1" name="Promedio Inicial G1 (0–100)" fill="#93c5fd" barSize={13} radius={[3, 3, 0, 0]} />
            <Bar dataKey="tasaEntregaPct" name="Tasa Real de Entrega G1 (%)" fill="#10b981" barSize={13} radius={[3, 3, 0, 0]} />
            <Line
              type="monotone"
              dataKey="riesgoPct"
              name="Probabilidad de Riesgo (%)"
              stroke="#ef4444"
              strokeWidth={2.5}
              dot={{ r: 3.5 }}
            />
          </ComposedChart>
        </ResponsiveContainer>
      </div>

      {/* Tabla Diaria de Alertas Tempranas por Estudiante */}
      <div className="bg-card border border-border rounded-[var(--radius)] shadow-sm overflow-hidden">
        <div className="p-5 border-b border-border flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div>
            <h3 className="font-serif text-lg text-foreground">
              Alertas Tempranas por Estudiante ({filteredPredictions.length})
            </h3>
            <p className="text-xs text-muted-foreground font-mono mt-0.5">
              Curso #{selectedCourseId} · Período {predictionsData?.semester_period || "2025-2"} · Modelo:{" "}
              {predictionsData?.classification_model?.algorithm_name?.split("(")[0]} (
              {predictionsData?.classification_model?.model_version})
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <select
              value={riskFilter}
              onChange={(e) => setRiskFilter(e.target.value)}
              className="border border-border rounded-lg px-2.5 py-2 text-xs font-mono bg-background"
            >
              <option value="Todos">Todos los niveles</option>
              <option value="Alto">Riesgo Alto</option>
              <option value="Medio">Riesgo Medio</option>
              <option value="Bajo">Riesgo Bajo</option>
              <option value="Deserción">Abandono / Sin actividad</option>
            </select>
            <input
              type="text"
              placeholder="Buscar estudiante..."
              value={searchStudent}
              onChange={(e) => setSearchStudent(e.target.value)}
              className="border border-border rounded-lg px-3 py-2 text-sm bg-background focus:outline-none focus:ring-2 focus:ring-ring w-full sm:w-56"
            />
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-secondary text-secondary-foreground text-xs font-mono">
                <th className="text-left px-4 py-3">Estudiante</th>
                <th className="text-center px-3 py-3">Participación</th>
                <th className="text-right px-3 py-3">Promedio G1</th>
                <th className="text-right px-3 py-3">Entrega Real G1</th>
                <th className="text-right px-3 py-3">No Ent. / Pend.</th>
                <th className="text-right px-3 py-3">Prob. Riesgo</th>
                <th className="text-center px-3 py-3">Nivel Alerta</th>
                <th className="text-center px-3 py-3">Categoría Predicha</th>
                <th className="text-right px-3 py-3">Real (G2)</th>
                <th className="text-center px-3 py-3">Evaluación</th>
              </tr>
            </thead>
            <tbody>
              {filteredPredictions.map((p: any) => {
                const g1 = p.g1_indicators || {};
                const isSatisfactory = p.predicted_category_binary === 1;
                const submissionRate = g1.g1_submission_rate ?? g1.g1_completion_rate ?? 0;
                const riskPct = ((p.risk_probability ?? 0) * 100).toFixed(1);
                return (
                  <tr
                    key={p.student_id}
                    className="border-t border-border hover:bg-secondary/40 transition-colors"
                  >
                    <td className="px-4 py-3">
                      <div className="font-medium text-foreground">{p.student_name}</div>
                      <div className="text-[11px] text-muted-foreground font-mono">
                        C#{p.course_id} · {p.semester_period} · {p.student_email}
                      </div>
                    </td>
                    <td className="px-3 py-3 text-center">
                      <span
                        className={`text-[11px] px-2 py-0.5 rounded-full border font-mono ${
                          PARTICIPATION_BADGE_STYLES[p.participation_status] ||
                          "bg-secondary text-foreground border-border"
                        }`}
                      >
                        {p.participation_status || "Activo"}
                      </span>
                    </td>
                    <td className="px-3 py-3 text-right font-mono">
                      {Number(g1.g1_valid_average ?? 0).toFixed(2)}
                    </td>
                    <td className="px-3 py-3 text-right font-mono">
                      {(Number(submissionRate) * 100).toFixed(1)}%
                    </td>
                    <td className="px-3 py-3 text-right font-mono text-xs text-muted-foreground">
                      {g1.g1_not_submitted_count ?? 0} / {g1.g1_pending_count ?? 0}
                    </td>
                    <td className="px-3 py-3 text-right font-mono font-semibold">
                      {riskPct}%
                    </td>
                    <td className="px-3 py-3 text-center">
                      <span
                        className={`text-xs px-2.5 py-0.5 rounded-full border font-mono ${
                          RISK_BADGE_STYLES[p.risk_level] || "bg-secondary border-border"
                        }`}
                      >
                        {p.risk_level}
                      </span>
                    </td>
                    <td className="px-3 py-3 text-center">
                      <span
                        className={`text-xs px-2.5 py-0.5 rounded-full border font-mono ${
                          isSatisfactory
                            ? "bg-green-50 text-green-700 border-green-200"
                            : "bg-red-50 text-red-700 border-red-200"
                        }`}
                      >
                        {isSatisfactory ? "Satisfactorio" : "En Riesgo"}
                      </span>
                    </td>
                    <td className="px-3 py-3 text-right font-mono text-muted-foreground">
                      {p.actual_g2_average !== null && p.actual_g2_average !== undefined
                        ? Number(p.actual_g2_average).toFixed(2)
                        : "—"}
                    </td>
                    <td className="px-3 py-3 text-center font-mono text-[10px] text-muted-foreground">
                      {p.prediction_mode === "out_of_fold_validation" ? "Out-of-Fold" : "En vivo"}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
