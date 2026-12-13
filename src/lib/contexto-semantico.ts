import type { Decada } from "@/types/musica";
import { normalizarTextoFaixa } from "./correspondencia-texto";

/**
 * Classifica o clima emocional da música a partir do título e da letra
 * para gerar legendas contextualizadas e cards temáticos coerentes.
 */

export type ClimaSemantico =
  | "romantico"
  | "sofrencia"
  | "festa"
  | "rock_energia"
  | "nostalgia"
  | "superacao"
  | "drama"
  | "leveza";

export interface ContextoSemanticoMusica {
  clima: ClimaSemantico;
  rotuloClima: string;
  temas: string[];
  palavrasChave: string[];
  versoDestaque: string | null;
  rotuloEpoca: string;
  legendaTematica: string;
}

interface RegraClima {
  clima: ClimaSemantico;
  rotulo: string;
  palavrasChave: string[];
  legendas: string[];
}

const REGRAS_CLIMA: RegraClima[] = [
  {
    clima: "sofrencia",
    rotulo: "SOFRÊNCIA & CORAÇÃO PARTIDO",
    palavrasChave: [
      "sofrer", "chorar", "saudade", "adeus", "terminou", "esquecer",
      "solidao", "traicao", "despedida", "broken", "cry", "tears",
      "lonely", "goodbye", "hurt", "pain", "sorry", "evidencias", "medo", "enganar",
    ],
    legendas: [
      "Modo sofrência ativado: proibido mandar áudio para o passado depois dessa.",
      "Essa bateu tão fundo que até o volume do fone pediu um lenço.",
      "Clássico oficial de cantar olhando pela janela em dia chuvoso.",
      "Conselho da nostalgia em alerta: essa aqui exige refrão no volume máximo.",
    ],
  },
  {
    clima: "romantico",
    rotulo: "ROMANCE & PAIXÃO",
    palavrasChave: [
      "amar", "amor", "paixao", "beijo", "coracao", "pecado", "te amo",
      "quero", "linda", "love", "heart", "kiss", "forever", "baby",
      "darling", "dream", "romance", "abraco",
    ],
    legendas: [
      "Diagnóstico musical: 100% apaixonado e sem vergonha de cantar o refrão.",
      "Daquelas canções que transformam qualquer declaração em cena de cinema.",
      "Se tocar no fone andando na rua, a trilha romântica assume o controle.",
      "Nível de romance desbloqueado: até a clareira suspirou nesse refrão.",
    ],
  },
  {
    clima: "rock_energia",
    rotulo: "DRAMA & GUITARRA NO TALO",
    palavrasChave: [
      "rock", "bohemian", "rhapsody", "rebel", "fire", "thunder", "scream",
      "night", "shadow", "escape", "fantasy", "metal", "guitar", "mama",
      "kill", "devil", "furia",
    ],
    legendas: [
      "Guitarra imaginária equipada: proibido ouvir sem encenar o solo.",
      "Nível de drama épico no máximo: todo mundo vira vocalista de estádio.",
      "Se começou essa introdução, já pode aumentar o grave e assumir o palco.",
    ],
  },
  {
    clima: "festa",
    rotulo: "FESTA & ENERGIA ALTA",
    palavrasChave: [
      "festa", "dancar", "balada", "noite", "beber", "cerveja", "dance",
      "party", "tonight", "disco", "jump", "groove", "celebrate", "fun",
      "beat", "esquema", "pista",
    ],
    legendas: [
      "Alerta de pista animada: impossível ficar parado quando esse ritmo entra.",
      "Modo fim de semana ativado mesmo em plena terça-feira.",
      "Tocando no volume certo, já melhora o astral de todo o ambiente.",
    ],
  },
  {
    clima: "nostalgia",
    rotulo: "NOSTALGIA & MEMÓRIA",
    palavrasChave: [
      "tempo", "ontem", "lembrar", "infancia", "antiga", "remember",
      "yesterday", "memories", "young", "back", "time", "old", "retro", "anos",
    ],
    legendas: [
      "Máquina do tempo ligada: memórias de outra época desbloqueadas em segundos.",
      "Basta dar play nessa para bater aquela saudade de um tempo mais simples.",
      "Clássico atemporal que atravessa gerações intacto.",
    ],
  },
  {
    clima: "superacao",
    rotulo: "SUPERAÇÃO & VITÓRIA",
    palavrasChave: [
      "vencer", "forca", "sonho", "campeao", "brilhar", "topo", "win",
      "champion", "strong", "power", "rise", "shine", "hero", "alive", "free",
    ],
    legendas: [
      "Trilha oficial de desafio vencido e energia restaurada em 100%.",
      "Com essa faixa tocando ao fundo, qualquer caminhada vira entrada triunfal.",
      "Bônus de confiança ativado: essa música carrega qualquer segunda-feira.",
    ],
  },
  {
    clima: "leveza",
    rotulo: "LEVEZA & BRISA BOA",
    palavrasChave: [
      "mar", "sol", "praia", "vento", "paz", "calma", "bossa", "ipanema",
      "sun", "ocean", "breeze", "chill", "easy", "morning", "graca",
    ],
    legendas: [
      "Modo brisa leve ligado: zero pressa, só café e boa música.",
      "Energia de domingo ensolarado direto para o seu navegador.",
      "Essa faixa reduz a correria do dia em pelo menos 40%.",
    ],
  },
  {
    clima: "drama",
    rotulo: "CLÍMAX MUSICAL",
    palavrasChave: [],
    legendas: [
      "Aquele refrão que gruda na mente e só descansa depois de reencontrar a faixa.",
      "Missão cumprida: identificamos a música antes que a melodia fugisse da memória.",
      "Arquivo musical desbloqueado: pronto para tocar no repeat.",
    ],
  },
];

const ROTULOS_EPOCA: Record<Decada, string> = {
  "1960s": "ANOS 60",
  "1970s": "ANOS 70",
  "1980s": "ANOS 80",
  "1990s": "ANOS 90",
  "2000s": "ANOS 2000",
  "2010s": "ANOS 2010",
  "2020s": "ANOS 2020",
  classic: "CLÁSSICO",
};

function extrairVersoDestaque(textoLetra?: string | null): string | null {
  if (!textoLetra) return null;
  const linhas = textoLetra
    .replace(/\[\d{2}:\d{2}(?:\.\d{1,3})?\]/g, " ")
    .split(/\r?\n|\s\/\s/)
    .map((l) => l.replace(/\s+/g, " ").trim())
    .filter((l) => l.length >= 10 && l.length <= 68 && !/^\[.*\]$/.test(l));
  return linhas[0] ?? null;
}

function calcularSemente(entrada: string): number {
  let acc = 0;
  for (let i = 0; i < entrada.length; i++) {
    acc = (acc * 31 + entrada.charCodeAt(i)) >>> 0;
  }
  return acc;
}

export function construirContextoSemantico(params: {
  titulo: string;
  artista: string;
  decada: Decada;
  textoLetra?: string | null;
  deslocamentoVariante?: number;
}): ContextoSemanticoMusica {
  const combinado = normalizarTextoFaixa(`${params.titulo} ${params.textoLetra ?? ""}`);
  const palavras = new Set(combinado.split(" ").filter(Boolean));

  let melhorRegra = REGRAS_CLIMA[REGRAS_CLIMA.length - 1];
  let maioresAcertos = 0;
  const temasEncontrados: string[] = [];

  for (const regra of REGRAS_CLIMA) {
    if (regra.palavrasChave.length === 0) continue;
    let acertos = 0;
    for (const kw of regra.palavrasChave) {
      if (kw.includes(" ") ? combinado.includes(kw) : palavras.has(kw)) {
        acertos++;
        if (temasEncontrados.length < 4 && !temasEncontrados.includes(kw)) {
          temasEncontrados.push(kw);
        }
      }
    }
    if (acertos > maioresAcertos) {
      maioresAcertos = acertos;
      melhorRegra = regra;
    }
  }

  const rotuloEpoca = ROTULOS_EPOCA[params.decada] ?? ROTULOS_EPOCA.classic;
  const semente = calcularSemente(`${params.titulo}|${params.artista}|${params.decada}`);
  const indice =
    (semente + (params.deslocamentoVariante ?? 0)) % melhorRegra.legendas.length;
  const legendaTematica = melhorRegra.legendas[indice] ?? melhorRegra.legendas[0];

  const palavrasExtraiveis = Array.from(palavras)
    .filter((p) => p.length >= 4)
    .slice(0, 5);

  return {
    clima: melhorRegra.clima,
    rotuloClima: melhorRegra.rotulo,
    temas: temasEncontrados.length > 0 ? temasEncontrados : palavrasExtraiveis.slice(0, 3),
    palavrasChave: palavrasExtraiveis,
    versoDestaque: extrairVersoDestaque(params.textoLetra),
    rotuloEpoca,
    legendaTematica,
  };
}
