"use client";

import { useEffect, useState } from "react";
import { IconeDisquete, IconeNotaMusical } from "./Icones";

const DICAS_CARREGAMENTO = [
  "Buscando faixa e validando correspondência entre título e artista...",
  "Consultando ano de lançamento original para evitar confusão com coletâneas.",
  "Selecionando reação visual coerente com o artista e o clima da música...",
];

export function TelaCarregamento() {
  const [etapa, setEtapa] = useState(1);

  useEffect(() => {
    const t1 = window.setTimeout(() => setEtapa(2), 900);
    const t2 = window.setTimeout(() => setEtapa(3), 2400);
    return () => {
      window.clearTimeout(t1);
      window.clearTimeout(t2);
    };
  }, []);

  const blocosPreenchidos = etapa === 1 ? 4 : etapa === 2 ? 7 : 9;
  const percentual = blocosPreenchidos * 10;

  return (
    <section
      aria-label="Carregando identificação musical"
      className="w-full max-w-2xl mx-auto forest-window-outer animate-card-enter"
    >
      <span className="forest-corner-pin top-[-2px] left-[-2px]" />
      <span className="forest-corner-pin top-[-2px] right-[-2px]" />
      <span className="forest-corner-pin bottom-[-2px] left-[-2px]" />
      <span className="forest-corner-pin bottom-[-2px] right-[-2px]" />

      <div className="forest-window-inner">
        <div className="forest-titlebar flex items-center justify-between gap-2 px-4 sm:px-5 py-2.5">
          <IconeDisquete className="w-4 h-4 text-[#A3D929] shrink-0" />
          <span className="font-hud text-xs sm:text-sm tracking-wide">
            ◆ PROCESSANDO_FAIXA.EXE ◆
          </span>
          <IconeNotaMusical className="w-4 h-4 text-[#A3D929] shrink-0" />
        </div>

        <div className="p-6 sm:p-8 flex flex-col items-center gap-5 text-center">
          <div className="space-y-1">
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#16261B]">
              {`PROCESSANDO FAIXA... (${percentual}%)`}
            </h2>
            <p className="font-mono-ui text-xs sm:text-sm text-[#4B5748]">
              Identificando música pela letra...
            </p>
          </div>

          <div className="w-full max-w-lg flex items-center gap-2.5">
            <div
              role="progressbar"
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={percentual}
              className="flex-1 p-1.5 border-2 border-[#16261B] grid grid-cols-10 gap-1 bg-[#16261B] rounded-[4px] shadow-[2px_2px_0_rgba(0,0,0,0.2)]"
            >
              {Array.from({ length: 10 }).map((_, i) => (
                <div
                  key={i}
                  className={`h-5 rounded-[2px] transition-colors duration-200 ${
                    i < blocosPreenchidos ? "bg-[#8CD428]" : "bg-[#2C3A2F]"
                  }`}
                />
              ))}
            </div>
            <span className="font-hud text-sm font-bold text-[#16261B] shrink-0">
              {percentual}%
            </span>
          </div>

          <ul className="w-full max-w-lg forest-inset-box p-4 text-left space-y-2 font-mono-ui text-xs sm:text-sm">
            <li className="text-[#3C8A2E] font-bold">[ OK ] Trecho de letra recebido</li>
            <li className={etapa >= 2 ? "text-[#3C8A2E] font-bold" : "text-[#1F442C] font-bold"}>
              {etapa >= 2 ? "[ OK ]" : "[ >> ]"} Validando artista, ano original e links...
            </li>
            <li className={etapa >= 3 ? "text-[#16261B] font-bold" : "text-[#6D7366]"}>
              {etapa >= 3 ? "[ >> ]" : "[    ]"} Selecionando reação visual coerente com a música...
            </li>
          </ul>

          <p className="font-mono-ui text-xs text-[#4B5748]">{DICAS_CARREGAMENTO[etapa - 1]}</p>
        </div>
      </div>
    </section>
  );
}
