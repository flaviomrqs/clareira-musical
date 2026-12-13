import { obterAmbiente } from "./ambiente";

export type IdProvedorMidia = "openverse" | "wikimedia" | "klipy" | "giphy";

const PROVEDORES_MIDIA_VALIDOS = new Set<IdProvedorMidia>([
  "openverse",
  "wikimedia",
  "klipy",
  "giphy",
]);

function lerOrdem<T extends string>(bruto: string, validos: Set<T>): T[] {
  const vistos = new Set<T>();
  const resultado: T[] = [];
  for (const parte of bruto.split(",")) {
    const id = parte.trim().toLowerCase() as T;
    if (validos.has(id) && !vistos.has(id)) {
      vistos.add(id);
      resultado.push(id);
    }
  }
  return resultado;
}

export function obterOrdemProvedoresMidia(): IdProvedorMidia[] {
  const ordem = lerOrdem(
    obterAmbiente().MEDIA_PROVIDERS_ORDER,
    PROVEDORES_MIDIA_VALIDOS
  );
  return ordem.length > 0 ? ordem : ["klipy", "giphy", "openverse", "wikimedia"];
}

// Resumo público de capacidade dos provedores sem expor nenhuma chave
export function obterResumoSaudeProvedores() {
  const env = obterAmbiente();
  return {
    letras: {
      lrclib: { ativo: true, classificacao: "codigo-aberto/publico" },
      genius: {
        ativo: Boolean(env.GENIUS_ACCESS_TOKEN),
        classificacao: "chave-gratuita",
      },
    },
    musica: {
      musicbrainz: { ativo: true, classificacao: "codigo-aberto/publico" },
      coverArtArchive: { ativo: true, classificacao: "codigo-aberto/publico" },
      itunes: {
        ativo: env.ENABLE_ITUNES_FALLBACK,
        classificacao: "api-gratuita",
      },
      deezer: {
        ativo: env.ENABLE_DEEZER_FALLBACK,
        classificacao: "api-gratuita-opcional",
      },
      spotify: {
        configurado: Boolean(env.SPOTIFY_CLIENT_ID && env.SPOTIFY_CLIENT_SECRET),
        classificacao: "oauth-opcional",
      },
    },
    midia: {
      ordem: obterOrdemProvedoresMidia(),
      openverse: { ativo: true, classificacao: "codigo-aberto/publico" },
      wikimedia: { ativo: true, classificacao: "codigo-aberto/publico" },
      klipy: {
        configurado: Boolean(env.KLIPY_API_KEY),
        classificacao: "chave-gratuita",
      },
      giphy: {
        configurado: Boolean(env.GIPHY_API_KEY),
        classificacao: "chave-gratuita",
      },
      cartaoRetro: { ativo: true, classificacao: "interno-garantido" },
    },
  };
}
