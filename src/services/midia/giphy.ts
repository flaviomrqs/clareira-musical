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

interface VarianteGiphy {
  url?: string;
  width?: string | number;
  height?: string | number;
}

interface RespostaGiphy {
  data?: Array<{
    id?: string;
    title?: string;
    slug?: string;
    url?: string;
    images?: {
      downsized_medium?: VarianteGiphy;
      fixed_height?: VarianteGiphy;
      fixed_height_small?: VarianteGiphy;
      original?: VarianteGiphy;
    };
  }>;
}

const TTL_CACHE_GIPHY_SEG = 60 * 60;

function lerDimensao(val?: string | number): number | null {
  if (typeof val === "number" && Number.isFinite(val)) return val;
  if (typeof val === "string") {
    const n = Number.parseInt(val, 10);
    return Number.isFinite(n) ? n : null;
  }
  return null;
}

async function consultarGiphy(consulta: string, entrada: EntradaBuscaMidia): Promise<ItemMidia[]> {
  const env = obterAmbiente();
  if (!env.GIPHY_API_KEY || !consulta.trim()) return [];

  const chave = construirChaveCache(
    "midia:giphy",
    consulta,
    normalizarTextoArtista(entrada.artista),
    normalizarTextoFaixa(entrada.titulo)
  );

  const { valor } = await comCache<ItemMidia[]>(chave, TTL_CACHE_GIPHY_SEG, async () => {
    await aguardarIntervaloProvedor("giphy", 300);
    const params = new URLSearchParams({
      api_key: env.GIPHY_API_KEY,
      q: consulta,
      limit: "15",
      rating: "pg-13",
      lang: "pt",
    });
    const res = await buscarJson<RespostaGiphy>(
      `https://api.giphy.com/v1/gifs/search?${params.toString()}`,
      { provedor: "giphy", timeoutMs: 4500 }
    );

    const itens: ItemMidia[] = [];
    for (const item of res.data ?? []) {
      const escolhido =
        item.images?.downsized_medium ?? item.images?.fixed_height ?? item.images?.original;
      if (!escolhido?.url || !escolhido.url.startsWith("https://")) continue;

      const combinado = `${item.title ?? ""} ${(item.slug ?? "").replace(/-/g, " ")}`;
      if (!midiaEhRelevante(combinado, entrada.artista, entrada.titulo)) continue;

      itens.push({
        id: `giphy-gif:${String(item.id ?? escolhido.url)}`,
        tipo: "gif",
        url: escolhido.url,
        urlMiniatura: item.images?.fixed_height_small?.url ?? escolhido.url,
        textoAlternativo: item.title?.trim() || `GIF de ${entrada.artista} no GIPHY`,
        largura: lerDimensao(escolhido.width),
        altura: lerDimensao(escolhido.height),
        correspondeEpoca: false,
        fonte: "giphy",
        licenca: {
          licenca: "GIPHY API Terms",
          urlLicenca: "https://support.giphy.com/hc/en-us/articles/360020283431-GIPHY-Terms-of-Service",
          autor: null,
          urlAutor: null,
          textoAtribuicao: "Powered By GIPHY",
          fonte: "giphy",
          urlFonte: item.url ?? "https://giphy.com/",
          exigeUrlDireta: true,
        },
      });
    }
    return itens;
  });

  return valor ?? [];
}

export const provedorGiphy: ProvedorMidia = {
  id: "giphy",
  estaDisponivel: () => Boolean(obterAmbiente().GIPHY_API_KEY),
  async buscar(entrada: EntradaBuscaMidia): Promise<ItemMidia[]> {
    if (!obterAmbiente().GIPHY_API_KEY) return [];
    const { consultaFaixa, consultaArtista } = montarConsultasMidia(entrada.artista, entrada.titulo);
    const primario = await consultarGiphy(consultaFaixa || consultaArtista, entrada).catch(() => [] as ItemMidia[]);
    if (primario.length >= 6 || !consultaArtista || consultaArtista === consultaFaixa) return primario;

    const extra = await consultarGiphy(consultaArtista, entrada).catch(() => [] as ItemMidia[]);
    const vistos = new Set<string>();
    const combinados: ItemMidia[] = [];
    for (const item of [...primario, ...extra]) {
      if (vistos.has(item.id)) continue;
      vistos.add(item.id);
      combinados.push(item);
    }
    return combinados;
  },
};
