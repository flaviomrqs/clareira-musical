"use client";

import { useEffect, useRef, useState } from "react";
import type { SugestaoMusica } from "@/types/musica";
import { IconeFechar, IconeNotaMusical, IconeVinil } from "./Icones";

interface PropsPainelCorrecaoMusica {
  consultaOriginal: string;
  alternativas: SugestaoMusica[];
  corrigindo: boolean;
  aoSelecionarSugestao: (sugestao: SugestaoMusica) => void;
  aoFechar: () => void;
}

/**
 * Painel interativo de correção e treinamento: exibe músicas parecidas da busca
 * e autocomplete em tempo real (/api/musica/sugestoes) conforme o usuário digita.
 */
export function PainelCorrecaoMusica({
  consultaOriginal,
  alternativas,
  corrigindo,
  aoSelecionarSugestao,
  aoFechar,
}: PropsPainelCorrecaoMusica) {
  const [termo, setTermo] = useState("");
  const [sugestoes, setSugestoes] = useState<SugestaoMusica[]>([]);
  const [buscando, setBuscando] = useState(false);
  const [jaBuscou, setJaBuscou] = useState(false);
  const abortRef = useRef<AbortController | null>(null);

  useEffect(() => {
    const limpo = termo.trim();
    abortRef.current?.abort();

    if (limpo.length < 2) {
      setSugestoes([]);
      setBuscando(false);
      setJaBuscou(false);
      return;
    }

    const timer = window.setTimeout(async () => {
      const controlador = new AbortController();
      abortRef.current = controlador;
      setBuscando(true);
      try {
        const res = await fetch(`/api/musica/sugestoes?q=${encodeURIComponent(limpo)}`, {
          signal: controlador.signal,
        });
        const dados = await res.json();
        if (!controlador.signal.aborted && res.ok && dados.sucesso) {
          setSugestoes(Array.isArray(dados.sugestoes) ? dados.sugestoes : []);
          setJaBuscou(true);
        }
      } catch (erro) {
        if (erro instanceof Error && erro.name === "AbortError") return;
      } finally {
        if (!controlador.signal.aborted) setBuscando(false);
      }
    }, 280);

    return () => {
      window.clearTimeout(timer);
      abortRef.current?.abort();
    };
  }, [termo]);

  return (
    <div
      data-testid="painel-correcao-musica"
      className="forest-inset-box p-4 space-y-3.5 border-2 border-[#16261B] bg-[#EFEAD1]"
    >
      <div className="flex items-start justify-between gap-2">
        <div className="space-y-0.5">
          <p className="font-hud text-xs text-[#16261B]">
            ★ CORRIGIR MÚSICA
          </p>
          <p className="font-mono-ui text-[11px] text-[#4B5748]">
            Trecho pesquisado: <strong className="text-[#16261B]">“{consultaOriginal}”</strong>
          </p>
        </div>
        <button
          type="button"
          onClick={aoFechar}
          disabled={corrigindo}
          aria-label="Fechar painel de correção"
          className="forest-focus p-1 rounded border border-[#16261B]/40 text-[#16261B] hover:bg-[#E4DEC0]"
        >
          <IconeFechar className="w-3.5 h-3.5" />
        </button>
      </div>

      {alternativas.length > 0 && (
        <div className="space-y-1.5">
          <p className="font-hud text-[10px] text-[#1F442C]">
            MÚSICAS PARECIDAS ENCONTRADAS (1 CLIQUE PARA CORRIGIR):
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {alternativas.map((alt) => (
              <button
                key={`${alt.titulo}::${alt.artista}`}
                type="button"
                disabled={corrigindo}
                onClick={() => aoSelecionarSugestao(alt)}
                className="flex items-center gap-2.5 p-2 rounded-[4px] border-2 border-[#16261B] bg-[#FAF8EC] hover:bg-[#F4DF74] text-left transition-colors disabled:opacity-60"
              >
                <div className="w-9 h-9 shrink-0 rounded-[3px] border border-[#16261B] bg-white overflow-hidden flex items-center justify-center">
                  {alt.capa ? (
                    <img src={alt.capa} alt="" className="w-full h-full object-cover" />
                  ) : (
                    <IconeVinil className="w-6 h-6" />
                  )}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="font-display text-xs font-bold text-[#16261B] truncate">
                    {alt.titulo}
                  </p>
                  <p className="font-mono-ui text-[10px] text-[#1E5C75] truncate">
                    {alt.artista}
                    {alt.anoLancamento ? ` • ${alt.anoLancamento}` : ""}
                  </p>
                </div>
              </button>
            ))}
          </div>
        </div>
      )}

      <div className="space-y-2">
        <label
          htmlFor="input-corrigir-musica"
          className="block font-hud text-[10px] text-[#1F442C]"
        >
          OU DIGITE O NOME DA MÚSICA / ARTISTA CORRETO:
        </label>

        <div className="relative flex items-center">
          <IconeNotaMusical className="w-4 h-4 text-[#4B5748] absolute left-3 pointer-events-none" />
          <input
            id="input-corrigir-musica"
            type="text"
            value={termo}
            onChange={(e) => setTermo(e.target.value)}
            disabled={corrigindo}
            placeholder="Ex.: Pássaro de Fogo Paula Fernandes..."
            autoComplete="off"
            className="w-full pl-9 pr-3 py-2 rounded-[4px] border-2 border-[#16261B] bg-white font-mono-ui text-xs text-[#16261B] placeholder:text-[#7A8476] focus:outline-none focus:ring-2 focus:ring-[#A3D929]"
          />
        </div>

        {corrigindo && (
          <p className="font-mono-ui text-[11px] font-bold text-[#1F442C]">
            Atualizando música e metadados...
          </p>
        )}

        {buscando && !corrigindo && (
          <p className="font-mono-ui text-[11px] text-[#4B5748]">
            Buscando sugestões...
          </p>
        )}

        {!buscando && sugestoes.length > 0 && (
          <ul
            data-testid="lista-sugestoes-correcao"
            className="divide-y divide-[#16261B]/20 rounded-[4px] border-2 border-[#16261B] bg-[#FAF8EC] max-h-56 overflow-y-auto"
          >
            {sugestoes.map((sug) => (
              <li key={`${sug.titulo}::${sug.artista}`}>
                <button
                  type="button"
                  disabled={corrigindo}
                  onClick={() => aoSelecionarSugestao(sug)}
                  className="w-full flex items-center gap-2.5 p-2 hover:bg-[#A3D929]/35 text-left transition-colors disabled:opacity-60"
                >
                  <div className="w-9 h-9 shrink-0 rounded-[3px] border border-[#16261B] bg-white overflow-hidden flex items-center justify-center">
                    {sug.capa ? (
                      <img src={sug.capa} alt="" className="w-full h-full object-cover" />
                    ) : (
                      <IconeVinil className="w-6 h-6" />
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="font-display text-xs font-bold text-[#16261B] truncate">
                      {sug.titulo}
                    </p>
                    <p className="font-mono-ui text-[10px] text-[#1E5C75] truncate">
                      {sug.artista}
                      {sug.album ? ` • ${sug.album}` : ""}
                      {sug.anoLancamento ? ` (${sug.anoLancamento})` : ""}
                    </p>
                  </div>
                  <span className="shrink-0 px-2 py-0.5 rounded-[3px] border border-[#16261B] bg-[#A3D929] font-hud text-[9px] text-[#16261B]">
                    ESCOLHER
                  </span>
                </button>
              </li>
            ))}
          </ul>
        )}

        {!buscando && jaBuscou && sugestoes.length === 0 && termo.trim().length >= 2 && (
          <p className="font-mono-ui text-[11px] text-[#4B5748]">
            Nenhuma sugestão encontrada para “{termo.trim()}”. Tente incluir o nome do artista.
          </p>
        )}
      </div>
    </div>
  );
}
