import {
  avaliarAderenciaLetra,
  faixaCorresponde,
  gerarVariantesConsultaLetra,
  normalizarTextoArtista,
  normalizarTextoFaixa,
} from "@/lib/correspondencia-texto";
import { registrador } from "@/lib/registro-logs";
import { buscarEEnriquecerMusica } from "@/services/musica/orquestrador";
import type { ResultadoLetra, ResultadoMusica, TentativaProvedor } from "@/types/musica";
import { buscarCandidatosGenius, provedorGenius } from "./genius";
import { provedorLrclib } from "./lrclib";
import type { CandidatoLetra, EntradaBuscaLetra } from "./tipos";

export interface SaidaOrquestradorLetra {
  musica: ResultadoMusica | null;
  letra: ResultadoLetra | null;
  tentativas: TentativaProvedor[];
}

function chaveCandidato(c: CandidatoLetra): string {
  return `${normalizarTextoFaixa(c.titulo)}::${normalizarTextoArtista(c.artista)}`;
}

async function validarCandidatoComLrclib(
  candidato: CandidatoLetra,
  consultaLivre: string,
  tentativas: TentativaProvedor[],
  idRequisicao?: string
): Promise<{
  candidato: CandidatoLetra;
  confirmadoPelaLetra: boolean;
  rejeitadoPelaLetra: boolean;
  pontuacaoAderencia: number;
}> {
  const inicio = Date.now();
  try {
    const hitLrc = await provedorLrclib.buscar({
      titulo: candidato.titulo,
      artista: candidato.artista,
    });
    tentativas.push({
      provedor: "lrclib",
      status: hitLrc ? "sucesso" : "sem_resultado",
      duracaoMs: Date.now() - inicio,
    });

    if (hitLrc && faixaCorresponde(candidato.titulo, candidato.artista, hitLrc.titulo, hitLrc.artista)) {
      const mesclado: CandidatoLetra = {
        ...candidato,
        album: candidato.album ?? hitLrc.album,
        letra: hitLrc.letra ?? candidato.letra,
      };
      const textoLetra = hitLrc.letra?.letraSimples ?? hitLrc.letra?.letraSincronizada ?? null;
      const aderencia = avaliarAderenciaLetra(consultaLivre, textoLetra, mesclado.titulo, mesclado.artista);
      return {
        candidato: mesclado,
        confirmadoPelaLetra: aderencia.corresponde,
        rejeitadoPelaLetra: Boolean(textoLetra) && !aderencia.corresponde,
        pontuacaoAderencia: aderencia.pontuacao,
      };
    }
  } catch (erro) {
    const motivo = erro instanceof Error ? erro.message : "erro_desconhecido";
    tentativas.push({ provedor: "lrclib", status: "erro", duracaoMs: Date.now() - inicio, motivo });
    registrador.aviso("erro_letras_lrclib", { idRequisicao, motivo });
  }

  // Sem letra no LRCLIB: checa ao menos se o título/artista já corresponde diretamente
  const aderenciaTitulo = avaliarAderenciaLetra(consultaLivre, null, candidato.titulo, candidato.artista);
  return {
    candidato,
    confirmadoPelaLetra: aderenciaTitulo.corresponde,
    rejeitadoPelaLetra: false,
    pontuacaoAderencia: aderenciaTitulo.pontuacao,
  };
}

/**
 * Orquestra a identificação por letra: consulta Genius (com variantes coloquiais/núcleo
 * quando o primeiro resultado não é confirmado pela letra real no LRCLIB) e enriquece os
 * metadados finais via MusicBrainz, iTunes, Deezer e Spotify.
 */
export async function identificarEBuscarLetra(
  entrada: EntradaBuscaLetra,
  idRequisicao?: string
): Promise<SaidaOrquestradorLetra> {
  const tentativas: TentativaProvedor[] = [];
  let candidato: CandidatoLetra | null = null;
  const temTituloExplicito = Boolean(entrada.titulo?.trim());
  const consultaLivre = (entrada.consulta ?? "").trim();

  if (!temTituloExplicito && consultaLivre && provedorGenius.estaDisponivel()) {
    const variantes = gerarVariantesConsultaLetra(consultaLivre);
    const listasPorVariante: CandidatoLetra[][] = [];

    const coletarGenius = async (q: string): Promise<CandidatoLetra[]> => {
      const inicio = Date.now();
      try {
        const lista = await buscarCandidatosGenius({ consulta: q }, 4);
        tentativas.push({
          provedor: "genius",
          status: lista.length > 0 ? "sucesso" : "sem_resultado",
          duracaoMs: Date.now() - inicio,
        });
        return lista;
      } catch (erro) {
        const motivo = erro instanceof Error ? erro.message : "erro_desconhecido";
        tentativas.push({ provedor: "genius", status: "erro", duracaoMs: Date.now() - inicio, motivo });
        registrador.aviso("erro_letras_genius", { idRequisicao, motivo });
        return [];
      }
    };

    // 1) Consulta inicial com o texto original
    const listaOriginal = await coletarGenius(variantes[0] ?? consultaLivre);
    listasPorVariante.push(listaOriginal);

    let melhorValidado: Awaited<ReturnType<typeof validarCandidatoComLrclib>> | null = null;
    const jaTestado = listaOriginal[0] ? chaveCandidato(listaOriginal[0]) : "";
    if (listaOriginal[0]) {
      melhorValidado = await validarCandidatoComLrclib(listaOriginal[0], consultaLivre, tentativas, idRequisicao);
    }

    // 2) Se o primeiro resultado NÃO teve o verso confirmado na letra real, testa variantes (coloquial/núcleo)
    if (!melhorValidado?.confirmadoPelaLetra && variantes.length > 1) {
      for (const variante of variantes.slice(1)) {
        listasPorVariante.push(await coletarGenius(variante));
      }

      // Intercala priorizando o topo (#1) das variantes novas antes de descer para hits secundários
      const vistos = new Set<string>(jaTestado ? [jaTestado] : []);
      const extrasOrdenados: CandidatoLetra[] = [];
      const ordemListas = [...listasPorVariante.slice(1), listasPorVariante[0] ?? []];
      const maxLen = ordemListas.reduce((m, l) => Math.max(m, l.length), 0);

      for (let pos = 0; pos < maxLen; pos++) {
        for (const lista of ordemListas) {
          const item = lista[pos];
          if (!item) continue;
          const chave = chaveCandidato(item);
          if (!vistos.has(chave)) {
            vistos.add(chave);
            extrasOrdenados.push(item);
          }
        }
      }

      for (const extra of extrasOrdenados.slice(0, 4)) {
        const avaliado = await validarCandidatoComLrclib(extra, consultaLivre, tentativas, idRequisicao);
        if (
          !melhorValidado ||
          avaliado.pontuacaoAderencia > melhorValidado.pontuacaoAderencia ||
          (avaliado.confirmadoPelaLetra && !melhorValidado.confirmadoPelaLetra)
        ) {
          melhorValidado = avaliado;
        }
        if (avaliado.confirmadoPelaLetra && avaliado.pontuacaoAderencia >= 100) {
          break;
        }
      }
    }

    if (melhorValidado) {
      // Se o único candidato disponível foi explicitamente refutado pela própria letra real, evita falso positivo
      const qtdPalavras = consultaLivre.split(/\s+/).filter(Boolean).length;
      if (melhorValidado.rejeitadoPelaLetra && qtdPalavras >= 5) {
        candidato = null;
      } else {
        candidato = melhorValidado.candidato;
      }
    }
  } else if (!temTituloExplicito && !provedorGenius.estaDisponivel()) {
    tentativas.push({ provedor: "genius", status: "ignorado", duracaoMs: 0, motivo: "chave_nao_configurada" });
  }

  // Fallback direto no LRCLIB quando Genius não está configurado ou não encontrou nada
  if (!candidato) {
    const inicioLrc = Date.now();
    try {
      const hitLrc = await provedorLrclib.buscar(entrada);
      tentativas.push({
        provedor: "lrclib",
        status: hitLrc ? "sucesso" : "sem_resultado",
        duracaoMs: Date.now() - inicioLrc,
      });
      if (hitLrc) candidato = hitLrc;
    } catch (erro) {
      const motivo = erro instanceof Error ? erro.message : "erro_desconhecido";
      tentativas.push({ provedor: "lrclib", status: "erro", duracaoMs: Date.now() - inicioLrc, motivo });
      registrador.aviso("erro_letras_lrclib", { idRequisicao, motivo });
    }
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
  const qtdPalavras = consultaLivre.split(/\s+/).filter(Boolean).length;
  if (!candidato && !temTituloExplicito && qtdPalavras >= 5) {
    return { musica: null, letra: null, tentativas };
  }

  const consultaEnriquecimento = candidato
    ? { titulo: candidato.titulo, artista: candidato.artista }
    : { titulo: (entrada.titulo || consultaLivre).trim(), artista: entrada.artista?.trim() };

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
