"use client";

import { motion } from "framer-motion";
import {
  X,
  Download,
  FileText,
  Shield,
  ShieldAlert,
  ShieldCheck,
  ShieldX,
  AlertTriangle,
  Lightbulb,
  Loader2,
  CheckCircle2,
  XCircle,
  AlertCircle,
  Crosshair,
  Flame,
  Info,
  Target,
  Lock,
  Zap,
  ArrowRight,
  Sparkles,
} from "lucide-react";
import {
  PieChart,
  Pie,
  Cell,
  ResponsiveContainer,
  RadialBarChart,
  RadialBar,
  PolarGrid,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  Legend,
  CartesianGrid,
} from "recharts";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from "@/components/ui/card";
import { ScrollArea } from "@/components/ui/scroll-area";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { SEVERITY_META, type Severity, LANGUAGES } from "@/lib/audits";

export interface AuditResult {
  auditId: string;
  auditName: string;
  framework: string;
  timestamp: string;
  questionnaireVersion?: string;
  runId?: string;
  overallScore: number;
  complianceLevel: string;
  summary: string;
  items: {
    id: string;
    label: string;
    severity: Severity;
    status: "compliant" | "partial" | "non_compliant" | "not_applicable";
    score: number;
    findings: string;
    evidence: string;
    recommendation: string;
    weight?: number;
    contribution?: number;
  }[];
  distribution: { severity: Severity; status: string; count: number; count_status: number }[];
  quickWins: string[];
  criticalActions: string[];
  attackScenarios: {
    id: string;
    title: string;
    vector: string;
    affectedAssets: string[];
    prerequisites: string;
    probability: "alta" | "media" | "baja";
    impact: "critico" | "alto" | "medio" | "bajo";
    mitigation: string;
    linkedControls: string[];
  }[];
  // P0.1: motor explícito
  engine?: "llm" | "rules";
  engineProvider?: string;
  engineModel?: string;
  engineReason?: string;
  durationMs?: number;
}

const STATUS_META: Record<string, { label: string; color: string; icon: typeof CheckCircle2 }> = {
  compliant: { label: "Madurez alta", color: "oklch(0.65 0.15 155)", icon: CheckCircle2 },
  partial: { label: "Madurez parcial", color: "oklch(0.75 0.15 75)", icon: AlertCircle },
  non_compliant: { label: "Brecha identificada", color: "oklch(0.60 0.22 25)", icon: XCircle },
  not_applicable: { label: "No aplica", color: "oklch(0.65 0.02 230)", icon: Shield },
};

const ATTACK_PROBABILITY_META: Record<string, { label: string; color: string; bg: string; border: string; icon: typeof Flame }> = {
  alta: { label: "Probabilidad alta", color: "text-red-700", bg: "bg-red-50", border: "border-red-200", icon: Flame },
  media: { label: "Probabilidad media", color: "text-orange-700", bg: "bg-orange-50", border: "border-orange-200", icon: AlertTriangle },
  baja: { label: "Probabilidad baja", color: "text-blue-700", bg: "bg-blue-50", border: "border-blue-200", icon: Info },
};

const ATTACK_IMPACT_META: Record<string, { label: string; color: string; bg: string; border: string }> = {
  critico: { label: "Impacto crítico", color: "text-red-800", bg: "bg-red-100", border: "border-red-300" },
  alto: { label: "Impacto alto", color: "text-orange-800", bg: "bg-orange-100", border: "border-orange-300" },
  medio: { label: "Impacto medio", color: "text-amber-800", bg: "bg-amber-100", border: "border-amber-300" },
  bajo: { label: "Impacto bajo", color: "text-blue-800", bg: "bg-blue-100", border: "border-blue-300" },
};

const COMPLIANCE_LEVELS: Record<string, { color: string; bg: string; icon: typeof Shield }> = {
  Robusto: { color: "text-emerald-700", bg: "from-emerald-500 to-emerald-600", icon: ShieldCheck },
  Adecuado: { color: "text-blue-700", bg: "from-blue-500 to-blue-600", icon: Shield },
  Insuficiente: { color: "text-amber-700", bg: "from-amber-500 to-orange-500", icon: ShieldAlert },
  Crítico: { color: "text-red-700", bg: "from-red-500 to-rose-600", icon: ShieldX },
};

interface ResultsDashboardProps {
  result: AuditResult;
  language: "es" | "en" | "pt";
  onLanguageChange: (l: "es" | "en" | "pt") => void;
  onClose: () => void;
  onExportPDF: (lang: "es" | "en" | "pt") => Promise<void>;
  isExporting: boolean;
}

export function ResultsDashboard({
  result,
  language,
  onLanguageChange,
  onClose,
  onExportPDF,
  isExporting,
}: ResultsDashboardProps) {
  const level = COMPLIANCE_LEVELS[result.complianceLevel] || COMPLIANCE_LEVELS["Insuficiente"];
  const LevelIcon = level.icon;

  // Datos para el gauge de score
  const scoreData = [{ name: "Score", value: result.overallScore, fill: "var(--primary)" }];

  // Datos para el pie de distribución por status
  const statusCounts = Object.keys(STATUS_META).map((status) => ({
    name: STATUS_META[status].label,
    value: result.items.filter((it) => it.status === status).length,
    color: STATUS_META[status].color,
    status,
  })).filter((d) => d.value > 0);

  // Datos para el bar de severidad
  const sevCounts: Severity[] = ["critico", "alto", "medio", "bajo", "informativo"];
  const severityData = sevCounts.map((sev) => {
    const items = result.items.filter((it) => it.severity === sev);
    return {
      name: SEVERITY_META[sev].label,
      total: items.length,
      cumplen: items.filter((it) => it.status === "compliant").length,
      noCumplen: items.filter((it) => it.status === "non_compliant").length,
      parciales: items.filter((it) => it.status === "partial").length,
    };
  }).filter((d) => d.total > 0);

  return (
    <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-sm flex flex-col">
      {/* Header */}
      <div className={`bg-gradient-to-r ${level.bg} text-white p-5 shadow-premium`}>
        <div className="max-w-7xl mx-auto flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <div className="h-11 w-11 rounded-xl bg-white/15 backdrop-blur-sm flex items-center justify-center flex-shrink-0">
              <LevelIcon className="h-6 w-6" />
            </div>
            <div className="min-w-0">
              <h2 className="text-lg sm:text-xl font-bold truncate">{result.auditName}</h2>
              <p className="text-sm opacity-90 truncate">{result.framework} · {new Date(result.timestamp).toLocaleString("es-CL")}</p>
            </div>
          </div>
          <div className="flex items-center gap-2 flex-shrink-0">
            <Select value={language} onValueChange={(v) => onLanguageChange(v as "es" | "en" | "pt")}>
              <SelectTrigger className="w-32 sm:w-40 bg-white/15 border-white/30 text-white h-9">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {LANGUAGES.map((l) => (
                  <SelectItem key={l.code} value={l.code}>
                    {l.flag} {l.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Button
              onClick={() => onExportPDF(language)}
              disabled={isExporting}
              className="bg-white/20 hover:bg-white/30 text-white border-white/30 backdrop-blur-sm gap-2"
              size="sm"
            >
              {isExporting ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Download className="h-4 w-4" />
              )}
              <span className="hidden sm:inline">Exportar PDF</span>
            </Button>
            <Button
              onClick={onClose}
              variant="ghost"
              size="icon"
              className="bg-white/15 hover:bg-white/30 text-white h-9 w-9"
            >
              <X className="h-4 w-4" />
            </Button>
          </div>
        </div>
      </div>

      {/* Body */}
      <ScrollArea className="flex-1">
        <div className="max-w-7xl mx-auto p-4 sm:p-6 space-y-6">
          {/* P0.1: Banner de motor explícito cuando engine === "rules" */}
          {result.engine === "rules" && (
            <div
              role="alert"
              aria-live="polite"
              className="bg-amber-50 dark:bg-amber-950/30 border-l-4 border-amber-500 rounded-r-lg p-4 flex items-start gap-3"
            >
              <AlertCircle className="h-5 w-5 text-amber-600 dark:text-amber-400 flex-shrink-0 mt-0.5" />
              <div className="flex-1 min-w-0">
                <h3 className="font-semibold text-amber-900 dark:text-amber-200 text-sm">
                  Resultados generados por motor de reglas, sin IA
                </h3>
                <p className="text-xs text-amber-800 dark:text-amber-300 mt-1 leading-relaxed">
                  {result.engineReason ||
                    "No se ha configurado un proveedor de LLM (LLM_API_KEY). Los resultados son heurísticos y no constituyen una evaluación personalizada con IA."}
                </p>
                <p className="text-xs text-amber-700 dark:text-amber-400 mt-2">
                  Esta autoevaluación no es una auditoría independiente ni un dictamen de cumplimiento.
                </p>
              </div>
            </div>
          )}

          {/* P0.1: Info del motor cuando engine === "llm" */}
          {result.engine === "llm" && (
            <div className="bg-blue-50 dark:bg-blue-950/30 border border-blue-200 dark:border-blue-900 rounded-lg px-4 py-2 flex items-center gap-2 text-xs text-blue-800 dark:text-blue-300">
              <Sparkles className="h-3.5 w-3.5" />
              <span>
                Evaluación generada con IA ·{" "}
                <span className="font-mono">
                  {result.engineProvider || "unknown"}/{result.engineModel || "unknown"}
                </span>
                {result.durationMs ? ` · ${result.durationMs}ms` : ""}
              </span>
              {result.runId && (
                <span className="font-mono text-blue-600 dark:text-blue-400 ml-auto">
                  {result.runId}
                </span>
              )}
            </div>
          )}

          {/* KPIs row */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <Card className="shadow-premium border-border">
              <CardContent className="pt-6">
                <div className="text-xs uppercase tracking-wider text-muted-foreground mb-1">Score global</div>
                <div className={`text-3xl font-bold ${level.color}`}>{result.overallScore}<span className="text-base text-muted-foreground">/100</span></div>
                <div className={`text-sm font-medium ${level.color}`}>{result.complianceLevel}</div>
              </CardContent>
            </Card>
            <Card className="shadow-premium border-border">
              <CardContent className="pt-6">
                <div className="text-xs uppercase tracking-wider text-muted-foreground mb-1">Madurez alta</div>
                <div className="text-3xl font-bold text-emerald-700">
                  {result.items.filter((it) => it.status === "compliant").length}
                </div>
                <div className="text-sm text-muted-foreground">de {result.items.length} controles</div>
              </CardContent>
            </Card>
            <Card className="shadow-premium border-border">
              <CardContent className="pt-6">
                <div className="text-xs uppercase tracking-wider text-muted-foreground mb-1">Brechas</div>
                <div className="text-3xl font-bold text-red-700">
                  {result.items.filter((it) => it.status === "non_compliant").length}
                </div>
                <div className="text-sm text-muted-foreground">requieren acción</div>
              </CardContent>
            </Card>
            <Card className="shadow-premium border-border">
              <CardContent className="pt-6">
                <div className="text-xs uppercase tracking-wider text-muted-foreground mb-1">Críticas</div>
                <div className="text-3xl font-bold text-red-700">
                  {result.items.filter((it) => it.severity === "critico" && it.status !== "compliant").length}
                </div>
                <div className="text-sm text-muted-foreground">brechas críticas</div>
              </CardContent>
            </Card>
          </div>

          {/* Charts row */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
            {/* Gauge score */}
            <Card className="shadow-premium border-border">
              <CardHeader className="pb-2">
                <CardTitle className="text-base">Puntuación global</CardTitle>
                <CardDescription className="text-xs">Ponderada por severidad</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="h-44">
                  <ResponsiveContainer width="100%" height="100%">
                    <RadialBarChart
                      innerRadius="65%"
                      outerRadius="100%"
                      data={scoreData}
                      startAngle={90}
                      endAngle={90 - (result.overallScore / 100) * 360}
                    >
                      <PolarGrid />
                      <RadialBar background dataKey="value" cornerRadius={10} />
                    </RadialBarChart>
                  </ResponsiveContainer>
                </div>
                <div className="text-center -mt-24 relative">
                  <div className={`text-4xl font-bold ${level.color}`}>{result.overallScore}</div>
                  <div className="text-xs text-muted-foreground">/100</div>
                </div>
                <div className="h-12" />
              </CardContent>
            </Card>

            {/* Pie de status */}
            <Card className="shadow-premium border-border">
              <CardHeader className="pb-2">
                <CardTitle className="text-base">Distribución de controles</CardTitle>
                <CardDescription className="text-xs">Por estado de cumplimiento</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="h-48">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={statusCounts}
                        dataKey="value"
                        nameKey="name"
                        cx="50%"
                        cy="50%"
                        outerRadius={70}
                        innerRadius={40}
                        paddingAngle={2}
                        label={({ name, value }) => value > 0 ? `${name}: ${value}` : ""}
                        labelLine={false}
                        style={{ fontSize: "11px" }}
                      >
                        {statusCounts.map((entry) => (
                          <Cell key={entry.status} fill={entry.color} />
                        ))}
                      </Pie>
                      <Tooltip
                        contentStyle={{
                          background: "var(--card)",
                          border: "1px solid var(--border)",
                          borderRadius: "8px",
                          fontSize: "12px",
                        }}
                      />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
              </CardContent>
            </Card>

            {/* Bar de severidad */}
            <Card className="shadow-premium border-border">
              <CardHeader className="pb-2">
                <CardTitle className="text-base">Por severidad</CardTitle>
                <CardDescription className="text-xs">Controles por nivel de riesgo</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="h-48">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={severityData} layout="horizontal" margin={{ top: 10, right: 0, left: -20, bottom: 0 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="oklch(0.92 0.01 230)" vertical={false} />
                      <XAxis dataKey="name" tick={{ fontSize: 10 }} axisLine={false} tickLine={false} />
                      <YAxis tick={{ fontSize: 10 }} axisLine={false} tickLine={false} allowDecimals={false} />
                      <Tooltip
                        contentStyle={{
                          background: "var(--card)",
                          border: "1px solid var(--border)",
                          borderRadius: "8px",
                          fontSize: "12px",
                        }}
                      />
                      <Legend wrapperStyle={{ fontSize: "10px" }} />
                      <Bar dataKey="cumplen" stackId="a" name="Madurez alta" fill="oklch(0.65 0.15 155)" radius={[0, 0, 0, 0]} />
                      <Bar dataKey="parciales" stackId="a" name="Parcial" fill="oklch(0.75 0.15 75)" radius={[0, 0, 0, 0]} />
                      <Bar dataKey="noCumplen" stackId="a" name="Brechas" fill="oklch(0.60 0.22 25)" radius={[4, 4, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Resumen + acciones */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <Card className="shadow-premium border-border">
              <CardHeader>
                <CardTitle className="text-base flex items-center gap-2">
                  <FileText className="h-4 w-4 text-primary" />
                  Resumen ejecutivo
                </CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-sm leading-relaxed text-foreground/90">{result.summary}</p>
              </CardContent>
            </Card>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Card className="shadow-premium border-l-4 border-l-red-500 border-border">
                <CardHeader>
                  <CardTitle className="text-base flex items-center gap-2 text-red-700">
                    <AlertTriangle className="h-4 w-4" />
                    Acciones críticas
                  </CardTitle>
                  <CardDescription className="text-xs">Implementar en 7 días</CardDescription>
                </CardHeader>
                <CardContent>
                  <ol className="space-y-2 text-sm">
                    {result.criticalActions.length === 0 && (
                      <li className="text-muted-foreground italic">Sin acciones críticas identificadas</li>
                    )}
                    {result.criticalActions.map((a, i) => (
                      <li key={i} className="flex gap-2">
                        <span className="text-red-700 font-bold flex-shrink-0">{i + 1}.</span>
                        <span>{a}</span>
                      </li>
                    ))}
                  </ol>
                </CardContent>
              </Card>

              <Card className="shadow-premium border-l-4 border-l-amber-500 border-border">
                <CardHeader>
                  <CardTitle className="text-base flex items-center gap-2 text-amber-700">
                    <Lightbulb className="h-4 w-4" />
                    Quick wins
                  </CardTitle>
                  <CardDescription className="text-xs">Implementar en 30 días</CardDescription>
                </CardHeader>
                <CardContent>
                  <ol className="space-y-2 text-sm">
                    {result.quickWins.length === 0 && (
                      <li className="text-muted-foreground italic">Sin quick wins identificados</li>
                    )}
                    {result.quickWins.map((a, i) => (
                      <li key={i} className="flex gap-2">
                        <span className="text-amber-700 font-bold flex-shrink-0">{i + 1}.</span>
                        <span>{a}</span>
                      </li>
                    ))}
                  </ol>
                </CardContent>
              </Card>
            </div>
          </div>

          {/* Escenarios de Ataque Posibles */}
          {result.attackScenarios && result.attackScenarios.length > 0 && (
            <Card className="shadow-premium border-l-4 border-l-red-500 border-border overflow-hidden">
              <CardHeader className="bg-gradient-to-r from-red-50 to-orange-50 dark:from-red-950/30 dark:to-orange-950/30">
                <CardTitle className="text-base flex items-center gap-2 text-red-800 dark:text-red-300">
                  <Crosshair className="h-5 w-5" />
                  Escenarios de Ataque Posibles
                </CardTitle>
                <CardDescription className="text-xs">
                  {result.attackScenarios.length} escenarios{" "}
                  {result.engine === "llm"
                    ? "generados por IA basados en las brechas detectadas"
                    : "generados por motor de reglas basados en controles críticos no cumplidos"}{" "}
                  · vectores concretos que un atacante podría explotar
                </CardDescription>
              </CardHeader>
              <CardContent className="pt-4 space-y-3">
                {result.attackScenarios.map((scenario, i) => {
                  const prob = ATTACK_PROBABILITY_META[scenario.probability] || ATTACK_PROBABILITY_META.media;
                  const imp = ATTACK_IMPACT_META[scenario.impact] || ATTACK_IMPACT_META.alto;
                  const ProbIcon = prob.icon;
                  return (
                    <motion.div
                      key={scenario.id}
                      initial={{ opacity: 0, y: 8 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: Math.min(i * 0.05, 0.5) }}
                      className="border border-border rounded-xl overflow-hidden bg-card hover:shadow-premium-hover transition-shadow"
                    >
                      {/* Header del escenario */}
                      <div className="bg-muted/40 px-4 py-3 border-b border-border">
                        <div className="flex items-start justify-between gap-3">
                          <div className="flex items-start gap-3 flex-1 min-w-0">
                            <div className="h-8 w-8 rounded-lg bg-red-100 dark:bg-red-950/50 flex items-center justify-center flex-shrink-0">
                              <Target className="h-4 w-4 text-red-700 dark:text-red-400" />
                            </div>
                            <div className="min-w-0">
                              <div className="flex items-center gap-2 mb-0.5 flex-wrap">
                                <span className="text-xs font-mono text-muted-foreground">{scenario.id}</span>
                              </div>
                              <h4 className="font-semibold text-sm leading-tight">{scenario.title}</h4>
                            </div>
                          </div>
                          <div className="flex flex-col gap-1.5 items-end flex-shrink-0">
                            <Badge variant="outline" className={`${prob.bg} ${prob.color} ${prob.border} border gap-1`}>
                              <ProbIcon className="h-3 w-3" />
                              {prob.label}
                            </Badge>
                            <Badge variant="outline" className={`${imp.bg} ${imp.color} ${imp.border} border`}>
                              {imp.label}
                            </Badge>
                          </div>
                        </div>
                      </div>
                      {/* Body del escenario */}
                      <div className="px-4 py-3 space-y-2.5 text-xs">
                        <div>
                          <div className="flex items-center gap-1.5 text-muted-foreground mb-0.5">
                            <Zap className="h-3 w-3" />
                            <span className="font-semibold uppercase tracking-wider text-[10px]">Vector de ataque</span>
                          </div>
                          <p className="text-foreground/85 leading-relaxed">{scenario.vector}</p>
                        </div>
                        <div>
                          <div className="flex items-center gap-1.5 text-muted-foreground mb-0.5">
                            <Lock className="h-3 w-3" />
                            <span className="font-semibold uppercase tracking-wider text-[10px]">Prerrequisitos del atacante</span>
                          </div>
                          <p className="text-foreground/85 leading-relaxed">{scenario.prerequisites}</p>
                        </div>
                        <div>
                          <div className="flex items-center gap-1.5 text-muted-foreground mb-1">
                            <AlertCircle className="h-3 w-3" />
                            <span className="font-semibold uppercase tracking-wider text-[10px]">Activos afectados</span>
                          </div>
                          <div className="flex flex-wrap gap-1">
                            {scenario.affectedAssets.map((asset, idx) => (
                              <Badge key={idx} variant="secondary" className="text-[10px] py-0.5">
                                {asset}
                              </Badge>
                            ))}
                          </div>
                        </div>
                        <div>
                          <div className="flex items-center gap-1.5 text-muted-foreground mb-0.5">
                            <Shield className="h-3 w-3" />
                            <span className="font-semibold uppercase tracking-wider text-[10px]">Mitigación recomendada</span>
                          </div>
                          <p className="text-foreground/85 leading-relaxed">{scenario.mitigation}</p>
                        </div>
                        {scenario.linkedControls && scenario.linkedControls.length > 0 && (
                          <div className="pt-2 border-t border-border">
                            <div className="flex items-center gap-1.5 text-muted-foreground mb-1">
                              <ArrowRight className="h-3 w-3" />
                              <span className="font-semibold uppercase tracking-wider text-[10px]">Controles explotados</span>
                            </div>
                            <div className="flex flex-wrap gap-1">
                              {scenario.linkedControls.map((ctrlId) => {
                                const item = result.items.find((it) => it.id === ctrlId);
                                return (
                                  <Badge key={ctrlId} variant="outline" className="text-[10px] py-0.5 font-mono bg-muted">
                                    {ctrlId}{item ? ` · ${item.label.substring(0, 30)}${item.label.length > 30 ? "…" : ""}` : ""}
                                  </Badge>
                                );
                              })}
                            </div>
                          </div>
                        )}
                      </div>
                    </motion.div>
                  );
                })}
              </CardContent>
            </Card>
          )}

          {/* Detalle de controles */}
          <Card className="shadow-premium border-border">
            <CardHeader>
              <CardTitle className="text-base">Detalle de controles auditados</CardTitle>
              <CardDescription className="text-xs">
                {result.items.length} controles evaluados · ordenados por severidad
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                {result.items
                  .slice()
                  .sort((a, b) => {
                    const order: Severity[] = ["critico", "alto", "medio", "bajo", "informativo"];
                    const statusOrder = ["non_compliant", "partial", "compliant", "not_applicable"];
                    const sevDiff = order.indexOf(a.severity) - order.indexOf(b.severity);
                    if (sevDiff !== 0) return sevDiff;
                    return statusOrder.indexOf(a.status) - statusOrder.indexOf(b.status);
                  })
                  .map((item, i) => {
                    const sev = SEVERITY_META[item.severity];
                    const StatusIcon = STATUS_META[item.status].icon;
                    return (
                      <motion.div
                        key={item.id}
                        initial={{ opacity: 0, y: 8 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: Math.min(i * 0.03, 0.6) }}
                        className="border border-border rounded-xl p-4 bg-card hover:shadow-premium-hover transition-shadow"
                      >
                        <div className="flex items-start justify-between gap-3 mb-2">
                          <div className="flex items-center gap-2 flex-wrap min-w-0">
                            <Badge
                              variant="outline"
                              className={`${sev.bg} ${sev.color} ${sev.border} border`}
                            >
                              {sev.label}
                            </Badge>
                            <Badge
                              variant="outline"
                              className="bg-card"
                            >
                              <StatusIcon className={`h-3 w-3 mr-1 ${
                                item.status === "compliant" ? "text-emerald-700" :
                                item.status === "partial" ? "text-amber-700" :
                                item.status === "non_compliant" ? "text-red-700" :
                                "text-muted-foreground"
                              }`} />
                              {STATUS_META[item.status].label}
                            </Badge>
                          </div>
                          <span className="text-xs text-muted-foreground font-mono">{item.id}</span>
                        </div>
                        <h4 className="font-semibold text-sm mb-1">{item.label}</h4>
                        <p className="text-xs text-foreground/80 mb-2">{item.findings}</p>
                        <div className="bg-muted/50 rounded-lg p-2.5 text-xs">
                          <span className="font-semibold text-primary">Recomendación: </span>
                          <span className="text-foreground/80">{item.recommendation}</span>
                        </div>
                      </motion.div>
                    );
                  })}
              </div>
            </CardContent>
          </Card>
        </div>
      </ScrollArea>
    </div>
  );
}
