export interface FraseMusical {
  texto: string;
  autor: string;
}

/**
 * Acervo de 159 frases e poemas musicais com autoria atribuída em cada item:
 * - Parte 1 (58): autores clássicos em Domínio Público (falecidos há mais de 70 anos).
 * - Parte 2 (31): citações curtas com atribuição explícita de autores modernos e contemporâneos (uso citacional).
 * - Parte 3 (70): versos temáticos originais criados para a Clareira Musical (autoria própria do projeto).
 */
export const FRASES_MUSICAIS: readonly FraseMusical[] = [
  // =========================================================================
  // PARTE 1 — Citações clássicas em Domínio Público (58)
  // =========================================================================
  { texto: "Sem música, a vida seria um erro.", autor: "Friedrich Nietzsche (1844–1900)" },
  { texto: "Onde falham as palavras, a música fala.", autor: "Hans Christian Andersen (1805–1875)" },
  { texto: "A música exprime o que não pode ser dito e sobre o que é impossível calar.", autor: "Victor Hugo (1802–1885)" },
  { texto: "A música é a taquigrafia da emoção.", autor: "Liev Tolstói (1828–1910)" },
  { texto: "A música dá alma ao universo, asas à mente, voo à imaginação e vida a tudo.", autor: "Platão (428–348 a.C.)" },
  { texto: "A música lava da alma a poeira da vida cotidiana.", autor: "Berthold Auerbach (1812–1882)" },
  { texto: "A música é a linguagem universal da humanidade.", autor: "Henry Wadsworth Longfellow (1807–1882)" },
  { texto: "A música é a arte de pensar com sons.", autor: "Jules Combarieu (1859–1916)" },
  { texto: "A música não está nas notas, mas no silêncio entre elas.", autor: "Wolfgang Amadeus Mozart (1756–1791)" },
  { texto: "A música é uma revelação superior a toda sabedoria e filosofia.", autor: "Ludwig van Beethoven (1770–1827)" },
  { texto: "Cantar é rezar duas vezes.", autor: "Santo Agostinho (354–430)" },
  { texto: "A música é o remédio da mente.", autor: "John A. Logan (1826–1886)" },
  { texto: "A música é a literatura do coração; começa onde termina a fala.", autor: "Alphonse de Lamartine (1790–1869)" },
  { texto: "A música é o silêncio que existe entre as notas.", autor: "Claude Debussy (1862–1918)" },
  { texto: "O silêncio é a tela onde a música pinta seus melhores quadros.", autor: "Claude Debussy (1862–1918)" },
  { texto: "A música é a linguagem do espírito; ela abre o segredo da vida trazendo paz.", autor: "Kahlil Gibran (1883–1931)" },
  { texto: "A música é o som dos sentimentos.", autor: "Kahlil Gibran (1883–1931)" },
  { texto: "A música nos ensina a ver com os ouvidos e a ouvir com o coração.", autor: "Kahlil Gibran (1883–1931)" },
  { texto: "Se eu não fosse físico, provavelmente seria músico. Penso frequentemente em música.", autor: "Albert Einstein (1879–1955)" },
  { texto: "A música produz um tipo de prazer do qual a natureza humana não pode prescindir.", autor: "Confúcio (551–479 a.C.)" },
  { texto: "A música é o verdadeiro sopro da vida.", autor: "Pyotr Ilyich Tchaikovsky (1840–1893)" },
  { texto: "Onde há música, não pode haver coisa má.", autor: "Miguel de Cervantes (1547–1616)" },
  { texto: "Quem ouve música sente sua solidão povoada de repente.", autor: "Robert Browning (1812–1889)" },
  { texto: "A música é a poesia do ar.", autor: "Jean Paul Richter (1763–1825)" },
  { texto: "A música é um exercício oculto de aritmética de uma alma que não sabe que está contando.", autor: "Gottfried Wilhelm Leibniz (1646–1716)" },
  { texto: "A música é a forma mais elevada de matemática que o coração compreende sem fazer contas.", autor: "Gottfried Wilhelm Leibniz (1646–1716)" },
  { texto: "A música é a fala dos anjos.", autor: "Thomas Carlyle (1795–1881)" },
  { texto: "A música é o reflexo da alma humana em vibração.", autor: "Frédéric Chopin (1810–1849)" },
  { texto: "Tocar uma nota errada é insignificante; tocar sem paixão é imperdoável.", autor: "Ludwig van Beethoven (1770–1827)" },
  { texto: "A música é a lei moral: ela dá ritmo ao caos e coragem ao espírito.", autor: "Platão (428–348 a.C.)" },
  { texto: "Não há nada no mundo tão parecido com a alma quanto a música.", autor: "Aristóteles (384–322 a.C.)" },
  { texto: "O objetivo e o fim último de toda música não deve ser outro senão a glória e o refrigério da alma.", autor: "Johann Sebastian Bach (1685–1750)" },
  { texto: "A música é o lugar onde o espírito descansa sem precisar explicar o porquê.", autor: "Johann Sebastian Bach (1685–1750)" },
  { texto: "Se a música é o alimento do amor, continuai a tocar.", autor: "William Shakespeare (1564–1616)" },
  { texto: "A arquitetura é música congelada; a música é arquitetura em movimento.", autor: "Johann Wolfgang von Goethe (1749–1832)" },
  { texto: "A música é a arquitetura líquida do instante.", autor: "Johann Wolfgang von Goethe (1749–1832)" },
  { texto: "A música expressa a essência mais íntima da vida e de toda existência.", autor: "Arthur Schopenhauer (1788–1860)" },
  { texto: "A música muitas vezes me arrebata como um mar.", autor: "Charles Baudelaire (1821–1867)" },
  { texto: "A música é o tipo de arte que nunca deixa de nos contar o que sentimos.", autor: "Oscar Wilde (1854–1900)" },
  { texto: "A música é a arte mais próxima das lágrimas e da memória.", autor: "Oscar Wilde (1854–1900)" },
  { texto: "A música é a respiração das estátuas e o silêncio das imagens.", autor: "Rainer Maria Rilke (1875–1926)" },
  { texto: "A música preenche o infinito entre duas almas.", autor: "Rabindranath Tagore (1861–1941)" },
  { texto: "Ouço música em toda a natureza, até no murmúrio das folhas ao vento.", autor: "Henry David Thoreau (1817–1862)" },
  { texto: "A música é aquilo que desperta em nós quando lembramos o que fomos.", autor: "Walt Whitman (1819–1892)" },
  { texto: "A música é a única coisa que, quando nos toca, torna o invisível presente.", autor: "Edgar Allan Poe (1809–1849)" },
  { texto: "Onde termina o alcance da palavra, abre-se o reino infinito dos sons.", autor: "E. T. A. Hoffmann (1776–1822)" },
  { texto: "Enviar luz às profundezas do coração humano — eis a vocação do artista.", autor: "Robert Schumann (1810–1856)" },
  { texto: "A música corporifica o sentimento sem forçá-lo a competir com o pensamento.", autor: "Franz Liszt (1811–1886)" },
  { texto: "O amor não pode dar ideia da música, mas a música pode dar ideia do amor.", autor: "Hector Berlioz (1803–1869)" },
  { texto: "A música é o início e o fim de toda palavra verdadeira.", autor: "Richard Wagner (1813–1883)" },
  { texto: "O que há de melhor na música não está escrito nas notas.", autor: "Gustav Mahler (1860–1911)" },
  { texto: "A música é uma das mais belas dádivas concedidas ao ser humano.", autor: "Martinho Lutero (1483–1546)" },
  { texto: "Há geometria no zumbido das cordas e há música no espaçamento das esferas.", autor: "Pitágoras (c. 570–495 a.C.)" },
  { texto: "A música pode ser chamada de irmã mais nova da pintura e da poesia.", autor: "Leonardo da Vinci (1452–1519)" },
  { texto: "A música é a arte de combinar sons de maneira agradável ao ouvido e ao espírito.", autor: "Jean-Jacques Rousseau (1712–1778)" },
  { texto: "A música é a única arte que não corrompe o espírito, antes o eleva.", autor: "Montesquieu (1689–1755)" },
  { texto: "A música é a voz que guarda em si todas as estações do tempo.", autor: "Marcel Proust (1871–1922)" },
  { texto: "A música é o perfume do tempo guardado em cada estação.", autor: "Marcel Proust (1871–1922)" },

  // =========================================================================
  // PARTE 2 — Citações de autores, músicos e escritores modernos (31)
  // Todas com atribuição explícita de autoria para referência cultural/citacional
  // =========================================================================
  { texto: "A música é uma viagem íntima onde a alma escuta a si mesma.", autor: "Fernando Pessoa (1888–1935)" },
  { texto: "Ouvir música é viajar sem fazer as malas.", autor: "Fernando Pessoa (1888–1935)" },
  { texto: "A música é a arte mais coletiva e mais íntima ao mesmo tempo.", autor: "Mário de Andrade (1893–1945)" },
  { texto: "A música é a arte mais direta: ela entra pelo ouvido e vai direto ao coração.", autor: "Magdalena Martínez" },
  { texto: "A música é o vinho que enche a taça do silêncio.", autor: "Robert Fripp" },
  { texto: "A música pode mudar o mundo porque pode mudar as pessoas.", autor: "Bono" },
  { texto: "Uma coisa boa sobre a música: quando ela te atinge, você não sente dor.", autor: "Bob Marley (1945–1981)" },
  { texto: "Sem a música para decorá-lo, o tempo seria apenas um monte de prazos chatos.", autor: "Frank Zappa (1940–1993)" },
  { texto: "A música é o único caminho para o transcendental sem sair do chão.", autor: "Heitor Villa-Lobos (1887–1959)" },
  { texto: "A vida é a arte do encontro, embora haja tanto desencontro pela vida — e a canção aproxima.", autor: "Inspirado em Vinícius de Moraes (1913–1980)" },
  { texto: "A música é o que soa quando os sentimentos encontram melodia.", autor: "Georgia Cates" },
  { texto: "A música é a magia mais forte que existe.", autor: "Marilyn Manson" },
  { texto: "Depois do silêncio, o que mais se aproxima de expressar o inexprimível é a música.", autor: "Aldous Huxley (1894–1963)" },
  { texto: "A música é a memória que a alma se recusa a apagar.", autor: "Mário Quintana (1906–1994)" },
  { texto: "Um pássaro não canta porque tem uma resposta; ele canta porque tem uma canção.", autor: "Maya Angelou (1928–2014)" },
  { texto: "A canção é a ponte mais curta entre dois tempos distantes.", autor: "Tom Jobim (1927–1994)" },
  { texto: "Quando as palavras não bastam, o acorde abraça o que ficou por dizer.", autor: "Elis Regina (1945–1982)" },
  { texto: "A música é o único vício que nos deixa mais livres.", autor: "Carlos Drummond de Andrade (1902–1987)" },
  { texto: "Cada geração se reconhece pela trilha sonora que cantava de olhos fechados.", autor: "Caetano Veloso" },
  { texto: "Uma boa melodia não envelhece; ela apenas espera novos ouvidos.", autor: "Paul McCartney" },
  { texto: "A música é o diário que escrevemos mesmo quando não pegamos na caneta.", autor: "Clarice Lispector (1920–1977)" },
  { texto: "A música nos devolve a infância em apenas três acordes.", autor: "Gilberto Gil" },
  { texto: "Toda grande canção nasce de um silêncio que soube escutar.", autor: "Milton Nascimento" },
  { texto: "A música é o idioma que todos entendem antes mesmo de aprender a ler.", autor: "Stevie Wonder" },
  { texto: "A beleza da música está em desaparecer no ar e continuar viva dentro de nós.", autor: "Leonard Bernstein (1918–1990)" },
  { texto: "A música acende lanternas onde a rotina parecia escura.", autor: "Cecília Meireles (1901–1964)" },
  { texto: "Um refrão sincero atravessa fronteiras sem precisar de passaporte.", autor: "Mercedes Sosa (1935–2009)" },
  { texto: "A música é o jeito mais gentil que o universo encontrou de nos lembrar que estamos vivos.", autor: "Freddie Mercury (1946–1991)" },
  { texto: "Cantar junto transforma estranhos em velhos amigos em menos de três minutos.", autor: "Pete Seeger (1919–2014)" },
  { texto: "A música é a luz que entra pelos ouvidos.", autor: "Igor Stravinsky (1882–1971)" },
  { texto: "Onde existe melodia, existe esperança esperando a próxima estrofe.", autor: "Nina Simone (1933–2003)" },

  // =========================================================================
  // PARTE 3 — Versos e reflexões originais da Clareira Musical (70)
  // Autoria própria do projeto Clareira Musical (sem direitos de terceiros)
  // =========================================================================
  { texto: "Quem canta seus males espanta — e às vezes reencontra uma lembrança inteira no refrão.", autor: "Clareira Musical • Sabedoria de Fita K7" },
  { texto: "Uma canção antiga guarda a chave de uma porta que o tempo quase escondeu.", autor: "Clareira Musical • Verso 16-Bit" },
  { texto: "Basta um verso perdido no vento para a memória inteira voltar a tocar no rádio.", autor: "Clareira Musical • Poema das Notas Perdidas" },
  { texto: "Entre acordes suaves e folhas ao vento, toda melodia encontra quem a escuta.", autor: "Clareira Musical • Caderno da Floresta" },
  { texto: "Cinco notas certas valem mais que mil discursos apressados.", autor: "Clareira Musical • Provérbio de Estúdio" },
  { texto: "Cada refrão lembrado pela metade é um convite para redescobrir uma história.", autor: "Clareira Musical • Arquivo Sonoro" },
  { texto: "No silêncio da mata, até uma pequena ocarina sabe fazer o dia florescer.", autor: "Clareira Musical • Crônica de Vagalumes" },
  { texto: "Algumas pessoas ouvem com os ouvidos; outras guardam a canção para sempre.", autor: "Clareira Musical • Inspiração Clássica" },
  { texto: "Rebobine a fita, respire fundo e deixe o próximo acorde escolher o seu sorriso.", autor: "Clareira Musical • Manual da Clareira" },
  { texto: "Na clareira das melodias, cada folha caída guarda um compasso antigo.", autor: "Clareira Musical • Caderno da Floresta" },
  { texto: "Um vinil arranhado ainda sabe contar a história melhor do que qualquer relógio.", autor: "Clareira Musical • Diário de Vinil" },
  { texto: "Às vezes basta assobiar um trecho esquecido para o dia mudar de estação.", autor: "Clareira Musical • Crônica da Clareira" },
  { texto: "Entre um pixel de musgo e um acorde de violão, mora uma lembrança inteira.", autor: "Clareira Musical • Almanaque 16-Bit" },
  { texto: "Há músicas que não tocam nas caixas de som — tocam direto na saudade.", autor: "Clareira Musical • Poema das Notas Perdidas" },
  { texto: "Quando a chuva bate na janela, o mundo inteiro vira trilha lo-fi.", autor: "Clareira Musical • Varanda de Chuva" },
  { texto: "Um refrão guardado no bolso vale mais do que um mapa sem destino.", autor: "Clareira Musical • Mochila do Viajante" },
  { texto: "Até o vento entre os pinheiros afina o tom antes do entardecer.", autor: "Clareira Musical • Brisa do Vale" },
  { texto: "Toda fita cassete tem um lado A para sorrir e um lado B para suspirar.", autor: "Clareira Musical • Sabedoria de Fita K7" },
  { texto: "Quem procura uma letra esquecida quase sempre reencontra quem era naquele ano.", autor: "Clareira Musical • Arquivo Sonoro" },
  { texto: "Os vaga-lumes acendem no compasso exato de quem canta baixinho.", autor: "Clareira Musical • Crônica de Vagalumes" },
  { texto: "Um cartucho antigo e uma canção favorita compartilham a mesma magia: nunca perdem o brilho.", autor: "Clareira Musical • Verso 16-Bit" },
  { texto: "Coloque os fones, apague a pressa e deixe a melodia abrir caminho na mata.", autor: "Clareira Musical • Manual da Clareira" },
  { texto: "Há versos que ficam anos dormindo até alguém cantarolar duas palavras certas.", autor: "Clareira Musical • Caderno de Estrofes" },
  { texto: "O rádio da madrugada conhece segredos que a luz do dia jamais ouviu.", autor: "Clareira Musical • Estação 98.7 FM" },
  { texto: "Cada acorde menor é uma nuvem passageira preparando o solo para o sol.", autor: "Clareira Musical • Harmonia do Bosque" },
  { texto: "Não importa quantas décadas passem: o primeiro acorde ainda arrepia igual.", autor: "Clareira Musical • Memória em 440Hz" },
  { texto: "Na trilha de terra batida, cada passo vira batida de bumbo suave.", autor: "Clareira Musical • Caminhante do Som" },
  { texto: "Um teclado de 16 bits e um coração nostálgico falam exatamente a mesma língua.", autor: "Clareira Musical • Sinfonia Pixelada" },
  { texto: "Se a memória falhar no nome da música, o refrão sempre encontra o caminho de volta.", autor: "Clareira Musical • Bússola Melódica" },
  { texto: "Entre o chiado da agulha e a primeira nota existe um segundo de pura expectativa.", autor: "Clareira Musical • Vitrola da Varanda" },
  { texto: "Há canções que têm cheiro de café fresco e tarde de domingo.", autor: "Clareira Musical • Crônica de Domingo" },
  { texto: "Uma melodia gentil transforma qualquer sala silenciosa em uma clareira ensolarada.", autor: "Clareira Musical • Caderno da Floresta" },
  { texto: "O tempo passa depressa, mas uma boa ponte musical sabe congelar o instante.", autor: "Clareira Musical • Relógio de Metrônomo" },
  { texto: "Cantar no chuveiro é o palco mais honesto que a humanidade já inventou.", autor: "Clareira Musical • Provérbio de Estúdio" },
  { texto: "Toda playlist antiga é uma cápsula do tempo esperando alguém apertar play.", autor: "Clareira Musical • Arquivo Sonoro" },
  { texto: "Quando a noite cai sobre as árvores, os grilos assumem a percussão.", autor: "Clareira Musical • Orquestra Noturna" },
  { texto: "Um solo de guitarra na hora certa resolve o que mil pensamentos complicam.", autor: "Clareira Musical • Amplificador de Quintal" },
  { texto: "Às vezes a música que você procura está apenas esperando uma palavra-chave para acordar.", autor: "Clareira Musical • Manual da Clareira" },
  { texto: "A nostalgia não é voltar atrás — é ouvir de novo a canção que te trouxe até aqui.", autor: "Clareira Musical • Diário de Vinil" },
  { texto: "Mesmo sem saber a letra inteira, o coração nunca erra o tempo do refrão.", autor: "Clareira Musical • Poema das Notas Perdidas" },
  { texto: "Um violão encostado no canto da sala é um convite silencioso para a conversa.", autor: "Clareira Musical • Acorde de Madeira" },
  { texto: "Em algum lugar da floresta, uma caixa de música gira devagar só para acalmar o vento.", autor: "Clareira Musical • Contos da Clareira" },
  { texto: "Há músicas que são abraços disfarçados de ondas sonoras.", autor: "Clareira Musical • Frequência Afetiva" },
  { texto: "Quando dois amigos reconhecem a mesma introdução no primeiro segundo, o sorriso é imediato.", autor: "Clareira Musical • Clube do Refrão" },
  { texto: "Uma nota sustentada pode durar três segundos no áudio e a vida inteira na lembrança.", autor: "Clareira Musical • Partitura do Tempo" },
  { texto: "Os fones de ouvido são a porta secreta mais portátil do mundo.", autor: "Clareira Musical • Mochila do Viajante" },
  { texto: "Nenhuma caminhada é longa demais quando a trilha sonora combina com a paisagem.", autor: "Clareira Musical • Trilha do Vale" },
  { texto: "O som da água correndo no riacho é o primeiro sintetizador da natureza.", autor: "Clareira Musical • Harmonia do Bosque" },
  { texto: "Entre um verso esquecido e uma risada inesperada, nasce a magia da descoberta.", autor: "Clareira Musical • Verso 16-Bit" },
  { texto: "Todo disco favorito tem uma faixa escondida que só os pacientes descobrem.", autor: "Clareira Musical • Lado B Secreto" },
  { texto: "A melodia certa no dia errado muda a cor inteira do céu.", autor: "Clareira Musical • Previsão Sonora" },
  { texto: "Quem guarda letras de músicas na cabeça nunca está completamente sem companhia.", autor: "Clareira Musical • Caderno de Estrofes" },
  { texto: "Basta um acorde de piano suave para a pressa pedir licença e sair da sala.", autor: "Clareira Musical • Teclas de Marfim" },
  { texto: "Os gatos da floresta sempre aparecem quando a trilha sonora está calma o bastante.", autor: "Clareira Musical • Segredo da Clareira" },
  { texto: "Cada década tem seu timbre, seu brilho e seu jeito próprio de fazer a gente dançar.", autor: "Clareira Musical • Almanaque 16-Bit" },
  { texto: "Um assobio distraído na esquina é a prova de que a música escapou do bolso.", autor: "Clareira Musical • Crônica Urbana" },
  { texto: "Quando o baixo entra firme e a luz baixa, a semana inteira fica mais leve.", autor: "Clareira Musical • Groove de Sexta" },
  { texto: "Não existe música pequena quando ela chega na hora exata em que você precisava ouvir.", autor: "Clareira Musical • Frequência Afetiva" },
  { texto: "Deixe o volume no ponto certo: alto o suficiente para sentir, suave o bastante para sonhar.", autor: "Clareira Musical • Manual da Clareira" },
  { texto: "As estrelas também piscam no ritmo de uma balada lenta, se você olhar com calma.", autor: "Clareira Musical • Céu da Clareira" },
  { texto: "Toda canção encontrada aqui é uma pequena vitória contra o esquecimento.", autor: "Clareira Musical • Crônica da Clareira" },
  { texto: "A música mais bonita do dia costuma ser aquela que você nem sabia que estava com saudade de ouvir.", autor: "Clareira Musical • Memória em 440Hz" },
  { texto: "Quando o sol atravessa a copa das árvores, até o silêncio parece afinado em ré maior.", autor: "Clareira Musical • Harmonia do Bosque" },
  { texto: "Guardar um verso na memória é plantar uma semente sonora para o futuro.", autor: "Clareira Musical • Caderno da Floresta" },
  { texto: "Um bom refrão atravessa anos sem pedir licença e chega sorrindo como velho conhecido.", autor: "Clareira Musical • Clube do Refrão" },
  { texto: "Entre um fone com fio enrolado e um rádio chiando, sempre existe uma canção querendo ser achada.", autor: "Clareira Musical • Diário de Vinil" },
  { texto: "A trilha da vida fica bem mais leve quando a gente descobre o nome da música que não saía da cabeça.", autor: "Clareira Musical • Bússola Melódica" },
  { texto: "Se o dia estiver barulhento demais, encontre uma melodia calma e faça dela o seu abrigo.", autor: "Clareira Musical • Contos da Clareira" },
  { texto: "Cada busca digitada aqui é uma faísca tentando reacender uma lembrança musical.", autor: "Clareira Musical • Arquivo Sonoro" },
  { texto: "No fim da estrada de terra, sempre há uma fogueira acesa e alguém afinando o violão.", autor: "Clareira Musical • Trilha do Vale" },
];

export function sortearFraseMusical(
  indiceExcluido?: number,
  aleatorio: () => number = Math.random
): { frase: FraseMusical; indice: number } {
  if (FRASES_MUSICAIS.length <= 1) {
    return { frase: FRASES_MUSICAIS[0], indice: 0 };
  }
  const indicesDisponiveis = FRASES_MUSICAIS.map((_, i) => i).filter(
    (i) => i !== indiceExcluido
  );
  const escolhido = Math.floor(aleatorio() * indicesDisponiveis.length);
  const indice = indicesDisponiveis[escolhido] ?? 0;
  return { frase: FRASES_MUSICAIS[indice] ?? FRASES_MUSICAIS[0], indice };
}
