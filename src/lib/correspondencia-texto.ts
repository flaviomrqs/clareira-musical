/**
 * Comparação semântica entre título e artista retornados por APIs externas.
 * Evita contaminação cruzada entre artistas parecidos ou homônimos.
 */

const PALAVRAS_COMUNS_TITULO = new Set([
  "de", "da", "do", "dos", "das", "e", "o", "a", "os", "as", "ou", "em",
  "no", "na", "pra", "para", "com", "the", "and", "of", "in", "to", "on",
  "or", "an",
]);

const CONECTORES_ARTISTA = new Set([
  "feat", "featuring", "ft", "part", "participacao", "com", "and", "with",
  "vs", "x", "e",
]);

const PADRAO_SUFIXO_VERSAO =
  /\s+[-–—]\s+(?:ao vivo|live|remaster(?:ed)?(?:\s+\d{4})?|single(?:\s+version)?|radio\s+edit|acoustic|acustico|album\s+version|studio\s+version|deluxe|remix).*$/i;

export interface PontuacaoCorrespondencia {
  corresponde: boolean;
  pontuacao: number;
  pontuacaoTitulo: number;
  pontuacaoArtista: number;
  motivo?: string;
}

export function normalizarTextoFaixa(texto: string): string {
  return texto
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/\([^)]*\)/g, " ")
    .replace(/\[[^\]]*\]/g, " ")
    .replace(PADRAO_SUFIXO_VERSAO, " ")
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export function normalizarTextoArtista(texto: string): string {
  return texto
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/\([^)]*\)/g, " ")
    .replace(/\[[^\]]*\]/g, " ")
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function tokenizarTitulo(normalizado: string): string[] {
  const todos = normalizado.split(" ").filter((t) => t.length >= 2);
  const filtrados = todos.filter((t) => !PALAVRAS_COMUNS_TITULO.has(t));
  return filtrados.length > 0 ? filtrados : todos;
}

function tokenizarArtista(normalizado: string): string[] {
  const todos = normalizado
    .split(" ")
    .filter((t) => t.length >= 2 && !CONECTORES_ARTISTA.has(t));
  return todos.length > 0 ? todos : normalizado.split(" ").filter(Boolean);
}

function extrairArtistaPrincipal(artistaNormalizado: string): string {
  const corte = artistaNormalizado.split(
    /\s+(?:feat|featuring|ft|part|participacao|vs)\s+/
  )[0];
  return (corte ?? artistaNormalizado).trim();
}

function pontuarTitulo(esperado: string, candidato: string): number {
  if (!esperado || !candidato) return 0;
  if (esperado === candidato) return 100;

  const tokensEsp = tokenizarTitulo(esperado);
  const tokensCand = tokenizarTitulo(candidato);
  if (tokensEsp.length === 0 || tokensCand.length === 0) return 0;

  const conjEsp = new Set(tokensEsp);
  const conjCand = new Set(tokensCand);

  let acertosEsp = 0;
  for (const t of conjEsp) if (conjCand.has(t)) acertosEsp++;
  let acertosCand = 0;
  for (const t of conjCand) if (conjEsp.has(t)) acertosCand++;

  const revocacao = acertosEsp / conjEsp.size;
  const precisao = acertosCand / conjCand.size;
  if (revocacao === 0 || precisao === 0) return 0;

  const f1 = (2 * revocacao * precisao) / (revocacao + precisao);
  return Math.round(f1 * 100);
}

function pontuarArtista(esperado: string, candidato: string): number {
  if (!esperado || !candidato) return 0;
  if (esperado === candidato) return 100;

  const principalEsp = extrairArtistaPrincipal(esperado);
  const principalCand = extrairArtistaPrincipal(candidato);
  if (principalEsp && principalCand && principalEsp === principalCand) return 98;

  const tokensEsp = tokenizarArtista(principalEsp);
  const tokensCandTodos = tokenizarArtista(candidato);
  const tokensCandPrincipal = tokenizarArtista(principalCand);
  if (tokensEsp.length === 0 || tokensCandTodos.length === 0) return 0;

  // Artista de palavra única exige igualdade exata no nome principal (ex.: "Queen" != "Queen Latifah")
  if (tokensEsp.length === 1) {
    return tokensCandPrincipal.length === 1 && tokensCandPrincipal[0] === tokensEsp[0]
      ? 96
      : 0;
  }

  const conjCand = new Set(tokensCandTodos);
  let combinados = 0;
  for (const t of tokensEsp) if (conjCand.has(t)) combinados++;

  const cobertura = combinados / tokensEsp.length;
  if (cobertura < 0.8) return Math.round(cobertura * 60);

  const acertosPrincipal = tokensCandPrincipal.filter((t) =>
    tokensEsp.includes(t)
  ).length;
  const precisaoPrincipal =
    tokensCandPrincipal.length > 0 ? acertosPrincipal / tokensCandPrincipal.length : 0;

  if (precisaoPrincipal < 0.7 && tokensCandPrincipal.length <= tokensEsp.length) {
    return Math.round(precisaoPrincipal * 60);
  }

  return Math.round(((cobertura + Math.min(1, precisaoPrincipal + 0.15)) / 2) * 100);
}

export function avaliarCorrespondenciaFaixa(
  tituloEsperado: string,
  artistaEsperado: string | undefined,
  tituloCandidato: string,
  artistaCandidato?: string
): PontuacaoCorrespondencia {
  const normTituloEsp = normalizarTextoFaixa(tituloEsperado);
  const normTituloCand = normalizarTextoFaixa(tituloCandidato);
  const pontuacaoTitulo = pontuarTitulo(normTituloEsp, normTituloCand);

  if (pontuacaoTitulo < 70) {
    return {
      corresponde: false,
      pontuacao: pontuacaoTitulo,
      pontuacaoTitulo,
      pontuacaoArtista: 0,
      motivo: "titulo_divergente",
    };
  }

  const normArtistaEsp = artistaEsperado ? normalizarTextoArtista(artistaEsperado) : "";
  const normArtistaCand = artistaCandidato ? normalizarTextoArtista(artistaCandidato) : "";

  if (normArtistaEsp) {
    if (!normArtistaCand) {
      return {
        corresponde: false,
        pontuacao: 0,
        pontuacaoTitulo,
        pontuacaoArtista: 0,
        motivo: "artista_ausente",
      };
    }

    const pontuacaoArtista = pontuarArtista(normArtistaEsp, normArtistaCand);
    const corresponde = pontuacaoArtista >= 80;
    return {
      corresponde,
      pontuacao: Math.round(pontuacaoTitulo * 0.45 + pontuacaoArtista * 0.55),
      pontuacaoTitulo,
      pontuacaoArtista,
      motivo: corresponde ? undefined : "artista_divergente",
    };
  }

  return {
    corresponde: true,
    pontuacao: pontuacaoTitulo,
    pontuacaoTitulo,
    pontuacaoArtista: 100,
  };
}

export function faixaCorresponde(
  tituloEsperado: string,
  artistaEsperado: string | undefined,
  tituloCandidato: string,
  artistaCandidato?: string
): boolean {
  return avaliarCorrespondenciaFaixa(
    tituloEsperado,
    artistaEsperado,
    tituloCandidato,
    artistaCandidato
  ).corresponde;
}

const STOPWORDS_LETRA = new Set([
  "a", "o", "as", "os", "e", "ou", "de", "do", "da", "dos", "das", "em", "no", "na", "nos", "nas",
  "para", "pra", "pro", "pros", "pras", "por", "um", "uma", "uns", "umas", "que", "se", "ao", "aos",
  "the", "an", "to", "of", "in", "on", "at", "for", "and", "or", "is", "it",
  "el", "la", "los", "las", "un", "una", "en", "con", "del", "al", "y",
]);

function normalizarColoquialLetra(texto: string): string {
  return normalizarTextoFaixa(texto)
    .replace(/\bpara\b/g, "pra")
    .replace(/\bestou\b/g, "to")
    .replace(/\besta\b/g, "ta")
    .replace(/\bvoce\b/g, "ce")
    .replace(/\bgoing to\b/g, "gonna")
    .replace(/\bwant to\b/g, "wanna")
    .replace(/\bdo not\b/g, "dont")
    .replace(/\bcannot\b/g, "cant")
    .replace(/\s+/g, " ")
    .trim();
}

/**
 * Gera variantes globais de busca para trechos cantados/digitados:
 * 1) consulta original limpa;
 * 2) forma coloquial (ex.: "para" -> "pra", "estou" -> "to", "going to" -> "gonna");
 * 3) núcleo sem preposições/artigos curtos;
 * 4) janelas deslizantes (segunda metade e primeira metade) quando o trecho é longo (>= 7 palavras),
 *    recuperando buscas em que parte do áudio/microfone foi transcrita com ruído.
 */
export function gerarVariantesConsultaLetra(consulta: string): string[] {
  const limpa = consulta.replace(/[.,!?;:"'()[\]{}]+/g, " ").replace(/\s+/g, " ").trim();
  if (!limpa) return [];

  const variantes: string[] = [limpa];
  const vistas = new Set<string>([normalizarTextoFaixa(limpa)]);

  const adicionar = (texto: string) => {
    const t = texto.replace(/\s+/g, " ").trim();
    const chave = normalizarTextoFaixa(t);
    if (t.length >= 4 && chave && !vistas.has(chave)) {
      vistas.add(chave);
      variantes.push(t);
    }
  };

  // Variante coloquial (trata divergências comuns de fala/microfone vs. letra escrita)
  const coloquial = limpa
    .replace(/\bpara\b/gi, "pra")
    .replace(/\bestou\b/gi, "tô")
    .replace(/\bgoing to\b/gi, "gonna")
    .replace(/\bwant to\b/gi, "wanna");
  adicionar(coloquial);

  const formal = limpa.replace(/\bpra\b/gi, "para");
  if (variantes.length < 2) adicionar(formal);

  // Variante núcleo: remove preposições e artigos curtos quando o verso tem 5+ palavras
  const palavras = limpa.split(" ").filter(Boolean);
  if (palavras.length >= 5) {
    const nucleo = palavras.filter((p) => {
      const norm = normalizarTextoFaixa(p);
      return norm.length >= 2 && !STOPWORDS_LETRA.has(norm);
    });
    if (nucleo.length >= 3 && nucleo.length < palavras.length) {
      adicionar(nucleo.slice(0, 8).join(" "));
    }
  }

  // Janelas deslizantes para trechos longos (>= 7 palavras): recupera ruído no início ou fim
  if (palavras.length >= 7) {
    const tamJanela = Math.min(6, Math.max(4, Math.ceil(palavras.length / 2)));
    // Segunda metade (final da frase — muito comum o início ter ruído de microfone)
    adicionar(palavras.slice(-tamJanela).join(" "));
    // Primeira metade (início da frase — caso o ruído esteja no final)
    adicionar(palavras.slice(0, tamJanela).join(" "));
    // Miolo da frase (para frases muito longas >= 10 palavras)
    if (palavras.length >= 10) {
      const inicioMeio = Math.floor((palavras.length - tamJanela) / 2);
      adicionar(palavras.slice(inicioMeio, inicioMeio + tamJanela).join(" "));
    }
  }

  return variantes.slice(0, 5);
}

export interface ResultadoAderenciaLetra {
  corresponde: boolean;
  cobertura: number;
  janelaProxima: boolean;
  pontuacao: number;
  palavrasEncontradas: number;
  totalPalavras: number;
  matchExato: boolean;
  indicePercentual: number;
  detalhe: string;
}

/**
 * Mede globalmente se a letra real de uma música (ex.: LRCLIB) realmente contém
 * o trecho cantado/digitado pelo usuário, considerando proximidade entre as palavras.
 */
export function avaliarAderenciaLetra(
  consulta: string,
  textoLetra: string | null | undefined,
  titulo: string,
  artista: string
): ResultadoAderenciaLetra {
  const normConsulta = normalizarColoquialLetra(consulta);
  const tokensConsulta = normConsulta
    .split(" ")
    .filter((t) => t.length >= 3 && !STOPWORDS_LETRA.has(t));
  const unicosConsulta = Array.from(new Set(tokensConsulta));

  // Se o próprio título + artista já casam com a consulta (ex.: busca por nome da faixa)
  const matchTitulo = avaliarCorrespondenciaFaixa(consulta, undefined, titulo, artista);
  if (matchTitulo.corresponde && matchTitulo.pontuacao >= 85) {
    const pct = Math.min(98, Math.max(85, matchTitulo.pontuacao));
    return {
      corresponde: true,
      cobertura: 1,
      janelaProxima: true,
      pontuacao: 110,
      palavrasEncontradas: unicosConsulta.length,
      totalPalavras: unicosConsulta.length,
      matchExato: true,
      indicePercentual: pct,
      detalhe: "Título e artista confirmados diretamente",
    };
  }

  if (!textoLetra || unicosConsulta.length === 0) {
    return {
      corresponde: false,
      cobertura: 0,
      janelaProxima: false,
      pontuacao: 0,
      palavrasEncontradas: 0,
      totalPalavras: unicosConsulta.length,
      matchExato: false,
      indicePercentual: 0,
      detalhe: "Sem letra disponível para conferência",
    };
  }

  const normLetra = normalizarColoquialLetra(textoLetra);
  if (normLetra.includes(normConsulta) && normConsulta.length >= 8) {
    return {
      corresponde: true,
      cobertura: 1,
      janelaProxima: true,
      pontuacao: 130,
      palavrasEncontradas: unicosConsulta.length,
      totalPalavras: unicosConsulta.length,
      matchExato: true,
      indicePercentual: 100,
      detalhe: `Trecho exato confirmado na letra (${unicosConsulta.length}/${unicosConsulta.length} palavras)`,
    };
  }

  const palavrasLetra = normLetra.split(" ").filter(Boolean);
  const conjuntoLetra = new Set(palavrasLetra);

  // Detecta maior sequência contígua de palavras de conteúdo da consulta dentro da letra real
  // (permite confirmar trechos parcialmente corrompidos pelo microfone quando >= 3 palavras raras batem em sequência)
  const palavrasConteudoLetra = palavrasLetra.filter((t) => t.length >= 3 && !STOPWORDS_LETRA.has(t));
  let maiorSequenciaContigua = 0;
  for (let i = 0; i < tokensConsulta.length; i++) {
    for (let j = 0; j < palavrasConteudoLetra.length; j++) {
      if (tokensConsulta[i] !== palavrasConteudoLetra[j]) continue;
      let k = 0;
      while (
        i + k < tokensConsulta.length &&
        j + k < palavrasConteudoLetra.length &&
        tokensConsulta[i + k] === palavrasConteudoLetra[j + k]
      ) {
        k++;
      }
      if (k > maiorSequenciaContigua) maiorSequenciaContigua = k;
    }
  }

  const encontrados = unicosConsulta.filter((t) => conjuntoLetra.has(t));
  const cobertura = encontrados.length / unicosConsulta.length;
  const temSequenciaForte = maiorSequenciaContigua >= 3;

  if (cobertura < 0.5 && !temSequenciaForte) {
    const pct = Math.round(cobertura * 45);
    return {
      corresponde: false,
      cobertura,
      janelaProxima: false,
      pontuacao: Math.round(cobertura * 40),
      palavrasEncontradas: encontrados.length,
      totalPalavras: unicosConsulta.length,
      matchExato: false,
      indicePercentual: pct,
      detalhe: `${encontrados.length}/${unicosConsulta.length} palavras encontradas na letra`,
    };
  }

  // Verifica se as palavras encontradas aparecem próximas na letra (mesma estrofe/verso)
  const tamanhoJanela = Math.max(16, unicosConsulta.length * 4);
  let melhorJanela = 0;
  const mapaConsulta = new Set(unicosConsulta);

  for (let i = 0; i < palavrasLetra.length; i++) {
    if (!mapaConsulta.has(palavrasLetra[i])) continue;
    const vistos = new Set<string>();
    const limite = Math.min(palavrasLetra.length, i + tamanhoJanela);
    for (let j = i; j < limite; j++) {
      if (mapaConsulta.has(palavrasLetra[j])) {
        vistos.add(palavrasLetra[j]);
      }
    }
    if (vistos.size > melhorJanela) {
      melhorJanela = vistos.size;
      if (melhorJanela === unicosConsulta.length) break;
    }
  }

  const coberturaJanela = melhorJanela / unicosConsulta.length;
  const janelaProxima = coberturaJanela >= 0.65 || temSequenciaForte;
  const corresponde = janelaProxima || cobertura >= 0.85;
  const bonusSequencia = temSequenciaForte ? Math.min(35, maiorSequenciaContigua * 10) : 0;
  const pontuacao = Math.round(cobertura * 55 + coberturaJanela * 65 + bonusSequencia);
  const pctBase = Math.round(cobertura * 50 + coberturaJanela * 50);
  const pctSequencia = temSequenciaForte ? Math.min(92, 62 + maiorSequenciaContigua * 7) : 0;
  const indicePercentual = Math.min(98, Math.max(40, Math.max(pctBase, pctSequencia)));
  const detalhe = temSequenciaForte && cobertura < 0.7
    ? `Trecho contínuo de ${maiorSequenciaContigua} palavras confirmado na letra`
    : janelaProxima
      ? `${melhorJanela}/${unicosConsulta.length} palavras confirmadas na mesma estrofe`
      : `${encontrados.length}/${unicosConsulta.length} palavras encontradas na letra`;

  return {
    corresponde,
    cobertura,
    janelaProxima,
    pontuacao,
    palavrasEncontradas: encontrados.length,
    totalPalavras: unicosConsulta.length,
    matchExato: false,
    indicePercentual,
    detalhe,
  };
}
