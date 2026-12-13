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

interface RespostaTokenSpotify {
  access_token?: string;
  expires_in?: number;
}

interface RespostaBuscaSpotify {
  tracks?: {
    items?: Array<{
      id?: string;
      name?: string;
      preview_url?: string | null;
      external_urls?: { spotify?: string };
      artists?: Array<{ name?: string }>;
      album?: { name?: string; release_date?: string; images?: Array<{ url?: string; width?: number }> };
    }>;
  };
}

const TTL_CACHE_SPOTIFY_SEG = 60 * 60 * 24 * 7;
let cacheToken: { token: string; expiraEm: number } | null = null;

async function obterTokenSpotify(): Promise<string | null> {
  const env = obterAmbiente();
  if (!env.SPOTIFY_CLIENT_ID || !env.SPOTIFY_CLIENT_SECRET) return null;
  if (cacheToken && Date.now() < cacheToken.expiraEm) return cacheToken.token;

  const credenciais = Buffer.from(
    `${env.SPOTIFY_CLIENT_ID}:${env.SPOTIFY_CLIENT_SECRET}`,
    "utf8"
  ).toString("base64");

  const controlador = new AbortController();
  const timer = setTimeout(() => controlador.abort(), 5000);
  try {
    const res = await fetch("https://accounts.spotify.com/api/token", {
      method: "POST",
      headers: {
        Authorization: `Basic ${credenciais}`,
        "Content-Type": "application/x-www-form-urlencoded",
      },
      body: "grant_type=client_credentials",
      signal: controlador.signal,
    });
    if (!res.ok) return null;
    const dados = (await res.json()) as RespostaTokenSpotify;
    if (!dados.access_token) return null;

    cacheToken = {
      token: dados.access_token,
      expiraEm: Date.now() + Math.max(60, (dados.expires_in ?? 3600) - 60) * 1000,
    };
    return dados.access_token;
  } finally {
    clearTimeout(timer);
  }
}

export const provedorSpotify: ProvedorMetadadosMusica = {
  id: "spotify",
  estaDisponivel: () => {
    const env = obterAmbiente();
    return Boolean(env.SPOTIFY_CLIENT_ID && env.SPOTIFY_CLIENT_SECRET);
  },
  async buscarFaixa(consulta: ConsultaMusica): Promise<MetadadosMusicaParciais | null> {
    if (!this.estaDisponivel()) return null;
    const consultaLimpa = (
      consulta.artista ? `track:${consulta.titulo} artist:${consulta.artista}` : consulta.titulo
    ).trim();
    if (!consultaLimpa) return null;

    const chave = construirChaveCache(
      "musica:spotify",
      normalizarTextoFaixa(consulta.titulo),
      normalizarTextoArtista(consulta.artista ?? "")
    );

    const { valor } = await comCache<MetadadosMusicaParciais>(chave, TTL_CACHE_SPOTIFY_SEG, async () => {
      await aguardarIntervaloProvedor("spotify", 250);
      const token = await obterTokenSpotify();
      if (!token) return null;

      const url = `https://api.spotify.com/v1/search?q=${encodeURIComponent(consultaLimpa)}&type=track&limit=5`;
      const res = await buscarJson<RespostaBuscaSpotify>(url, {
        provedor: "spotify",
        timeoutMs: 5000,
        headers: { Authorization: `Bearer ${token}` },
      });

      const pontuados = (res.tracks?.items ?? [])
        .map((item) => {
          const artistaItem = item.artists?.map((a) => a.name).filter(Boolean).join(", ") ?? "";
          if (!item.name || !item.id) return null;
          return {
            item,
            match: avaliarCorrespondenciaFaixa(consulta.titulo, consulta.artista, item.name, artistaItem),
          };
        })
        .filter((e): e is NonNullable<typeof e> => Boolean(e && e.match.corresponde))
        .sort((a, b) => b.match.pontuacao - a.match.pontuacao);

      const melhor = pontuados[0]?.item;
      if (!melhor?.id || !melhor?.name) return null;

      const artista =
        melhor.artists?.map((a) => a.name).filter(Boolean).join(", ") ||
        consulta.artista ||
        "Artista desconhecido";
      const urlSpotify =
        melhor.external_urls?.spotify ?? `https://open.spotify.com/track/${encodeURIComponent(melhor.id)}`;
      const capa =
        melhor.album?.images?.find((img) => (img.width ?? 0) >= 300)?.url ??
        melhor.album?.images?.[0]?.url ??
        null;
      const dataLancamento = melhor.album?.release_date ?? null;

      return {
        titulo: melhor.name,
        artista,
        album: melhor.album?.name ?? null,
        dataLancamento,
        anoLancamento: extrairAnoDeData(dataLancamento),
        capa,
        urlOuvir: urlSpotify,
        provedorOuvir: "Spotify",
        urlPrevia: melhor.preview_url ?? null,
        urlSpotify,
        idFaixaSpotify: melhor.id,
        mbid: null,
        releaseGroupMbid: null,
        fonte: "spotify",
      };
    });

    return valor;
  },
};
