import type { ResultadoLetra } from "@/types/musica";

export interface EntradaBuscaLetra {
  consulta?: string;
  titulo?: string;
  artista?: string;
  album?: string;
}

export interface CandidatoLetra {
  titulo: string;
  artista: string;
  album: string | null;
  dataLancamento?: string | null;
  capa?: string | null;
  urlOuvir?: string | null;
  letra?: ResultadoLetra;
  fonte: "lrclib" | "genius";
}

export interface ProvedorLetra {
  readonly id: "lrclib" | "genius";
  estaDisponivel(): boolean;
  buscar(entrada: EntradaBuscaLetra): Promise<CandidatoLetra | null>;
}
