import { NextResponse } from "next/server";
import { comCache, construirChaveCache } from "@/lib/cache";
import { buscarJson } from "@/lib/cliente-http";
import { normalizarTextoArtista, normalizarTextoFaixa } from "@/lib/correspondencia-texto";
import { extrairIpCliente, verificarLimiteRequisicoes } from "@/lib/limite-requisicoes";
import { criarContextoRequisicao, erroApi, montarMetadados } from "@/lib/resposta-api";
import { extrairAnoDeData } from "@/services/musica/tipos";
import type { SugestaoMusica } from "@/types/musica";

export const runtime = "nodejs";

interface RespostaItunesSugestoes {
  results?: Array<{
    trackName?: string;
    artistName?: string;
    collectionName?: string;
    releaseDate?: string;
    artworkUrl100?: string;
  }>;
}

interface RespostaDeezerSugestoes {
  data?: Array<{
    title?: string;
    artist?: { name?: string };
    album?: { title?: string; cover_medium?: string };
  }>;
}

async function buscarSugestoesItunes(q: string): Promise<SugestaoMusica[]> {
  try {
    const params = new URLSearchParams({ term: q, entity: "song", limit: "6", country: "BR" });
    const res = await buscarJson<RespostaItunesSugestoes>(
      `https://itunes.apple.com/search?${params.toString()}`,
      { provedor: "itunes", timeoutMs: 3500 }
    );
    return (res.results ?? [])
      .filter((r) => Boolean(r.trackName && r.artistName))
      .map((r) => ({
        titulo: r.trackName!.trim(),
        artista: r.artistName!.trim(),
        album: r.collectionName?.trim() || null,
        anoLancamento: extrairAnoDeData(r.releaseDate),
        capa: r.artworkUrl100 ?? null,
        fonte: "itunes" as const,
      }));
  } catch {
    return [];
  }
}

async function buscarSugestoesDeezer(q: string): Promise<SugestaoMusica[]> {
  try {
    const params = new URLSearchParams({ q, limit: "6" });
    const res = await buscarJson<RespostaDeezerSugestoes>(
      `https://api.deezer.com/search?${params.toString()}`,
      { provedor: "deezer", timeoutMs: 3500 }
    );
    return (res.data ?? [])
      .filter((r) => Boolean(r.title && r.artist?.name))
      .map((r) => ({
        titulo: r.title!.trim(),
        artista: r.artist!.name!.trim(),
        album: r.album?.title?.trim() || null,
        anoLancamento: null,
        capa: r.album?.cover_medium ?? null,
        fonte: "deezer" as const,
      }));
  } catch {
    return [];
  }
}

// GET /api/musica/sugestoes?q=... — autocomplete rápido de músicas conforme o usuário digita
export async function GET(requisicao: Request) {
  const ctx = criarContextoRequisicao();
  const ip = extrairIpCliente(requisicao.headers);
  const limite = await verificarLimiteRequisicoes(ip, "sugestoes_musica", 60, 60);

  if (!limite.permitido) {
    return erroApi(
      429,
      "LIMITE_EXCEDIDO",
      "Muitas buscas de sugestão em sequência.",
      montarMetadados(ctx),
      limite.tentarNovamenteEmSeg
    );
  }

  const { searchParams } = new URL(requisicao.url);
  const q = (searchParams.get("q") ?? "").trim();
  if (q.length < 2 || q.length > 120) {
    return NextResponse.json({ sucesso: true, sugestoes: [], meta: montarMetadados(ctx) });
  }

  const chave = construirChaveCache("musica:sugestoes", normalizarTextoFaixa(q));
  const { valor } = await comCache<SugestaoMusica[]>(chave, 60 * 60, async () => {
    const [itunes, deezer] = await Promise.all([
      buscarSugestoesItunes(q),
      buscarSugestoesDeezer(q),
    ]);

    const vistos = new Set<string>();
    const combinadas: SugestaoMusica[] = [];
    for (const item of [...itunes, ...deezer]) {
      const idUnico = `${normalizarTextoFaixa(item.titulo)}::${normalizarTextoArtista(item.artista)}`;
      if (!idUnico || vistos.has(idUnico)) continue;
      vistos.add(idUnico);
      combinadas.push(item);
      if (combinadas.length >= 8) break;
    }
    return combinadas;
  });

  return NextResponse.json({
    sucesso: true,
    sugestoes: valor ?? [],
    meta: montarMetadados(ctx),
  });
}
