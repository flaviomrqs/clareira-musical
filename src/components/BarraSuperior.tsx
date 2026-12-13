"use client";

import type { VisaoAtiva } from "@/types/interface";
import {
  IconeFitaK7,
  IconeHistorico,
  IconePlay,
  IconeVolume,
  IconeVolumeMudo,
} from "./Icones";

interface PropsBarraSuperior {
  visaoAtiva: VisaoAtiva;
  totalHistorico: number;
  somAtivo: boolean;
  volume: number;
  musicaTocando: boolean;
  aguardandoInteracao: boolean;
  aoSelecionarBusca: () => void;
  aoSelecionarHistorico: () => void;
  aoAlternarSom: () => void;
  aoAlterarVolume: (volume: number) => void;
}

const ALTURAS_EQUALIZADOR = [10, 14, 11, 15, 9, 13];

export function BarraSuperior({
  visaoAtiva,
  totalHistorico,
  somAtivo,
  volume,
  musicaTocando,
  aguardandoInteracao,
  aoSelecionarBusca,
  aoSelecionarHistorico,
  aoAlternarSom,
  aoAlterarVolume,
}: PropsBarraSuperior) {
  const percentualVolume = Math.round((somAtivo ? volume : 0) * 100);
  const rotuloSom = somAtivo ? "SOUND: ON" : "SOUND: OFF";
  const tituloSom = !somAtivo
    ? "Ativar trilha calma da floresta 16-bit"
    : aguardandoInteracao
      ? "Clique para liberar a trilha da floresta 16-bit"
      : musicaTocando
        ? "Pausar trilha da floresta 16-bit"
        : "Trilha em pausa temporária durante áudio ou prévia";

  return (
    <header className="w-full max-w-5xl mx-auto space-y-2">
      <div className="forest-window-outer">
        <span className="forest-corner-pin top-[-2px] left-[-2px]" />
        <span className="forest-corner-pin top-[-2px] right-[-2px]" />
        <span className="forest-corner-pin bottom-[-2px] left-[-2px]" />
        <span className="forest-corner-pin bottom-[-2px] right-[-2px]" />

        <div className="forest-hud-bar flex flex-wrap items-center justify-between gap-3 px-3.5 sm:px-5 py-2.5">
          <button
            type="button"
            onClick={aoSelecionarBusca}
            className="forest-focus inline-flex items-center gap-2.5 text-left cursor-pointer"
          >
            <IconeFitaK7 className="w-9 h-8 shrink-0" />
            <span>
              <span className="block font-hud text-sm sm:text-base font-bold tracking-wide text-[#F4E285]">
                ★ CLAREIRA MUSICAL ★
              </span>
              <span className="block font-mono-ui text-[10px] sm:text-[11px] text-[#CBE4CA]">
                16-BIT ADVENTURE EDITION
              </span>
            </span>
          </button>

          <nav aria-label="Navegação principal" className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              aria-current={visaoAtiva === "busca" ? "page" : undefined}
              onClick={aoSelecionarBusca}
              className={`forest-btn px-3.5 sm:px-4 text-xs min-h-[40px] ${
                visaoAtiva === "busca" ? "forest-btn-lime" : "forest-btn-forest"
              }`}
            >
              <IconePlay className="w-3 h-3" />
              <span>BUSCAR</span>
            </button>

            <button
              type="button"
              aria-current={visaoAtiva === "historico" ? "page" : undefined}
              onClick={aoSelecionarHistorico}
              className={`forest-btn px-3.5 sm:px-4 text-xs min-h-[40px] ${
                visaoAtiva === "historico" ? "forest-btn-lime" : "forest-btn-forest"
              }`}
            >
              <IconeHistorico className="w-3.5 h-3.5" />
              <span>HISTÓRICO{totalHistorico > 0 ? ` (${totalHistorico})` : ""}</span>
            </button>
          </nav>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={aoAlternarSom}
              aria-pressed={somAtivo}
              aria-label={tituloSom}
              title={tituloSom}
              className={`forest-btn px-3 text-[11px] min-h-[40px] ${
                somAtivo ? "forest-btn-forest-dark" : "forest-btn-forest"
              }`}
            >
              {somAtivo ? (
                <IconeVolume className="w-3.5 h-3.5 text-[#F4E285] shrink-0" />
              ) : (
                <IconeVolumeMudo className="w-3.5 h-3.5 text-[#CBE4CA] shrink-0" />
              )}

              <span className="flex flex-col items-start leading-none gap-1">
                <span className="font-hud text-[10px] sm:text-[11px] tracking-wide">{rotuloSom}</span>
                <span className="flex items-end gap-[3px] h-[12px]" aria-hidden="true">
                  {ALTURAS_EQUALIZADOR.map((altura, idx) => (
                    <span
                      key={idx}
                      className={`w-[3px] rounded-[1px] ${
                        musicaTocando
                          ? "bg-[#A3D929] forest-eq-bar"
                          : somAtivo
                            ? "bg-[#F4E285]/70"
                            : "bg-[#CBE4CA]/30"
                      }`}
                      style={{
                        height: `${somAtivo ? Math.min(12, altura - 2) : 4}px`,
                        animationDelay: `${idx * 0.14}s`,
                      }}
                    />
                  ))}
                </span>
              </span>
            </button>

            <div className="flex items-center gap-2 px-2.5 py-1.5 min-h-[40px] rounded-[4px] border-2 border-[#16261B] bg-[#153322]">
              <label htmlFor="forest-bgm-volume" className="sr-only">
                Volume da música ambiente
              </label>
              <input
                id="forest-bgm-volume"
                type="range"
                min={0}
                max={100}
                step={5}
                value={percentualVolume}
                aria-label={`Volume da música ambiente: ${percentualVolume}%`}
                title={`Volume da música ambiente: ${percentualVolume}%`}
                onChange={(e) => aoAlterarVolume(Number(e.target.value) / 100)}
                className="forest-volume-slider w-16 sm:w-20"
                style={{
                  background: `linear-gradient(90deg, #A3D929 ${percentualVolume}%, #102418 ${percentualVolume}%)`,
                }}
              />
              <span className="font-hud text-[10px] text-[#F4E285] w-8 text-right tabular-nums">
                {percentualVolume}%
              </span>
            </div>
          </div>
        </div>
      </div>

      {somAtivo && volume > 0 && aguardandoInteracao && (
        <div className="flex justify-end">
          <button
            type="button"
            onClick={aoAlternarSom}
            className="forest-footer-pill px-3 py-1 font-mono-ui text-[11px] text-[#F4E285] animate-pulse"
          >
            ♪ Clique em qualquer lugar para liberar a música 16-bit
          </button>
        </div>
      )}
    </header>
  );
}
