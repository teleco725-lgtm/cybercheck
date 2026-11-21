import { NextResponse } from "next/server";
import { isLLMConfigured } from "@/lib/llm";

export const runtime = "nodejs";

// Sin caché: el estado puede cambiar entre deploys
export const dynamic = "force-dynamic";

export async function GET() {
  const status = isLLMConfigured();
  return NextResponse.json({
    llm: status,
    timestamp: new Date().toISOString(),
    version: "1.0.0-fixes-p0",
  });
}
