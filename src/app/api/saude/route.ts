import { NextResponse } from "next/server";
import { obterArmazenamentoCache } from "@/lib/cache";
import { obterResumoSaudeProvedores } from "@/lib/provedores";

export const runtime = "nodejs";

// GET /api/saude — retorna estado operacional e provedores ativos sem expor segredos
export async function GET() {
  const cache = obterArmazenamentoCache();
  return NextResponse.json({
    sucesso: true,
    status: "ok",
    timestamp: new Date().toISOString(),
    cache: { tipo: cache.tipo },
    provedores: obterResumoSaudeProvedores(),
  });
}
