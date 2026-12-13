import { comCache, construirChaveCache } from "@/lib/cache";
import { buscarJson, ErroHttpExterno } from "@/lib/cliente-http";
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

interface GravacaoMb {
  id: string;
  title: string;
  disambiguation?: string;
  score?: number;
  "first-release-date"?: string;
  "artist-credit"?: Array<{ name?: string; artist?: { id: string; name: string } }>;
  releases?: Array<{
    id: string;
    title: string;
    date?: string;
    "release-group"?: {
      id: string;
      title?: string;
      "first-release-date"?: string;
      "primary-type"?: string;
      "secondary-types"?: string[];
    };
  }>;
}

interface RespostaBuscaMb {
  recordings?: GravacaoMb[];
}

interface RespostaCoverArt {
  images?: Array<{
    front?: boolean;
    image?: string;
    thumbnails?: { "500"?: string; large?: string; small?: string };
  }>;
}

const TTL_CACHE_MB_SEG = 60 * 60 * 24 * 30;

export async function buscarCapaCoverArtArchive(
  releaseGroupMbid?: string | null,
  releaseMbid?: string | null
): Promise<string | null> {
  const urls: string[] = [];
  if (releaseGroupMbid) {
    urls.push(`https://coverartarchive.org/release-group/${encodeURIComponent(releaseGroupMbid)}`);
  }
  if (releaseMbid) {
    urls.push(`https://coverartarchive.org/release/${encodeURIComponent(releaseMbid)}`);
  }

  for (const url of urls) {
    const chave = construirChaveCache("musica:caa", url);
    try {
      const { valor } = await comCache<string>(chave, TTL_CACHE_MB_SEG, async () => {
        await aguardarIntervaloProvedor("coverartarchive", 350);
        const dados = await buscarJson<RespostaCoverArt>(url, {
          provedor: "coverartarchive",
          timeoutMs: 4000,
        });
        const frente = dados.images?.find((img) => img.front) ?? dados.images?.[0];
        const escolhida = frente?.thumbnails?.["500"] ?? frente?.thumbnails?.large ?? frente?.image ?? null;
        return escolhida ? escolhida.replace(/^http:\/\//i, "https://") : null;
      });
      if (valor) return valor;
    } catch {
      // Ausência de capa no Cover Art Archive não interrompe o fluxo
    }
  }
  return null;
}

function mapearGravacao(rec: GravacaoMb): MetadadosMusicaParciais {
  const artista =
    rec["artist-credit"]?.map((ac) => ac.name || ac.artist?.name).filter(Boolean).join(", ") ||
    "Artista desconhecido";

  // Ordena pelo lançamento mais antigo para evitar datas de coletâneas recentes
  const lancamentos = [...(rec.releases ?? [])].sort((a, b) => {
    const da = a["release-group"]?.["first-release-date"] || a.date || "9999";
    const db = b["release-group"]?.["first-release-date"] || b.date || "9999";
    return da.localeCompare(db);
  });

  const principal =
    lancamentos.find((r) => r["release-group"]?.["primary-type"] === "Album") ?? lancamentos[0];

  const datasValidas = [
    rec["first-release-date"],
    principal?.["release-group"]?.["first-release-date"],
    principal?.date,
  ]
    .filter((d): d is string => Boolean(d && extrairAnoDeData(d)))
    .sort((a, b) => a.localeCompare(b));

  const dataLancamento = datasValidas[0] ?? null;
  return {
    titulo: rec.title,
    artista,
    album: principal?.title ?? null,
    dataLancamento,
    anoLancamento: extrairAnoDeData(dataLancamento),
    capa: null,
    urlOuvir: `https://musicbrainz.org/recording/${rec.id}`,
    provedorOuvir: "MusicBrainz",
    urlPrevia: null,
    mbid: rec.id,
    releaseGroupMbid: principal?.["release-group"]?.id ?? null,
    fonte: "musicbrainz",
  };
}

function ehVersaoSecundaria(rec: GravacaoMb): boolean {
  const titulo = rec.title.toLowerCase();
  const desambig = (rec.disambiguation ?? "").toLowerCase();
  if (titulo.includes("live") || titulo.includes("karaoke") || titulo.includes("remix") || desambig.includes("live")) {
    return true;
  }
  return Boolean(
    rec.releases?.length &&
      rec.releases.every((rel) => {
        const sec = rel["release-group"]?.["secondary-types"] ?? [];
        return sec.includes("Live") || sec.includes("Compilation");
      })
  );
}

function escolherMelhorGravacaoOriginal(gravacoes: GravacaoMb[], consulta: ConsultaMusica) {
  if (gravacoes.length === 0) return null;
  const altaPontuacao = gravacoes.filter((r) => (r.score ?? 100) >= 80);
  const base = altaPontuacao.length > 0 ? altaPontuacao : gravacoes;

  const compativeis = base.filter((r) => {
    const artistaRec = r["artist-credit"]?.map((ac) => ac.name || ac.artist?.name).filter(Boolean).join(", ");
    return avaliarCorrespondenciaFaixa(consulta.titulo, consulta.artista, r.title, artistaRec).corresponde;
  });
  if (compativeis.length === 0) return null;

  const estudio = compativeis.filter((r) => !ehVersaoSecundaria(r));
  const pool = estudio.length > 0 ? estudio : compativeis;

  const ordenadas = pool
    .map((r) => ({
      rec: r,
      ano: mapearGravacao(r).anoLancamento ?? 9999,
      temAlbum: Boolean(
        r.releases?.some(
          (rel) =>
            rel["release-group"]?.["primary-type"] === "Album" &&
            !(rel["release-group"]?.["secondary-types"] ?? []).includes("Live")
        )
      ),
    }))
    .sort((a, b) => {
      if (a.ano !== b.ano) return a.ano - b.ano;
      if (a.temAlbum !== b.temAlbum) return a.temAlbum ? -1 : 1;
      return (b.rec.score ?? 0) - (a.rec.score ?? 0);
    });

  return ordenadas[0]?.rec ?? null;
}

export const provedorMusicBrainz: ProvedorMetadadosMusica = {
  id: "musicbrainz",
  estaDisponivel: () => true,
  async buscarFaixa(consulta: ConsultaMusica): Promise<MetadadosMusicaParciais | null> {
    if (consulta.mbid) {
      const chaveId = construirChaveCache("musica:mb_id", consulta.mbid);
      const { valor } = await comCache<MetadadosMusicaParciais>(chaveId, TTL_CACHE_MB_SEG, async () => {
        await aguardarIntervaloProvedor("musicbrainz", 1050);
        const rec = await buscarJson<GravacaoMb>(
          `https://musicbrainz.org/ws/2/recording/${encodeURIComponent(consulta.mbid!)}?inc=artists+releases+release-groups&fmt=json`,
          { provedor: "musicbrainz", timeoutMs: 5000 }
        );
        const mapeado = mapearGravacao(rec);
        const capa = await buscarCapaCoverArtArchive(mapeado.releaseGroupMbid, rec.releases?.[0]?.id ?? null);
        return { ...mapeado, capa };
      });
      return valor;
    }

    const tituloLimpo = consulta.titulo.trim();
    if (!tituloLimpo) return null;
    const artistaLimpo = consulta.artista?.trim() ?? "";

    const chave = construirChaveCache("musica:mb_q", normalizarTextoFaixa(tituloLimpo), normalizarTextoArtista(artistaLimpo));
    const { valor } = await comCache<MetadadosMusicaParciais>(chave, TTL_CACHE_MB_SEG, async () => {
      const partes = [`recording:"${tituloLimpo.replace(/"/g, "")}"`];
      if (artistaLimpo) partes.push(`artist:"${artistaLimpo.replace(/"/g, "")}"`);

      const consultas = [
        `${partes.join(" AND ")} AND primarytype:album NOT secondarytype:live`,
        partes.join(" AND "),
      ];

      let melhor: GravacaoMb | null = null;
      for (const lucene of consultas) {
        await aguardarIntervaloProvedor("musicbrainz", 1100);
        const url = `https://musicbrainz.org/ws/2/recording?query=${encodeURIComponent(lucene)}&fmt=json&limit=50`;

        let res: RespostaBuscaMb;
        try {
          res = await buscarJson<RespostaBuscaMb>(url, { provedor: "musicbrainz", timeoutMs: 6000 });
        } catch (err) {
          if (err instanceof ErroHttpExterno && err.status === 503) {
            await aguardarIntervaloProvedor("musicbrainz", 1250);
            res = await buscarJson<RespostaBuscaMb>(url, { provedor: "musicbrainz", timeoutMs: 6000 });
          } else {
            throw err;
          }
        }

        melhor = escolherMelhorGravacaoOriginal(res.recordings ?? [], consulta);
        if (melhor) break;
      }

      if (!melhor) return null;
      const mapeado = mapearGravacao(melhor);
      const capa = await buscarCapaCoverArtArchive(mapeado.releaseGroupMbid, melhor.releases?.[0]?.id ?? null);
      return { ...mapeado, capa };
    });

    return valor;
  },
};
