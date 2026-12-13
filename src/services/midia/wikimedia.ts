import { comCache, construirChaveCache } from "@/lib/cache";
import { buscarJson } from "@/lib/cliente-http";
import { normalizarTextoArtista, normalizarTextoFaixa } from "@/lib/correspondencia-texto";
import { aguardarIntervaloProvedor } from "@/lib/limite-requisicoes";
import type { ItemMidia } from "@/types/musica";
import { midiaEhRelevante, type EntradaBuscaMidia, type ProvedorMidia } from "./tipos";

interface RespostaWikimedia {
  query?: {
    pages?: Record<
      string,
      {
        pageid: number;
        title?: string;
        imageinfo?: Array<{
          url?: string;
          thumburl?: string;
          descriptionurl?: string;
          mime?: string;
          width?: number;
          height?: number;
          extmetadata?: {
            LicenseShortName?: { value?: string };
            LicenseUrl?: { value?: string };
            Artist?: { value?: string };
            ImageDescription?: { value?: string };
          };
        }>;
      }
    >;
  };
}

const TTL_CACHE_WIKIMEDIA_SEG = 60 * 60 * 24 * 7;
const MIMES_PERMITIDOS = ["image/gif", "image/jpeg", "image/png", "image/webp"];

function limparHtml(bruto?: string): string {
  return bruto ? bruto.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim() : "";
}

function licencaAceita(nomeLicenca: string): boolean {
  const norm = nomeLicenca.toLowerCase();
  return (
    norm.includes("cc0") ||
    norm.includes("cc-by") ||
    norm.includes("cc by") ||
    norm.includes("public domain") ||
    norm.includes("pd")
  );
}

export const provedorWikimedia: ProvedorMidia = {
  id: "wikimedia",
  estaDisponivel: () => true,
  async buscar(entrada: EntradaBuscaMidia): Promise<ItemMidia[]> {
    const base = !entrada.artista.trim().includes(" ") ? `${entrada.artista} band` : entrada.artista;
    const comAno = entrada.anoLancamento ? `${base} ${entrada.anoLancamento}` : base;
    const consultas = comAno === base ? [base] : [comAno, base];

    for (const q of consultas) {
      const chave = construirChaveCache(
        "midia:wikimedia",
        q,
        normalizarTextoArtista(entrada.artista),
        normalizarTextoFaixa(entrada.titulo)
      );

      const { valor } = await comCache<ItemMidia[]>(chave, TTL_CACHE_WIKIMEDIA_SEG, async () => {
        await aguardarIntervaloProvedor("wikimedia", 400);
        const params = new URLSearchParams({
          action: "query",
          format: "json",
          generator: "search",
          gsrnamespace: "6",
          gsrsearch: q,
          gsrlimit: "10",
          prop: "imageinfo",
          iiprop: "url|mime|size|extmetadata",
          iiurlwidth: "640",
        });
        const res = await buscarJson<RespostaWikimedia>(
          `https://commons.wikimedia.org/w/api.php?${params.toString()}`,
          { provedor: "wikimedia", timeoutMs: 5000 }
        );

        const itens: ItemMidia[] = [];
        for (const pagina of Object.values(res.query?.pages ?? {})) {
          const info = pagina.imageinfo?.[0];
          if (!info?.url || !info.mime || !MIMES_PERMITIDOS.includes(info.mime.toLowerCase())) continue;

          const licenca = limparHtml(info.extmetadata?.LicenseShortName?.value);
          if (!licenca || !licencaAceita(licenca)) continue;

          const desc = limparHtml(info.extmetadata?.ImageDescription?.value);
          if (!midiaEhRelevante(`${pagina.title ?? ""} ${desc}`, entrada.artista, entrada.titulo)) continue;

          const autor = limparHtml(info.extmetadata?.Artist?.value) || "Colaborador Wikimedia Commons";
          const ehGif = info.mime.toLowerCase() === "image/gif";
          const urlFinal = ehGif ? info.url : (info.thumburl ?? info.url);

          itens.push({
            id: `wikimedia:${pagina.pageid}`,
            tipo: ehGif ? "gif" : "imagem",
            url: urlFinal,
            urlMiniatura: urlFinal,
            textoAlternativo: desc || `${entrada.artista} (${licenca})`,
            largura: info.width ?? null,
            altura: info.height ?? null,
            correspondeEpoca: q !== entrada.artista,
            fonte: "wikimedia",
            licenca: {
              licenca,
              urlLicenca: info.extmetadata?.LicenseUrl?.value ?? null,
              autor,
              urlAutor: null,
              textoAtribuicao: `${autor} (${licenca}) via Wikimedia Commons`,
              fonte: "wikimedia",
              urlFonte: info.descriptionurl ?? null,
              exigeUrlDireta: false,
            },
          });
        }
        return itens;
      });

      if (valor && valor.length > 0) return valor;
    }
    return [];
  },
};
