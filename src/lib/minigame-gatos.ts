/**
 * Regras e esconderijos do minigame secreto dos 7 gatos da floresta.
 * A cada recarregamento, 7 posições distintas são sorteadas do pool abaixo.
 */

export const TOTAL_GATOS_SECRETOS = 7;

export const URL_PLAYLIST_STARDEW =
  "https://www.youtube.com/playlist?list=PLKDOdCjxOjzIFucHobwJpSK4-vAVXST90";

export type ArtimanhaGato =
  | "espiar-copa"
  | "camuflagem-cogumelo"
  | "miragem-sol"
  | "espiar-tronco"
  | "gato-fujao"
  | "ninja-rodape"
  | "sombra-samambaia";

export interface EspecificacaoGatoSecreto {
  id: string;
  nome: string;
  artimanha: ArtimanhaGato;
  dica: string;
  classePosicao: string;
  classeDestinoFuga?: string;
  classeAnimacao: string;
  tamanhoPx: number;
  estiloCamuflagem: string;
}

export const ESCONDERIJOS_GATOS: readonly EspecificacaoGatoSecreto[] = [
  {
    id: "copa-esquerda",
    nome: "Gato da Copa Esquerda",
    artimanha: "espiar-copa",
    dica: "Procure nos galhos altos no canto superior esquerdo, logo abaixo da barra.",
    classePosicao: "top-[23%] left-[3%] sm:top-[14%] sm:left-[4%]",
    classeAnimacao: "cat-trick-canopy",
    tamanhoPx: 25,
    estiloCamuflagem: "brightness(0.72) contrast(0.95) drop-shadow(0 2px 3px rgba(12,28,18,0.85))",
  },
  {
    id: "copa-direita",
    nome: "Gato da Copa Direita",
    artimanha: "espiar-copa",
    dica: "Há orelhinhas escondidas entre as folhas no topo à direita, perto do controle de som.",
    classePosicao: "top-[22%] right-[3%] sm:top-[13%] sm:right-[4%]",
    classeAnimacao: "cat-trick-trunk",
    tamanhoPx: 25,
    estiloCamuflagem: "brightness(0.7) contrast(0.95) drop-shadow(0 2px 3px rgba(12,28,18,0.85))",
  },
  {
    id: "cogumelos-esquerda",
    nome: "Gato dos Cogumelos",
    artimanha: "camuflagem-cogumelo",
    dica: "Um gatinho se esconde perto das raízes e cogumelos no gramado esquerdo.",
    classePosicao: "bottom-[10%] left-[4%] sm:bottom-[8.5%] sm:left-[7%]",
    classeAnimacao: "cat-trick-bush",
    tamanhoPx: 25,
    estiloCamuflagem: "brightness(0.8) saturate(0.85) hue-rotate(-6deg) opacity(0.82)",
  },
  {
    id: "pedra-musgosa",
    nome: "Gato da Pedra Musgosa",
    artimanha: "camuflagem-cogumelo",
    dica: "Observe a pedra coberta de musgo na base esquerda da floresta.",
    classePosicao: "bottom-[14%] left-[7%] sm:bottom-[15%] sm:left-[12%]",
    classeAnimacao: "cat-trick-bush",
    tamanhoPx: 24,
    estiloCamuflagem: "brightness(0.74) saturate(0.8) opacity(0.78)",
  },
  {
    id: "raio-sol-alto",
    nome: "Gato do Raio de Sol",
    artimanha: "miragem-sol",
    dica: "Olhe dentro da claridade no alto à direita — quase transparente na luz!",
    classePosicao: "top-[23%] right-[6%] sm:top-[16%] sm:right-[10%]",
    classeAnimacao: "cat-trick-sunbeam",
    tamanhoPx: 26,
    estiloCamuflagem: "brightness(1.15) opacity(0.38)",
  },
  {
    id: "neblina-esquerda",
    nome: "Gato da Neblina",
    artimanha: "miragem-sol",
    dica: "No alto à esquerda, perto dos feixes dourados, há um gato quase translúcido.",
    classePosicao: "top-[24%] left-[7%] sm:top-[17%] sm:left-[12%]",
    classeAnimacao: "cat-trick-sunbeam",
    tamanhoPx: 25,
    estiloCamuflagem: "brightness(1.12) opacity(0.4)",
  },
  {
    id: "tronco-direito",
    nome: "Gato do Tronco Direito",
    artimanha: "espiar-tronco",
    dica: "Alguém espia pela casca da grande árvore na borda direita da tela.",
    classePosicao: "top-[55%] right-[2%] sm:top-[52%] sm:right-[2.5%]",
    classeAnimacao: "cat-trick-trunk",
    tamanhoPx: 26,
    estiloCamuflagem: "brightness(0.7) sepia(0.2) drop-shadow(-2px 2px 3px rgba(10,22,14,0.8))",
  },
  {
    id: "galho-direito",
    nome: "Gato do Galho Direito",
    artimanha: "espiar-tronco",
    dica: "Procure nos galhos altos da árvore à direita, espiando para a clareira.",
    classePosicao: "top-[36%] right-[2.5%] sm:top-[33%] sm:right-[3%]",
    classeAnimacao: "cat-trick-trunk",
    tamanhoPx: 25,
    estiloCamuflagem: "brightness(0.68) sepia(0.18) drop-shadow(-2px 2px 3px rgba(10,22,14,0.85))",
  },
  {
    id: "fujao-leste",
    nome: "Gato Fujão Leste",
    artimanha: "gato-fujao",
    dica: "Há um gato arisco na moita inferior direita — se assustar, clique rápido!",
    classePosicao: "bottom-[12%] right-[5%] sm:bottom-[13%] sm:right-[9%]",
    classeDestinoFuga: "bottom-[24%] right-[3%] sm:bottom-[26%] sm:right-[4%]",
    classeAnimacao: "cat-trick-bush",
    tamanhoPx: 26,
    estiloCamuflagem: "brightness(0.82) saturate(0.92)",
  },
  {
    id: "fujao-oeste",
    nome: "Gato Fujão Oeste",
    artimanha: "gato-fujao",
    dica: "Um gato assustado está na vegetação inferior esquerda e pula de moita ao chegar perto!",
    classePosicao: "bottom-[19%] left-[3%] sm:bottom-[22%] sm:left-[4.5%]",
    classeDestinoFuga: "bottom-[31%] left-[3.5%] sm:bottom-[34%] sm:left-[8%]",
    classeAnimacao: "cat-trick-bush",
    tamanhoPx: 26,
    estiloCamuflagem: "brightness(0.82) saturate(0.9)",
  },
  {
    id: "rodape-esquerdo",
    nome: "Gato da Borda Inferior",
    artimanha: "ninja-rodape",
    dica: "Veja bem pertinho do canto inferior esquerdo, espiando no matinho.",
    classePosicao: "bottom-[1.5%] left-[3.5%] sm:bottom-[1.5%] sm:left-[20%]",
    classeAnimacao: "cat-trick-footer",
    tamanhoPx: 24,
    estiloCamuflagem: "brightness(0.78) opacity(0.76)",
  },
  {
    id: "rodape-direito",
    nome: "Gato do Rodapé Direito",
    artimanha: "ninja-rodape",
    dica: "Há orelhinhas subindo discretamente perto do lado direito da faixa de Privacidade.",
    classePosicao: "bottom-[1.5%] right-[12%] sm:bottom-[1.5%] sm:right-[20%]",
    classeAnimacao: "cat-trick-footer",
    tamanhoPx: 24,
    estiloCamuflagem: "brightness(0.76) opacity(0.78)",
  },
  {
    id: "samambaia-esquerda",
    nome: "Gato da Samambaia",
    artimanha: "sombra-samambaia",
    dica: "Entre as samambaias na lateral esquerda da janela central há um gato camuflado.",
    classePosicao: "top-[48%] left-[3%] sm:top-[47%] sm:left-[2.5%]",
    classeAnimacao: "cat-trick-bush",
    tamanhoPx: 25,
    estiloCamuflagem: "brightness(0.68) saturate(0.75) drop-shadow(2px 2px 3px rgba(10,22,14,0.85))",
  },
  {
    id: "raizes-altas",
    nome: "Gato das Raízes Altas",
    artimanha: "sombra-samambaia",
    dica: "Olhe na sombra superior do tronco esquerdo da clareira.",
    classePosicao: "top-[34%] left-[3%] sm:top-[32%] sm:left-[3.5%]",
    classeAnimacao: "cat-trick-canopy",
    tamanhoPx: 25,
    estiloCamuflagem: "brightness(0.68) saturate(0.8) drop-shadow(2px 2px 3px rgba(10,22,14,0.85))",
  },
  {
    id: "moita-direita-baixa",
    nome: "Gato da Moita Direita",
    artimanha: "sombra-samambaia",
    dica: "Procure na folhagem baixa à direita, perto das flores da trilha.",
    classePosicao: "bottom-[8.5%] right-[4%] sm:bottom-[9%] sm:right-[13%]",
    classeAnimacao: "cat-trick-bush",
    tamanhoPx: 25,
    estiloCamuflagem: "brightness(0.75) saturate(0.85) opacity(0.82)",
  },
];

function embaralhar<T>(itens: readonly T[], aleatorio: () => number): T[] {
  const copia = [...itens];
  for (let i = copia.length - 1; i > 0; i--) {
    const j = Math.floor(aleatorio() * (i + 1));
    [copia[i], copia[j]] = [copia[j], copia[i]];
  }
  return copia;
}

export function sortearGatosSecretos(
  quantidade: number = TOTAL_GATOS_SECRETOS,
  aleatorio: () => number = Math.random
): EspecificacaoGatoSecreto[] {
  const totalSeguro = Math.max(1, Math.min(quantidade, ESCONDERIJOS_GATOS.length));
  const embaralhados = embaralhar(ESCONDERIJOS_GATOS, aleatorio);
  const selecionados = embaralhados.slice(0, totalSeguro);

  if (totalSeguro >= 7 && !selecionados.some((g) => g.artimanha === "gato-fujao")) {
    const fujao = embaralhados.find((g) => g.artimanha === "gato-fujao");
    if (fujao) {
      selecionados[selecionados.length - 1] = fujao;
      return embaralhar(selecionados, aleatorio);
    }
  }
  return selecionados;
}

export function obterProximaDicaGato(
  gatos: readonly EspecificacaoGatoSecreto[],
  idsEncontrados: readonly string[]
): string | null {
  const encontrados = new Set(idsEncontrados);
  const proximo = gatos.find((g) => !encontrados.has(g.id));
  return proximo ? proximo.dica : null;
}
