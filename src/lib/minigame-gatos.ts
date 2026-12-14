/**
 * Regras e esconderijos do minigame secreto dos 7 gatos da floresta.
 * A cada recarregamento, 7 posições distintas são sorteadas de um pool amplo (24 zonas)
 * com deslocamento aleatório (jitter) e camuflagem reforçada para evitar previsibilidade.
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
  deslocamentoX?: number;
  deslocamentoY?: number;
}

export const ESCONDERIJOS_GATOS: readonly EspecificacaoGatoSecreto[] = [
  {
    id: "copa-esquerda-alta",
    nome: "Gato da Copa Esquerda",
    artimanha: "espiar-copa",
    dica: "Olhe bem entre as folhas escuras no alto à esquerda, abaixo da barra.",
    classePosicao: "top-[19%] left-[2%] sm:top-[12%] sm:left-[3%]",
    classeAnimacao: "cat-trick-canopy",
    tamanhoPx: 20,
    estiloCamuflagem: "brightness(0.56) contrast(0.95) saturate(0.75) opacity(0.76)",
  },
  {
    id: "copa-esquerda-interna",
    nome: "Gato do Galho Oculto",
    artimanha: "espiar-copa",
    dica: "Um gatinho observa pelos galhos superiores internos à esquerda.",
    classePosicao: "top-[16%] left-[18%] sm:top-[11%] sm:left-[19%]",
    classeAnimacao: "cat-trick-canopy",
    tamanhoPx: 19,
    estiloCamuflagem: "brightness(0.6) saturate(0.7) opacity(0.7)",
  },
  {
    id: "copa-direita-alta",
    nome: "Gato da Copa Direita",
    artimanha: "espiar-copa",
    dica: "Há orelhinhas camufladas na folhagem densa no topo direito.",
    classePosicao: "top-[18%] right-[2%] sm:top-[11%] sm:right-[3.5%]",
    classeAnimacao: "cat-trick-trunk",
    tamanhoPx: 20,
    estiloCamuflagem: "brightness(0.54) contrast(0.95) saturate(0.72) opacity(0.74)",
  },
  {
    id: "copa-direita-interna",
    nome: "Gato da Folha Dourada",
    artimanha: "espiar-copa",
    dica: "Procure nos galhos altos à direita, quase acima da janela central.",
    classePosicao: "top-[15%] right-[19%] sm:top-[10.5%] sm:right-[21%]",
    classeAnimacao: "cat-trick-canopy",
    tamanhoPx: 19,
    estiloCamuflagem: "brightness(0.62) hue-rotate(8deg) opacity(0.68)",
  },
  {
    id: "cogumelos-esquerda",
    nome: "Gato dos Cogumelos",
    artimanha: "camuflagem-cogumelo",
    dica: "Um gatinho se mistura às raízes e cogumelos na base esquerda.",
    classePosicao: "bottom-[9%] left-[3%] sm:bottom-[7.5%] sm:left-[6%]",
    classeAnimacao: "cat-trick-bush",
    tamanhoPx: 20,
    estiloCamuflagem: "brightness(0.65) saturate(0.75) hue-rotate(-10deg) opacity(0.72)",
  },
  {
    id: "pedra-musgosa",
    nome: "Gato da Pedra Musgosa",
    artimanha: "camuflagem-cogumelo",
    dica: "Observe perto da pedra de musgo no gramado inferior esquerdo.",
    classePosicao: "bottom-[15%] left-[9%] sm:bottom-[14%] sm:left-[14%]",
    classeAnimacao: "cat-trick-bush",
    tamanhoPx: 19,
    estiloCamuflagem: "brightness(0.62) saturate(0.68) opacity(0.68)",
  },
  {
    id: "trilha-grama-centro-esq",
    nome: "Gato das Flores da Trilha",
    artimanha: "camuflagem-cogumelo",
    dica: "Quase no pé da floresta, entre a grama e a estrada de terra à esquerda.",
    classePosicao: "bottom-[7%] left-[24%] sm:bottom-[6.5%] sm:left-[28%]",
    classeAnimacao: "cat-trick-bush",
    tamanhoPx: 19,
    estiloCamuflagem: "brightness(0.72) saturate(0.78) opacity(0.66)",
  },
  {
    id: "trilha-grama-centro-dir",
    nome: "Gato da Beira da Trilha",
    artimanha: "camuflagem-cogumelo",
    dica: "Olhe perto das florzinhas na beira direita da trilha de terra.",
    classePosicao: "bottom-[7.5%] right-[22%] sm:bottom-[6.5%] sm:right-[27%]",
    classeAnimacao: "cat-trick-bush",
    tamanhoPx: 19,
    estiloCamuflagem: "brightness(0.7) saturate(0.76) opacity(0.66)",
  },
  {
    id: "raio-sol-alto",
    nome: "Gato do Raio de Sol",
    artimanha: "miragem-sol",
    dica: "Dentro dos feixes de luz no alto à direita há um gato quase invisível!",
    classePosicao: "top-[24%] right-[9%] sm:top-[17%] sm:right-[13%]",
    classeAnimacao: "cat-trick-sunbeam",
    tamanhoPx: 21,
    estiloCamuflagem: "brightness(1.22) saturate(0.65) opacity(0.3)",
  },
  {
    id: "neblina-esquerda",
    nome: "Gato da Neblina",
    artimanha: "miragem-sol",
    dica: "No clarão suave no alto à esquerda, um gato translúcido se esconde.",
    classePosicao: "top-[25%] left-[10%] sm:top-[18%] sm:left-[14%]",
    classeAnimacao: "cat-trick-sunbeam",
    tamanhoPx: 20,
    estiloCamuflagem: "brightness(1.18) saturate(0.65) opacity(0.32)",
  },
  {
    id: "miragem-clareira-topo",
    nome: "Gato da Bruma Central",
    artimanha: "miragem-sol",
    dica: "Bem no meio da claridade acima da janela central há uma miragem felina.",
    classePosicao: "top-[14%] left-[47%] sm:top-[11.5%] sm:left-[48%]",
    classeAnimacao: "cat-trick-sunbeam",
    tamanhoPx: 19,
    estiloCamuflagem: "brightness(1.25) saturate(0.6) opacity(0.28)",
  },
  {
    id: "tronco-direito",
    nome: "Gato do Tronco Direito",
    artimanha: "espiar-tronco",
    dica: "Alguém espia pela casca escura da árvore grande na borda direita.",
    classePosicao: "top-[54%] right-[1.5%] sm:top-[51%] sm:right-[2%]",
    classeAnimacao: "cat-trick-trunk",
    tamanhoPx: 20,
    estiloCamuflagem: "brightness(0.54) sepia(0.28) opacity(0.74)",
  },
  {
    id: "galho-direito",
    nome: "Gato do Galho Direito",
    artimanha: "espiar-tronco",
    dica: "Procure na curva do galho direito, na altura superior da tela.",
    classePosicao: "top-[35%] right-[2%] sm:top-[32%] sm:right-[4%]",
    classeAnimacao: "cat-trick-trunk",
    tamanhoPx: 20,
    estiloCamuflagem: "brightness(0.56) sepia(0.25) opacity(0.72)",
  },
  {
    id: "fenda-tronco-esquerdo",
    nome: "Gato da Fenda do Tronco",
    artimanha: "espiar-tronco",
    dica: "Na sombra do tronco esquerdo, bem na altura do meio da tela.",
    classePosicao: "top-[42%] left-[1.5%] sm:top-[41%] sm:left-[2%]",
    classeAnimacao: "cat-trick-trunk",
    tamanhoPx: 20,
    estiloCamuflagem: "brightness(0.52) sepia(0.3) opacity(0.72)",
  },
  {
    id: "fujao-leste",
    nome: "Gato Fujão Leste",
    artimanha: "gato-fujao",
    dica: "Há um gato arisco na vegetação direita — se ele pular, persiga rápido!",
    classePosicao: "bottom-[13%] right-[4%] sm:bottom-[14%] sm:right-[8%]",
    classeDestinoFuga: "top-[28%] right-[6%] sm:top-[26%] sm:right-[7%]",
    classeAnimacao: "cat-trick-bush",
    tamanhoPx: 21,
    estiloCamuflagem: "brightness(0.72) saturate(0.8) opacity(0.78)",
  },
  {
    id: "fujao-oeste",
    nome: "Gato Fujão Oeste",
    artimanha: "gato-fujao",
    dica: "Um gato assustado fica à esquerda e foge para outro galho ao chegar perto!",
    classePosicao: "bottom-[22%] left-[2.5%] sm:bottom-[24%] sm:left-[5%]",
    classeDestinoFuga: "top-[31%] left-[7%] sm:top-[29%] sm:left-[9%]",
    classeAnimacao: "cat-trick-bush",
    tamanhoPx: 21,
    estiloCamuflagem: "brightness(0.72) saturate(0.78) opacity(0.78)",
  },
  {
    id: "fujao-norte",
    nome: "Gato Fujão da Copa",
    artimanha: "gato-fujao",
    dica: "Um gato ligeiro se esconde no alto e desce correndo para a moita se você chegar perto!",
    classePosicao: "top-[21%] left-[28%] sm:top-[15%] sm:left-[27%]",
    classeDestinoFuga: "bottom-[18%] right-[14%] sm:bottom-[17%] sm:right-[16%]",
    classeAnimacao: "cat-trick-canopy",
    tamanhoPx: 20,
    estiloCamuflagem: "brightness(0.7) saturate(0.78) opacity(0.74)",
  },
  {
    id: "rodape-esquerdo",
    nome: "Gato da Borda Inferior",
    artimanha: "ninja-rodape",
    dica: "Veja bem rente ao canto inferior esquerdo, quase escondido no mato.",
    classePosicao: "bottom-[1%] left-[2%] sm:bottom-[1%] sm:left-[16%]",
    classeAnimacao: "cat-trick-footer",
    tamanhoPx: 19,
    estiloCamuflagem: "brightness(0.62) opacity(0.66)",
  },
  {
    id: "rodape-direito",
    nome: "Gato do Rodapé Direito",
    artimanha: "ninja-rodape",
    dica: "Há orelhinhas subindo bem discretas à direita da faixa de Privacidade.",
    classePosicao: "bottom-[1%] right-[11%] sm:bottom-[1%] sm:right-[17%]",
    classeAnimacao: "cat-trick-footer",
    tamanhoPx: 19,
    estiloCamuflagem: "brightness(0.6) opacity(0.68)",
  },
  {
    id: "rodape-centro",
    nome: "Gato Ninja da Privacidade",
    artimanha: "ninja-rodape",
    dica: "Um gato minúsculo espia bem pertinho do centro do rodapé.",
    classePosicao: "bottom-[4.5%] left-[48%] sm:bottom-[3.5%] sm:left-[51%]",
    classeAnimacao: "cat-trick-footer",
    tamanhoPx: 18,
    estiloCamuflagem: "brightness(0.64) opacity(0.64)",
  },
  {
    id: "samambaia-esquerda",
    nome: "Gato da Samambaia",
    artimanha: "sombra-samambaia",
    dica: "Entre as samambaias escuras na lateral esquerda há um gato camuflado.",
    classePosicao: "top-[57%] left-[2.5%] sm:top-[56%] sm:left-[3%]",
    classeAnimacao: "cat-trick-bush",
    tamanhoPx: 20,
    estiloCamuflagem: "brightness(0.55) saturate(0.68) opacity(0.7)",
  },
  {
    id: "raizes-altas",
    nome: "Gato das Raízes Altas",
    artimanha: "sombra-samambaia",
    dica: "Olhe na sombra das folhas acima do tronco esquerdo.",
    classePosicao: "top-[31%] left-[4%] sm:top-[29%] sm:left-[5.5%]",
    classeAnimacao: "cat-trick-canopy",
    tamanhoPx: 19,
    estiloCamuflagem: "brightness(0.56) saturate(0.72) opacity(0.7)",
  },
  {
    id: "moita-direita-baixa",
    nome: "Gato da Moita Direita",
    artimanha: "sombra-samambaia",
    dica: "Procure na folhagem baixa à direita, camuflado entre as folhas.",
    classePosicao: "bottom-[9%] right-[5%] sm:bottom-[9.5%] sm:right-[15%]",
    classeAnimacao: "cat-trick-bush",
    tamanhoPx: 20,
    estiloCamuflagem: "brightness(0.6) saturate(0.74) opacity(0.72)",
  },
  {
    id: "sombra-direita-meio",
    nome: "Gato da Sombra Lateral",
    artimanha: "sombra-samambaia",
    dica: "Entre a janela central e a árvore da direita, há um gato escondido na sombra.",
    classePosicao: "top-[64%] right-[4%] sm:top-[63%] sm:right-[8%]",
    classeAnimacao: "cat-trick-bush",
    tamanhoPx: 19,
    estiloCamuflagem: "brightness(0.56) saturate(0.7) opacity(0.68)",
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

function aplicarJitter(
  gato: EspecificacaoGatoSecreto,
  aleatorio: () => number
): EspecificacaoGatoSecreto {
  // Pequeno deslocamento aleatório em pixels para que a mesma zona nunca repita o ponto exato
  const deslocamentoX = Math.round((aleatorio() * 2 - 1) * 14);
  const deslocamentoY = Math.round((aleatorio() * 2 - 1) * 12);
  return { ...gato, deslocamentoX, deslocamentoY };
}

export function sortearGatosSecretos(
  quantidade: number = TOTAL_GATOS_SECRETOS,
  aleatorio: () => number = Math.random
): EspecificacaoGatoSecreto[] {
  const totalSeguro = Math.max(1, Math.min(quantidade, ESCONDERIJOS_GATOS.length));
  const embaralhados = embaralhar(ESCONDERIJOS_GATOS, aleatorio);
  const selecionados = embaralhados.slice(0, totalSeguro);

  // Garante pelo menos 2 gatos fujões por partida completa para deixar a caçada mais desafiadora
  if (totalSeguro >= 7) {
    const fujoesPresentes = selecionados.filter((g) => g.artimanha === "gato-fujao").length;
    if (fujoesPresentes < 2) {
      const idsSelecionados = new Set(selecionados.map((g) => g.id));
      const fujoesDisponiveis = embaralhados.filter(
        (g) => g.artimanha === "gato-fujao" && !idsSelecionados.has(g.id)
      );
      let faltam = 2 - fujoesPresentes;
      for (let i = selecionados.length - 1; i >= 0 && faltam > 0 && fujoesDisponiveis.length > 0; i--) {
        if (selecionados[i].artimanha !== "gato-fujao") {
          selecionados[i] = fujoesDisponiveis.shift()!;
          faltam--;
        }
      }
      return embaralhar(selecionados, aleatorio).map((g) => aplicarJitter(g, aleatorio));
    }
  }

  return selecionados.map((g) => aplicarJitter(g, aleatorio));
}

export function obterProximaDicaGato(
  gatos: readonly EspecificacaoGatoSecreto[],
  idsEncontrados: readonly string[]
): string | null {
  const encontrados = new Set(idsEncontrados);
  const proximo = gatos.find((g) => !encontrados.has(g.id));
  return proximo ? proximo.dica : null;
}
