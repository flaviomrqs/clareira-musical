import { z } from "zod";

const booleanoTexto = z
  .string()
  .optional()
  .default("true")
  .transform((v) => v.trim().toLowerCase() !== "false");

// Valida variáveis de ambiente exclusivamente no servidor (chaves nunca vão ao navegador)
const esquemaAmbiente = z.object({
  APP_USER_AGENT: z
    .string()
    .trim()
    .min(5)
    .default("ClareiraMusical/1.0.0 (https://clareiramusical.app)"),

  MEDIA_PROVIDERS_ORDER: z
    .string()
    .trim()
    .default("klipy,giphy,openverse,wikimedia"),

  ENABLE_ITUNES_FALLBACK: booleanoTexto,
  ENABLE_DEEZER_FALLBACK: booleanoTexto,

  SPOTIFY_CLIENT_ID: z.string().trim().optional().default(""),
  SPOTIFY_CLIENT_SECRET: z.string().trim().optional().default(""),
  GENIUS_ACCESS_TOKEN: z.string().trim().optional().default(""),

  OPENVERSE_CLIENT_ID: z.string().trim().optional().default(""),
  OPENVERSE_CLIENT_SECRET: z.string().trim().optional().default(""),

  KLIPY_API_KEY: z.string().trim().optional().default(""),
  KLIPY_CACHE_TTL_SEC: z.coerce.number().int().min(0).max(3600).default(0),

  GIPHY_API_KEY: z.string().trim().optional().default(""),

  UPSTASH_REDIS_REST_URL: z.string().trim().optional().default(""),
  UPSTASH_REDIS_REST_TOKEN: z.string().trim().optional().default(""),
});

export type AmbienteAplicacao = z.infer<typeof esquemaAmbiente>;

let cacheAmbiente: AmbienteAplicacao | null = null;

export function obterAmbiente(forcarAtualizacao = false): AmbienteAplicacao {
  if (cacheAmbiente && !forcarAtualizacao) {
    return cacheAmbiente;
  }
  const validado = esquemaAmbiente.safeParse(process.env);
  cacheAmbiente = validado.success ? validado.data : esquemaAmbiente.parse({});
  return cacheAmbiente;
}

export function limparCacheAmbiente(): void {
  cacheAmbiente = null;
}
