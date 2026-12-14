import { comCache, construirChaveCache } from "@/lib/cache";
import { obterAmbiente } from "@/lib/ambiente";
import { buscarJson } from "@/lib/cliente-http";
import { normalizarTextoArtista, normalizarTextoFaixa } from "@/lib/correspondencia-texto";
import { aguardarIntervaloProvedor } from "@/lib/limite-requisicoes";
import type { CandidatoLetra, EntradaBuscaLetra, ProvedorLetra } from "./tipos";

interface ResultadoHitGenius {
  id: number;
  title?: string;
  url?: string;
  song_art_image_thumbnail_url?: string;
  song_art_image_url?: string;
  release_date_for_display?: string;
  stats?: { pageviews?: number };
  primary_artist?: { name?: string };
}

interface RespostaBuscaGenius {
  response?: {
    hits?: Array<{ type?: string; result?: ResultadoHitGenius }>;
  };
}

const TTL_CACHE_GENIUS_SEG = 60 * 60 * 24;

// Bloqueia contas editoriais/traduções do Genius que não representam artistas reais
const ARTISTAS_EDITORIAIS_BLOQUEADOS = [
  "genius brasil tradu", "genius tradu", "genius english translation",
  "genius romanization", "genius annotation", "genius contributors",
  "various artists", "spotify", "apple music",
];

function ehArtistaEditorial(nomeArtista: string): boolean {
  const norm = normalizarTextoArtista(nomeArtista);
  return ARTISTAS_EDITORIAIS_BLOQUEADOS.some((b) => norm.includes(b));
}

function pontuarHitGenius(hit: ResultadoHitGenius, consultaNorm: string, indice: number): number {
  const titulo = hit.title ?? "";
  const artista = hit.primary_artist?.name ?? "";
  const normTitulo = normalizarTextoFaixa(titulo);
  const normArtista = normalizarTextoArtista(artista);

  let pontos = Math.max(0, 40 - indice * 5);
  if (consultaNorm.includes(normTitulo) && normTitulo.length >= 4) pontos += 45;
  if (normArtista && consultaNorm.includes(normArtista)) pontos += 35;

  const tituloMin = titulo.toLowerCase();
  if (
    tituloMin.includes("pot-pourri") || tituloMin.includes("pot pourri") ||
    tituloMin.includes("medley") || tituloMin.includes("mashup") ||
    tituloMin.includes("tradu") || tituloMin.includes("parody") ||
    tituloMin.includes("paródia") || titulo.includes("/")
  ) {
    pontos -= 45;
  }

  const views = hit.stats?.pageviews ?? 0;
  if (views > 0) pontos += Math.min(25, Math.round(Math.log10(views) * 4));
  return pontos;
}

function mapearHitGenius(hit: ResultadoHitGenius): CandidatoLetra | null {
  if (!hit.title || !hit.primary_artist?.name) return null;
  const anoMatch = /\b(19\d{2}|20\d{2})\b/.exec(hit.release_date_for_display ?? "");
  return {
    titulo: hit.title,
    artista: hit.primary_artist.name,
    album: null,
    dataLancamento: anoMatch ? anoMatch[1] : null,
    capa: hit.song_art_image_url ?? hit.song_art_image_thumbnail_url ?? null,
    urlOuvir: hit.url ?? null,
    letra: {
      titulo: hit.title,
      artista: hit.primary_artist.name,
      album: null,
      temLetraSincronizada: false,
      letraSincronizada: null,
      letraSimples: null,
      trecho: null,
      fonte: "genius",
      urlAtribuicao: hit.url ?? "https://genius.com/",
      notaLicenca: "Identificação realizada via API oficial do Genius.",
    },
    fonte: "genius",
  };
}

// Retorna os melhores candidatos do Genius para permitir validação real pela letra
export async function buscarCandidatosGenius(
  entrada: EntradaBuscaLetra,
  limite = 5
): Promise<CandidatoLetra[]> {
  const token = obterAmbiente().GENIUS_ACCESS_TOKEN;
  if (!token) return [];

  const q = (entrada.consulta || [entrada.artista, entrada.titulo].filter(Boolean).join(" ")).trim();
  if (!q) return [];

  const chave = construirChaveCache("letras:genius:lista", q);
  const { valor } = await comCache<CandidatoLetra[]>(chave, TTL_CACHE_GENIUS_SEG, async () => {
    await aguardarIntervaloProvedor("genius", 250);
    const url = `https://api.genius.com/search?q=${encodeURIComponent(q)}`;
    const res = await buscarJson<RespostaBuscaGenius>(url, {
      provedor: "genius",
      timeoutMs: 5000,
      headers: { Authorization: `Bearer ${token}` },
    });

    const consultaNorm = normalizarTextoFaixa(q);
    return (res.response?.hits ?? [])
      .filter(
        (h): h is { type: string; result: ResultadoHitGenius } =>
          h.type === "song" &&
          Boolean(h.result?.title) &&
          Boolean(h.result?.primary_artist?.name) &&
          !ehArtistaEditorial(h.result?.primary_artist?.name ?? "")
      )
      .map((h, i) => ({ resultado: h.result, pontos: pontuarHitGenius(h.result, consultaNorm, i) }))
      .sort((a, b) => b.pontos - a.pontos)
      .slice(0, limite)
      .map((item) => mapearHitGenius(item.resultado))
      .filter((c): c is CandidatoLetra => c !== null);
  });

  return valor ?? [];
}

// Adaptador oficial da API do Genius (sem scraping HTML)
export const provedorGenius: ProvedorLetra = {
  id: "genius",
  estaDisponivel: () => Boolean(obterAmbiente().GENIUS_ACCESS_TOKEN),
  async buscar(entrada: EntradaBuscaLetra): Promise<CandidatoLetra | null> {
    const lista = await buscarCandidatosGenius(entrada, 5);
    return lista[0] ?? null;
  },
};
