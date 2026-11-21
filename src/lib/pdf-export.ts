"use client";

import jsPDF from "jspdf";
import type { AuditResult } from "@/components/results-dashboard";
import { SEVERITY_META, type Severity } from "@/lib/audits";

type Lang = "es" | "en" | "pt";

const TRANSLATIONS: Record<Lang, {
  title: string;
  subtitle: string;
  generated: string;
  framework: string;
  overallScore: string;
  complianceLevel: string;
  summary: string;
  criticalActions: string;
  quickWins: string;
  attackScenarios: string;
  attackScenarioSubtitle: string;
  attackVector: string;
  attackPrereq: string;
  attackAssets: string;
  attackMitigation: string;
  attackLinkedControls: string;
  attackProbability: Record<string, string>;
  attackImpact: Record<string, string>;
  controlsDetail: string;
  severity: string;
  status: string;
  findings: string;
  recommendation: string;
  evidence: string;
  page: string;
  of: string;
  poweredBy: string;
  disclaimer: string;
  coverLegend: string;
  engineLabel: string;
  engineRules: string;
  runIdLabel: string;
  questionnaireVersionLabel: string;
  statusLabels: Record<string, string>;
  severityLabels: Record<Severity, string>;
  levelLabels: Record<string, string>;
}> = {
  es: {
    title: "Informe de Autoevaluación de IA",
    subtitle: "CyberCheck · Plataforma de Auditoría de Inteligencia Artificial",
    generated: "Generado el",
    framework: "Marco de referencia",
    overallScore: "Puntuación global",
    complianceLevel: "Nivel de madurez",
    summary: "Resumen ejecutivo",
    criticalActions: "Acciones críticas (7 días)",
    quickWins: "Quick wins (30 días)",
    attackScenarios: "Escenarios de Ataque Posibles",
    attackScenarioSubtitle: "Vectores concretos que un atacante podría explotar dadas las brechas detectadas",
    attackVector: "Vector de ataque",
    attackPrereq: "Prerrequisitos del atacante",
    attackAssets: "Activos afectados",
    attackMitigation: "Mitigación recomendada",
    attackLinkedControls: "Controles explotados",
    attackProbability: { alta: "Probabilidad alta", media: "Probabilidad media", baja: "Probabilidad baja" },
    attackImpact: { critico: "Impacto crítico", alto: "Impacto alto", medio: "Impacto medio", bajo: "Impacto bajo" },
    controlsDetail: "Detalle de controles auditados",
    severity: "Severidad",
    status: "Estado de madurez",
    findings: "Hallazgos",
    recommendation: "Recomendación",
    evidence: "Evidencia",
    page: "Página",
    of: "de",
    poweredBy: "Generado con CyberCheck",
    disclaimer: "Autoevaluación de madurez. No es auditoría independiente ni dictamen de cumplimiento.",
    coverLegend: "AUTOEVALUACIÓN DE MADUREZ · No es una auditoría independiente ni un dictamen de cumplimiento.",
    engineLabel: "Motor de evaluación",
    engineRules: "Reglas determinísticas (sin IA)",
    runIdLabel: "ID de corrida",
    questionnaireVersionLabel: "Versión del cuestionario",
    statusLabels: {
      compliant: "Madurez alta",
      partial: "Madurez parcial",
      non_compliant: "Brecha identificada",
      not_applicable: "No aplica",
    },
    severityLabels: {
      critico: "Crítico",
      alto: "Alto",
      medio: "Medio",
      bajo: "Bajo",
      informativo: "Informativo",
    },
    levelLabels: {
      Robusto: "Madurez robusta",
      Adecuado: "Madurez adecuada",
      Insuficiente: "Madurez insuficiente",
      Crítico: "Madurez crítica",
      "Madurez robusta": "Madurez robusta",
      "Madurez adecuada": "Madurez adecuada",
      "Madurez insuficiente": "Madurez insuficiente",
      "Madurez crítica": "Madurez crítica",
    },
  },
  en: {
    title: "AI Self-Assessment Report",
    subtitle: "CyberCheck · AI Auditing Platform",
    generated: "Generated on",
    framework: "Framework",
    overallScore: "Overall score",
    complianceLevel: "Maturity level",
    summary: "Executive summary",
    criticalActions: "Critical actions (7 days)",
    quickWins: "Quick wins (30 days)",
    attackScenarios: "Possible Attack Scenarios",
    attackScenarioSubtitle: "Concrete vectors an attacker could exploit given the detected gaps",
    attackVector: "Attack vector",
    attackPrereq: "Attacker prerequisites",
    attackAssets: "Affected assets",
    attackMitigation: "Recommended mitigation",
    attackLinkedControls: "Exploited controls",
    attackProbability: { alta: "High probability", media: "Medium probability", baja: "Low probability" },
    attackImpact: { critico: "Critical impact", alto: "High impact", medio: "Medium impact", bajo: "Low impact" },
    controlsDetail: "Audited controls detail",
    severity: "Severity",
    status: "Maturity status",
    findings: "Findings",
    recommendation: "Recommendation",
    evidence: "Evidence",
    page: "Page",
    of: "of",
    poweredBy: "Generated with CyberCheck",
    disclaimer: "Self-assessment of maturity. Not an independent audit nor a compliance opinion.",
    coverLegend: "SELF-ASSESSMENT OF MATURITY · Not an independent audit nor a compliance opinion.",
    engineLabel: "Evaluation engine",
    engineRules: "Deterministic rules (no AI)",
    runIdLabel: "Run ID",
    questionnaireVersionLabel: "Questionnaire version",
    statusLabels: {
      compliant: "High maturity",
      partial: "Partial maturity",
      non_compliant: "Gap identified",
      not_applicable: "Not applicable",
    },
    severityLabels: {
      critico: "Critical",
      alto: "High",
      medio: "Medium",
      bajo: "Low",
      informativo: "Informational",
    },
    levelLabels: {
      Robusto: "Robust maturity",
      Adecuado: "Adequate maturity",
      Insuficiente: "Insufficient maturity",
      Crítico: "Critical maturity",
      "Madurez robusta": "Robust maturity",
      "Madurez adecuada": "Adequate maturity",
      "Madurez insuficiente": "Insufficient maturity",
      "Madurez crítica": "Critical maturity",
    },
  },
  pt: {
    title: "Relatório de Autoavaliação de IA",
    subtitle: "CyberCheck · Plataforma de Auditoria de Inteligência Artificial",
    generated: "Gerado em",
    framework: "Framework",
    overallScore: "Pontuação global",
    complianceLevel: "Nível de maturidade",
    summary: "Resumo executivo",
    criticalActions: "Ações críticas (7 dias)",
    quickWins: "Quick wins (30 dias)",
    attackScenarios: "Cenários de Ataque Possíveis",
    attackScenarioSubtitle: "Vetores concretos que um atacante poderia explorar dadas as brechas detectadas",
    attackVector: "Vetor de ataque",
    attackPrereq: "Pré-requisitos do atacante",
    attackAssets: "Ativos afetados",
    attackMitigation: "Mitigação recomendada",
    attackLinkedControls: "Controles explorados",
    attackProbability: { alta: "Probabilidade alta", media: "Probabilidade média", baixa: "Probabilidade baixa" },
    attackImpact: { critico: "Impacto crítico", alto: "Impacto alto", medio: "Impacto médio", baixa: "Impacto baixo" },
    controlsDetail: "Detalhe dos controles auditados",
    severity: "Severidade",
    status: "Estado de maturidade",
    findings: "Constatações",
    recommendation: "Recomendação",
    evidence: "Evidência",
    page: "Página",
    of: "de",
    poweredBy: "Gerado com CyberCheck",
    disclaimer: "Autoavaliação de maturidade. Não é auditoria independente nem opinião de conformidade.",
    coverLegend: "AUTOAVALIAÇÃO DE MATURIDADE · Não é auditoria independente nem opinião de conformidade.",
    engineLabel: "Motor de avaliação",
    engineRules: "Regras determinísticas (sem IA)",
    runIdLabel: "ID da execução",
    questionnaireVersionLabel: "Versão do questionário",
    statusLabels: {
      compliant: "Maturidade alta",
      partial: "Maturidade parcial",
      non_compliant: "Brecha identificada",
      not_applicable: "Não aplicável",
    },
    severityLabels: {
      critico: "Crítico",
      alto: "Alto",
      medio: "Médio",
      bajo: "Baixo",
      informativo: "Informativo",
    },
    levelLabels: {
      Robusto: "Maturidade robusta",
      Adecuado: "Maturidade adequada",
      Insuficiente: "Maturidade insuficiente",
      Crítico: "Maturidade crítica",
      "Madurez robusta": "Maturidade robusta",
      "Madurez adecuada": "Maturidade adequada",
      "Madurez insuficiente": "Maturidade insuficiente",
      "Madurez crítica": "Maturidade crítica",
    },
  },
};

const SEVERITY_COLORS: Record<Severity, [number, number, number]> = {
  critico: [220, 38, 38],
  alto: [234, 88, 12],
  medio: [217, 119, 6],
  bajo: [37, 99, 235],
  informativo: [100, 116, 139],
};

const STATUS_COLORS: Record<string, [number, number, number]> = {
  compliant: [22, 163, 74],
  partial: [217, 119, 6],
  non_compliant: [220, 38, 38],
  not_applicable: [100, 116, 139],
};

export async function exportAuditPDF(result: AuditResult, lang: Lang = "es") {
  const t = TRANSLATIONS[lang] || TRANSLATIONS.es;
  const doc = new jsPDF({
    orientation: "portrait",
    unit: "pt",
    format: "a4",
  });

  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const margin = 40;
  const contentWidth = pageWidth - margin * 2;
  let y = margin;

  // Helper: ensure y doesn't overflow, add page if needed
  const ensureSpace = (needed: number) => {
    if (y + needed > pageHeight - margin - 30) {
      addFooter();
      doc.addPage();
      y = margin;
      addHeaderBar();
    }
  };

  const addHeaderBar = () => {
    doc.setFillColor(22, 78, 138);
    doc.rect(0, 0, pageWidth, 6, "F");
    doc.setFontSize(8);
    doc.setTextColor(120, 130, 145);
    doc.setFont("helvetica", "normal");
    doc.text(t.subtitle, margin, margin - 10);
    y = margin + 10;
  };

  const addFooter = () => {
    const pageNum = doc.getCurrentPageInfo().pageNumber;
    const totalPages = doc.getNumberOfPages();
    doc.setFontSize(8);
    doc.setTextColor(140, 150, 165);
    doc.setFont("helvetica", "normal");
    doc.text(
      `${t.page} ${pageNum} ${t.of} ${totalPages}`,
      pageWidth / 2,
      pageHeight - 15,
      { align: "center" }
    );
    doc.text(t.poweredBy, margin, pageHeight - 15);
    // P2.10: Disclaimer legal permanente
    doc.setFontSize(6.5);
    doc.setTextColor(180, 80, 80);
    doc.text(
      t.disclaimer,
      pageWidth - margin,
      pageHeight - 15,
      { align: "right", maxWidth: pageWidth - 200 }
    );
  };

  // Header — gradient-like band
  doc.setFillColor(15, 76, 129);
  doc.rect(0, 0, pageWidth, 80, "F");
  doc.setFillColor(28, 100, 175);
  doc.rect(0, 0, pageWidth * 0.6, 80, "F");

  // Title
  doc.setTextColor(255, 255, 255);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(20);
  doc.text(t.title, margin, 38);

  doc.setFont("helvetica", "normal");
  doc.setFontSize(9);
  doc.text(t.subtitle, margin, 56);

  // Metadata top right
  doc.setFontSize(8);
  const dateStr = new Date(result.timestamp).toLocaleString(
    lang === "es" ? "es-CL" : lang === "pt" ? "pt-BR" : "en-US"
  );
  doc.text(`${t.generated}: ${dateStr}`, pageWidth - margin, 38, { align: "right" });
  doc.text(`${t.framework}: ${result.framework}`, pageWidth - margin, 50, { align: "right" });

  // P0.1: Información del motor + runId en portada
  if (result.engine || result.runId || result.questionnaireVersion) {
    doc.setFontSize(7);
    doc.setTextColor(180, 200, 220);
    let metaY = 62;
    if (result.engine) {
      const engineLabel = result.engine === "llm"
        ? `IA (${result.engineProvider || "?"}/${result.engineModel || "?"})`
        : t.engineRules;
      doc.text(`${t.engineLabel}: ${engineLabel}`, pageWidth - margin, metaY, { align: "right" });
      metaY += 9;
    }
    if (result.runId) {
      doc.text(`${t.runIdLabel}: ${result.runId}`, pageWidth - margin, metaY, { align: "right" });
      metaY += 9;
    }
    if (result.questionnaireVersion) {
      doc.text(`${t.questionnaireVersionLabel}: ${result.questionnaireVersion}`, pageWidth - margin, metaY, { align: "right" });
    }
  }

  y = 100;

  // Audit name
  doc.setTextColor(15, 23, 42);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(16);
  const auditNameLines = doc.splitTextToSize(result.auditName, contentWidth);
  doc.text(auditNameLines, margin, y);
  y += auditNameLines.length * 18 + 8;

  // P1.4: Leyenda fija de autoevaluación (debajo del título)
  doc.setFillColor(254, 243, 199);
  doc.rect(margin, y - 4, contentWidth, 18, "F");
  doc.setFontSize(7);
  doc.setTextColor(146, 64, 14);
  doc.setFont("helvetica", "bold");
  const legendLines = doc.splitTextToSize(`⚠ ${t.coverLegend}`, contentWidth - 12);
  legendLines.forEach((line: string, idx: number) => {
    doc.text(line, margin + 6, y + 6 + idx * 9);
  });
  y += legendLines.length * 9 + 8;

  // Score block — colored band based on level
  const levelColors: Record<string, [number, number, number]> = {
    Robusto: [22, 163, 74],
    Adecuado: [37, 99, 235],
    Insuficiente: [217, 119, 6],
    Crítico: [220, 38, 38],
  };
  const levelColor = levelColors[result.complianceLevel] || levelColors["Insuficiente"];

  doc.setFillColor(levelColor[0], levelColor[1], levelColor[2]);
  doc.roundedRect(margin, y, contentWidth, 50, 6, 6, "F");

  doc.setTextColor(255, 255, 255);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(28);
  doc.text(`${result.overallScore}`, margin + 20, y + 32);
  doc.setFontSize(14);
  doc.text("/100", margin + 20 + doc.getTextWidth(`${result.overallScore}`) + 4, y + 32);

  doc.setFont("helvetica", "normal");
  doc.setFontSize(10);
  doc.text(t.overallScore, margin + 100, y + 22);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(13);
  doc.text(t.levelLabels[result.complianceLevel] || result.complianceLevel, margin + 100, y + 40);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(9);
  doc.text(t.complianceLevel, margin + 100, y + 52);

  // Right side stats
  const compliant = result.items.filter((it) => it.status === "compliant").length;
  const nonCompliant = result.items.filter((it) => it.status === "non_compliant").length;
  const partial = result.items.filter((it) => it.status === "partial").length;

  doc.setFontSize(9);
  doc.text(`${t.statusLabels.compliant}: ${compliant}`, pageWidth - margin - 200, y + 18);
  doc.text(`${t.statusLabels.partial}: ${partial}`, pageWidth - margin - 200, y + 32);
  doc.text(`${t.statusLabels.non_compliant}: ${nonCompliant}`, pageWidth - margin - 200, y + 46);

  doc.setFontSize(8);
  doc.text(`${result.items.length} ${t.controlsDetail.toLowerCase()}`, pageWidth - margin - 90, y + 18);
  const criticalBreaches = result.items.filter(
    (it) => it.severity === "critico" && it.status !== "compliant"
  ).length;
  doc.setTextColor(255, 200, 200);
  doc.text(`Críticos: ${criticalBreaches}`, pageWidth - margin - 90, y + 32);

  y += 70;

  // Summary
  doc.setTextColor(15, 23, 42);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(12);
  doc.text(t.summary, margin, y);
  y += 16;

  doc.setFont("helvetica", "normal");
  doc.setFontSize(9.5);
  doc.setTextColor(60, 70, 85);
  const summaryLines = doc.splitTextToSize(result.summary, contentWidth);
  summaryLines.forEach((line: string) => {
    ensureSpace(14);
    doc.text(line, margin, y);
    y += 13;
  });
  y += 12;

  // Critical actions
  if (result.criticalActions.length > 0) {
    ensureSpace(40);
    doc.setTextColor(220, 38, 38);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(11);
    doc.text(t.criticalActions, margin, y);
    y += 14;
    doc.setFont("helvetica", "normal");
    doc.setFontSize(9.5);
    doc.setTextColor(60, 70, 85);
    result.criticalActions.forEach((action, i) => {
      ensureSpace(20);
      const lines = doc.splitTextToSize(`${i + 1}. ${action}`, contentWidth - 14);
      doc.setFillColor(254, 226, 226);
      doc.rect(margin, y - 9, 4, lines.length * 12 + 2, "F");
      lines.forEach((line: string, idx: number) => {
        if (idx > 0) ensureSpace(12);
        doc.text(line, margin + 10, y);
        y += 12;
      });
      y += 4;
    });
    y += 8;
  }

  // Quick wins
  if (result.quickWins.length > 0) {
    ensureSpace(40);
    doc.setTextColor(217, 119, 6);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(11);
    doc.text(t.quickWins, margin, y);
    y += 14;
    doc.setFont("helvetica", "normal");
    doc.setFontSize(9.5);
    doc.setTextColor(60, 70, 85);
    result.quickWins.forEach((action, i) => {
      ensureSpace(20);
      const lines = doc.splitTextToSize(`${i + 1}. ${action}`, contentWidth - 14);
      doc.setFillColor(254, 243, 199);
      doc.rect(margin, y - 9, 4, lines.length * 12 + 2, "F");
      lines.forEach((line: string, idx: number) => {
        if (idx > 0) ensureSpace(12);
        doc.text(line, margin + 10, y);
        y += 12;
      });
      y += 4;
    });
    y += 8;
  }

  // Attack Scenarios
  if (result.attackScenarios && result.attackScenarios.length > 0) {
    ensureSpace(50);

    // Section header
    doc.setFillColor(254, 226, 226);
    doc.rect(margin - 4, y - 12, contentWidth + 8, 24, "F");
    doc.setTextColor(185, 28, 28);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(12);
    doc.text(`🎯  ${t.attackScenarios}`, margin, y + 4);
    y += 16;

    doc.setFont("helvetica", "normal");
    doc.setFontSize(8.5);
    doc.setTextColor(120, 130, 145);
    const scenarioSubLines = doc.splitTextToSize(t.attackScenarioSubtitle, contentWidth);
    scenarioSubLines.forEach((line: string) => {
      ensureSpace(11);
      doc.text(line, margin, y);
      y += 11;
    });
    y += 6;

    result.attackScenarios.forEach((scenario, idx) => {
      ensureSpace(80);

      // Probability/Impact badges
      const probColor: Record<string, [number, number, number]> = {
        alta: [220, 38, 38],
        media: [234, 88, 12],
        baja: [37, 99, 235],
      };
      const impColor: Record<string, [number, number, number]> = {
        critico: [185, 28, 28],
        alto: [194, 65, 12],
        medio: [180, 83, 9],
        bajo: [29, 78, 216],
      };
      const pc = probColor[scenario.probability] || probColor.media;
      const ic = impColor[scenario.impact] || impColor.alto;

      // Scenario header band
      doc.setFillColor(254, 246, 246);
      doc.rect(margin, y - 9, contentWidth, 22, "F");

      // Scenario ID + title
      doc.setFont("helvetica", "bold");
      doc.setFontSize(7.5);
      doc.setTextColor(120, 130, 145);
      doc.text(scenario.id.toUpperCase(), margin + 6, y);

      doc.setFont("helvetica", "bold");
      doc.setFontSize(10);
      doc.setTextColor(15, 23, 42);
      const titleLines = doc.splitTextToSize(scenario.title, contentWidth - 180);
      titleLines.forEach((line: string, li: number) => {
        if (li > 0) ensureSpace(11);
        doc.text(line, margin + 6, y + 11 + li * 11);
      });

      // Probability badge
      doc.setFillColor(pc[0], pc[1], pc[2]);
      doc.roundedRect(pageWidth - margin - 100, y - 4, 95, 12, 2, 2, "F");
      doc.setTextColor(255, 255, 255);
      doc.setFont("helvetica", "bold");
      doc.setFontSize(7.5);
      doc.text(t.attackProbability[scenario.probability] || scenario.probability, pageWidth - margin - 97, y + 4);

      // Impact badge below
      doc.setFillColor(ic[0], ic[1], ic[2]);
      doc.roundedRect(pageWidth - margin - 100, y + 11, 95, 12, 2, 2, "F");
      doc.text(t.attackImpact[scenario.impact] || scenario.impact, pageWidth - margin - 97, y + 19);

      y += titleLines.length * 11 + 18;

      // Vector
      doc.setFont("helvetica", "bold");
      doc.setFontSize(8);
      doc.setTextColor(120, 130, 145);
      doc.text(`${t.attackVector}:`, margin + 6, y);
      doc.setFont("helvetica", "normal");
      doc.setTextColor(60, 70, 85);
      const vectorLines = doc.splitTextToSize(scenario.vector, contentWidth - 12);
      vectorLines.forEach((line: string) => {
        ensureSpace(11);
        doc.text(line, margin + 6, y + 11);
        y += 11;
      });
      y += 2;

      // Prereqs
      doc.setFont("helvetica", "bold");
      doc.setTextColor(120, 130, 145);
      doc.text(`${t.attackPrereq}:`, margin + 6, y);
      doc.setFont("helvetica", "normal");
      doc.setTextColor(60, 70, 85);
      const prereqLines = doc.splitTextToSize(scenario.prerequisites, contentWidth - 12);
      prereqLines.forEach((line: string) => {
        ensureSpace(11);
        doc.text(line, margin + 6, y + 11);
        y += 11;
      });
      y += 2;

      // Assets
      doc.setFont("helvetica", "bold");
      doc.setTextColor(120, 130, 145);
      doc.text(`${t.attackAssets}:`, margin + 6, y);
      doc.setFont("helvetica", "normal");
      doc.setTextColor(60, 70, 85);
      const assetsText = scenario.affectedAssets.join(" · ");
      const assetLines = doc.splitTextToSize(assetsText, contentWidth - 12);
      assetLines.forEach((line: string) => {
        ensureSpace(11);
        doc.text(line, margin + 6, y + 11);
        y += 11;
      });
      y += 2;

      // Mitigation
      doc.setFont("helvetica", "bold");
      doc.setTextColor(120, 130, 145);
      doc.text(`${t.attackMitigation}:`, margin + 6, y);
      doc.setFont("helvetica", "normal");
      doc.setTextColor(60, 70, 85);
      const mitLines = doc.splitTextToSize(scenario.mitigation, contentWidth - 12);
      mitLines.forEach((line: string) => {
        ensureSpace(11);
        doc.text(line, margin + 6, y + 11);
        y += 11;
      });

      // Linked controls
      if (scenario.linkedControls && scenario.linkedControls.length > 0) {
        y += 4;
        doc.setFont("helvetica", "bold");
        doc.setTextColor(120, 130, 145);
        doc.setFontSize(7.5);
        doc.text(`${t.attackLinkedControls}:`, margin + 6, y);
        doc.setFont("helvetica", "normal");
        doc.setTextColor(80, 90, 105);
        const ctrlText = scenario.linkedControls.join(", ");
        const ctrlLines = doc.splitTextToSize(ctrlText, contentWidth - 90);
        ctrlLines.forEach((line: string, li: number) => {
          if (li > 0) ensureSpace(10);
          doc.text(line, margin + 90, y + li * 10);
        });
        y += ctrlLines.length * 10 + 6;
      }

      y += 6;
      // Separator
      doc.setDrawColor(254, 226, 226);
      doc.line(margin, y - 3, margin + contentWidth, y - 3);
      y += 4;
    });
    y += 8;
  }

  // Controls detail
  ensureSpace(40);
  doc.setTextColor(15, 23, 42);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(12);
  doc.text(t.controlsDetail, margin, y);
  y += 14;

  // Table header
  const headerY = y;
  doc.setFillColor(241, 245, 249);
  doc.rect(margin, headerY - 10, contentWidth, 18, "F");

  doc.setFont("helvetica", "bold");
  doc.setFontSize(8);
  doc.setTextColor(60, 70, 85);
  doc.text("ID", margin + 6, headerY + 2);
  doc.text(t.severity, margin + 50, headerY + 2);
  doc.text(t.status, margin + 110, headerY + 2);
  doc.text(t.findings + " / " + t.recommendation, margin + 200, headerY + 2);

  y = headerY + 16;

  // Sort items by severity then status
  const sortedItems = result.items.slice().sort((a, b) => {
    const order: Severity[] = ["critico", "alto", "medio", "bajo", "informativo"];
    const statusOrder = ["non_compliant", "partial", "compliant", "not_applicable"];
    const sevDiff = order.indexOf(a.severity) - order.indexOf(b.severity);
    if (sevDiff !== 0) return sevDiff;
    return statusOrder.indexOf(a.status) - statusOrder.indexOf(b.status);
  });

  sortedItems.forEach((item) => {
    ensureSpace(60);

    const sevColor = SEVERITY_COLORS[item.severity];
    const statusColor = STATUS_COLORS[item.status];

    // Severity indicator
    doc.setFillColor(sevColor[0], sevColor[1], sevColor[2]);
    doc.rect(margin, y - 9, 3, 40, "F");

    doc.setFont("helvetica", "normal");
    doc.setFontSize(7.5);
    doc.setTextColor(80, 90, 105);
    doc.text(item.id.toUpperCase(), margin + 8, y);

    doc.setFont("helvetica", "bold");
    doc.setFontSize(8.5);
    doc.setTextColor(sevColor[0], sevColor[1], sevColor[2]);
    doc.text(t.severityLabels[item.severity], margin + 50, y);

    doc.setTextColor(statusColor[0], statusColor[1], statusColor[2]);
    doc.text(t.statusLabels[item.status], margin + 110, y);

    // Label
    doc.setFont("helvetica", "bold");
    doc.setFontSize(8.5);
    doc.setTextColor(15, 23, 42);
    const labelLines = doc.splitTextToSize(item.label, contentWidth - 200);
    labelLines.forEach((line: string, idx: number) => {
      if (idx > 0) ensureSpace(11);
      doc.text(line, margin + 200, y);
      y += 11;
    });

    // Findings
    doc.setFont("helvetica", "normal");
    doc.setFontSize(8);
    doc.setTextColor(80, 90, 105);
    const findingsLines = doc.splitTextToSize(`${t.findings}: ${item.findings}`, contentWidth - 200);
    findingsLines.forEach((line: string) => {
      ensureSpace(11);
      doc.text(line, margin + 200, y);
      y += 11;
    });

    // Recommendation
    const recLines = doc.splitTextToSize(`${t.recommendation}: ${item.recommendation}`, contentWidth - 200);
    recLines.forEach((line: string) => {
      ensureSpace(11);
      doc.text(line, margin + 200, y);
      y += 11;
    });

    y += 8;

    // Separator
    doc.setDrawColor(226, 232, 240);
    doc.line(margin, y - 4, margin + contentWidth, y - 4);
    y += 4;
  });

  // Footer on last page
  addFooter();

  // Save
  const fileName = `cybercheck-${result.auditId}-${new Date().toISOString().split("T")[0]}-${lang}.pdf`;
  doc.save(fileName);
}
