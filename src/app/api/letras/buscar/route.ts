import { randomInt } from "node:crypto";
import { NextResponse } from "next/server";
import { z } from "zod";
import { construirContextoSemantico } from "@/lib/contexto-semantico";
import { extrairIpCliente, verificarLimiteRequisicoes } from "@/lib/limite-requisicoes";
import { registrador } from "@/lib/registro-logs";
import { criarContextoRequisicao, erroApi, montarMetadados } from "@/lib/resposta-api";
import { identificarEBuscarLetra } from "@/services/letras/orquestrador";
import { buscarMidiaContextualizada } from "@/services/midia/orquestrador";

export const runtime = "nodejs";

const esquemaBuscaLetra = z
  .object({
    consulta: z.string().trim().min(3).max(300).optional(),
    titulo: z.string().trim().min(1).max(180).optional(),
    artista: z.string().trim().max(150).optional(),
    incluirMidia: z.boolean().optional().default(true),
    idsExcluidos: z.array(z.string().max(150)).max(30).optional().default([]),
  })
  .refine((dados) => Boolean(dados.consulta || dados.titulo), {
    message: "Informe um trecho da letra (consulta) ou o título da música.",
  });

// POST /api/letras/buscar — identifica música por letra, enriquece metadados e sorteia mídia visual
export async function POST(requisicao: Request) {
  const ctx = criarContextoRequisicao();
  const ip = extrairIpCliente(requisicao.headers);
  const limite = await verificarLimiteRequisicoes(ip, "busca_letras", 20, 60);

  if (!limite.permitido) {
    return erroApi(
      429,
      "LIMITE_EXCEDIDO",
      "Limite temporário de buscas atingido. Aguarde alguns segundos.",
      montarMetadados(ctx),
      limite.tentarNovamenteEmSeg
    );
  }

  let corpo: unknown;
  try {
    corpo = await requisicao.json();
  } catch {
    return erroApi(400, "ERRO_VALIDACAO", "Corpo da requisição deve ser um JSON válido.", montarMetadados(ctx));
  }

  const validado = esquemaBuscaLetra.safeParse(corpo);
  if (!validado.success) {
    return erroApi(
      400,
      "ERRO_VALIDACAO",
      validado.error.issues[0]?.message ?? "Entrada de busca inválida.",
      montarMetadados(ctx)
    );
  }

  try {
    const { consulta, titulo, artista, incluirMidia, idsExcluidos } = validado.data;
    const saidaLetra = await identificarEBuscarLetra({ consulta, titulo, artista }, ctx.idRequisicao);

    if (!saidaLetra.musica) {
      const meta = montarMetadados(ctx, saidaLetra.tentativas);
      registrador.info("api_letras_nao_encontrada", { idRequisicao: ctx.idRequisicao, duracaoMs: meta.duracaoMs });
      return NextResponse.json({
        sucesso: true,
        encontrada: false,
        metodo: "letra",
        musica: null,
        letra: null,
        midia: null,
        meta,
      });
    }

    let deslocamento = 0;
    try {
      deslocamento = randomInt(0, 1000);
    } catch {
      deslocamento = Math.floor(Math.random() * 1000);
    }

    const semantico = construirContextoSemantico({
      titulo: saidaLetra.musica.titulo,
      artista: saidaLetra.musica.artista,
      decada: saidaLetra.musica.decada,
      textoLetra: saidaLetra.letra?.letraSimples ?? saidaLetra.letra?.trecho ?? null,
      deslocamentoVariante: deslocamento,
    });
    saidaLetra.musica.climaSemantico = semantico.rotuloClima;

    let saidaMidia = null;
    let tentativas = [...saidaLetra.tentativas];

    if (incluirMidia) {
      saidaMidia = await buscarMidiaContextualizada(
        {
          artista: saidaLetra.musica.artista,
          titulo: saidaLetra.musica.titulo,
          anoLancamento: saidaLetra.musica.anoLancamento,
          decada: saidaLetra.musica.decada,
          idsExcluidos,
          trechoLetra: saidaLetra.letra?.trecho ?? null,
          semantico,
        },
        ctx.idRequisicao
      );
      tentativas = [...tentativas, ...saidaMidia.tentativas];
    }

    const meta = montarMetadados(ctx, tentativas);
    registrador.info("api_letras_encontrada", {
      idRequisicao: ctx.idRequisicao,
      fonteMusica: saidaLetra.musica.fonte,
      fonteMidia: saidaMidia?.midia.fonte ?? null,
      duracaoMs: meta.duracaoMs,
    });

    return NextResponse.json({
      sucesso: true,
      encontrada: true,
      metodo: "letra",
      musica: saidaLetra.musica,
      letra: saidaLetra.letra,
      midia: saidaMidia?.midia ?? null,
      alternativas: saidaLetra.alternativas,
      meta,
    });
  } catch (erro) {
    registrador.erro("api_letras_erro", { idRequisicao: ctx.idRequisicao, erro });
    return erroApi(
      503,
      "PROVEDOR_INDISPONIVEL",
      "Não foi possível concluir a busca por letra no momento.",
      montarMetadados(ctx)
    );
  }
}
