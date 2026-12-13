import type { ContextoSemanticoMusica } from "@/lib/contexto-semantico";
import type { Decada, FonteMidia, ItemMidia } from "@/types/musica";

export interface EntradaBuscaMidia {
  artista: string;
  titulo: string;
  anoLancamento: number | null;
  decada: Decada;
  idsExcluidos?: string[];
  trechoLetra?: string | null;
  semantico?: ContextoSemanticoMusica;
}

export interface ProvedorMidia {
  readonly id: Exclude<FonteMidia, "cartao-retro">;
  estaDisponivel(): boolean;
  buscar(entrada: EntradaBuscaMidia): Promise<ItemMidia[]>;
}

export function normalizarTextoMidia(texto: string): string {
  return texto
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export function limparTermoBuscaMidia(valor: string): string {
  return valor
    .replace(/\([^)]*\)/g, " ")
    .replace(/\[[^\]]*\]/g, " ")
    .replace(/[&+/\\|•·,;:!?'"`~@#$%^*=<>(){}[\]]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export function montarConsultasMidia(
  artista: string,
  titulo: string
): { consultaFaixa: string; consultaArtista: string } {
  const artistaLimpo = limparTermoBuscaMidia(artista) || artista.trim();
  const tituloLimpo = limparTermoBuscaMidia(titulo) || titulo.trim();
  const consultaFaixa = [artistaLimpo, tituloLimpo].filter(Boolean).join(" ").trim();
  const qtdTokensArtista = normalizarTextoMidia(artistaLimpo)
    .split(" ")
    .filter((t) => t.length >= 2).length;
  const consultaArtista = qtdTokensArtista <= 1 ? `${artistaLimpo} band` : artistaLimpo;
  return { consultaFaixa, consultaArtista };
}

const TERMOS_CONTEXTO_MUSICAL = [
  "band", "banda", "music", "musica", "musician", "concert", "singer",
  "cantor", "cantora", "vocalist", "guitarist", "drummer", "album",
  "tour", "festival", "song", "vinyl", "vinil", "discography",
];

const RUIDO_NAO_MUSICAL = [
  "hotel", "promenade", "starbucks", "post office", "dominion building",
  "courthouse", "cathedral", "palace", "monarch", "majesty", "elizabeth",
  "victoria", "monument", "rotunda", "band rotunda", "bandstand", "statue",
  "memorial", "castle", "bridge", "church", "cemetery", "pavilion", "fountain",
  "queen mary", "hms", "rms", "warship", "steamship", "stamp", "phosphor",
  "coronation", "royal", "street", "avenue", "football club",
];

const PALAVRAS_COMUNS_ARTISTA = new Set([
  "nao", "sim", "sem", "com", "por", "pra", "para", "dos", "das", "the",
  "and", "for", "you", "are", "not", "vai", "que", "uma", "uns", "seu",
  "sua", "ele", "ela", "isso", "mais", "muito", "mas", "nem",
]);

function contemPalavraInteira(texto: string, palavra: string): boolean {
  const escapada = palavra.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  return new RegExp(`(?:^|\\s)${escapada}(?:$|\\s)`).test(texto);
}

// Garante relação semântica real com o artista ou faixa, bloqueando falsos positivos
export function midiaEhRelevante(
  textoCandidato: string,
  artista: string,
  titulo: string
): boolean {
  const texto = normalizarTextoMidia(textoCandidato);
  if (!texto) return false;

  const normArtista = normalizarTextoMidia(artista);
  const tokensBrutos = normArtista.split(" ").filter((p) => p.length >= 2);
  const tokensSignificativos = tokensBrutos.filter(
    (p) => p.length >= 3 && !PALAVRAS_COMUNS_ARTISTA.has(p)
  );
  const tokensTitulo = normalizarTextoMidia(titulo)
    .split(" ")
    .filter((p) => p.length >= 4 && !PALAVRAS_COMUNS_ARTISTA.has(p));

  const temRuido = RUIDO_NAO_MUSICAL.some((r) => contemPalavraInteira(texto, r));
  const acertosTitulo = tokensTitulo.filter((p) => contemPalavraInteira(texto, p)).length;
  const temPistaMusical = TERMOS_CONTEXTO_MUSICAL.some((p) => contemPalavraInteira(texto, p));

  const artistaTemPalavraComum = tokensBrutos.some((p) => PALAVRAS_COMUNS_ARTISTA.has(p));
  if (tokensBrutos.length >= 2 && (artistaTemPalavraComum || tokensSignificativos.length <= 1)) {
    if (normArtista && contemPalavraInteira(texto, normArtista) && !temRuido) return true;
    return tokensTitulo.length >= 2 && acertosTitulo >= 2 && !temRuido;
  }

  if (tokensSignificativos.length === 1) {
    const unico = tokensSignificativos[0];
    if (!contemPalavraInteira(texto, unico)) {
      return tokensTitulo.length >= 2 && acertosTitulo >= 2 && !temRuido;
    }
    const temPistaTitulo = acertosTitulo >= 1;
    if (temRuido && !temPistaTitulo) return false;
    return temPistaMusical || temPistaTitulo;
  }

  if (tokensSignificativos.length >= 2) {
    const fraseCompleta = normArtista ? contemPalavraInteira(texto, normArtista) : false;
    const acertosArtista = tokensSignificativos.filter((t) => contemPalavraInteira(texto, t)).length;
    const minimo = tokensSignificativos.length === 2 ? 2 : Math.ceil(tokensSignificativos.length * 0.75);
    if ((fraseCompleta || acertosArtista >= minimo) && (!temRuido || temPistaMusical)) return true;
  }

  return tokensTitulo.length >= 2 && acertosTitulo >= 2 && !temRuido;
}
