import { NextResponse } from "next/server";
import { z } from "zod";
import { extrairIpCliente, verificarLimiteRequisicoes } from "@/lib/limite-requisicoes";
import { registrador } from "@/lib/registro-logs";
import { criarContextoRequisicao, erroApi, montarMetadados } from "@/lib/resposta-api";
import { buscarMidiaContextualizada } from "@/services/midia/orquestrador";
import { calcularDecada } from "@/services/musica/tipos";

export const runtime = "nodejs";

const esquemaBuscaMidia = z.object({
  artista: z.string().trim().min(1, "Informe o artista.").max(150),
  titulo: z.string().trim().min(1, "Informe o nome da música.").max(180),
  anoLancamento: z.number().int().min(1900).max(2100).nullable().optional(),
  decada: z.enum(["1960s", "1970s", "1980s", "1990s", "2000s", "2010s", "2020s", "classic"]).optional(),
  idsExcluidos: z.array(z.string().max(150)).max(30).optional().default([]),
  trechoLetra: z.string().trim().max(400).nullable().optional(),
});

// POST /api/midia/buscar — sorteia nova reação visual contextualizada ao artista e à época
export async function POST(requisicao: Request) {
  const ctx = criarContextoRequisicao();
  const ip = extrairIpCliente(requisicao.headers);
  const limite = await verificarLimiteRequisicoes(ip, "busca_midia", 30, 60);

  if (!limite.permitido) {
    return erroApi(
      429,
      "LIMITE_EXCEDIDO",
      "Limite temporário de sorteio de mídias atingido.",
      montarMetadados(ctx),
      limite.tentarNovamenteEmSeg
    );
  }

  let corpo: unknown;
  try {
    corpo = await requisicao.json();
  } catch {
    return erroApi(400, "ERRO_VALIDACAO", "JSON inválido.", montarMetadados(ctx));
  }

  const validado = esquemaBuscaMidia.safeParse(corpo);
  if (!validado.success) {
    return erroApi(
      400,
      "ERRO_VALIDACAO",
      validado.error.issues[0]?.message ?? "Parâmetros de mídia inválidos.",
      montarMetadados(ctx)
    );
  }

  try {
    const { artista, titulo, anoLancamento = null, decada, idsExcluidos, trechoLetra } = validado.data;
    const decadaResolvida = decada ?? calcularDecada(anoLancamento);

    const saida = await buscarMidiaContextualizada(
      { artista, titulo, anoLancamento, decada: decadaResolvida, idsExcluidos, trechoLetra: trechoLetra ?? null },
      ctx.idRequisicao
    );

    const meta = montarMetadados(ctx, saida.tentativas);
    registrador.info("api_midia_busca", {
      idRequisicao: ctx.idRequisicao,
      fonte: saida.midia.fonte,
      totalCandidatos: saida.totalCandidatos,
      duracaoMs: meta.duracaoMs,
    });

    return NextResponse.json({
      sucesso: true,
      midia: saida.midia,
      totalCandidatos: saida.totalCandidatos,
      meta,
    });
  } catch (erro) {
    registrador.erro("api_midia_erro", { idRequisicao: ctx.idRequisicao, erro });
    return erroApi(500, "ERRO_INTERNO", "Erro inesperado ao selecionar mídia visual.", montarMetadados(ctx));
  }
}
