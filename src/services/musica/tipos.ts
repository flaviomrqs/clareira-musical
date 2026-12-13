import type { Decada, FonteMusica, ResultadoMusica } from "@/types/musica";

export interface ConsultaMusica {
  titulo: string;
  artista?: string;
  mbid?: string;
}

export interface MetadadosMusicaParciais {
  titulo: string;
  artista: string;
  album: string | null;
  dataLancamento: string | null;
  anoLancamento: number | null;
  capa: string | null;
  urlOuvir: string | null;
  provedorOuvir: string | null;
  urlPrevia: string | null;
  urlSpotify?: string | null;
  idFaixaSpotify?: string | null;
  mbid: string | null;
  releaseGroupMbid: string | null;
  fonte: FonteMusica;
}

export interface ProvedorMetadadosMusica {
  readonly id: FonteMusica;
  estaDisponivel(): boolean;
  buscarFaixa(consulta: ConsultaMusica): Promise<MetadadosMusicaParciais | null>;
}

export function extrairAnoDeData(dataStr?: string | null): number | null {
  if (!dataStr) return null;
  const match = /^(\d{4})/.exec(dataStr.trim());
  if (!match) return null;
  const ano = Number(match[1]);
  if (ano < 1900 || ano > new Date().getFullYear() + 1) return null;
  return ano;
}

export function calcularDecada(ano?: number | null): Decada {
  if (!ano) return "classic";
  if (ano < 1970) return "1960s";
  if (ano < 1980) return "1970s";
  if (ano < 1990) return "1980s";
  if (ano < 2000) return "1990s";
  if (ano < 2010) return "2000s";
  if (ano < 2020) return "2010s";
  return "2020s";
}

export function normalizarResultadoMusica(parcial: MetadadosMusicaParciais): ResultadoMusica {
  const anoLancamento = parcial.anoLancamento ?? extrairAnoDeData(parcial.dataLancamento);
  return {
    titulo: parcial.titulo,
    artista: parcial.artista,
    album: parcial.album,
    dataLancamento: parcial.dataLancamento,
    anoLancamento,
    decada: calcularDecada(anoLancamento),
    capa: parcial.capa,
    urlOuvir: parcial.urlOuvir,
    provedorOuvir: parcial.provedorOuvir,
    urlPrevia: parcial.urlPrevia,
    urlSpotify: parcial.urlSpotify ?? null,
    idFaixaSpotify: parcial.idFaixaSpotify ?? null,
    mbid: parcial.mbid,
    releaseGroupMbid: parcial.releaseGroupMbid,
    fonte: parcial.fonte,
    fontesUsadas: [parcial.fonte],
  };
}
