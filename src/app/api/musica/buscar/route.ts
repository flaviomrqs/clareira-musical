import { NextResponse } from "next/server";
import { z } from "zod";
import { extrairIpCliente, verificarLimiteRequisicoes } from "@/lib/limite-requisicoes";
import { registrador } from "@/lib/registro-logs";
import { criarContextoRequisicao, erroApi, montarMetadados } from "@/lib/resposta-api";
import { buscarEEnriquecerMusica } from "@/services/musica/orquestrador";

export const runtime = "nodejs";

const esquemaBuscaMusica = z.object({
  titulo: z.string().trim().min(1, "Informe o título da música.").max(180),
  artista: z.string().trim().max(150).optional(),
  mbid: z.string().trim().max(80).optional(),
});

async function processarBusca(entradaBruta: unknown, cabecalhos: Headers) {
  const ctx = criarContextoRequisicao();
  const ip = extrairIpCliente(cabecalhos);
  const limite = await verificarLimiteRequisicoes(ip, "busca_musica", 30, 60);

  if (!limite.permitido) {
    return erroApi(
      429,
      "LIMITE_EXCEDIDO",
      "Muitas consultas em sequência. Aguarde alguns segundos.",
      montarMetadados(ctx),
      limite.tentarNovamenteEmSeg
    );
  }

  const validado = esquemaBuscaMusica.safeParse(entradaBruta);
  if (!validado.success) {
    return erroApi(
      400,
      "ERRO_VALIDACAO",
      validado.error.issues[0]?.message ?? "Parâmetros de busca inválidos.",
      montarMetadados(ctx)
    );
  }

  try {
    const resultado = await buscarEEnriquecerMusica(validado.data, undefined, ctx.idRequisicao);
    const meta = montarMetadados(ctx, resultado.tentativas);
    registrador.info("api_musica_busca", {
      idRequisicao: ctx.idRequisicao,
      encontrada: Boolean(resultado.musica),
      duracaoMs: meta.duracaoMs,
    });

    return NextResponse.json({
      sucesso: true,
      encontrada: Boolean(resultado.musica),
      musica: resultado.musica,
      meta,
    });
  } catch (erro) {
    registrador.erro("api_musica_erro", { idRequisicao: ctx.idRequisicao, erro });
    return erroApi(
      503,
      "PROVEDOR_INDISPONIVEL",
      "Falha temporária ao consultar provedores musicais.",
      montarMetadados(ctx)
    );
  }
}

export async function GET(requisicao: Request) {
  const { searchParams } = new URL(requisicao.url);
  return processarBusca(
    {
      titulo: searchParams.get("titulo") ?? searchParams.get("title") ?? "",
      artista: searchParams.get("artista") ?? searchParams.get("artist") ?? undefined,
      mbid: searchParams.get("mbid") ?? undefined,
    },
    requisicao.headers
  );
}

export async function POST(requisicao: Request) {
  let corpo: unknown;
  try {
    corpo = await requisicao.json();
  } catch {
    return erroApi(400, "ERRO_VALIDACAO", "JSON inválido.", montarMetadados(criarContextoRequisicao()));
  }
  return processarBusca(corpo, requisicao.headers);
}
