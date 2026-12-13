"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { useReconhecimentoVoz } from "@/hooks/useReconhecimentoVoz";
import {
  FRASES_MUSICAIS,
  sortearFraseMusical,
  type FraseMusical,
} from "@/lib/frases-musicais";
import {
  IconeFechar,
  IconeMicrofone,
  IconeNotaMusical,
  IconeParar,
  IconePlay,
} from "./Icones";

interface PropsPainelBusca {
  consulta: string;
  aoAlterarConsulta: (valor: string) => void;
  aoEnviarLetra: (texto?: string) => void;
  desabilitado?: boolean;
  aoAlterarMicrofone?: (ouvindo: boolean) => void;
}

export function PainelBusca({
  consulta,
  aoAlterarConsulta,
  aoEnviarLetra,
  desabilitado = false,
  aoAlterarMicrofone,
}: PropsPainelBusca) {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const micCallbackRef = useRef(aoAlterarMicrofone);
  const [frase, setFrase] = useState<FraseMusical>(FRASES_MUSICAIS[0]);

  useEffect(() => {
    setFrase(sortearFraseMusical().frase);
  }, []);

  useEffect(() => {
    micCallbackRef.current = aoAlterarMicrofone;
  }, [aoAlterarMicrofone]);

  const voz = useReconhecimentoVoz({
    idioma: "pt-BR",
    aoTranscrever: (texto, finalizado) => {
      aoAlterarConsulta(texto.slice(0, 300));
      if (finalizado) inputRef.current?.focus();
    },
  });

  useEffect(() => {
    micCallbackRef.current?.(voz.ouvindo);
  }, [voz.ouvindo]);

  useEffect(() => {
    return () => {
      micCallbackRef.current?.(false);
    };
  }, []);

  const aoSubmeter = (e: FormEvent) => {
    e.preventDefault();
    if (voz.ouvindo) voz.pararEscuta();
    if (!desabilitado && consulta.trim().length >= 3) aoEnviarLetra();
  };

  const alternarMicrofone = () => {
    if (desabilitado) return;
    if (voz.ouvindo) voz.pararEscuta();
    else voz.iniciarEscuta();
  };

  return (
    <section
      aria-label="Identificar música por letra ou voz"
      className="w-full max-w-3xl mx-auto forest-window-outer animate-card-enter"
    >
      <span className="forest-corner-pin top-[-2px] left-[-2px]" />
      <span className="forest-corner-pin top-[-2px] right-[-2px]" />
      <span className="forest-corner-pin bottom-[-2px] left-[-2px]" />
      <span className="forest-corner-pin bottom-[-2px] right-[-2px]" />

      <div className="forest-window-inner">
        <div className="forest-titlebar flex items-center justify-between gap-2 px-4 sm:px-5 py-2.5">
          <IconeNotaMusical className="w-4 h-4 text-[#A3D929] shrink-0" />
          <h1 className="font-hud text-sm sm:text-base tracking-wide text-center">
            ◆ BUSCADOR DE MÚSICAS ◆
          </h1>
          <IconeNotaMusical className="w-4 h-4 text-[#A3D929] shrink-0" />
        </div>

        <form onSubmit={aoSubmeter} className="p-5 sm:p-7 flex flex-col gap-4 text-center">
          <p className="font-mono-ui text-xs sm:text-sm max-w-xl mx-auto text-[#16261B] leading-relaxed">
            Digite um trecho da letra ou dite pelo microfone para encontrar a música,
            os links oficiais e uma reação visual temática da época.
          </p>

          <label htmlFor="lyrics-search-input" className="sr-only">
            Digite um trecho da letra da música
          </label>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 p-1.5 bg-[#E7E2C5] border-2 border-[#16261B] rounded-[4px] shadow-[inset_0_2px_0_rgba(255,255,255,0.5)]">
            <div className="relative flex-1 flex items-center bg-white border-2 border-[#16261B] rounded-[3px] px-3 min-h-[52px] focus-within:ring-2 focus-within:ring-[#1F442C]">
              <input
                ref={inputRef}
                id="lyrics-search-input"
                type="text"
                value={consulta}
                maxLength={300}
                disabled={desabilitado}
                onChange={(e) => {
                  voz.limparErro();
                  aoAlterarConsulta(e.target.value);
                }}
                placeholder="Digite a letra ou fale no microfone (ex: 'E nessa loucura...')"
                className="w-full bg-transparent text-[#16261B] placeholder:text-[#667063] text-sm font-mono-ui focus:outline-none pr-8"
              />
              {consulta.length > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    voz.limparErro();
                    aoAlterarConsulta("");
                    inputRef.current?.focus();
                  }}
                  aria-label="Limpar texto"
                  className="forest-focus absolute right-2 inline-flex items-center justify-center w-8 h-8 rounded border border-[#16261B] bg-[#EFEAD1] text-[#16261B] hover:bg-[#E4DCC0] cursor-pointer"
                >
                  <IconeFechar className="w-4 h-4" />
                </button>
              )}
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={desabilitado}
                onClick={alternarMicrofone}
                aria-pressed={voz.ouvindo}
                aria-label={voz.ouvindo ? "Parar ditado por voz" : "Falar ou cantar letra pelo microfone"}
                title={
                  voz.ouvindo
                    ? "Clique para finalizar a captura de voz"
                    : "Ditar trecho da música pelo microfone (edite antes de enviar)"
                }
                className={`forest-btn forest-btn-mic w-[52px] h-[52px] shrink-0 ${
                  voz.ouvindo ? "animate-mic-pulse" : ""
                }`}
              >
                {voz.ouvindo ? <IconeParar className="w-5 h-5" /> : <IconeMicrofone className="w-5 h-5" />}
              </button>

              <button
                type="submit"
                disabled={desabilitado || consulta.trim().length < 3}
                className="forest-btn forest-btn-lime flex-1 sm:flex-initial px-5 h-[52px] text-xs sm:text-sm"
              >
                <IconePlay className="w-3.5 h-3.5" />
                <span>RUN.EXE</span>
              </button>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono-ui px-1">
            <span className="text-[#4B5748] text-left uppercase">
              {voz.ouvindo
                ? "OUVINDO... FALE O TRECHO PARA REVISAR ACIMA ANTES DE ENVIAR."
                : "DICA: QUANTO MAIS PALAVRAS DO REFRÃO, MAIOR A PRECISÃO."}
            </span>
            <span className={`font-hud ${consulta.length > 260 ? "text-[#C53030]" : "text-[#1F442C]"}`}>
              [ {consulta.length} / 300 ]
            </span>
          </div>

          {voz.ouvindo && (
            <div
              role="status"
              aria-live="polite"
              className="w-full px-3 py-2 rounded-[4px] border-2 border-[#16261B] bg-[#153322] text-white font-mono-ui text-xs text-left flex items-center justify-between gap-2"
            >
              <span>
                CAPTURANDO VOZ:{" "}
                <strong className="text-[#F4E285]">
                  {voz.transcricaoParcial || "Aguardando fala no microfone..."}
                </strong>
              </span>
              <button
                type="button"
                onClick={voz.pararEscuta}
                className="px-2.5 py-1 bg-[#A3D929] text-[#16261B] font-hud rounded-[3px] border border-[#16261B] cursor-pointer shrink-0"
              >
                PARAR
              </button>
            </div>
          )}

          {voz.mensagemErro && (
            <div
              role="alert"
              className="w-full px-3 py-2 rounded-[4px] border-2 border-[#16261B] bg-[#FDECEA] text-[#16261B] font-mono-ui text-xs text-left flex items-start justify-between gap-2"
            >
              <span>{voz.mensagemErro}</span>
              <button
                type="button"
                onClick={voz.limparErro}
                aria-label="Fechar aviso do microfone"
                className="px-2.5 py-1 bg-[#FAF7E8] text-[#16261B] font-hud rounded-[3px] border border-[#16261B] cursor-pointer shrink-0"
              >
                OK
              </button>
            </div>
          )}

          <aside
            aria-label="Inspiração musical"
            data-testid="music-quote-box"
            className="forest-inset-box px-4 py-3 text-left flex items-start gap-3"
          >
            <IconeNotaMusical className="w-4 h-4 text-[#1F442C] shrink-0 mt-0.5" />
            <div className="space-y-1">
              <p className="font-mono-ui text-xs sm:text-[13px] italic text-[#16261B] leading-relaxed">
                “{frase.texto}”
              </p>
              <p className="font-hud text-[10px] text-[#4B5748] tracking-wide">
                — {frase.autor}
              </p>
            </div>
          </aside>
        </form>
      </div>
    </section>
  );
}
