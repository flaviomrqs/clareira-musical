import { obterAmbiente } from "@/lib/ambiente";
import { comCache, construirChaveCache } from "@/lib/cache";
import { buscarJson } from "@/lib/cliente-http";
import {
  avaliarCorrespondenciaFaixa,
  normalizarTextoArtista,
  normalizarTextoFaixa,
} from "@/lib/correspondencia-texto";
import { aguardarIntervaloProvedor } from "@/lib/limite-requisicoes";
import {
  extrairAnoDeData,
  type ConsultaMusica,
  type MetadadosMusicaParciais,
  type ProvedorMetadadosMusica,
} from "./tipos";

interface RespostaItunes {
  results: Array<{
    trackName?: string;
    artistName?: string;
    collectionName?: string;
    releaseDate?: string;
    artworkUrl100?: string;
    trackViewUrl?: string;
    previewUrl?: string;
  }>;
}

const TTL_CACHE_ITUNES_SEG = 60 * 60 * 24 * 7;

export const provedorItunes: ProvedorMetadadosMusica = {
  id: "itunes",
  estaDisponivel: () => obterAmbiente().ENABLE_ITUNES_FALLBACK,
  async buscarFaixa(consulta: ConsultaMusica): Promise<MetadadosMusicaParciais | null> {
    if (!this.estaDisponivel()) return null;
    const termo = [consulta.artista, consulta.titulo].filter(Boolean).join(" ").trim();
    if (!termo) return null;

    const chave = construirChaveCache(
      "musica:itunes",
      normalizarTextoFaixa(consulta.titulo),
      normalizarTextoArtista(consulta.artista ?? "")
    );

    const { valor } = await comCache<MetadadosMusicaParciais>(chave, TTL_CACHE_ITUNES_SEG, async () => {
      await aguardarIntervaloProvedor("itunes", 300);
      const url = `https://itunes.apple.com/search?term=${encodeURIComponent(termo)}&entity=musicTrack&limit=8`;
      const res = await buscarJson<RespostaItunes>(url, { provedor: "itunes", timeoutMs: 4500 });

      const pontuados = (res.results ?? [])
        .filter((item): item is typeof item & { trackName: string; artistName: string } =>
          Boolean(item.trackName && item.artistName)
        )
        .map((item) => ({
          item,
          match: avaliarCorrespondenciaFaixa(consulta.titulo, consulta.artista, item.trackName, item.artistName),
        }))
        .filter((e) => e.match.corresponde)
        .sort((a, b) => b.match.pontuacao - a.match.pontuacao);

      const melhor = pontuados[0]?.item;
      if (!melhor) return null;

      return {
        titulo: melhor.trackName,
        artista: melhor.artistName,
        album: melhor.collectionName ?? null,
        dataLancamento: melhor.releaseDate ? melhor.releaseDate.slice(0, 10) : null,
        anoLancamento: extrairAnoDeData(melhor.releaseDate),
        capa: melhor.artworkUrl100 ? melhor.artworkUrl100.replace("100x100bb", "600x600bb") : null,
        urlOuvir: melhor.trackViewUrl ?? null,
        provedorOuvir: melhor.trackViewUrl ? "Apple Music / iTunes" : null,
        urlPrevia: melhor.previewUrl ?? null,
        mbid: null,
        releaseGroupMbid: null,
        fonte: "itunes",
      };
    });

    return valor;
  },
};
