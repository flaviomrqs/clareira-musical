import { promises as fs } from "node:fs";
import path from "node:path";
import { obterAmbiente } from "./ambiente";
import { normalizarTextoFaixa } from "./correspondencia-texto";

export interface RegistroAprendizado {
  chave: string;
  consultaOriginal: string;
  tokensNucleo: string[];
  titulo: string;
  artista: string;
  album: string | null;
  anoLancamento: number | null;
  capa: string | null;
  confirmacoes: number;
  atualizadoEm: string;
}

const STOPWORDS_APRENDIZADO = new Set([
  "a", "o", "as", "os", "e", "ou", "de", "do", "da", "dos", "das", "em", "no", "na", "nos", "nas",
  "para", "pra", "pro", "por", "um", "uma", "que", "se", "ao",
  "the", "an", "to", "of", "in", "on", "at", "for", "and", "or",
]);

const CHAVE_UPSTASH_APRENDIZADO = "cm:v1:aprendizado:letras";
const TTL_CACHE_LEITURA_MS = 15_000;

let cacheMemoria: RegistroAprendizado[] | null = null;
let ultimaLeituraUpstashMs = 0;
let caminhoCustomizadoTeste: string | null = null;

function obterCaminhoArquivo(): string {
  if (caminhoCustomizadoTeste) return caminhoCustomizadoTeste;
  return path.join(process.cwd(), "data", "aprendizado-letras.json");
}

function upstashConfigurado(): { url: string; token: string } | null {
  if (caminhoCustomizadoTeste) return null;
  const env = obterAmbiente();
  if (env.UPSTASH_REDIS_REST_URL && env.UPSTASH_REDIS_REST_TOKEN) {
    return {
      url: env.UPSTASH_REDIS_REST_URL.replace(/\/+$/, ""),
      token: env.UPSTASH_REDIS_REST_TOKEN,
    };
  }
  return null;
}

async function comandoUpstash<T>(
  cfg: { url: string; token: string },
  args: (string | number)[]
): Promise<T> {
  const controlador = new AbortController();
  const timer = setTimeout(() => controlador.abort(), 2500);
  try {
    const res = await fetch(cfg.url, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${cfg.token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(args),
      signal: controlador.signal,
    });
    if (!res.ok) throw new Error(`Upstash HTTP ${res.status}`);
    const dados = (await res.json()) as { result: T; error?: string };
    if (dados.error) throw new Error(dados.error);
    return dados.result;
  } finally {
    clearTimeout(timer);
  }
}

function normalizarConsultaAprendizado(consulta: string): string {
  return normalizarTextoFaixa(consulta)
    .replace(/\bpara\b/g, "pra")
    .replace(/\bestou\b/g, "to")
    .replace(/\besta\b/g, "ta")
    .replace(/\bvoce\b/g, "ce")
    .replace(/\s+/g, " ")
    .trim();
}

function extrairTokensNucleo(consulta: string): string[] {
  const norm = normalizarConsultaAprendizado(consulta);
  return Array.from(
    new Set(norm.split(" ").filter((t) => t.length >= 3 && !STOPWORDS_APRENDIZADO.has(t)))
  );
}

function filtrarRegistrosValidos(bruto: unknown): RegistroAprendizado[] {
  if (!Array.isArray(bruto)) return [];
  return bruto.filter(
    (item): item is RegistroAprendizado =>
      Boolean(
        item &&
          typeof item.chave === "string" &&
          typeof item.titulo === "string" &&
          typeof item.artista === "string"
      )
  );
}

/**
 * Carrega o banco de correções validadas: prioriza Upstash Redis (global e permanente
 * na nuvem) quando configurado, com fallback transparente para arquivo local em disco.
 */
async function carregarRegistros(): Promise<RegistroAprendizado[]> {
  const upstash = upstashConfigurado();
  if (upstash) {
    if (cacheMemoria && Date.now() - ultimaLeituraUpstashMs < TTL_CACHE_LEITURA_MS) {
      return cacheMemoria;
    }
    try {
      const bruto = await comandoUpstash<string | null>(upstash, ["GET", CHAVE_UPSTASH_APRENDIZADO]);
      cacheMemoria = bruto ? filtrarRegistrosValidos(JSON.parse(bruto)) : [];
      ultimaLeituraUpstashMs = Date.now();
      return cacheMemoria;
    } catch {
      // Se Upstash oscilar, segue para cache local ou disco sem derrubar a busca
    }
  }

  if (cacheMemoria) return cacheMemoria;
  try {
    const bruto = await fs.readFile(obterCaminhoArquivo(), "utf-8");
    cacheMemoria = filtrarRegistrosValidos(JSON.parse(bruto));
    return cacheMemoria;
  } catch {
    // Arquivo ainda não existe ou ambiente somente leitura
  }
  cacheMemoria = [];
  return cacheMemoria;
}

async function salvarRegistros(registros: RegistroAprendizado[]): Promise<void> {
  cacheMemoria = registros.slice(-500);
  const upstash = upstashConfigurado();

  if (upstash) {
    try {
      await comandoUpstash(upstash, ["SET", CHAVE_UPSTASH_APRENDIZADO, JSON.stringify(cacheMemoria)]);
      ultimaLeituraUpstashMs = Date.now();
      return;
    } catch {
      // Em falha temporária do Upstash, tenta espelho local
    }
  }

  try {
    const destino = obterCaminhoArquivo();
    await fs.mkdir(path.dirname(destino), { recursive: true });
    await fs.writeFile(destino, JSON.stringify(cacheMemoria, null, 2), "utf-8");
  } catch {
    // Em ambientes serverless read-only mantém em memória sem quebrar a requisição
  }
}

export async function registrarAprendizadoLetra(entrada: {
  consulta: string;
  titulo: string;
  artista: string;
  album?: string | null;
  anoLancamento?: number | null;
  capa?: string | null;
}): Promise<RegistroAprendizado> {
  const chave = normalizarConsultaAprendizado(entrada.consulta);
  const tokensNucleo = extrairTokensNucleo(entrada.consulta);
  const registros = await carregarRegistros();
  const agora = new Date().toISOString();

  const existenteIdx = registros.findIndex((r) => r.chave === chave);
  let salvo: RegistroAprendizado;

  if (existenteIdx >= 0) {
    const anterior = registros[existenteIdx];
    const mesmaMusica =
      normalizarTextoFaixa(anterior.titulo) === normalizarTextoFaixa(entrada.titulo) &&
      normalizarTextoFaixa(anterior.artista) === normalizarTextoFaixa(entrada.artista);

    salvo = {
      chave,
      consultaOriginal: entrada.consulta.trim(),
      tokensNucleo,
      titulo: entrada.titulo.trim(),
      artista: entrada.artista.trim(),
      album: entrada.album ?? null,
      anoLancamento: entrada.anoLancamento ?? null,
      capa: entrada.capa ?? null,
      confirmacoes: mesmaMusica ? anterior.confirmacoes + 1 : 1,
      atualizadoEm: agora,
    };
    const atualizados = [...registros];
    atualizados[existenteIdx] = salvo;
    await salvarRegistros(atualizados);
  } else {
    salvo = {
      chave,
      consultaOriginal: entrada.consulta.trim(),
      tokensNucleo,
      titulo: entrada.titulo.trim(),
      artista: entrada.artista.trim(),
      album: entrada.album ?? null,
      anoLancamento: entrada.anoLancamento ?? null,
      capa: entrada.capa ?? null,
      confirmacoes: 1,
      atualizadoEm: agora,
    };
    await salvarRegistros([...registros, salvo]);
  }

  return salvo;
}

export async function buscarAprendizadoPorLetra(consulta: string): Promise<RegistroAprendizado | null> {
  const chave = normalizarConsultaAprendizado(consulta);
  if (!chave) return null;

  const registros = await carregarRegistros();
  if (registros.length === 0) return null;

  const exato = registros.find((r) => r.chave === chave);
  if (exato) return exato;

  const tokensConsulta = extrairTokensNucleo(consulta);
  if (tokensConsulta.length < 3) return null;
  const setConsulta = new Set(tokensConsulta);

  let melhor: { reg: RegistroAprendizado; score: number } | null = null;
  for (const reg of registros) {
    if (reg.tokensNucleo.length < 3) continue;
    const intersecao = reg.tokensNucleo.filter((t) => setConsulta.has(t)).length;
    const coberturaConsulta = intersecao / tokensConsulta.length;
    const coberturaRegistro = intersecao / reg.tokensNucleo.length;
    const media = (coberturaConsulta + coberturaRegistro) / 2;

    if (coberturaConsulta >= 0.8 && coberturaRegistro >= 0.75) {
      if (!melhor || media > melhor.score) {
        melhor = { reg, score: media };
      }
    }
  }

  return melhor?.reg ?? null;
}

export function configurarAprendizadoParaTeste(caminhoTemporario: string | null): void {
  caminhoCustomizadoTeste = caminhoTemporario;
  cacheMemoria = null;
  ultimaLeituraUpstashMs = 0;
}
