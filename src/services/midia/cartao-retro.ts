import {
  construirContextoSemantico,
  type ContextoSemanticoMusica,
} from "@/lib/contexto-semantico";
import type {
  DadosCartaoRetro,
  Decada,
  ItemMidia,
  PaletaCartaoRetro,
} from "@/types/musica";

interface TemaDecada {
  rotulo: string;
  subtitulo: string;
  paleta: PaletaCartaoRetro;
}

const TEMAS_DECADA: Record<Decada, TemaDecada> = {
  "1960s": { rotulo: "ANOS 60", subtitulo: "VINIL ORIGINAL • ERA DE OURO", paleta: { fundo: "#153322", superficie: "#F5F2DC", destaque: "#D4A72C", texto: "#16261B", textoSelo: "#16261B" } },
  "1970s": { rotulo: "ANOS 70", subtitulo: "FITA K7 & CLÁSSICO DE PALCO", paleta: { fundo: "#153322", superficie: "#FEF3C7", destaque: "#D97706", texto: "#16261B", textoSelo: "#FFFFFF" } },
  "1980s": { rotulo: "ANOS 80", subtitulo: "SYNTH CLÁSSICO & FITA K7", paleta: { fundo: "#1E1B4B", superficie: "#F5F2DC", destaque: "#DB2777", texto: "#16261B", textoSelo: "#FFFFFF" } },
  "1990s": { rotulo: "ANOS 90", subtitulo: "DISCMAN & NOSTALGIA PURA", paleta: { fundo: "#153322", superficie: "#F5F2DC", destaque: "#2F855A", texto: "#16261B", textoSelo: "#FFFFFF" } },
  "2000s": { rotulo: "ANOS 2000", subtitulo: "ERA MP3 & NOSTALGIA DIGITAL", paleta: { fundo: "#153322", superficie: "#F5F2DC", destaque: "#1E3A8A", texto: "#16261B", textoSelo: "#FFFFFF" } },
  "2010s": { rotulo: "ANOS 2010", subtitulo: "CLÁSSICOS RECENTES & HITS", paleta: { fundo: "#153322", superficie: "#FFFFFF", destaque: "#6D28D9", texto: "#16261B", textoSelo: "#FFFFFF" } },
  "2020s": { rotulo: "ANOS 2020", subtitulo: "NOVA ONDA • ERA DIGITAL", paleta: { fundo: "#153322", superficie: "#F5F2DC", destaque: "#C53030", texto: "#16261B", textoSelo: "#FFFFFF" } },
  classic: { rotulo: "CLÁSSICO", subtitulo: "FAIXA LENDÁRIA ATEMPORAL", paleta: { fundo: "#153322", superficie: "#F5F2DC", destaque: "#D4A72C", texto: "#16261B", textoSelo: "#16261B" } },
};

export const LEGENDAS_POR_DECADA: Record<Decada, string[]> = {
  "1960s": [
    "Quando o vinil começa a girar e a nostalgia clássica toma conta da sala.",
    "Direto da vitrola antiga para o topo das melhores lembranças musicais.",
    "Gerações depois, essa canção continua invicta em qualquer encontro.",
  ],
  "1970s": [
    "Rebobinando a fita K7 com uma caneta para ouvir esse clássico de novo.",
    "Luzes de palco acesas e 100% de emoção operística na sala.",
    "O tipo de clássico que transforma qualquer dia comum em grande espetáculo.",
  ],
  "1980s": [
    "Nível máximo de walkman e sintetizadores: respeita esse clássico.",
    "Alguém aumentou o teclado e desbloqueou 999 pontos de nostalgia.",
    "Fone de espuma no volume ideal e trilha sonora digna de filme retrô.",
  ],
  "1990s": [
    "Clássico certificado de karaokê — impossível cantar baixo esse refrão.",
    "Deu play no Discman e cantou do começo ao fim com a alma.",
    "Saudades de gravar essa faixa direto do rádio sem o locutor falar por cima.",
  ],
  "2000s": [
    "Nostalgia pura de ouvir no MP3 player e colocar o verso no status.",
    "Visualizador clássico rodando e aquela faixa inesquecível no repeat.",
    "Um retrato fiel da trilha sonora dos anos 2000.",
  ],
  "2010s": [
    "Quando essa começa a tocar, o ritmo toma conta do ambiente inteiro.",
    "Energia marcante da década de 2010 direto para a sua playlist.",
    "Era para ouvir só uma prévia, mas já garantiu lugar no repeat.",
  ],
  "2020s": [
    "Estava na ponta da língua e agora reencontramos a faixa completa.",
    "Trilha sonora oficial desbloqueada para o próximo replay.",
    "Acerto garantido: essa música já entrou no clima da clareira.",
  ],
  classic: [
    "Patrimônio musical atemporal: funciona em qualquer época e ocasião.",
    "Daquelas faixas raras que nunca perdem o encanto com o tempo.",
    "Tocando no repeat até a última nota ecoar pela floresta.",
  ],
};

export function escolherLegendaDecada(decada: Decada, indice?: number): string {
  const lista = LEGENDAS_POR_DECADA[decada] ?? LEGENDAS_POR_DECADA.classic;
  if (typeof indice === "number" && Number.isFinite(indice)) {
    return lista[Math.abs(Math.trunc(indice)) % lista.length] ?? lista[0];
  }
  return lista[Math.floor(Math.random() * lista.length)] ?? lista[0];
}

function sortearIndiceVariante(decada: Decada, idsExcluidos?: string[]): number {
  const lista = LEGENDAS_POR_DECADA[decada] ?? LEGENDAS_POR_DECADA.classic;
  const excluidos = new Set(idsExcluidos ?? []);
  const disponiveis = lista
    .map((_, i) => i)
    .filter((i) => !excluidos.has(`cartao-retro:${decada}:${i}`));
  const pool = disponiveis.length > 0 ? disponiveis : lista.map((_, i) => i);
  return pool[Math.floor(Math.random() * pool.length)] ?? 0;
}

// Sanitiza caracteres XML para impedir injeção no SVG gerado localmente
function escaparXml(valor: string): string {
  return valor
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

function limitarTexto(valor: string, max: number): string {
  const limpo = valor.trim();
  return limpo.length <= max ? limpo : `${limpo.slice(0, max - 1)}…`;
}

function quebrarEmDuasLinhas(texto: string, maxPorLinha = 46): [string, string] {
  const palavras = texto.trim().split(/\s+/);
  let l1 = "";
  let l2 = "";
  for (const p of palavras) {
    if (!l2 && (l1 ? `${l1} ${p}` : p).length <= maxPorLinha) {
      l1 = l1 ? `${l1} ${p}` : p;
    } else {
      l2 = l2 ? `${l2} ${p}` : p;
    }
  }
  return [limitarTexto(l1, maxPorLinha), limitarTexto(l2, maxPorLinha)];
}

export function gerarCartaoDecadaRetro(params: {
  titulo: string;
  artista: string;
  anoLancamento: number | null;
  decada: Decada;
  legenda?: string;
  semantico?: ContextoSemanticoMusica;
}): DadosCartaoRetro {
  const tema = TEMAS_DECADA[params.decada] ?? TEMAS_DECADA.classic;
  const { paleta } = tema;
  const rotuloSelo = params.anoLancamento
    ? `${tema.rotulo} • ${params.anoLancamento}`
    : `${tema.rotulo} • EDIÇÃO ESPECIAL`;

  const semantico =
    params.semantico ??
    construirContextoSemantico({
      titulo: params.titulo,
      artista: params.artista,
      decada: params.decada,
    });

  const legenda = params.legenda?.trim() || semantico.legendaTematica || escolherLegendaDecada(params.decada, 0);
  const [l1, l2] = quebrarEmDuasLinhas(legenda, 46);
  const subtitulo = semantico.versoDestaque
    ? limitarTexto(`"${semantico.versoDestaque}"`, 48)
    : `${semantico.rotuloClima} • ${tema.subtitulo}`;

  const svg = [
    `<svg xmlns="http://www.w3.org/2000/svg" width="640" height="400" viewBox="0 0 640 400">`,
    `<rect width="640" height="400" rx="12" fill="${paleta.fundo}" stroke="#16261B" stroke-width="6"/>`,
    `<rect x="24" y="24" width="592" height="352" rx="8" fill="${paleta.superficie}" stroke="${paleta.destaque}" stroke-width="3"/>`,
    `<rect x="44" y="46" width="290" height="34" rx="4" fill="${paleta.destaque}"/>`,
    `<text x="60" y="69" font-family="monospace" font-size="15" font-weight="bold" fill="${paleta.textoSelo}">${escaparXml(rotuloSelo)}</text>`,
    `<circle cx="540" cy="96" r="34" fill="#16261B" stroke="${paleta.destaque}" stroke-width="3"/>`,
    `<circle cx="540" cy="96" r="10" fill="${paleta.destaque}"/>`,
    `<text x="48" y="152" font-family="sans-serif" font-size="30" font-weight="bold" fill="${paleta.texto}">${escaparXml(limitarTexto(params.titulo, 28))}</text>`,
    `<text x="48" y="188" font-family="monospace" font-size="18" fill="${paleta.texto}" opacity="0.88">${escaparXml(limitarTexto(params.artista, 34))}</text>`,
    `<line x1="48" y1="214" x2="592" y2="214" stroke="${paleta.destaque}" stroke-width="2" stroke-dasharray="8 6"/>`,
    `<text x="48" y="244" font-family="monospace" font-size="14" font-weight="bold" fill="${paleta.destaque}">${escaparXml(subtitulo)}</text>`,
    `<text x="48" y="282" font-family="monospace" font-size="16" font-weight="bold" fill="${paleta.texto}">&quot;${escaparXml(l1)}${l2 ? "" : "&quot;"}</text>`,
    l2 ? `<text x="48" y="308" font-family="monospace" font-size="16" font-weight="bold" fill="${paleta.texto}">${escaparXml(l2)}&quot;</text>` : "",
    `<text x="48" y="352" font-family="monospace" font-size="12" fill="${paleta.texto}" opacity="0.72">CLAREIRA MUSICAL • ${escaparXml(semantico.rotuloClima)}</text>`,
    `</svg>`,
  ].join("");

  return {
    decada: params.decada,
    ano: params.anoLancamento,
    titulo: params.titulo,
    artista: params.artista,
    subtitulo,
    rotuloSelo,
    paleta,
    svgDataUri: `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`,
  };
}

export function construirItemCartaoRetro(params: {
  titulo: string;
  artista: string;
  anoLancamento: number | null;
  decada: Decada;
  idsExcluidos?: string[];
  legenda?: string;
  semantico?: ContextoSemanticoMusica;
}): ItemMidia {
  const indiceVariante = sortearIndiceVariante(params.decada, params.idsExcluidos);
  const semantico =
    params.semantico ??
    construirContextoSemantico({
      titulo: params.titulo,
      artista: params.artista,
      decada: params.decada,
      deslocamentoVariante: indiceVariante,
    });
  const legenda =
    params.legenda?.trim() || semantico.legendaTematica || escolherLegendaDecada(params.decada, indiceVariante);
  const cartaoRetro = gerarCartaoDecadaRetro({ ...params, legenda, semantico });

  return {
    id: `cartao-retro:${params.decada}:${indiceVariante}`,
    tipo: "cartao-retro",
    url: cartaoRetro.svgDataUri,
    urlMiniatura: cartaoRetro.svgDataUri,
    textoAlternativo: `Card temático ${cartaoRetro.rotuloSelo} (${semantico.rotuloClima}) para ${params.titulo} de ${params.artista}: ${legenda}`,
    largura: 640,
    altura: 400,
    correspondeEpoca: true,
    legenda,
    fonte: "cartao-retro",
    licenca: {
      licenca: "Clareira Musical Original",
      urlLicenca: null,
      autor: "Clareira Musical",
      urlAutor: null,
      textoAtribuicao: "Card Temático da Década gerado localmente pela Clareira Musical",
      fonte: "cartao-retro",
      urlFonte: null,
      exigeUrlDireta: false,
    },
    cartaoRetro,
  };
}
