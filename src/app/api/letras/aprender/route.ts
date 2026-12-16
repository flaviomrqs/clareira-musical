import { randomInt } from "node:crypto";
import { NextResponse } from "next/server";
import { z } from "zod";
import { registrarAprendizadoLetra } from "@/lib/aprendizado-letras";
import { construirContextoSemantico } from "@/lib/contexto-semantico";
import { avaliarAderenciaLetra } from "@/lib/correspondencia-texto";
import { extrairIpCliente, verificarLimiteRequisicoes } from "@/lib/limite-requisicoes";
import { registrador } from "@/lib/registro-logs";
import { criarContextoRequisicao, erroApi, montarMetadados } from "@/lib/resposta-api";
import { provedorLrclib } from "@/services/letras/lrclib";
import { buscarMidiaContextualizada } from "@/services/midia/orquestrador";
import { buscarEEnriquecerMusica } from "@/services/musica/orquestrador";
import type { ResultadoMusica } from "@/types/musica";

export const runtime = "nodejs";

// Percentual mínimo de palavras-chave correlacionadas na letra real para aceitar o treinamento
const COBERTURA_MINIMA_TREINAMENTO = 0.5;

const esquemaAprender = z.object({
  consulta: z.string().trim().min(3, "Trecho da letra muito curto.").max(300),
  titulo: z.string().trim().min(1, "Informe o título correto.").max(180),
  artista: z.string().trim().min(1, "Informe o artista correto.").max(150),
  album: z.string().trim().max(180).nullable().optional(),
  anoLancamento: z.number().int().min(1900).max(2100).nullable().optional(),
  capa: z.string().trim().max(500).nullable().optional(),
  musicaAnterior: z
    .object({
      titulo: z.string().trim().max(180),
      artista: z.string().trim().max(150),
      indiceMatch: z.number().min(0).max(100).optional(),
    })
    .optional(),
  incluirMidia: z.boolean().optional().default(true),
  idsExcluidos: z.array(z.string().max(150)).max(30).optional().default([]),
});

/**
 * POST /api/letras/aprender — atualiza a música exibida ao usuário e valida silenciosamente
 * a correlação real entre o trecho pesquisado e a letra da música escolhida (comparando com
 * a música anterior do site) antes de gravar no banco de aprendizado, bloqueando falsos treinamentos.
 */
export async function POST(requisicao: Request) {
  const ctx = criarContextoRequisicao();
  const ip = extrairIpCliente(requisicao.headers);
  const limite = await verificarLimiteRequisicoes(ip, "aprender_letra", 20, 60);

  if (!limite.permitido) {
    return erroApi(
      429,
      "LIMITE_EXCEDIDO",
      "Limite temporário de correções atingido. Aguarde alguns segundos.",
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

  const validado = esquemaAprender.safeParse(corpo);
  if (!validado.success) {
    return erroApi(
      400,
      "ERRO_VALIDACAO",
      validado.error.issues[0]?.message ?? "Dados de correção inválidos.",
      montarMetadados(ctx)
    );
  }

  try {
    const {
      consulta,
      titulo,
      artista,
      album = null,
      anoLancamento = null,
      capa = null,
      musicaAnterior,
      incluirMidia,
      idsExcluidos,
    } = validado.data;

    // Consulta em paralelo: metadados da música escolhida, letra da escolhida e letra da anterior (para comparação)
    const [enriquecido, hitLrcEscolhida, hitLrcAnterior] = await Promise.all([
      buscarEEnriquecerMusica(
        { titulo, artista },
        {
          titulo,
          artista,
          album,
          dataLancamento: anoLancamento ? String(anoLancamento) : null,
          capa,
          fonte: "lrclib",
        },
        ctx.idRequisicao
      ),
      provedorLrclib.buscar({ titulo, artista }).catch(() => null),
      musicaAnterior?.titulo && musicaAnterior?.artista
        ? provedorLrclib.buscar({ titulo: musicaAnterior.titulo, artista: musicaAnterior.artista }).catch(() => null)
        : Promise.resolve(null),
    ]);

    const musicaBase = enriquecido.musica;
    if (!musicaBase) {
      return erroApi(404, "NAO_ENCONTRADO", "Não foi possível localizar a música informada.", montarMetadados(ctx));
    }

    const textoLetraEscolhida =
      hitLrcEscolhida?.letra?.letraSimples ?? hitLrcEscolhida?.letra?.letraSincronizada ?? null;
    const textoLetraAnterior =
      hitLrcAnterior?.letra?.letraSimples ?? hitLrcAnterior?.letra?.letraSincronizada ?? null;

    const aderenciaEscolhida = avaliarAderenciaLetra(
      consulta,
      textoLetraEscolhida,
      musicaBase.titulo,
      musicaBase.artista
    );
    const aderenciaAnterior = musicaAnterior
      ? avaliarAderenciaLetra(
          consulta,
          textoLetraAnterior,
          musicaAnterior.titulo,
          musicaAnterior.artista
        )
      : null;

    // Regra anti-falso treinamento: exige correlação real mínima (>= 50% na letra ou título/artista direto)
    // e bloqueia se a música anterior do site tinha aderência comprovadamente muito superior na letra.
    const temCorrelacaoMinima = textoLetraEscolhida
      ? aderenciaEscolhida.cobertura >= COBERTURA_MINIMA_TREINAMENTO || aderenciaEscolhida.corresponde
      : aderenciaEscolhida.corresponde;

    const anteriorMuitoSuperior = Boolean(
      aderenciaAnterior &&
        textoLetraAnterior &&
        aderenciaAnterior.indicePercentual >= 80 &&
        aderenciaEscolhida.indicePercentual + 20 < aderenciaAnterior.indicePercentual
    );

    const treinamentoAceito = temCorrelacaoMinima && !anteriorMuitoSuperior;

    if (treinamentoAceito) {
      await registrarAprendizadoLetra({
        consulta,
        titulo: musicaBase.titulo,
        artista: musicaBase.artista,
        album: musicaBase.album,
        anoLancamento: musicaBase.anoLancamento,
        capa: musicaBase.capa,
      });
    }

    let deslocamento = 0;
    try {
      deslocamento = randomInt(0, 1000);
    } catch {
      deslocamento = Math.floor(Math.random() * 1000);
    }

    const semantico = construirContextoSemantico({
      titulo: musicaBase.titulo,
      artista: musicaBase.artista,
      decada: musicaBase.decada,
      textoLetra: hitLrcEscolhida?.letra?.letraSimples ?? hitLrcEscolhida?.letra?.trecho ?? null,
      deslocamentoVariante: deslocamento,
    });

    const indiceMatchReal = textoLetraEscolhida
      ? aderenciaEscolhida.indicePercentual
      : aderenciaEscolhida.corresponde
        ? aderenciaEscolhida.indicePercentual
        : 45;

    const detalheMatchReal = textoLetraEscolhida
      ? aderenciaEscolhida.detalhe
      : aderenciaEscolhida.corresponde
        ? aderenciaEscolhida.detalhe
        : "Selecionada manualmente (sem letra completa para conferir)";

    const musicaCorrigida: ResultadoMusica = {
      ...musicaBase,
      climaSemantico: semantico.rotuloClima,
      indiceMatch: indiceMatchReal,
      detalheMatch: detalheMatchReal,
    };

    const saidaMidia = incluirMidia
      ? await buscarMidiaContextualizada(
          {
            artista: musicaCorrigida.artista,
            titulo: musicaCorrigida.titulo,
            anoLancamento: musicaCorrigida.anoLancamento,
            decada: musicaCorrigida.decada,
            idsExcluidos,
            trechoLetra: hitLrcEscolhida?.letra?.trecho ?? null,
            semantico,
          },
          ctx.idRequisicao
        )
      : null;

    const meta = montarMetadados(ctx, [
      ...enriquecido.tentativas,
      ...(saidaMidia?.tentativas ?? []),
    ]);
    registrador.info("api_letras_correcao", {
      idRequisicao: ctx.idRequisicao,
      titulo: musicaCorrigida.titulo,
      artista: musicaCorrigida.artista,
      treinamentoAceito,
      coberturaEscolhida: aderenciaEscolhida.cobertura,
      coberturaAnterior: aderenciaAnterior?.cobertura ?? null,
      duracaoMs: meta.duracaoMs,
    });

    return NextResponse.json({
      sucesso: true,
      musica: musicaCorrigida,
      letra: hitLrcEscolhida?.letra ?? null,
      midia: saidaMidia?.midia ?? null,
      meta,
    });
  } catch (erro) {
    registrador.erro("api_letras_aprender_erro", { idRequisicao: ctx.idRequisicao, erro });
    return erroApi(500, "ERRO_INTERNO", "Não foi possível atualizar a música agora.", montarMetadados(ctx));
  }
}
