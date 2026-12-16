import type {
  ItemMidia,
  ResultadoLetra,
  ResultadoMusica,
  SugestaoMusica,
  TentativaProvedor,
} from "./musica";

export type FaseAplicacao =
  | "ocioso"
  | "processando"
  | "sucesso"
  | "nao_encontrado"
  | "erro";

export type VisaoAtiva = "busca" | "historico";

export interface DadosIdentificacao {
  metodo: "letra";
  consultaOriginal?: string;
  musica: ResultadoMusica;
  letra: ResultadoLetra | null;
  midia: ItemMidia | null;
  alternativas?: SugestaoMusica[];
  fontesConsultadas: TentativaProvedor[];
}

export interface RegistroHistorico {
  id: string;
  consulta: string;
  pesquisadoEm: string;
  resultado: DadosIdentificacao;
}

export type TipoErroInterface =
  | "LIMITE_EXCEDIDO"
  | "PROVEDOR_INDISPONIVEL"
  | "ERRO_REDE";

export interface EstadoErroInterface {
  tipo: TipoErroInterface;
  rotuloCodigo: string;
  titulo: string;
  mensagem: string;
  dica: string;
  tentarNovamenteEmSeg?: number;
}
