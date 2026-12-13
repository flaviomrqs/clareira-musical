import { comCache, construirChaveCache } from "@/lib/cache";
import { buscarJson } from "@/lib/cliente-http";
import { avaliarCorrespondenciaFaixa, normalizarTextoFaixa } from "@/lib/correspondencia-texto";
import { aguardarIntervaloProvedor } from "@/lib/limite-requisicoes";
import type { ResultadoLetra } from "@/types/musica";
import type { CandidatoLetra, EntradaBuscaLetra, ProvedorLetra } from "./tipos";

interface RegistroLrclib {
  id: number;
  trackName?: string;
  name?: string;
  artistName?: string;
  albumName?: string;
  plainLyrics?: string | null;
  syncedLyrics?: string | null;
}

const TTL_CACHE_LRCLIB_SEG = 60 * 60 * 24;

function extrairTrecho(letraSimples?: string | null): string | null {
  if (!letraSimples) return null;
  const linhas = letraSimples.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
  return linhas.length > 0 ? linhas.slice(0, 4).join(" / ") : null;
}

function mapearRegistro(reg: RegistroLrclib): CandidatoLetra | null {
  const titulo = reg.trackName || reg.name;
  const artista = reg.artistName;
  if (!titulo || !artista) return null;

  const sincronizada = reg.syncedLyrics?.trim() || null;
  const simples = reg.plainLyrics?.trim() || null;
  const letra: ResultadoLetra = {
    titulo,
    artista,
    album: reg.albumName ?? null,
    temLetraSincronizada: Boolean(sincronizada),
    letraSincronizada: sincronizada,
    letraSimples: simples,
    trecho: extrairTrecho(simples),
    fonte: "lrclib",
    urlAtribuicao: "https://lrclib.net/",
    notaLicenca: "Metadados e trechos consultados via LRCLIB.",
  };

  return { titulo, artista, album: reg.albumName ?? null, letra, fonte: "lrclib" };
}

function consultaLivreCorresponde(consulta: string, reg: RegistroLrclib): boolean {
  const titulo = reg.trackName || reg.name || "";
  const artista = reg.artistName || "";
  if (avaliarCorrespondenciaFaixa(consulta, undefined, titulo, artista).corresponde) return true;

  const normQ = normalizarTextoFaixa(consulta);
  const tokens = normQ.split(" ").filter((t) => t.length >= 3);
  if (tokens.length === 0) return true;

  const combinado = normalizarTextoFaixa(
    `${titulo} ${artista} ${reg.plainLyrics ?? ""} ${reg.syncedLyrics ?? ""}`
  );
  if (combinado.includes(normQ)) return true;

  const acertos = tokens.filter((t) => combinado.includes(t)).length;
  return acertos / tokens.length >= 0.7;
}

export const provedorLrclib: ProvedorLetra = {
  id: "lrclib",
  estaDisponivel: () => true,
  async buscar(entrada: EntradaBuscaLetra): Promise<CandidatoLetra | null> {
    const titulo = entrada.titulo?.trim();
    const artista = entrada.artista?.trim();
    const consulta = entrada.consulta?.trim();
    if (!titulo && !consulta) return null;

    const chave = construirChaveCache("letras:lrclib", titulo ?? "", artista ?? "", consulta ?? "");
    const { valor } = await comCache<CandidatoLetra>(chave, TTL_CACHE_LRCLIB_SEG, async () => {
      await aguardarIntervaloProvedor("lrclib", 750);

      if (titulo && artista) {
        const params = new URLSearchParams({ track_name: titulo, artist_name: artista });
        if (entrada.album?.trim()) params.set("album_name", entrada.album.trim());
        try {
          const exato = await buscarJson<RegistroLrclib>(
            `https://lrclib.net/api/get?${params.toString()}`,
            { provedor: "lrclib", timeoutMs: 4500 }
          );
          const mapeado = mapearRegistro(exato);
          if (mapeado && avaliarCorrespondenciaFaixa(titulo, artista, mapeado.titulo, mapeado.artista).corresponde) {
            return mapeado;
          }
        } catch {
          // Sem correspondência exata no /get -> continua para /search
        }
      }

      const paramsBusca = new URLSearchParams();
      if (titulo) {
        paramsBusca.set("track_name", titulo);
        if (artista) paramsBusca.set("artist_name", artista);
      } else if (consulta) {
        paramsBusca.set("q", consulta);
      }

      const lista = await buscarJson<RegistroLrclib[]>(
        `https://lrclib.net/api/search?${paramsBusca.toString()}`,
        { provedor: "lrclib", timeoutMs: 5000 }
      );
      if (!Array.isArray(lista) || lista.length === 0) return null;

      if (titulo) {
        const pontuados = lista
          .map((reg) => ({
            reg,
            match: avaliarCorrespondenciaFaixa(titulo, artista, reg.trackName || reg.name || "", reg.artistName),
          }))
          .filter((item) => item.match.corresponde)
          .sort((a, b) => {
            const temA = a.reg.syncedLyrics || a.reg.plainLyrics ? 1 : 0;
            const temB = b.reg.syncedLyrics || b.reg.plainLyrics ? 1 : 0;
            if (a.match.pontuacao !== b.match.pontuacao) return b.match.pontuacao - a.match.pontuacao;
            return temB - temA;
          });
        return pontuados[0] ? mapearRegistro(pontuados[0].reg) : null;
      }

      const compativeis = consulta ? lista.filter((r) => consultaLivreCorresponde(consulta, r)) : lista;
      if (compativeis.length === 0) return null;

      const preferido =
        compativeis.find((r) => r.syncedLyrics) ??
        compativeis.find((r) => r.plainLyrics) ??
        compativeis[0];
      return mapearRegistro(preferido);
    });

    return valor;
  },
};
