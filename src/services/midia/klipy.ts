import { obterAmbiente } from "@/lib/ambiente";
import { comCache, construirChaveCache } from "@/lib/cache";
import { buscarJson } from "@/lib/cliente-http";
import { normalizarTextoArtista, normalizarTextoFaixa } from "@/lib/correspondencia-texto";
import { aguardarIntervaloProvedor } from "@/lib/limite-requisicoes";
import type { ItemMidia } from "@/types/musica";
import {
  midiaEhRelevante,
  montarConsultasMidia,
  type EntradaBuscaMidia,
  type ProvedorMidia,
} from "./tipos";

interface VarianteKlipy {
  url?: string;
  width?: number;
  height?: number;
}

interface FormatosKlipy {
  gif?: VarianteKlipy;
  webp?: VarianteKlipy;
  png?: VarianteKlipy;
  jpg?: VarianteKlipy;
}

interface RespostaKlipy {
  data?: {
    data?: Array<{
      id?: string | number;
      slug?: string;
      title?: string;
      tags?: string[];
      file?: { hd?: FormatosKlipy; md?: FormatosKlipy; sm?: FormatosKlipy };
    }>;
  };
}

type EndpointKlipy = "gifs" | "static-memes";

function escolherVarianteEstatica(file?: { hd?: FormatosKlipy; md?: FormatosKlipy; sm?: FormatosKlipy }) {
  const variante =
    file?.md?.webp ?? file?.md?.png ?? file?.hd?.webp ?? file?.hd?.png ??
    file?.sm?.webp ?? file?.sm?.png ?? file?.md?.jpg ?? file?.hd?.jpg ?? file?.sm?.jpg;
  const urlMiniatura =
    file?.sm?.webp?.url ?? file?.sm?.png?.url ?? file?.sm?.jpg?.url ?? variante?.url ?? null;
  return { variante, urlMiniatura };
}

function escolherVarianteGif(file?: { hd?: FormatosKlipy; md?: FormatosKlipy; sm?: FormatosKlipy }) {
  const variante = file?.md?.gif ?? file?.hd?.gif ?? file?.sm?.gif;
  return { variante, urlMiniatura: file?.sm?.gif?.url ?? variante?.url ?? null };
}

async function consultarEndpointKlipy(
  endpoint: EndpointKlipy,
  consulta: string,
  entrada: EntradaBuscaMidia,
  correspondeEpoca: boolean
): Promise<ItemMidia[]> {
  const env = obterAmbiente();
  if (!env.KLIPY_API_KEY || !consulta.trim()) return [];

  const chave = construirChaveCache(
    `midia:klipy:${endpoint}`,
    consulta,
    normalizarTextoArtista(entrada.artista),
    normalizarTextoFaixa(entrada.titulo)
  );

  const { valor } = await comCache<ItemMidia[]>(chave, env.KLIPY_CACHE_TTL_SEC, async () => {
    await aguardarIntervaloProvedor(`klipy:${endpoint}`, 350);
    const params = new URLSearchParams({ q: consulta, per_page: "20", content_filter: "medium" });
    const url = `https://api.klipy.com/api/v1/${encodeURIComponent(env.KLIPY_API_KEY)}/${endpoint}/search?${params.toString()}`;
    const res = await buscarJson<RespostaKlipy>(url, { provedor: "klipy", timeoutMs: 4500 });

    const itens: ItemMidia[] = [];
    for (const item of res.data?.data ?? []) {
      const escolhido = endpoint === "gifs" ? escolherVarianteGif(item.file) : escolherVarianteEstatica(item.file);
      const mediaUrl = escolhido.variante?.url;
      if (!mediaUrl || !mediaUrl.startsWith("https://")) continue;

      const combinado = `${item.title ?? ""} ${(item.slug ?? "").replace(/-/g, " ")} ${item.tags?.join(" ") ?? ""}`;
      if (!midiaEhRelevante(combinado, entrada.artista, entrada.titulo)) continue;

      const idBruto = String(item.id ?? mediaUrl);
      itens.push({
        id: endpoint === "gifs" ? `klipy-gif:${idBruto}` : `klipy-img:${idBruto}`,
        tipo: endpoint === "gifs" ? "gif" : "imagem",
        url: mediaUrl,
        urlMiniatura: escolhido.urlMiniatura,
        textoAlternativo: item.title?.trim() || `Reação visual de ${entrada.artista}`,
        largura: escolhido.variante?.width ?? null,
        altura: escolhido.variante?.height ?? null,
        correspondeEpoca,
        fonte: "klipy",
        licenca: {
          licenca: "KLIPY API Terms",
          urlLicenca: "https://klipy.com/support/api-terms",
          autor: null,
          urlAutor: null,
          textoAtribuicao: "Powered by KLIPY",
          fonte: "klipy",
          urlFonte: "https://klipy.com/",
          exigeUrlDireta: true,
        },
      });
    }
    return itens;
  });

  return valor ?? [];
}

function intercalarUnicos(gifs: ItemMidia[], estaticos: ItemMidia[]): ItemMidia[] {
  const vistos = new Set<string>();
  const combinados: ItemMidia[] = [];
  const max = Math.max(gifs.length, estaticos.length);
  for (let i = 0; i < max; i++) {
    for (const cand of [gifs[i], estaticos[i]]) {
      if (!cand || vistos.has(cand.id)) continue;
      vistos.add(cand.id);
      combinados.push(cand);
    }
  }
  return combinados;
}

export const provedorKlipy: ProvedorMidia = {
  id: "klipy",
  estaDisponivel: () => Boolean(obterAmbiente().KLIPY_API_KEY),
  async buscar(entrada: EntradaBuscaMidia): Promise<ItemMidia[]> {
    if (!obterAmbiente().KLIPY_API_KEY) return [];
    const { consultaFaixa, consultaArtista } = montarConsultasMidia(entrada.artista, entrada.titulo);

    const [gifsFaixa, imagensFaixa] = await Promise.all([
      consultarEndpointKlipy("gifs", consultaFaixa || consultaArtista, entrada, false).catch(() => [] as ItemMidia[]),
      consultarEndpointKlipy("static-memes", consultaFaixa || consultaArtista, entrada, false).catch(() => [] as ItemMidia[]),
    ]);

    let pool = intercalarUnicos(gifsFaixa, imagensFaixa);
    if (pool.length < 12 && consultaArtista && consultaArtista !== consultaFaixa) {
      const [gifsArt, imagensArt] = await Promise.all([
        consultarEndpointKlipy("gifs", consultaArtista, entrada, false).catch(() => [] as ItemMidia[]),
        consultarEndpointKlipy("static-memes", consultaArtista, entrada, false).catch(() => [] as ItemMidia[]),
      ]);
      pool = intercalarUnicos([...gifsFaixa, ...gifsArt], [...imagensFaixa, ...imagensArt]);
    }
    return pool;
  },
};
