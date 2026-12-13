import crypto from "node:crypto";
import { NextResponse } from "next/server";
import type {
  CodigoErroApi,
  CorpoErroApi,
  MetadadosRespostaApi,
  TentativaProvedor,
} from "@/types/musica";

export function criarContextoRequisicao() {
  return {
    idRequisicao: crypto.randomUUID(),
    iniciadoEm: Date.now(),
  };
}

export function montarMetadados(
  ctx: { idRequisicao: string; iniciadoEm: number },
  fontesConsultadas: TentativaProvedor[] = [],
  cacheAtivo = false
): MetadadosRespostaApi {
  return {
    idRequisicao: ctx.idRequisicao,
    duracaoMs: Date.now() - ctx.iniciadoEm,
    cacheAtivo,
    fontesConsultadas,
  };
}

export function erroApi(
  status: number,
  codigo: CodigoErroApi,
  mensagem: string,
  meta: MetadadosRespostaApi,
  tentarNovamenteEmSeg?: number
): NextResponse<CorpoErroApi> {
  const headers: Record<string, string> = {};
  if (tentarNovamenteEmSeg && status === 429) {
    headers["Retry-After"] = String(tentarNovamenteEmSeg);
  }
  return NextResponse.json(
    {
      sucesso: false,
      erro: {
        codigo,
        mensagem,
        ...(tentarNovamenteEmSeg ? { tentarNovamenteEmSeg } : {}),
      },
      meta,
    },
    { status, headers }
  );
}
