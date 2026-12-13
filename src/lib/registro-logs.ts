type NivelLog = "info" | "warn" | "error";

// Mascara automaticamente qualquer chave ou token antes de escrever nos logs
const PADRAO_CHAVE_SENSIVEL =
  /(token|key|secret|password|senha|authorization|cookie|buffer)/i;

function sanitizarValor(valor: unknown, profundidade = 0): unknown {
  if (profundidade > 4) return "[Truncado]";
  if (valor === null || valor === undefined) return valor;
  if (typeof valor === "string") {
    return valor.length > 500 ? `${valor.slice(0, 500)}...[truncado]` : valor;
  }
  if (typeof valor === "number" || typeof valor === "boolean") return valor;
  if (valor instanceof Error) {
    return { nome: valor.name, mensagem: valor.message };
  }
  if (Array.isArray(valor)) {
    return valor.slice(0, 20).map((item) => sanitizarValor(item, profundidade + 1));
  }
  if (typeof valor === "object") {
    const saida: Record<string, unknown> = {};
    for (const [chave, val] of Object.entries(valor as Record<string, unknown>)) {
      saida[chave] = PADRAO_CHAVE_SENSIVEL.test(chave)
        ? "[OCULTADO]"
        : sanitizarValor(val, profundidade + 1);
    }
    return saida;
  }
  return String(valor);
}

function registrarLinha(
  nivel: NivelLog,
  evento: string,
  meta: Record<string, unknown> = {}
): void {
  const linha = JSON.stringify({
    timestamp: new Date().toISOString(),
    nivel,
    evento,
    ...(sanitizarValor(meta) as Record<string, unknown>),
  });

  if (nivel === "error") console.error(linha);
  else if (nivel === "warn") console.warn(linha);
  else console.info(linha);
}

export const registrador = {
  info: (evento: string, meta?: Record<string, unknown>) =>
    registrarLinha("info", evento, meta),
  aviso: (evento: string, meta?: Record<string, unknown>) =>
    registrarLinha("warn", evento, meta),
  erro: (evento: string, meta?: Record<string, unknown>) =>
    registrarLinha("error", evento, meta),
};
