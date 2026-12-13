import { obterAmbiente } from "./ambiente";

export class ErroHttpExterno extends Error {
  readonly status: number;
  readonly provedor: string;
  readonly ehTimeout: boolean;
  readonly tentarNovamenteEmSeg?: number;

  constructor(opcoes: {
    mensagem: string;
    status: number;
    provedor: string;
    ehTimeout?: boolean;
    tentarNovamenteEmSeg?: number;
  }) {
    super(opcoes.mensagem);
    this.name = "ErroHttpExterno";
    this.status = opcoes.status;
    this.provedor = opcoes.provedor;
    this.ehTimeout = opcoes.ehTimeout ?? false;
    this.tentarNovamenteEmSeg = opcoes.tentarNovamenteEmSeg;
  }
}

export interface OpcoesRequisicaoJson extends RequestInit {
  provedor: string;
  timeoutMs?: number;
  incluirUserAgent?: boolean;
}

function lerRetryAfter(cabecalho: string | null): number | undefined {
  if (!cabecalho) return undefined;
  const segundos = Number(cabecalho);
  if (Number.isFinite(segundos) && segundos >= 0) return Math.ceil(segundos);
  const alvoMs = Date.parse(cabecalho);
  if (!Number.isNaN(alvoMs)) {
    return Math.max(1, Math.ceil((alvoMs - Date.now()) / 1000));
  }
  return undefined;
}

// Cliente HTTP com timeout obrigatório (AbortController) e User-Agent padronizado
export async function buscarJson<T>(
  url: string,
  opcoes: OpcoesRequisicaoJson
): Promise<T> {
  const {
    provedor,
    timeoutMs = 5000,
    incluirUserAgent = true,
    headers,
    ...resto
  } = opcoes;

  const controlador = new AbortController();
  const temporizador = setTimeout(() => controlador.abort(), timeoutMs);

  const cabecalhos = new Headers(headers);
  if (!cabecalhos.has("Accept")) cabecalhos.set("Accept", "application/json");
  if (incluirUserAgent && !cabecalhos.has("User-Agent")) {
    cabecalhos.set("User-Agent", obterAmbiente().APP_USER_AGENT);
  }

  try {
    const resposta = await fetch(url, {
      ...resto,
      headers: cabecalhos,
      signal: controlador.signal,
    });

    if (!resposta.ok) {
      throw new ErroHttpExterno({
        provedor,
        status: resposta.status,
        mensagem: `${provedor} retornou HTTP ${resposta.status}`,
        tentarNovamenteEmSeg: lerRetryAfter(resposta.headers.get("Retry-After")),
      });
    }

    const tipoConteudo = resposta.headers.get("content-type") ?? "";
    if (!tipoConteudo.includes("json")) {
      const texto = await resposta.text();
      try {
        return JSON.parse(texto) as T;
      } catch {
        throw new ErroHttpExterno({
          provedor,
          status: 502,
          mensagem: `${provedor} retornou resposta fora do formato JSON`,
        });
      }
    }

    return (await resposta.json()) as T;
  } catch (erro) {
    if (erro instanceof ErroHttpExterno) throw erro;
    const abortado =
      erro instanceof Error &&
      (erro.name === "AbortError" || erro.message.toLowerCase().includes("abort"));
    throw new ErroHttpExterno({
      provedor,
      status: abortado ? 504 : 502,
      ehTimeout: abortado,
      mensagem: abortado
        ? `${provedor} excedeu o tempo limite de ${timeoutMs}ms`
        : `Falha de rede ao consultar ${provedor}`,
    });
  } finally {
    clearTimeout(temporizador);
  }
}
