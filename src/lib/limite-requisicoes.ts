import crypto from "node:crypto";
import { obterArmazenamentoCache } from "./cache";

export interface DecisaoLimite {
  permitido: boolean;
  restante: number;
  tentarNovamenteEmSeg: number;
}

const ultimaChamadaPorProvedor = new Map<string, number>();

export function extrairIpCliente(cabecalhos: Headers): string {
  const encaminhado = cabecalhos.get("x-forwarded-for");
  if (encaminhado) {
    const primeiro = encaminhado.split(",")[0]?.trim();
    if (primeiro) return primeiro;
  }
  return cabecalhos.get("x-real-ip")?.trim() || "127.0.0.1";
}

function resumirIdentificador(bruto: string): string {
  return crypto.createHash("sha256").update(bruto).digest("hex").slice(0, 16);
}

// Protege as rotas contra excesso de requisições por IP em janela fixa
export async function verificarLimiteRequisicoes(
  ipCliente: string,
  escopo: string,
  limite: number,
  janelaSeg: number
): Promise<DecisaoLimite> {
  const cache = obterArmazenamentoCache();
  const chave = `rl:${escopo}:${resumirIdentificador(ipCliente)}`;
  const contagem = await cache.incrementar(chave, janelaSeg);
  if (contagem > limite) {
    return { permitido: false, restante: 0, tentarNovamenteEmSeg: janelaSeg };
  }
  return {
    permitido: true,
    restante: Math.max(0, limite - contagem),
    tentarNovamenteEmSeg: 0,
  };
}

// Garante espaçamento mínimo entre chamadas ao mesmo provedor externo (ex.: MusicBrainz <= 1 req/s)
export async function aguardarIntervaloProvedor(
  provedor: string,
  intervaloMinimoMs: number
): Promise<void> {
  const agora = Date.now();
  const ultima = ultimaChamadaPorProvedor.get(provedor) ?? 0;
  const decorrido = agora - ultima;
  if (decorrido < intervaloMinimoMs) {
    const esperaMs = intervaloMinimoMs - decorrido;
    ultimaChamadaPorProvedor.set(provedor, agora + esperaMs);
    await new Promise((resolve) => setTimeout(resolve, esperaMs));
    return;
  }
  ultimaChamadaPorProvedor.set(provedor, agora);
}

export function limparIntervalosProvedores(): void {
  ultimaChamadaPorProvedor.clear();
}
