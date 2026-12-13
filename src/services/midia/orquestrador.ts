import { randomInt } from "node:crypto";
import {
  construirContextoSemantico,
  type ContextoSemanticoMusica,
} from "@/lib/contexto-semantico";
import { obterOrdemProvedoresMidia, type IdProvedorMidia } from "@/lib/provedores";
import { registrador } from "@/lib/registro-logs";
import type { ItemMidia, TentativaProvedor } from "@/types/musica";
import { construirItemCartaoRetro } from "./cartao-retro";
import { provedorGiphy } from "./giphy";
import { provedorKlipy } from "./klipy";
import { provedorOpenverse } from "./openverse";
import type { EntradaBuscaMidia, ProvedorMidia } from "./tipos";
import { provedorWikimedia } from "./wikimedia";

const MAPA_PROVEDORES: Record<IdProvedorMidia, ProvedorMidia> = {
  openverse: provedorOpenverse,
  wikimedia: provedorWikimedia,
  klipy: provedorKlipy,
  giphy: provedorGiphy,
};

const PROVEDORES_PRIMARIOS = new Set<IdProvedorMidia>(["klipy", "giphy"]);

export interface SaidaOrquestradorMidia {
  midia: ItemMidia;
  totalCandidatos: number;
  tentativas: TentativaProvedor[];
}

function indiceAleatorio(tamanho: number): number {
  if (tamanho <= 1) return 0;
  try {
    return randomInt(0, tamanho);
  } catch {
    return Math.floor(Math.random() * tamanho);
  }
}

function sortearInedito(itens: ItemMidia[], excluidos: Set<string>): ItemMidia | null {
  const filtrados = itens.filter((item) => !excluidos.has(item.id));
  if (filtrados.length === 0) return null;
  return filtrados[indiceAleatorio(filtrados.length)] ?? null;
}

function sortearEvitandoUltimo(itens: ItemMidia[], ultimoId?: string): ItemMidia | null {
  if (itens.length === 0) return null;
  const filtrados = ultimoId ? itens.filter((i) => i.id !== ultimoId) : itens;
  const pool = filtrados.length > 0 ? filtrados : itens;
  return pool[indiceAleatorio(pool.length)] ?? null;
}

function intercalarPools(pools: ItemMidia[][]): ItemMidia[] {
  const vistos = new Set<string>();
  const mesclados: ItemMidia[] = [];
  const max = pools.reduce((m, arr) => Math.max(m, arr.length), 0);
  for (let i = 0; i < max; i++) {
    for (const pool of pools) {
      const item = pool[i];
      if (!item || vistos.has(item.id)) continue;
      vistos.add(item.id);
      mesclados.push(item);
    }
  }
  return mesclados;
}

function anexarLegendaSecundaria(item: ItemMidia, semantico: ContextoSemanticoMusica): ItemMidia {
  if ((item.fonte === "openverse" || item.fonte === "wikimedia") && !item.legenda) {
    return { ...item, legenda: semantico.legendaTematica };
  }
  return item;
}

async function consultarProvedor(
  provedor: ProvedorMidia,
  entrada: EntradaBuscaMidia,
  idRequisicao?: string
): Promise<{ itens: ItemMidia[]; tentativa: TentativaProvedor }> {
  const inicio = Date.now();
  if (!provedor.estaDisponivel()) {
    return {
      itens: [],
      tentativa: { provedor: provedor.id, status: "ignorado", duracaoMs: 0, motivo: "nao_configurado" },
    };
  }
  try {
    const itens = await provedor.buscar(entrada);
    return {
      itens,
      tentativa: {
        provedor: provedor.id,
        status: itens.length > 0 ? "sucesso" : "sem_resultado",
        duracaoMs: Date.now() - inicio,
      },
    };
  } catch (erro) {
    const motivo = erro instanceof Error ? erro.message : "erro_desconhecido";
    registrador.aviso("erro_provedor_midia", { idRequisicao, provedor: provedor.id, motivo });
    return {
      itens: [],
      tentativa: { provedor: provedor.id, status: "erro", duracaoMs: Date.now() - inicio, motivo },
    };
  }
}

/**
 * Seleciona uma mídia visual contextualizada com aleatoriedade real (`randomInt`),
 * evitando repetir `idsExcluidos` e avançando entre provedores quando um pool se esgota.
 */
export async function buscarMidiaContextualizada(
  entrada: EntradaBuscaMidia,
  idRequisicao?: string
): Promise<SaidaOrquestradorMidia> {
  const ordem = obterOrdemProvedoresMidia();
  const tentativas: TentativaProvedor[] = [];
  const listaExcluidos = entrada.idsExcluidos ?? [];
  const excluidos = new Set(listaExcluidos);
  const ultimoExcluido = listaExcluidos[listaExcluidos.length - 1];

  const semantico =
    entrada.semantico ??
    construirContextoSemantico({
      titulo: entrada.titulo,
      artista: entrada.artista,
      decada: entrada.decada,
      textoLetra: entrada.trechoLetra,
      deslocamentoVariante: indiceAleatorio(1000) + listaExcluidos.length,
    });

  const poolsReserva: ItemMidia[][] = [];
  const primariosAtivos = ordem.filter(
    (id) => PROVEDORES_PRIMARIOS.has(id) && MAPA_PROVEDORES[id].estaDisponivel()
  );

  if (primariosAtivos.length > 1) {
    const idsPrimarios = ordem.filter((id) => PROVEDORES_PRIMARIOS.has(id));
    const resultados = await Promise.all(
      idsPrimarios.map((id) => consultarProvedor(MAPA_PROVEDORES[id], entrada, idRequisicao))
    );
    resultados.forEach((r) => tentativas.push(r.tentativa));

    const combinado = intercalarPools(resultados.map((r) => r.itens));
    const escolhido = sortearInedito(combinado, excluidos);
    if (escolhido) {
      return { midia: escolhido, totalCandidatos: combinado.length, tentativas };
    }
    if (combinado.length > 0) poolsReserva.push(combinado);
  }

  const jaTentados = new Set(tentativas.map((t) => t.provedor));
  for (const id of ordem) {
    if (jaTentados.has(id)) continue;
    const resultado = await consultarProvedor(MAPA_PROVEDORES[id], entrada, idRequisicao);
    tentativas.push(resultado.tentativa);

    const escolhido = sortearInedito(resultado.itens, excluidos);
    if (escolhido) {
      return {
        midia: anexarLegendaSecundaria(escolhido, semantico),
        totalCandidatos: resultado.itens.length,
        tentativas,
      };
    }
    if (resultado.itens.length > 0) {
      poolsReserva.push(resultado.itens.map((item) => anexarLegendaSecundaria(item, semantico)));
    }
  }

  const cartaoRetro = construirItemCartaoRetro({
    titulo: entrada.titulo,
    artista: entrada.artista,
    anoLancamento: entrada.anoLancamento,
    decada: entrada.decada,
    idsExcluidos: entrada.idsExcluidos,
    semantico,
  });

  if (!excluidos.has(cartaoRetro.id)) {
    tentativas.push({ provedor: "cartao-retro", status: "sucesso", duracaoMs: 1 });
    return { midia: cartaoRetro, totalCandidatos: 1, tentativas };
  }

  const reservaMesclada = intercalarPools(poolsReserva);
  const reciclado = sortearEvitandoUltimo(reservaMesclada, ultimoExcluido);
  if (reciclado) {
    return { midia: reciclado, totalCandidatos: reservaMesclada.length, tentativas };
  }

  tentativas.push({ provedor: "cartao-retro", status: "sucesso", duracaoMs: 1 });
  return { midia: cartaoRetro, totalCandidatos: 1, tentativas };
}
