import { buscarAprendizadoPorLetra } from "@/lib/aprendizado-letras";
import {
  avaliarAderenciaLetra,
  faixaCorresponde,
  gerarVariantesConsultaLetra,
  normalizarTextoArtista,
  normalizarTextoFaixa,
} from "@/lib/correspondencia-texto";
import { registrador } from "@/lib/registro-logs";
import { buscarEEnriquecerMusica } from "@/services/musica/orquestrador";
import { extrairAnoDeData } from "@/services/musica/tipos";
import type {
  ResultadoLetra,
  ResultadoMusica,
  SugestaoMusica,
  TentativaProvedor,
} from "@/types/musica";
import { buscarCandidatosGenius, provedorGenius } from "./genius";
import { provedorLrclib } from "./lrclib";
import type { CandidatoLetra, EntradaBuscaLetra } from "./tipos";

export interface SaidaOrquestradorLetra {
  musica: ResultadoMusica | null;
  letra: ResultadoLetra | null;
  alternativas: SugestaoMusica[];
  tentativas: TentativaProvedor[];
}

function chaveCandidato(c: { titulo: string; artista: string }): string {
  return `${normalizarTextoFaixa(c.titulo)}::${normalizarTextoArtista(c.artista)}`;
}

function candidatoParaSugestao(c: CandidatoLetra): SugestaoMusica {
  return {
    titulo: c.titulo,
    artista: c.artista,
    album: c.album ?? null,
    anoLancamento: extrairAnoDeData(c.dataLancamento),
    capa: c.capa ?? null,
    fonte: c.fonte,
  };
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
  indiceMatch: number;
  detalheMatch: string;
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
        indiceMatch: textoLetra ? aderencia.indicePercentual : Math.max(55, aderencia.indicePercentual),
        detalheMatch: textoLetra
          ? aderencia.detalhe
          : "Identificado via catálogo (sem letra completa para conferir)",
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
    indiceMatch: aderenciaTitulo.corresponde ? aderenciaTitulo.indicePercentual : 55,
    detalheMatch: aderenciaTitulo.corresponde
      ? aderenciaTitulo.detalhe
      : "Identificado via catálogo (sem letra completa para conferir)",
  };
}

/**
 * Orquestra a identificação por letra: consulta primeiro o aprendizado salvo, depois
 * Genius (com variantes coloquiais/núcleo) + validação real na letra via LRCLIB, e
 * enriquece os metadados finais com índice de Match real e sugestões parecidas.
 */
export async function identificarEBuscarLetra(
  entrada: EntradaBuscaLetra,
  idRequisicao?: string
): Promise<SaidaOrquestradorLetra> {
  const tentativas: TentativaProvedor[] = [];
  let candidato: CandidatoLetra | null = null;
  let indiceMatch = 60;
  let detalheMatch: string | null = null;
  let aprendidoPorUsuario = false;
  const candidatosColetados: CandidatoLetra[] = [];

  const temTituloExplicito = Boolean(entrada.titulo?.trim());
  const consultaLivre = (entrada.consulta ?? "").trim();

  // 0) Consulta silenciosa ao banco local de correções validadas
  if (!temTituloExplicito && consultaLivre) {
    const aprendido = await buscarAprendizadoPorLetra(consultaLivre);
    if (aprendido) {
      const hitLrcAprendido = await provedorLrclib
        .buscar({ titulo: aprendido.titulo, artista: aprendido.artista })
        .catch(() => null);
      const textoLetra =
        hitLrcAprendido?.letra?.letraSimples ?? hitLrcAprendido?.letra?.letraSincronizada ?? null;
      const aderencia = avaliarAderenciaLetra(
        consultaLivre,
        textoLetra,
        aprendido.titulo,
        aprendido.artista
      );

      candidato = {
        titulo: aprendido.titulo,
        artista: aprendido.artista,
        album: aprendido.album ?? hitLrcAprendido?.album ?? null,
        dataLancamento: aprendido.anoLancamento ? String(aprendido.anoLancamento) : null,
        capa: aprendido.capa,
        letra: hitLrcAprendido?.letra ?? undefined,
        fonte: "lrclib",
      };
      indiceMatch = textoLetra
        ? Math.max(70, aderencia.indicePercentual)
        : Math.max(75, aderencia.indicePercentual);
      detalheMatch = textoLetra
        ? aderencia.detalhe
        : "Correspondência confirmada pela letra";
      aprendidoPorUsuario = false;
      tentativas.push({ provedor: "lrclib", status: "sucesso", duracaoMs: 1 });
    }
  }

  if (!candidato && !temTituloExplicito && consultaLivre && provedorGenius.estaDisponivel()) {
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
        candidatosColetados.push(...lista);
        return lista;
      } catch (erro) {
        const motivo = erro instanceof Error ? erro.message : "erro_desconhecido";
        tentativas.push({ provedor: "genius", status: "erro", duracaoMs: Date.now() - inicio, motivo });
        registrador.aviso("erro_letras_genius", { idRequisicao, motivo });
        return [];
      }
    };

    const listaOriginal = await coletarGenius(variantes[0] ?? consultaLivre);
    listasPorVariante.push(listaOriginal);

    let melhorValidado: Awaited<ReturnType<typeof validarCandidatoComLrclib>> | null = null;
    const jaTestado = listaOriginal[0] ? chaveCandidato(listaOriginal[0]) : "";
    if (listaOriginal[0]) {
      melhorValidado = await validarCandidatoComLrclib(listaOriginal[0], consultaLivre, tentativas, idRequisicao);
    }

    // Item B + Janelas deslizantes:
    // - Se o 1º candidato não atingiu 90% na letra, compara também os próximos candidatos da busca original.
    // - Se ainda não confirmou na letra (ou ficou abaixo de 80%), consulta variantes coloquiais/núcleo/janelas.
    const precisaDesempatar = !melhorValidado?.confirmadoPelaLetra || melhorValidado.indiceMatch < 90;
    if (precisaDesempatar) {
      if (!melhorValidado?.confirmadoPelaLetra || melhorValidado.indiceMatch < 80) {
        for (const variante of variantes.slice(1)) {
          const listaVar = await coletarGenius(variante);
          if (listaVar.length > 0) {
            listasPorVariante.push(listaVar);
            // Se a consulta original não achou nada e uma janela já achou, evita chamadas redundantes se já temos bom pool
            if (listaOriginal.length === 0 && listasPorVariante.length >= 3) break;
          }
        }
      }

      const vistos = new Set<string>(jaTestado ? [jaTestado] : []);
      const extrasOrdenados: CandidatoLetra[] = [];
      const ordemListas =
        listasPorVariante.length > 1
          ? [...listasPorVariante.slice(1), listasPorVariante[0] ?? []]
          : [listasPorVariante[0] ?? []];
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

      const ehMelhorCandidato = (
        novo: Awaited<ReturnType<typeof validarCandidatoComLrclib>>,
        atual: Awaited<ReturnType<typeof validarCandidatoComLrclib>> | null
      ): boolean => {
        if (!atual) return true;
        if (novo.confirmadoPelaLetra !== atual.confirmadoPelaLetra) {
          return novo.confirmadoPelaLetra;
        }
        if (novo.indiceMatch !== atual.indiceMatch) {
          return novo.indiceMatch > atual.indiceMatch;
        }
        if (novo.pontuacaoAderencia !== atual.pontuacaoAderencia) {
          return novo.pontuacaoAderencia > atual.pontuacaoAderencia;
        }
        // Em empate exato, prefere versão de estúdio (sem "ao vivo" / "live" / "remix")
        const atualSecundaria = /\b(ao vivo|live|remix|acustico|acústico|cover)\b/i.test(atual.candidato.titulo);
        const novaSecundaria = /\b(ao vivo|live|remix|acustico|acústico|cover)\b/i.test(novo.candidato.titulo);
        return atualSecundaria && !novaSecundaria;
      };

      for (const extra of extrasOrdenados.slice(0, 4)) {
        const avaliado = await validarCandidatoComLrclib(extra, consultaLivre, tentativas, idRequisicao);
        if (ehMelhorCandidato(avaliado, melhorValidado)) {
          melhorValidado = avaliado;
        }
        if (avaliado.confirmadoPelaLetra && avaliado.indiceMatch >= 96) {
          break;
        }
      }
    }

    if (melhorValidado) {
      const qtdPalavras = consultaLivre.split(/\s+/).filter(Boolean).length;
      if (melhorValidado.rejeitadoPelaLetra && qtdPalavras >= 5) {
        candidato = null;
      } else {
        candidato = melhorValidado.candidato;
        indiceMatch = melhorValidado.indiceMatch;
        detalheMatch = melhorValidado.detalheMatch;
      }
    }
  } else if (!candidato && !temTituloExplicito && !provedorGenius.estaDisponivel()) {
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
      if (hitLrc) {
        candidato = hitLrc;
        const textoLetra = hitLrc.letra?.letraSimples ?? hitLrc.letra?.letraSincronizada ?? null;
        const aderencia = avaliarAderenciaLetra(
          consultaLivre || entrada.titulo || "",
          textoLetra,
          hitLrc.titulo,
          hitLrc.artista
        );
        indiceMatch = aderencia.indicePercentual || 75;
        detalheMatch = aderencia.detalhe;
      }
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
      if (hitG) {
        candidato = hitG;
        indiceMatch = 90;
        detalheMatch = "Título e artista confirmados";
      }
    } catch (erro) {
      const motivo = erro instanceof Error ? erro.message : "erro_desconhecido";
      tentativas.push({ provedor: "genius", status: "erro", duracaoMs: Date.now() - inicioG, motivo });
    }
  }

  const qtdPalavras = consultaLivre.split(/\s+/).filter(Boolean).length;
  if (!candidato && !temTituloExplicito && qtdPalavras >= 5) {
    return { musica: null, letra: null, alternativas: [], tentativas };
  }

  const consultaEnriquecimento = candidato
    ? { titulo: candidato.titulo, artista: candidato.artista }
    : { titulo: (entrada.titulo || consultaLivre).trim(), artista: entrada.artista?.trim() };

  if (!consultaEnriquecimento.titulo) {
    return { musica: null, letra: null, alternativas: [], tentativas };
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

  // Anexa o índice real de correspondência da letra no resultado musical
  const musicaFinal: ResultadoMusica | null = enriquecido.musica
    ? {
        ...enriquecido.musica,
        indiceMatch,
        detalheMatch,
        aprendidoPorUsuario,
      }
    : null;

  // Monta até 4 alternativas parecidas distintas da faixa escolhida para correção rápida
  const chavePrincipal = musicaFinal ? chaveCandidato(musicaFinal) : "";
  const vistasAlt = new Set<string>(chavePrincipal ? [chavePrincipal] : []);
  const alternativas: SugestaoMusica[] = [];
  for (const item of candidatosColetados) {
    const chave = chaveCandidato(item);
    if (!chave || vistasAlt.has(chave)) continue;
    vistasAlt.add(chave);
    alternativas.push(candidatoParaSugestao(item));
    if (alternativas.length >= 4) break;
  }

  return {
    musica: musicaFinal,
    letra: candidato?.letra ?? null,
    alternativas,
    tentativas: [...tentativas, ...enriquecido.tentativas],
  };
}
