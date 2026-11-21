import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import {
  executeLLM,
  parseLLMOutput,
  type LLMAuditOutput,
  type LLMEngine,
} from "@/lib/llm";
import {
  ALL_AUDITS,
  SEVERITY_META,
  type Severity,
  type AttackScenario,
} from "@/lib/audits";

export const runtime = "nodejs";
export const maxDuration = 60;

// ─────────────────────────────────────────────────────────────
// Schemas de validación de entrada (P0.2 + P0.1)
// ─────────────────────────────────────────────────────────────

const answerValueSchema = z.union([z.string(), z.array(z.string())]);

const auditRequestSchema = z.object({
  auditId: z.string().min(1, "auditId es obligatorio"),
  answers: z.record(z.string(), answerValueSchema),
  language: z.enum(["es", "en", "pt"]).optional().default("es"),
});

// ─────────────────────────────────────────────────────────────
// Tipos
// ─────────────────────────────────────────────────────────────

interface AuditItemResult {
  id: string;
  label: string;
  severity: Severity;
  status: "compliant" | "partial" | "non_compliant" | "not_applicable";
  score: number;
  findings: string;
  evidence: string;
  recommendation: string;
  weight: number;
  contribution: number;
}

interface AuditResult {
  auditId: string;
  auditName: string;
  framework: string;
  timestamp: string;
  questionnaireVersion: string;
  runId: string;
  overallScore: number;
  complianceLevel: string;
  summary: string;
  items: AuditItemResult[];
  distribution: { severity: Severity; status: string; count: number; count_status: number }[];
  quickWins: string[];
  criticalActions: string[];
  attackScenarios: AttackScenario[];
  engine: LLMEngine;
  engineProvider?: string;
  engineModel?: string;
  engineReason?: string;
  durationMs: number;
}

const STATUS_SCORES: Record<AuditItemResult["status"], number> = {
  compliant: 1,
  partial: 0.5,
  non_compliant: 0,
  not_applicable: 1, // no penaliza
};

const LANGUAGE_PROMPTS: Record<string, string> = {
  es: "Responde en español de Chile, formal y técnico, orientado a PyMEs.",
  en: "Respond in English, formal and technical, oriented to SMEs.",
  pt: "Responda em português do Brasil, formal e técnico, orientado a PMEs.",
};

// Versión del cuestionario (para trazabilidad, P0.3)
const QUESTIONNAIRE_VERSION = "2026.01-p0.1";

// ─────────────────────────────────────────────────────────────
// POST /api/audit
// ─────────────────────────────────────────────────────────────

export async function POST(req: NextRequest) {
  const startTs = Date.now();

  // 1. Validar entrada con Zod
  let body: z.infer<typeof auditRequestSchema>;
  try {
    const raw = await req.json();
    body = auditRequestSchema.parse(raw);
  } catch (err: any) {
    return NextResponse.json(
      {
        error: "Solicitud inválida",
        details: err?.issues || err?.message,
      },
      { status: 400 }
    );
  }

  const { auditId, answers, language } = body;

  // 2. Validar que answers no esté vacío
  const answerKeys = Object.keys(answers);
  if (answerKeys.length === 0) {
    return NextResponse.json(
      {
        error: "Faltan respuestas",
        details: "El objeto 'answers' está vacío. Se requiere al menos una respuesta.",
      },
      { status: 400 }
    );
  }

  // 3. Validar que el auditId exista
  const audit = ALL_AUDITS.find((a) => a.id === auditId);
  if (!audit) {
    return NextResponse.json(
      { error: "Auditoría no encontrada", auditId },
      { status: 404 }
    );
  }

  // 4. Validar que las preguntas obligatorias estén respondidas
  const missingRequired: string[] = [];
  for (const q of audit.wizardQuestions) {
    if (q.required) {
      const val = answers[q.id];
      if (!val || (Array.isArray(val) && val.length === 0) || (typeof val === "string" && !val.trim())) {
        missingRequired.push(q.id);
      }
    }
  }
  if (missingRequired.length > 0) {
    return NextResponse.json(
      {
        error: "Faltan respuestas obligatorias",
        missingFields: missingRequired,
      },
      { status: 400 }
    );
  }

  // 5. Construir prompts
  const itemsPrompt = audit.checklist
    .map(
      (c, i) =>
        `${i + 1}. [${c.severity.toUpperCase()}] ${c.label}\n   Descripción: ${c.description}\n   Recomendación base: ${c.recommendation}`
    )
    .join("\n\n");

  const answersText = Object.entries(answers)
    .map(([k, v]) => `- ${k}: ${Array.isArray(v) ? v.join(", ") : v}`)
    .join("\n");

  const langInstruction = LANGUAGE_PROMPTS[language] || LANGUAGE_PROMPTS.es;

  const systemPrompt =
    "Eres un auditor experto en IA y ciberseguridad. Respondes SIEMPRE en JSON válido, sin markdown, sin texto adicional. " +
    "Nunca afirmas cumplimiento si no hay evidencia. Usa lenguaje de 'nivel de madurez observado', no 'cumples/no cumples'.";

  const userPrompt = `Eres un auditor senior de IA y ciberseguridad. ${langInstruction}

CONTEXTO DE LA ORGANIZACIÓN (autodeclarado, no verificado):
${answersText}

AUDITORÍA A REALIZAR:
- Nombre: ${audit.name}
- Marco: ${audit.framework}
- Versión del cuestionario: ${QUESTIONNAIRE_VERSION}

CHECKLIST DE EVALUACIÓN (${audit.checklist.length} ítems):
${itemsPrompt}

INSTRUCCIONES:
Para CADA ítem del checklist, evalúa el estado basándote en las respuestas del contexto. Devuelve EXCLUSIVAMENTE un JSON válido con esta estructura exacta:

{
  "items": [
    {
      "id": "<id del ítem, ej gov-1>",
      "status": "compliant" | "partial" | "non_compliant" | "not_applicable",
      "findings": "<2-3 frases con el análisis específico de la organización, lenguaje de 'nivel de madurez observado' no 'cumple/no cumple'>",
      "evidence": "<qué evidencia se necesita o ya existe>",
      "recommendation": "<recomendación adaptada al contexto>"
    }
  ],
  "summary": "<párrafo de 4-6 frases resumiendo el estado general>",
  "quickWins": ["<3 acciones rápidas de implementar en 30 días>"],
  "criticalActions": ["<3 acciones críticas de implementar en 7 días>"],
  "attackScenarios": [
    {
      "id": "atk-1",
      "title": "<nombre corto del escenario>",
      "vector": "<cómo ejecuta el ataque el atacante>",
      "affectedAssets": ["<lista de activos comprometidos>"],
      "prerequisites": "<qué necesita el atacante>",
      "probability": "alta" | "media" | "baja",
      "impact": "critico" | "alto" | "medio" | "bajo",
      "mitigation": "<cómo mitigar este ataque específico>",
      "linkedControls": ["<ids de controles no cumplidos>"]
    }
  ]
}

REGLAS:
- Status "compliant": el contexto demuestra que el control está implementado y verificado.
- Status "partial": el control existe pero falta madurez, documentación o cobertura.
- Status "non_compliant": el control no existe o es inefectivo.
- Status "not_applicable": el control no aplica (raro).
- Considera el tamaño de la organización: las PyMEs no requieren la madurez de una banca.
- NO inventes detalles que no estén en las respuestas; sé específico y accionable.
- Si no hay controles no cumplidos relevantes, devuelve attackScenarios: [].

ESCENARIOS DE ATAQUE:
- Genera entre 0 y 5 escenarios según corresponda a las brechas reales.
- Probabilidad "alta" si los prerequisitos son triviales y la brecha es crítica.
- Impacto "critico" si afecta datos sensibles, continuidad o reputación gravemente.
- Cada escenario debe vincular linkedControls a IDs reales del checklist.`;

  // 6. Ejecutar LLM con degradación declarada
  const llmResponse = await executeLLM(systemPrompt, userPrompt);

  let parsed: LLMAuditOutput | null = null;
  if (llmResponse.engine === "llm" && llmResponse.content) {
    parsed = parseLLMOutput(llmResponse.content);
    if (!parsed) {
      // El LLM respondió pero no pasó validación → degradar a reglas
      console.error("[LLM] Output invalid, falling back to rules engine");
    }
  }

  // 7. Si no hay salida válida del LLM, usar motor de reglas determinístico
  const usingRules = !parsed;
  if (usingRules) {
    parsed = generateRuleBasedAssessment(audit, answers);
  }
  // Asegurar que parsed no es null después del fallback
  const output: LLMAuditOutput = parsed!;

  // 8. Combinar resultados del LLM con metadata del checklist
  const items: AuditItemResult[] = audit.checklist.map((checkItem) => {
    const llmItem = output.items.find((i) => i.id === checkItem.id);
    const status = llmItem?.status || "non_compliant";
    const weight = SEVERITY_META[checkItem.severity].score;
    const score = STATUS_SCORES[status] ?? 0;
    const contribution = (score * weight) / 100;

    return {
      id: checkItem.id,
      label: checkItem.label,
      severity: checkItem.severity,
      status,
      score: Math.round(score * 100),
      findings:
        llmItem?.findings ||
        `No se pudo evaluar el control "${checkItem.label}" con la información proporcionada. Se requiere evidencia documental.`,
      evidence:
        llmItem?.evidence || "Solicitar evidencia documental al responsable del área.",
      recommendation: llmItem?.recommendation || checkItem.recommendation,
      weight,
      contribution: Math.round(contribution * 100) / 100,
    };
  });

  // 9. Calcular score ponderado por severidad
  // Ponderación: critico x4, alto x3, medio x2, bajo x1, informativo x1
  // Esto ya está reflejado en SEVERITY_META.score (10, 7, 4, 2, 1)
  // Pero aplicamos la ponderación del prompt P0.2:
  const SEVERITY_WEIGHT: Record<Severity, number> = {
    critico: 4,
    alto: 3,
    medio: 2,
    bajo: 1,
    informativo: 1,
  };

  const totalWeight = items.reduce(
    (sum, it) => sum + SEVERITY_WEIGHT[it.severity],
    0
  );
  const weightedSum = items.reduce(
    (sum, it) => sum + STATUS_SCORES[it.status] * SEVERITY_WEIGHT[it.severity],
    0
  );
  const overallScore = totalWeight > 0 ? Math.round((weightedSum / totalWeight) * 100) : 0;

  // 10. Nivel de cumplimiento (lenguaje de madurez, no "cumples")
  let complianceLevel: string;
  if (overallScore >= 85) complianceLevel = "Madurez robusta";
  else if (overallScore >= 65) complianceLevel = "Madurez adecuada";
  else if (overallScore >= 40) complianceLevel = "Madurez insuficiente";
  else complianceLevel = "Madurez crítica";

  // 11. Distribución por severidad y status
  const severities: Severity[] = ["critico", "alto", "medio", "bajo", "informativo"];
  const distribution = severities
    .map((sev) => {
      const sevItems = items.filter((it) => it.severity === sev);
      const statuses = ["compliant", "partial", "non_compliant", "not_applicable"];
      return statuses.map((status) => ({
        severity: sev,
        status,
        count: sevItems.length,
        count_status: sevItems.filter((it) => it.status === status).length,
      }));
    })
    .flat();

  // 12. Generar runId reproducible (hash simple del payload)
  const runId = generateRunId(auditId, answers, QUESTIONNAIRE_VERSION);

  // 13. Construir resultado final
  const result: AuditResult = {
    auditId: audit.id,
    auditName: audit.name,
    framework: audit.framework,
    timestamp: new Date().toISOString(),
    questionnaireVersion: QUESTIONNAIRE_VERSION,
    runId,
    overallScore,
    complianceLevel,
    summary: output.summary || `Auditoría completada. Score general: ${overallScore}%.`,
    items,
    distribution,
    quickWins: output.quickWins || [],
    criticalActions: output.criticalActions || [],
    attackScenarios: output.attackScenarios || [],
    engine: usingRules ? "rules" : llmResponse.engine,
    engineProvider: usingRules ? undefined : llmResponse.engineProvider,
    engineModel: usingRules ? undefined : llmResponse.engineModel,
    engineReason: usingRules
      ? "Resultados generados por motor de reglas determinístico (sin IA). No constituyen evaluación personalizada. Configure LLM_API_KEY para habilitar IA."
      : undefined,
    durationMs: Date.now() - startTs,
  };

  return NextResponse.json(result);
}

// ─────────────────────────────────────────────────────────────
// Motor de reglas determinístico (fallback declarado, P0.1)
// ─────────────────────────────────────────────────────────────

function generateRuleBasedAssessment(
  audit: (typeof ALL_AUDITS)[number],
  answers: Record<string, string | string[]>
): LLMAuditOutput {
  // Heurística simple pero honesta:
  // - Si la organización declara que tiene política documentada → partial
  // - Si declara que no tiene → non_compliant
  // - Si no responde sobre política → non_compliant

  const hasDocumentedPolicy = Object.entries(answers).some(([k, v]) => {
    if (k.toLowerCase().includes("policy") || k.toLowerCase().includes("politica") || k.toLowerCase().includes("programa")) {
      const val = Array.isArray(v) ? v.join(" ") : v;
      return val.toLowerCase().includes("documentada") || val.toLowerCase().includes("sí, document");
    }
    return false;
  });

  const hasInformalPolicy = Object.entries(answers).some(([k, v]) => {
    if (k.toLowerCase().includes("policy") || k.toLowerCase().includes("politica") || k.toLowerCase().includes("programa")) {
      const val = Array.isArray(v) ? v.join(" ") : v;
      return val.toLowerCase().includes("informal") || val.toLowerCase().includes("parcial");
    }
    return false;
  });

  const defaultStatus: AuditItemResult["status"] = hasDocumentedPolicy
    ? "partial"
    : hasInformalPolicy
    ? "partial"
    : "non_compliant";

  return {
    items: audit.checklist.map((c) => ({
      id: c.id,
      status: defaultStatus,
      findings: `Evaluación heurística (motor de reglas, sin IA). El control "${c.label}" se evalúa como "${defaultStatus}" basándose en las respuestas de contexto. Se requiere evidencia documental y revisión por un auditor humano para confirmar.`,
      evidence: `Solicitar evidencia documental del control "${c.label}" al responsable del área.`,
      recommendation: c.recommendation,
    })),
    summary: `La autoevaluación se ejecutó con el motor de reglas (sin IA). Los resultados son indicativos y deben verificarse manualmente con evidencia documental. La organización debe revisar cada control y mejorar la documentación. Para obtener una evaluación personalizada con IA, configure la variable de entorno LLM_API_KEY.`,
    quickWins: [
      "Documentar formalmente la política aplicable",
      "Crear un inventario básico de sistemas y activos",
      "Designar un responsable formal del área",
    ],
    criticalActions: [
      "Identificar y suspender prácticas no autorizadas",
      "Revisar acceso a datos sensibles",
      "Establecer un canal de reporte de incidentes",
    ],
    attackScenarios: audit.checklist
      .filter((c) => c.severity === "critico")
      .slice(0, 3)
      .map((ctrl, idx) => ({
        id: `atk-${idx + 1}`,
        title: `Explotación de ausencia de: ${ctrl.label}`,
        vector: `Un atacante podría aprovechar la falta de "${ctrl.label.toLowerCase()}" para comprometer activos. Vector específico requiere análisis manual por auditor certificado.`,
        affectedAssets: ["Datos de la organización", "Sistemas internos", "Reputación"],
        prerequisites: "Acceso inicial o conocimiento de procesos internos.",
        probability: "media" as const,
        impact: "alto" as const,
        mitigation: ctrl.recommendation,
        linkedControls: [ctrl.id],
      })),
  };
}

// Genera un ID de corrida reproducible a partir del payload
function generateRunId(
  auditId: string,
  answers: Record<string, string | string[]>,
  version: string
): string {
  const payload = JSON.stringify({ auditId, answers, version });
  // Simple hash (no criptográfico, solo para identificación)
  let hash = 0;
  for (let i = 0; i < payload.length; i++) {
    const char = payload.charCodeAt(i);
    hash = ((hash << 5) - hash) + char;
    hash = hash & hash;
  }
  const hashHex = Math.abs(hash).toString(16).padStart(8, "0");
  const timestamp = Date.now().toString(36);
  return `run-${timestamp}-${hashHex}`;
}
