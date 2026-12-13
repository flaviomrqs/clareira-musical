import { obterAmbiente } from "@/lib/ambiente";
import { comCache, construirChaveCache } from "@/lib/cache";
import { buscarJson } from "@/lib/cliente-http";
import {
  avaliarCorrespondenciaFaixa,
  normalizarTextoArtista,
  normalizarTextoFaixa,
} from "@/lib/correspondencia-texto";
import { aguardarIntervaloProvedor } from "@/lib/limite-requisicoes";
import type { ConsultaMusica, MetadadosMusicaParciais, ProvedorMetadadosMusica } from "./tipos";

interface RespostaDeezer {
  data?: Array<{
    id: number;
    title?: string;
    link?: string;
    preview?: string;
    artist?: { name?: string };
    album?: { title?: string; cover_xl?: string; cover_big?: string; cover_medium?: string };
  }>;
  error?: { message?: string };
}

const TTL_CACHE_DEEZER_SEG = 60 * 60 * 24 * 7;

export const provedorDeezer: ProvedorMetadadosMusica = {
  id: "deezer",
  estaDisponivel: () => obterAmbiente().ENABLE_DEEZER_FALLBACK,
  async buscarFaixa(consulta: ConsultaMusica): Promise<MetadadosMusicaParciais | null> {
    if (!this.estaDisponivel()) return null;
    const q = [consulta.artista, consulta.titulo].filter(Boolean).join(" ").trim();
    if (!q) return null;

    const chave = construirChaveCache(
      "musica:deezer",
      normalizarTextoFaixa(consulta.titulo),
      normalizarTextoArtista(consulta.artista ?? "")
    );

    const { valor } = await comCache<MetadadosMusicaParciais>(chave, TTL_CACHE_DEEZER_SEG, async () => {
      await aguardarIntervaloProvedor("deezer", 250);
      const url = `https://api.deezer.com/search/track?q=${encodeURIComponent(q)}&limit=8`;
      const res = await buscarJson<RespostaDeezer>(url, { provedor: "deezer", timeoutMs: 4500 });
      if (res.error) return null;

      const pontuados = (res.data ?? [])
        .filter((item): item is typeof item & { title: string; artist: { name: string } } =>
          Boolean(item.title && item.artist?.name)
        )
        .map((item) => ({
          item,
          match: avaliarCorrespondenciaFaixa(consulta.titulo, consulta.artista, item.title, item.artist.name),
        }))
        .filter((e) => e.match.corresponde)
        .sort((a, b) => b.match.pontuacao - a.match.pontuacao);

      const melhor = pontuados[0]?.item;
      if (!melhor) return null;

      return {
        titulo: melhor.title,
        artista: melhor.artist.name,
        album: melhor.album?.title ?? null,
        dataLancamento: null,
        anoLancamento: null,
        capa: melhor.album?.cover_big ?? melhor.album?.cover_xl ?? melhor.album?.cover_medium ?? null,
        urlOuvir: melhor.link ?? null,
        provedorOuvir: melhor.link ? "Deezer" : null,
        urlPrevia: melhor.preview ?? null,
        mbid: null,
        releaseGroupMbid: null,
        fonte: "deezer",
      };
    });

    return valor;
  },
};
