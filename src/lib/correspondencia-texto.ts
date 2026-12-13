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
