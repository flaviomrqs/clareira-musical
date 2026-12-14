"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  obterProximaDicaGato,
  sortearGatosSecretos,
  TOTAL_GATOS_SECRETOS,
  URL_PLAYLIST_STARDEW,
  type EspecificacaoGatoSecreto,
} from "@/lib/minigame-gatos";
import { IconeFechar, IconeLinkExterno, IconePlay } from "./Icones";

interface PropsMinigameGatos {
  aoEncontrarGato?: (vitoria: boolean) => void;
}

interface EfeitoBrilho {
  id: string;
  classePosicao: string;
}

/**
 * Minigame secreto dos 7 gatos: sorteia novas posições a cada recarregamento,
 * só revela o painel e os outros 6 gatos após o clique no 1º gato, e abre a playlist
 * de Stardew Valley exclusivamente quando o usuário clica no botão do modal final.
 */
export function MinigameGatos({ aoEncontrarGato }: PropsMinigameGatos) {
  const [gatosSessao, setGatosSessao] = useState<EspecificacaoGatoSecreto[]>([]);
  const [idsEncontrados, setIdsEncontrados] = useState<string[]>([]);
  const [idsFugidos, setIdsFugidos] = useState<Record<string, boolean>>({});
  const [idSobCursor, setIdSobCursor] = useState<string | null>(null);
  const [brilhos, setBrilhos] = useState<EfeitoBrilho[]>([]);
  const [dicaAtiva, setDicaAtiva] = useState<string | null>(null);
  const [avisoAtivacao, setAvisoAtivacao] = useState(false);
  const [mostrarModalVitoria, setMostrarModalVitoria] = useState(false);

  const timerDicaRef = useRef<number | null>(null);
  const timerAtivacaoRef = useRef<number | null>(null);
  const timersBrilhoRef = useRef<number[]>([]);

  useEffect(() => {
    setGatosSessao(sortearGatosSecretos(TOTAL_GATOS_SECRETOS));
  }, []);

  useEffect(() => {
    const timers = timersBrilhoRef.current;
    return () => {
      if (timerDicaRef.current !== null) window.clearTimeout(timerDicaRef.current);
      if (timerAtivacaoRef.current !== null) window.clearTimeout(timerAtivacaoRef.current);
      for (const t of timers) window.clearTimeout(t);
    };
  }, []);

  const aoClicarGato = useCallback(
    (gato: EspecificacaoGatoSecreto) => {
      if (idsEncontrados.includes(gato.id)) return;

      const primeiroClique = idsEncontrados.length === 0;
      const proximosEncontrados = [...idsEncontrados, gato.id];
      const vitoria = proximosEncontrados.length >= TOTAL_GATOS_SECRETOS;

      setIdsEncontrados(proximosEncontrados);
      setDicaAtiva(null);
      if (timerDicaRef.current !== null) {
        window.clearTimeout(timerDicaRef.current);
        timerDicaRef.current = null;
      }

      if (primeiroClique) {
        setAvisoAtivacao(true);
        if (timerAtivacaoRef.current !== null) window.clearTimeout(timerAtivacaoRef.current);
        timerAtivacaoRef.current = window.setTimeout(() => setAvisoAtivacao(false), 4500);
      }

      const posicaoAtual =
        idsFugidos[gato.id] && gato.classeDestinoFuga ? gato.classeDestinoFuga : gato.classePosicao;
      const idBrilho = `${gato.id}-${Date.now()}`;
      setBrilhos((prev) => [...prev, { id: idBrilho, classePosicao: posicaoAtual }]);
      timersBrilhoRef.current.push(
        window.setTimeout(() => {
          setBrilhos((prev) => prev.filter((item) => item.id !== idBrilho));
        }, 900)
      );

      aoEncontrarGato?.(vitoria);

      if (vitoria) {
        setAvisoAtivacao(false);
        setMostrarModalVitoria(true);
      }
    },
    [aoEncontrarGato, idsEncontrados, idsFugidos]
  );

  const aoPassarMouseGato = useCallback((gato: EspecificacaoGatoSecreto, entrando: boolean) => {
    setIdSobCursor(entrando ? gato.id : null);
    if (entrando && gato.artimanha === "gato-fujao") {
      setIdsFugidos((prev) => (prev[gato.id] ? prev : { ...prev, [gato.id]: true }));
    }
  }, []);

  const revelarDica = useCallback(() => {
    const dica = obterProximaDicaGato(gatosSessao, idsEncontrados);
    if (!dica) return;
    setDicaAtiva(dica);
    if (timerDicaRef.current !== null) window.clearTimeout(timerDicaRef.current);
    timerDicaRef.current = window.setTimeout(() => setDicaAtiva(null), 6500);
  }, [gatosSessao, idsEncontrados]);

  const reiniciarCacada = useCallback(() => {
    setGatosSessao(sortearGatosSecretos(TOTAL_GATOS_SECRETOS));
    setIdsEncontrados([]);
    setIdsFugidos({});
    setIdSobCursor(null);
    setDicaAtiva(null);
    setAvisoAtivacao(false);
    setMostrarModalVitoria(false);
  }, []);

  const minigameAtivado = idsEncontrados.length > 0;
  const gatosVisiveis =
    gatosSessao.length === 0
      ? []
      : minigameAtivado
        ? gatosSessao.filter((g) => !idsEncontrados.includes(g.id))
        : gatosSessao.slice(0, 1);

  return (
    <>
      <div className="fixed inset-0 z-20 pointer-events-none overflow-hidden">
        {gatosVisiveis.map((gato, idx) => {
          const fugiu = Boolean(idsFugidos[gato.id] && gato.classeDestinoFuga);
          const posClasse = fugiu ? gato.classeDestinoFuga! : gato.classePosicao;
          const destacado = idSobCursor === gato.id;

          return (
            <button
              key={gato.id}
              type="button"
              data-secret-cat={gato.id}
              aria-label={
                minigameAtivado
                  ? `Gato escondido (${idx + 1} restante de ${TOTAL_GATOS_SECRETOS})`
                  : "Gato misterioso escondido na floresta"
              }
              onMouseEnter={() => aoPassarMouseGato(gato, true)}
              onMouseLeave={() => aoPassarMouseGato(gato, false)}
              onClick={() => aoClicarGato(gato)}
              className={`pointer-events-auto absolute ${posClasse} ${gato.classeAnimacao} p-1.5 rounded-full transition-all duration-300 focus-visible:outline-2 focus-visible:outline-[#F4E285]`}
              style={{
                filter: destacado
                  ? "brightness(1.1) opacity(1) drop-shadow(0 0 8px rgba(244,226,133,0.95))"
                  : gato.estiloCamuflagem,
                transform: `translate(${gato.deslocamentoX ?? 0}px, ${gato.deslocamentoY ?? 0}px)${destacado ? " scale(1.2)" : ""}`,
              }}
            >
              {fugiu && (
                <span
                  aria-hidden="true"
                  className="absolute -top-3 left-1/2 -translate-x-1/2 px-1 bg-[#F4E285] text-[#16261B] border border-[#16261B] rounded-[2px] font-arcade text-[8px] leading-tight"
                >
                  !
                </span>
              )}
              <img
                src="/images/secret-cat.gif"
                alt=""
                width={gato.tamanhoPx}
                height={gato.tamanhoPx}
                draggable={false}
                className="cat-sprite block select-none"
                style={{ width: `${gato.tamanhoPx}px`, height: `${gato.tamanhoPx}px` }}
              />
            </button>
          );
        })}

        {brilhos.map((brilho) => (
          <span
            key={brilho.id}
            aria-hidden="true"
            className={`absolute ${brilho.classePosicao} cat-sparkle-pop font-arcade text-[10px] text-[#F4E285] drop-shadow-[0_2px_0_#16261B]`}
          >
            +1 ★
          </span>
        ))}

        {minigameAtivado && (
          <div
            data-testid="cat-minigame-hud"
            className="pointer-events-auto fixed bottom-14 right-3 sm:bottom-5 sm:right-4 flex flex-col items-end gap-1.5"
          >
            {avisoAtivacao && (
              <p
                role="status"
                className="max-w-[260px] px-3 py-2 rounded-[4px] border-2 border-[#16261B] bg-[#153322] text-[#F4E285] font-hud text-[11px] leading-snug shadow-[2px_2px_0_#16261B]"
              >
                ★ MINIGAME ATIVADO! Ache mais {TOTAL_GATOS_SECRETOS - 1} gatos escondidos!
              </p>
            )}

            {dicaAtiva && (
              <p
                role="status"
                className="max-w-[240px] px-2.5 py-1.5 rounded-[4px] border-2 border-[#16261B] bg-[#F5F2DC] text-[#16261B] font-mono-ui text-[11px] leading-snug shadow-[2px_2px_0_#16261B]"
              >
                {dicaAtiva}
              </p>
            )}

            <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-[4px] border-2 border-[#16261B] bg-[#153322]/90 text-[#F4E285] shadow-[2px_2px_0_#16261B]">
              <img src="/images/secret-cat.gif" alt="" width={18} height={18} className="cat-sprite" />
              <span className="font-hud text-[11px] tracking-wide">
                {idsEncontrados.length}/{TOTAL_GATOS_SECRETOS}
              </span>

              {idsEncontrados.length < TOTAL_GATOS_SECRETOS ? (
                <button
                  type="button"
                  onClick={revelarDica}
                  aria-label="Pedir dica do próximo gato escondido"
                  title="Dica de onde está o próximo gato"
                  className="ml-0.5 px-1.5 py-0.5 rounded-[2px] border border-[#16261B] bg-[#A3D929] text-[#16261B] font-hud text-[10px] font-bold hover:brightness-105"
                >
                  ?
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => setMostrarModalVitoria(true)}
                  aria-label="Abrir recompensa dos 7 gatos"
                  className="ml-0.5 px-1.5 py-0.5 rounded-[2px] border border-[#16261B] bg-[#F4E285] text-[#16261B] font-hud text-[10px] font-bold hover:brightness-105"
                >
                  ★
                </button>
              )}
            </div>
          </div>
        )}
      </div>

      {mostrarModalVitoria && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="cat-victory-title"
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#0B1910]/70 backdrop-blur-[2px]"
        >
          <div className="w-full max-w-md forest-window-outer animate-card-enter">
            <span className="forest-corner-pin top-[-2px] left-[-2px]" />
            <span className="forest-corner-pin top-[-2px] right-[-2px]" />
            <span className="forest-corner-pin bottom-[-2px] left-[-2px]" />
            <span className="forest-corner-pin bottom-[-2px] right-[-2px]" />

            <div className="forest-window-inner">
              <div className="forest-titlebar flex items-center justify-between gap-2 px-4 py-2.5">
                <span className="font-hud text-xs text-[#F4E285]">★ SEGREDO DA FLORESTA ★</span>
                <button
                  type="button"
                  onClick={() => setMostrarModalVitoria(false)}
                  aria-label="Fechar janela da recompensa"
                  className="forest-focus p-1 rounded border border-[#CBE4CA]/40 text-[#F5F2DC] hover:bg-[#2F5E3B]"
                >
                  <IconeFechar className="w-3.5 h-3.5" />
                </button>
              </div>

              <div className="p-6 flex flex-col items-center text-center gap-4">
                <div className="p-3 rounded-[6px] border-2 border-[#16261B] bg-[#EFEAD1] shadow-[2px_2px_0_#16261B]">
                  <img
                    src="/images/secret-cat.gif"
                    alt="Gatinho Pixelado Animado"
                    width={64}
                    height={64}
                    className="cat-sprite mx-auto"
                  />
                </div>

                <div className="space-y-1.5">
                  <h2 id="cat-victory-title" className="font-display text-2xl font-bold text-[#16261B]">
                    Você encontrou todos os 7 gatos!
                  </h2>
                  <p className="font-mono-ui text-xs sm:text-sm text-[#4B5748] leading-relaxed">
                    Os gatinhos guardavam a trilha oficial de{" "}
                    <strong className="text-[#16261B]">Stardew Valley</strong> no YouTube.
                    Clique no botão abaixo quando quiser abrir a playlist!
                  </p>
                </div>

                <a
                  href={URL_PLAYLIST_STARDEW}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="forest-btn forest-btn-lime w-full px-4 text-xs sm:text-sm"
                >
                  <IconePlay className="w-4 h-4 shrink-0" />
                  <span>OUVIR PLAYLIST STARDEW VALLEY</span>
                  <IconeLinkExterno className="w-4 h-4 shrink-0" />
                </a>

                <div className="w-full flex items-center gap-2">
                  <button
                    type="button"
                    onClick={reiniciarCacada}
                    className="forest-btn forest-btn-forest flex-1 px-3 text-xs"
                  >
                    CAÇAR NOVAMENTE
                  </button>
                  <button
                    type="button"
                    onClick={() => setMostrarModalVitoria(false)}
                    className="forest-btn forest-btn-cream px-4 text-xs"
                  >
                    FECHAR
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
