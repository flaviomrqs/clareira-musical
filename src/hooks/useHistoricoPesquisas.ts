"use client";

import { useCallback, useEffect, useState } from "react";
import {
  faixaCorresponde,
  normalizarTextoArtista,
  normalizarTextoFaixa,
} from "@/lib/correspondencia-texto";
import type { DadosIdentificacao, RegistroHistorico } from "@/types/interface";

export const CHAVE_HISTORICO = "clareira-musical:history:v1";
export const MAX_ITENS_HISTORICO = 30;
export const ITENS_INICIAIS_HISTORICO = 3;

function gerarIdHistorico(titulo: string, artista: string): string {
  return `${normalizarTextoFaixa(titulo) || "musica"}::${normalizarTextoArtista(artista) || "artista"}`;
}

// Insere no topo removendo duplicatas da mesma música + artista
export function adicionarRegistroHistorico(
  registros: RegistroHistorico[],
  consulta: string,
  resultado: DadosIdentificacao,
  pesquisadoEm = new Date().toISOString()
): RegistroHistorico[] {
  const id = gerarIdHistorico(resultado.musica.titulo, resultado.musica.artista);
  const novo: RegistroHistorico = {
    id,
    consulta: consulta.trim(),
    pesquisadoEm,
    resultado,
  };

  const filtrados = registros.filter(
    (item) =>
      item.id !== id &&
      !faixaCorresponde(
        item.resultado.musica.titulo,
        item.resultado.musica.artista,
        resultado.musica.titulo,
        resultado.musica.artista
      )
  );
  return [novo, ...filtrados].slice(0, MAX_ITENS_HISTORICO);
}

export function removerRegistroHistorico(
  registros: RegistroHistorico[],
  id: string
): RegistroHistorico[] {
  return registros.filter((item) => item.id !== id);
}

export function useHistoricoPesquisas() {
  const [registros, setRegistros] = useState<RegistroHistorico[]>([]);
  const [hidratado, setHidratado] = useState(false);

  useEffect(() => {
    try {
      const bruto = window.localStorage.getItem(CHAVE_HISTORICO);
      if (bruto) {
        const parsed = JSON.parse(bruto);
        if (Array.isArray(parsed)) {
          const validos = parsed.filter(
            (item): item is RegistroHistorico =>
              Boolean(
                item &&
                  typeof item.id === "string" &&
                  typeof item.pesquisadoEm === "string" &&
                  item.resultado?.musica?.titulo &&
                  item.resultado?.musica?.artista
              )
          );
          setRegistros(validos.slice(0, MAX_ITENS_HISTORICO));
        }
      }
    } catch {
      setRegistros([]);
    } finally {
      setHidratado(true);
    }
  }, []);

  const persistir = useCallback((lista: RegistroHistorico[]) => {
    try {
      window.localStorage.setItem(CHAVE_HISTORICO, JSON.stringify(lista));
    } catch {
      // ignora restrições de armazenamento do navegador
    }
  }, []);

  const registrarPesquisa = useCallback(
    (consulta: string, resultado: DadosIdentificacao) => {
      setRegistros((anterior) => {
        const proximo = adicionarRegistroHistorico(anterior, consulta, resultado);
        persistir(proximo);
        return proximo;
      });
    },
    [persistir]
  );

  const removerRegistro = useCallback(
    (id: string) => {
      setRegistros((anterior) => {
        const proximo = removerRegistroHistorico(anterior, id);
        persistir(proximo);
        return proximo;
      });
    },
    [persistir]
  );

  return { registros, hidratado, registrarPesquisa, removerRegistro };
}
