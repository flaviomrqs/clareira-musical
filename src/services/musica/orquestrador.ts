import { avaliarCorrespondenciaFaixa } from "@/lib/correspondencia-texto";
import { registrador } from "@/lib/registro-logs";
import type { FonteMusica, ResultadoMusica, TentativaProvedor } from "@/types/musica";
import { provedorDeezer } from "./deezer";
import { provedorItunes } from "./itunes";
import { provedorMusicBrainz } from "./musicbrainz";
import { provedorSpotify } from "./spotify";
import {
  calcularDecada,
  extrairAnoDeData,
  type ConsultaMusica,
  type MetadadosMusicaParciais,
} from "./tipos";

export interface SaidaEnriquecimentoMusica {
  musica: ResultadoMusica | null;
  tentativas: TentativaProvedor[];
}

function escolherMenorAno(a: number | null, b: number | null): number | null {
  if (a && b) return Math.min(a, b);
  return a ?? b;
}

/**
 * Combina MusicBrainz (prioridade para ano original + capa), iTunes, Deezer e Spotify,
 * aceitando apenas retornos validados contra o título e artista esperados.
 */
export async function buscarEEnriquecerMusica(
  consulta: ConsultaMusica,
  semente?: Partial<MetadadosMusicaParciais>,
  idRequisicao?: string
): Promise<SaidaEnriquecimentoMusica> {
  const tentativas: TentativaProvedor[] = [];
  const resultados: MetadadosMusicaParciais[] = [];

  const provedores = [provedorMusicBrainz, provedorItunes, provedorDeezer, provedorSpotify];
  for (const provedor of provedores) {
    const inicio = Date.now();
    if (!provedor.estaDisponivel()) {
      tentativas.push({ provedor: provedor.id, status: "ignorado", duracaoMs: 0, motivo: "desativado_env" });
      continue;
    }
    try {
      const dados = await provedor.buscarFaixa(consulta);
      const duracaoMs = Date.now() - inicio;
      if (dados) {
        resultados.push(dados);
        tentativas.push({ provedor: provedor.id, status: "sucesso", duracaoMs });
      } else {
        tentativas.push({ provedor: provedor.id, status: "sem_resultado", duracaoMs });
      }
    } catch (erro) {
      const duracaoMs = Date.now() - inicio;
      const motivo = erro instanceof Error ? erro.message : "erro_desconhecido";
      tentativas.push({ provedor: provedor.id, status: "erro", duracaoMs, motivo });
      registrador.aviso("erro_enriquecimento_musica", { idRequisicao, provedor: provedor.id, motivo });
    }
  }

  const tituloEsperado = semente?.titulo ?? consulta.titulo;
  const artistaEsperado = semente?.artista ?? consulta.artista;
  const compativeis = resultados.filter(
    (r) => avaliarCorrespondenciaFaixa(tituloEsperado, artistaEsperado, r.titulo, r.artista).corresponde
  );

  const mb = compativeis.find((r) => r.fonte === "musicbrainz");
  const itunes = compativeis.find((r) => r.fonte === "itunes");
  const deezer = compativeis.find((r) => r.fonte === "deezer");
  const spotify = compativeis.find((r) => r.fonte === "spotify");

  const principal = mb ?? itunes ?? deezer ?? spotify;
  if (!principal && !semente?.titulo) {
    return { musica: null, tentativas };
  }

  const titulo = semente?.titulo ?? principal?.titulo ?? consulta.titulo;
  const artista = semente?.artista ?? principal?.artista ?? consulta.artista ?? "Artista desconhecido";

  const confirmar = (r?: MetadadosMusicaParciais) =>
    Boolean(r && avaliarCorrespondenciaFaixa(titulo, artista, r.titulo, r.artista).corresponde);

  const mbOk = confirmar(mb) ? mb : undefined;
  const itunesOk = confirmar(itunes) ? itunes : undefined;
  const deezerOk = confirmar(deezer) ? deezer : undefined;
  const spotifyOk = confirmar(spotify) ? spotify : undefined;

  const anoMb = mbOk?.anoLancamento ?? extrairAnoDeData(mbOk?.dataLancamento);
  const anoSemente = semente?.anoLancamento ?? extrairAnoDeData(semente?.dataLancamento);
  const anoItunes = itunesOk?.anoLancamento ?? extrairAnoDeData(itunesOk?.dataLancamento);
  const anoSpotify = spotifyOk?.anoLancamento ?? extrairAnoDeData(spotifyOk?.dataLancamento);

  const anoLancamento = anoMb ?? escolherMenorAno(anoSemente, escolherMenorAno(anoItunes, anoSpotify));
  const dataLancamento =
    mbOk?.dataLancamento ??
    semente?.dataLancamento ??
    itunesOk?.dataLancamento ??
    spotifyOk?.dataLancamento ??
    (anoLancamento ? String(anoLancamento) : null);

  const album = mbOk?.album ?? semente?.album ?? itunesOk?.album ?? deezerOk?.album ?? spotifyOk?.album ?? null;
  const capa = mbOk?.capa ?? itunesOk?.capa ?? deezerOk?.capa ?? spotifyOk?.capa ?? semente?.capa ?? null;

  const urlOuvir =
    spotifyOk?.urlOuvir ?? itunesOk?.urlOuvir ?? deezerOk?.urlOuvir ?? semente?.urlOuvir ?? mbOk?.urlOuvir ?? null;
  const provedorOuvir = spotifyOk?.urlOuvir
    ? spotifyOk.provedorOuvir
    : itunesOk?.urlOuvir
      ? itunesOk.provedorOuvir
      : deezerOk?.urlOuvir
        ? deezerOk.provedorOuvir
        : semente?.urlOuvir
          ? semente.provedorOuvir ?? null
          : mbOk?.urlOuvir
            ? "MusicBrainz"
            : null;

  const urlPrevia = itunesOk?.urlPrevia ?? deezerOk?.urlPrevia ?? spotifyOk?.urlPrevia ?? semente?.urlPrevia ?? null;
  const urlSpotify =
    spotifyOk?.urlSpotify ?? `https://open.spotify.com/search/${encodeURIComponent(`${titulo} ${artista}`)}`;

  const fontesUsadas: FonteMusica[] = [];
  if (semente?.fonte) fontesUsadas.push(semente.fonte);
  for (const r of compativeis) {
    if (!fontesUsadas.includes(r.fonte)) fontesUsadas.push(r.fonte);
  }

  return {
    musica: {
      titulo,
      artista,
      album,
      dataLancamento,
      anoLancamento,
      decada: calcularDecada(anoLancamento),
      capa,
      urlOuvir,
      provedorOuvir,
      urlPrevia,
      urlSpotify,
      idFaixaSpotify: spotifyOk?.idFaixaSpotify ?? null,
      mbid: mbOk?.mbid ?? semente?.mbid ?? null,
      releaseGroupMbid: mbOk?.releaseGroupMbid ?? semente?.releaseGroupMbid ?? null,
      fonte: semente?.fonte ?? principal?.fonte ?? "musicbrainz",
      fontesUsadas,
      correspondenciaVerificada: Boolean(semente?.titulo || mbOk || itunesOk || deezerOk || spotifyOk),
    },
    tentativas,
  };
}
