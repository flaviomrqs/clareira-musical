import crypto from "node:crypto";
import { obterAmbiente } from "./ambiente";
import { registrador } from "./registro-logs";

/**
 * Cache do servidor com fallback automático: usa Upstash Redis quando configurado
 * ou memória local com expiração por TTL. Nunca armazena listas vazias.
 */
export interface ArmazenamentoCache {
  readonly tipo: "memoria" | "upstash";
  obter<T>(chave: string): Promise<T | null>;
  definir<T>(chave: string, valor: T, ttlSeg: number): Promise<void>;
  incrementar(chave: string, ttlSeg: number): Promise<number>;
}

interface EntradaMemoria {
  bruto: string;
  expiraEm: number;
}

class CacheMemoria implements ArmazenamentoCache {
  readonly tipo = "memoria" as const;
  private readonly mapa = new Map<string, EntradaMemoria>();
  private readonly limiteEntradas: number;

  constructor(limiteEntradas = 1500) {
    this.limiteEntradas = limiteEntradas;
  }

  private limparExpirados(): void {
    const agora = Date.now();
    for (const [chave, entrada] of this.mapa.entries()) {
      if (entrada.expiraEm <= agora) this.mapa.delete(chave);
    }
    if (this.mapa.size >= this.limiteEntradas) {
      const primeiraChave = this.mapa.keys().next().value;
      if (primeiraChave) this.mapa.delete(primeiraChave);
    }
  }

  async obter<T>(chave: string): Promise<T | null> {
    const entrada = this.mapa.get(chave);
    if (!entrada) return null;
    if (entrada.expiraEm <= Date.now()) {
      this.mapa.delete(chave);
      return null;
    }
    return JSON.parse(entrada.bruto) as T;
  }

  async definir<T>(chave: string, valor: T, ttlSeg: number): Promise<void> {
    if (ttlSeg <= 0) return;
    this.limparExpirados();
    this.mapa.set(chave, {
      bruto: JSON.stringify(valor),
      expiraEm: Date.now() + ttlSeg * 1000,
    });
  }

  async incrementar(chave: string, ttlSeg: number): Promise<number> {
    const agora = Date.now();
    const existente = this.mapa.get(chave);
    if (!existente || existente.expiraEm <= agora) {
      this.limparExpirados();
      this.mapa.set(chave, { bruto: "1", expiraEm: agora + ttlSeg * 1000 });
      return 1;
    }
    const proximo = Number(existente.bruto) + 1;
    this.mapa.set(chave, { bruto: String(proximo), expiraEm: existente.expiraEm });
    return proximo;
  }

  limpar(): void {
    this.mapa.clear();
  }
}

class CacheUpstashRest implements ArmazenamentoCache {
  readonly tipo = "upstash" as const;
  private readonly url: string;
  private readonly token: string;
  private readonly reserva: CacheMemoria;

  constructor(url: string, token: string, reserva: CacheMemoria) {
    this.url = url.replace(/\/+$/, "");
    this.token = token;
    this.reserva = reserva;
  }

  private async comando<T>(args: (string | number)[]): Promise<T> {
    const controlador = new AbortController();
    const temporizador = setTimeout(() => controlador.abort(), 2500);
    try {
      const res = await fetch(this.url, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${this.token}`,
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
      clearTimeout(temporizador);
    }
  }

  async obter<T>(chave: string): Promise<T | null> {
    try {
      const bruto = await this.comando<string | null>(["GET", chave]);
      return bruto ? (JSON.parse(bruto) as T) : null;
    } catch (erro) {
      registrador.aviso("cache_upstash_get_reserva", { erro });
      return this.reserva.obter<T>(chave);
    }
  }

  async definir<T>(chave: string, valor: T, ttlSeg: number): Promise<void> {
    if (ttlSeg <= 0) return;
    try {
      await this.comando(["SET", chave, JSON.stringify(valor), "EX", ttlSeg]);
    } catch (erro) {
      registrador.aviso("cache_upstash_set_reserva", { erro });
      await this.reserva.definir(chave, valor, ttlSeg);
    }
  }

  async incrementar(chave: string, ttlSeg: number): Promise<number> {
    try {
      const contagem = await this.comando<number>(["INCR", chave]);
      if (contagem === 1) await this.comando(["EXPIRE", chave, ttlSeg]);
      return contagem;
    } catch (erro) {
      registrador.aviso("cache_upstash_incr_reserva", { erro });
      return this.reserva.incrementar(chave, ttlSeg);
    }
  }
}

const reservaMemoria = new CacheMemoria(1500);
let armazenamentoAtivo: ArmazenamentoCache | null = null;

export function obterArmazenamentoCache(): ArmazenamentoCache {
  if (armazenamentoAtivo) return armazenamentoAtivo;
  const env = obterAmbiente();
  if (env.UPSTASH_REDIS_REST_URL && env.UPSTASH_REDIS_REST_TOKEN) {
    armazenamentoAtivo = new CacheUpstashRest(
      env.UPSTASH_REDIS_REST_URL,
      env.UPSTASH_REDIS_REST_TOKEN,
      reservaMemoria
    );
    return armazenamentoAtivo;
  }
  armazenamentoAtivo = reservaMemoria;
  return armazenamentoAtivo;
}

export function limparCacheMemoria(): void {
  reservaMemoria.limpar();
  armazenamentoAtivo = null;
}

export function construirChaveCache(escopo: string, ...partes: string[]): string {
  const bruto = partes.map((p) => p.trim().toLowerCase()).join("|");
  const hash = crypto.createHash("sha256").update(bruto).digest("hex").slice(0, 20);
  return `cm:v2:${escopo}:${hash}`;
}

export interface OpcoesCache<T> {
  deveArmazenar?: (valor: T) => boolean;
}

function deveArmazenarPadrao<T>(valor: T): boolean {
  if (valor === null || valor === undefined) return false;
  if (Array.isArray(valor)) return valor.length > 0;
  return true;
}

export async function comCache<T>(
  chave: string,
  ttlSeg: number,
  carregador: () => Promise<T | null>,
  opcoes?: OpcoesCache<T>
): Promise<{ valor: T | null; cacheAtivo: boolean }> {
  const chaveVersionada = chave.startsWith("cm:v2:") ? chave : `cm:v2:${chave}`;
  const cache = obterArmazenamentoCache();
  if (ttlSeg > 0) {
    const emCache = await cache.obter<T>(chaveVersionada);
    if (emCache !== null) return { valor: emCache, cacheAtivo: true };
  }
  const valor = await carregador();
  const validar = opcoes?.deveArmazenar ?? deveArmazenarPadrao;
  if (valor !== null && ttlSeg > 0 && validar(valor)) {
    await cache.definir(chaveVersionada, valor, ttlSeg);
  }
  return { valor, cacheAtivo: false };
}
