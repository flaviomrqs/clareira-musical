/**
 * Contratos centrais de dados musicais, letras, mídias visuais e respostas da API.
 */

export type Decada =
  | "1960s"
  | "1970s"
  | "1980s"
  | "1990s"
  | "2000s"
  | "2010s"
  | "2020s"
  | "classic";

export type FonteMusica =
  | "musicbrainz"
  | "itunes"
  | "deezer"
  | "lrclib"
  | "genius"
  | "spotify";

export type FonteMidia =
  | "openverse"
  | "wikimedia"
  | "klipy"
  | "giphy"
  | "cartao-retro";

export interface SugestaoMusica {
  titulo: string;
  artista: string;
  album: string | null;
  anoLancamento: number | null;
  capa: string | null;
  fonte: FonteMusica;
}

export interface ResultadoMusica {
  titulo: string;
  artista: string;
  album: string | null;
  dataLancamento: string | null;
  anoLancamento: number | null;
  decada: Decada;
  capa: string | null;
  urlOuvir: string | null;
  provedorOuvir: string | null;
  urlPrevia: string | null;
  urlSpotify?: string | null;
  idFaixaSpotify?: string | null;
  mbid: string | null;
  releaseGroupMbid: string | null;
  fonte: FonteMusica;
  fontesUsadas: FonteMusica[];
  correspondenciaVerificada?: boolean;
  indiceMatch?: number;
  detalheMatch?: string | null;
  aprendidoPorUsuario?: boolean;
  climaSemantico?: string | null;
}

export interface ResultadoLetra {
  titulo: string;
  artista: string;
  album: string | null;
  temLetraSincronizada: boolean;
  letraSincronizada: string | null;
  letraSimples: string | null;
  trecho: string | null;
  fonte: "lrclib" | "genius";
  urlAtribuicao: string | null;
  notaLicenca: string;
}

export interface LicencaMidia {
  licenca: string;
  urlLicenca: string | null;
  autor: string | null;
  urlAutor: string | null;
  textoAtribuicao: string;
  fonte: FonteMidia;
  urlFonte: string | null;
  exigeUrlDireta: boolean;
}

export interface PaletaCartaoRetro {
  fundo: string;
  superficie: string;
  destaque: string;
  texto: string;
  textoSelo: string;
}

export interface DadosCartaoRetro {
  decada: Decada;
  ano: number | null;
  titulo: string;
  artista: string;
  subtitulo: string;
  rotuloSelo: string;
  paleta: PaletaCartaoRetro;
  svgDataUri: string;
}

export interface ItemMidia {
  id: string;
  tipo: "gif" | "imagem" | "cartao-retro";
  url: string;
  urlMiniatura: string | null;
  textoAlternativo: string;
  largura: number | null;
  altura: number | null;
  correspondeEpoca: boolean;
  legenda?: string | null;
  fonte: FonteMidia;
  licenca: LicencaMidia;
  cartaoRetro?: DadosCartaoRetro;
}

export interface TentativaProvedor {
  provedor: string;
  status: "sucesso" | "sem_resultado" | "ignorado" | "erro";
  duracaoMs: number;
  motivo?: string;
}

export interface MetadadosRespostaApi {
  idRequisicao: string;
  duracaoMs: number;
  cacheAtivo: boolean;
  fontesConsultadas: TentativaProvedor[];
}

export type CodigoErroApi =
  | "ERRO_VALIDACAO"
  | "LIMITE_EXCEDIDO"
  | "NAO_ENCONTRADO"
  | "PROVEDOR_INDISPONIVEL"
  | "ERRO_INTERNO";

export interface CorpoErroApi {
  sucesso: false;
  erro: {
    codigo: CodigoErroApi;
    mensagem: string;
    tentarNovamenteEmSeg?: number;
  };
  meta: MetadadosRespostaApi;
}
