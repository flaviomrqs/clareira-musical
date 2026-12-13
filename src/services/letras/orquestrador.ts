import { faixaCorresponde } from "@/lib/correspondencia-texto";
import { registrador } from "@/lib/registro-logs";
import { buscarEEnriquecerMusica } from "@/services/musica/orquestrador";
import type { ResultadoLetra, ResultadoMusica, TentativaProvedor } from "@/types/musica";
import { provedorGenius } from "./genius";
import { provedorLrclib } from "./lrclib";
import type { CandidatoLetra, EntradaBuscaLetra } from "./tipos";

export interface SaidaOrquestradorLetra {
  musica: ResultadoMusica | null;
  letra: ResultadoLetra | null;
  tentativas: TentativaProvedor[];
}

/**
 * Orquestra a identificação por letra: consulta Genius (trecho livre) + LRCLIB (letra/LRC)
 * e enriquece os metadados finais via MusicBrainz, iTunes, Deezer e Spotify.
 */
export async function identificarEBuscarLetra(
  entrada: EntradaBuscaLetra,
  idRequisicao?: string
): Promise<SaidaOrquestradorLetra> {
  const tentativas: TentativaProvedor[] = [];
  let candidato: CandidatoLetra | null = null;
  const temTituloExplicito = Boolean(entrada.titulo?.trim());

  if (!temTituloExplicito && entrada.consulta && provedorGenius.estaDisponivel()) {
    const inicio = Date.now();
    try {
      const hit = await provedorGenius.buscar(entrada);
      tentativas.push({
        provedor: "genius",
        status: hit ? "sucesso" : "sem_resultado",
        duracaoMs: Date.now() - inicio,
      });
      if (hit) candidato = hit;
    } catch (erro) {
      const motivo = erro instanceof Error ? erro.message : "erro_desconhecido";
      tentativas.push({ provedor: "genius", status: "erro", duracaoMs: Date.now() - inicio, motivo });
      registrador.aviso("erro_letras_genius", { idRequisicao, motivo });
    }
  } else if (!temTituloExplicito && !provedorGenius.estaDisponivel()) {
    tentativas.push({ provedor: "genius", status: "ignorado", duracaoMs: 0, motivo: "chave_nao_configurada" });
  }

  const entradaLrc: EntradaBuscaLetra = candidato
    ? { titulo: candidato.titulo, artista: candidato.artista }
    : entrada;
  const inicioLrc = Date.now();
  try {
    const hitLrc = await provedorLrclib.buscar(entradaLrc);
    tentativas.push({
      provedor: "lrclib",
      status: hitLrc ? "sucesso" : "sem_resultado",
      duracaoMs: Date.now() - inicioLrc,
    });
    if (hitLrc) {
      if (!candidato) {
        candidato = hitLrc;
      } else if (faixaCorresponde(candidato.titulo, candidato.artista, hitLrc.titulo, hitLrc.artista)) {
        candidato = {
          ...candidato,
          album: candidato.album ?? hitLrc.album,
          letra: hitLrc.letra ?? candidato.letra,
        };
      }
    }
  } catch (erro) {
    const motivo = erro instanceof Error ? erro.message : "erro_desconhecido";
    tentativas.push({ provedor: "lrclib", status: "erro", duracaoMs: Date.now() - inicioLrc, motivo });
    registrador.aviso("erro_letras_lrclib", { idRequisicao, motivo });
  }

  if (!candidato && temTituloExplicito && provedorGenius.estaDisponivel()) {
    const inicioG = Date.now();
    try {
      const hitG = await provedorGenius.buscar(entrada);
      tentativas.push({
        provedor: "genius",
        status: hitG ? "sucesso" : "sem_resultado",
        duracaoMs: Date.now() - inicioG,
      });
      if (hitG) candidato = hitG;
    } catch (erro) {
      const motivo = erro instanceof Error ? erro.message : "erro_desconhecido";
      tentativas.push({ provedor: "genius", status: "erro", duracaoMs: Date.now() - inicioG, motivo });
    }
  }

  // Impede que um verso longo inexistente (>= 5 palavras) seja tratado como título no catálogo
  const qtdPalavras = (entrada.consulta ?? "").trim().split(/\s+/).filter(Boolean).length;
  if (!candidato && !temTituloExplicito && qtdPalavras >= 5) {
    return { musica: null, letra: null, tentativas };
  }

  const consultaEnriquecimento = candidato
    ? { titulo: candidato.titulo, artista: candidato.artista }
    : { titulo: (entrada.titulo || entrada.consulta || "").trim(), artista: entrada.artista?.trim() };

  if (!consultaEnriquecimento.titulo) {
    return { musica: null, letra: null, tentativas };
  }

  const enriquecido = await buscarEEnriquecerMusica(
    consultaEnriquecimento,
    candidato
      ? {
          titulo: candidato.titulo,
          artista: candidato.artista,
          album: candidato.album,
          dataLancamento: candidato.dataLancamento ?? null,
          capa: candidato.capa ?? null,
          urlOuvir: candidato.urlOuvir ?? null,
          provedorOuvir: candidato.fonte === "genius" ? "Genius" : null,
          fonte: candidato.fonte,
        }
      : undefined,
    idRequisicao
  );

  return {
    musica: enriquecido.musica,
    letra: candidato?.letra ?? null,
    tentativas: [...tentativas, ...enriquecido.tentativas],
  };
}
