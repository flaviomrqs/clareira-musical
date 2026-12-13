import { obterAmbiente } from "@/lib/ambiente";
import { comCache, construirChaveCache } from "@/lib/cache";
import { buscarJson } from "@/lib/cliente-http";
import { normalizarTextoArtista, normalizarTextoFaixa } from "@/lib/correspondencia-texto";
import { aguardarIntervaloProvedor } from "@/lib/limite-requisicoes";
import type { ItemMidia } from "@/types/musica";
import { midiaEhRelevante, type EntradaBuscaMidia, type ProvedorMidia } from "./tipos";

interface RespostaOpenverse {
  results?: Array<{
    id: string;
    title?: string;
    url?: string;
    thumbnail?: string;
    creator?: string;
    creator_url?: string;
    license?: string;
    license_version?: string;
    license_url?: string;
    foreign_landing_url?: string;
    width?: number;
    height?: number;
    tags?: Array<{ name?: string }>;
  }>;
}

const TTL_CACHE_OPENVERSE_SEG = 60 * 60 * 24 * 7;
let cacheToken: { token: string; expiraEm: number } | null = null;

async function obterTokenOpcional(): Promise<string | null> {
  const env = obterAmbiente();
  if (!env.OPENVERSE_CLIENT_ID || !env.OPENVERSE_CLIENT_SECRET) return null;
  if (cacheToken && cacheToken.expiraEm > Date.now() + 30000) return cacheToken.token;

  try {
    const corpo = new URLSearchParams({
      client_id: env.OPENVERSE_CLIENT_ID,
      client_secret: env.OPENVERSE_CLIENT_SECRET,
      grant_type: "client_credentials",
    });
    const res = await buscarJson<{ access_token?: string; expires_in?: number }>(
      "https://api.openverse.org/v1/auth_tokens/token/",
      {
        provedor: "openverse_auth",
        method: "POST",
        timeoutMs: 4000,
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: corpo.toString(),
      }
    );
    if (res.access_token) {
      cacheToken = {
        token: res.access_token,
        expiraEm: Date.now() + (res.expires_in ?? 3600) * 1000,
      };
      return cacheToken.token;
    }
  } catch {
    // Segue em modo público se OAuth2 falhar
  }
  return null;
}

export const provedorOpenverse: ProvedorMidia = {
  id: "openverse",
  estaDisponivel: () => true,
  async buscar(entrada: EntradaBuscaMidia): Promise<ItemMidia[]> {
    const base = !entrada.artista.trim().includes(" ") ? `${entrada.artista} band` : entrada.artista;
    const comEpoca = entrada.decada !== "classic" ? `${base} ${entrada.decada}` : base;
    const consultas = comEpoca === base ? [base] : [comEpoca, base];

    for (const q of consultas) {
      const chave = construirChaveCache(
        "midia:openverse",
        q,
        normalizarTextoArtista(entrada.artista),
        normalizarTextoFaixa(entrada.titulo)
      );

      const { valor } = await comCache<ItemMidia[]>(chave, TTL_CACHE_OPENVERSE_SEG, async () => {
        await aguardarIntervaloProvedor("openverse", 3100);
        const token = await obterTokenOpcional();
        const params = new URLSearchParams({ q, page_size: "12", mature: "false" });
        const headers: Record<string, string> = token ? { Authorization: `Bearer ${token}` } : {};

        const res = await buscarJson<RespostaOpenverse>(
          `https://api.openverse.org/v1/images/?${params.toString()}`,
          { provedor: "openverse", timeoutMs: 5000, headers }
        );

        const itens: ItemMidia[] = [];
        for (const r of res.results ?? []) {
          if (!r.url || !r.url.startsWith("https://")) continue;
          const combinado = `${r.title ?? ""} ${r.creator ?? ""} ${r.tags?.map((t) => t.name).join(" ") ?? ""}`;
          if (!midiaEhRelevante(combinado, entrada.artista, entrada.titulo)) continue;

          const licenca = [r.license?.toUpperCase(), r.license_version].filter(Boolean).join(" ") || "Creative Commons";
          const autor = r.creator?.trim() || "Autor não informado";
          itens.push({
            id: `openverse:${r.id}`,
            tipo: r.url.toLowerCase().endsWith(".gif") ? "gif" : "imagem",
            url: r.url,
            urlMiniatura: r.thumbnail ?? r.url,
            textoAlternativo: r.title?.trim() || `Imagem relacionada a ${entrada.artista}`,
            largura: r.width ?? null,
            altura: r.height ?? null,
            correspondeEpoca: q !== entrada.artista,
            fonte: "openverse",
            licenca: {
              licenca,
              urlLicenca: r.license_url ?? null,
              autor,
              urlAutor: r.creator_url ?? null,
              textoAtribuicao: `Mídia por ${autor} (${licenca}) via Openverse`,
              fonte: "openverse",
              urlFonte: r.foreign_landing_url ?? null,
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
