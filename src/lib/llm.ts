// Cliente LLM con proveedor OpenAI-compatible.
// Estrategia degradada y declarada:
//   1. Si LLM_API_KEY está configurada → usar LLM real (engine: "llm")
//   2. Si z-ai-web-dev-sdk está disponible (entorno Z.ai) → usarlo (engine: "llm", engineProvider: "zai")
//   3. En caso contrario → motor de reglas (engine: "rules", engineReason declarado)
//
// Nunca se debe afirmar que se usó IA cuando se usaron reglas.

import ZAI from "z-ai-web-dev-sdk";
import { z } from "zod";

export type LLMEngine = "llm" | "rules";

export interface LLMResponse {
  content: string;
  engine: LLMEngine;
  engineProvider?: string;     // "openai" | "zai" | "openrouter" | ...
  engineModel?: string;        // "gpt-4o-mini" | "claude-3-haiku" | ...
  engineReason?: string;       // solo cuando engine === "rules"
  durationMs: number;
}

interface ProviderConfig {
  apiKey: string;
  baseUrl: string;
  model: string;
  providerName: string;
}

const DEFAULT_TIMEOUT_MS = 45_000;
const MAX_RETRIES = 2;

function getOpenAICompatibleConfig(): ProviderConfig | null {
  const apiKey = process.env.LLM_API_KEY;
  if (!apiKey) return null;
  return {
    apiKey,
    baseUrl: process.env.LLM_BASE_URL || "https://api.openai.com/v1",
    model: process.env.LLM_MODEL || "gpt-4o-mini",
    providerName: process.env.LLM_PROVIDER || "openai",
  };
}

async function callOpenAICompatible(
  systemPrompt: string,
  userPrompt: string,
  config: ProviderConfig
): Promise<string> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), DEFAULT_TIMEOUT_MS);

  let lastError: Error | null = null;

  for (let attempt = 0; attempt <= MAX_RETRIES; attempt++) {
    try {
      const response = await fetch(`${config.baseUrl}/chat/completions`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${config.apiKey}`,
        },
        body: JSON.stringify({
          model: config.model,
          messages: [
            { role: "system", content: systemPrompt },
            { role: "user", content: userPrompt },
          ],
          temperature: 0.2,
          max_tokens: 4000,
          response_format: { type: "json_object" },
        }),
        signal: controller.signal,
      });

      if (!response.ok) {
        const text = await response.text();
        throw new Error(`LLM API ${response.status}: ${text.substring(0, 200)}`);
      }

      const data = await response.json();
      const content = data?.choices?.[0]?.message?.content;
      if (!content) {
        throw new Error("LLM API returned empty content");
      }
      return content;
    } catch (err: any) {
      lastError = err;
      if (attempt < MAX_RETRIES) {
        // Backoff exponencial simple: 500ms, 1500ms
        await new Promise((r) => setTimeout(r, 500 * Math.pow(3, attempt)));
      }
    }
  }

  clearTimeout(timeout);
  throw lastError || new Error("LLM call failed after retries");
}

async function callZAISDK(
  systemPrompt: string,
  userPrompt: string
): Promise<string> {
  const zai = await ZAI.create();
  const response = await zai.chat.completions.create({
    messages: [
      { role: "system", content: systemPrompt },
      { role: "user", content: userPrompt },
    ],
    stream: false,
    thinking: { type: "disabled" },
  });
  const content = response.choices?.[0]?.message?.content;
  if (!content) {
    throw new Error("ZAI SDK returned empty content");
  }
  return content;
}

/**
 * Ejecuta el LLM con degradación declarada.
 * Devuelve engine + content, nunca lanza (captura errores y devuelve "rules").
 */
export async function executeLLM(
  systemPrompt: string,
  userPrompt: string
): Promise<LLMResponse> {
  const start = Date.now();

  // 1. Probar OpenAI-compatible si hay API key
  const config = getOpenAICompatibleConfig();
  if (config) {
    try {
      const content = await callOpenAICompatible(systemPrompt, userPrompt, config);
      return {
        content,
        engine: "llm",
        engineProvider: config.providerName,
        engineModel: config.model,
        durationMs: Date.now() - start,
      };
    } catch (err: any) {
      console.error("[LLM] OpenAI-compatible provider failed:", err?.message);
      // Caer al siguiente proveedor si existe
    }
  }

  // 2. Probar Z.ai SDK (solo funciona en entornos Z.ai)
  if (process.env.ZAI_AVAILABLE === "true" || !config) {
    try {
      const content = await callZAISDK(systemPrompt, userPrompt);
      return {
        content,
        engine: "llm",
        engineProvider: "zai",
        engineModel: "z-ai-default",
        durationMs: Date.now() - start,
      };
    } catch (err: any) {
      console.error("[LLM] Z.ai SDK failed:", err?.message);
    }
  }

  // 3. Modo degradado: reglas (siempre declarado)
  return {
    content: "",
    engine: "rules",
    engineReason:
      "No se configuró LLM_API_KEY o todos los proveedores fallaron. " +
      "Los resultados se generan con motor de reglas determinístico, no constituyen evaluación personalizada con IA.",
    durationMs: Date.now() - start,
  };
}

// Schema Zod para validar la salida del LLM
export const llmAuditOutputSchema = z.object({
  items: z.array(
    z.object({
      id: z.string(),
      status: z.enum(["compliant", "partial", "non_compliant", "not_applicable"]),
      findings: z.string(),
      evidence: z.string(),
      recommendation: z.string(),
    })
  ),
  summary: z.string(),
  quickWins: z.array(z.string()),
  criticalActions: z.array(z.string()),
  attackScenarios: z.array(
    z.object({
      id: z.string(),
      title: z.string(),
      vector: z.string(),
      affectedAssets: z.array(z.string()),
      prerequisites: z.string(),
      probability: z.enum(["alta", "media", "baja"]),
      impact: z.enum(["critico", "alto", "medio", "bajo"]),
      mitigation: z.string(),
      linkedControls: z.array(z.string()),
    })
  ),
});

export type LLMAuditOutput = z.infer<typeof llmAuditOutputSchema>;

/**
 * Parsea y valida la salida del LLM contra el schema Zod.
 * Devuelve null si no pasa la validación (quien llama debe caer a reglas).
 */
export function parseLLMOutput(raw: string): LLMAuditOutput | null {
  try {
    const cleaned = raw
      .replace(/^```json\s*/i, "")
      .replace(/^```\s*/i, "")
      .replace(/```\s*$/i, "")
      .trim();
    const parsed = JSON.parse(cleaned);
    const result = llmAuditOutputSchema.safeParse(parsed);
    if (!result.success) {
      console.error("[LLM] Schema validation failed:", result.error.issues.slice(0, 3));
      return null;
    }
    return result.data;
  } catch (err: any) {
    console.error("[LLM] JSON parse failed:", err?.message);
    return null;
  }
}

/**
 * Detecta si hay algún proveedor de LLM configurado.
 * Útil para mostrar el banner en cliente (vía /api/status).
 */
export function isLLMConfigured(): { configured: boolean; provider?: string; model?: string } {
  const config = getOpenAICompatibleConfig();
  if (config) {
    return { configured: true, provider: config.providerName, model: config.model };
  }
  if (process.env.ZAI_AVAILABLE === "true") {
    return { configured: true, provider: "zai", model: "z-ai-default" };
  }
  return { configured: false };
}
