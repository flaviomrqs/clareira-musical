"use client";

import { useState } from "react";
import { ITENS_INICIAIS_HISTORICO } from "@/hooks/useHistoricoPesquisas";
import type { RegistroHistorico } from "@/types/interface";
import { IconeFechar, IconeHistorico, IconePlay, IconeVinil } from "./Icones";

interface PropsPainelHistorico {
  registros: RegistroHistorico[];
  aoAbrirRegistro: (registro: RegistroHistorico) => void;
  aoRemoverRegistro: (id: string) => void;
  aoVoltarBusca: () => void;
}

function formatarDataHistorico(iso: string): string {
  try {
    return new Date(iso).toLocaleString("pt-BR", {
      day: "2-digit",
      month: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
    });
  } catch {
    return "";
  }
}

export function PainelHistorico({
  registros,
  aoAbrirRegistro,
  aoRemoverRegistro,
  aoVoltarBusca,
}: PropsPainelHistorico) {
  const [mostrarTodos, setMostrarTodos] = useState(false);
  const [capasFalhas, setCapasFalhas] = useState<Record<string, boolean>>({});

  const visiveis = mostrarTodos ? registros : registros.slice(0, ITENS_INICIAIS_HISTORICO);
  const ocultos = Math.max(0, registros.length - ITENS_INICIAIS_HISTORICO);

  return (
    <section
      aria-label="Histórico de músicas pesquisadas"
      className="w-full max-w-4xl mx-auto forest-window-outer animate-card-enter"
    >
      <span className="forest-corner-pin top-[-2px] left-[-2px]" />
      <span className="forest-corner-pin top-[-2px] right-[-2px]" />
      <span className="forest-corner-pin bottom-[-2px] left-[-2px]" />
      <span className="forest-corner-pin bottom-[-2px] right-[-2px]" />

      <div className="forest-window-inner">
        <div className="forest-titlebar flex items-center justify-between gap-3 px-4 sm:px-5 py-2.5">
          <IconeHistorico className="w-4 h-4 text-[#A3D929] shrink-0" />
          <span className="font-hud text-xs sm:text-sm tracking-wide text-center">
            ◆ HISTÓRICO DE PESQUISAS ◆
          </span>
          <span className="font-hud text-[11px] text-[#F4E285] shrink-0">
            {registros.length} {registros.length === 1 ? "ITEM" : "ITENS"}
          </span>
        </div>

        <div className="p-5 sm:p-7 space-y-4">
          {registros.length === 0 ? (
            <div className="forest-inset-box p-6 text-center space-y-4">
              <p className="font-display text-xl sm:text-2xl font-bold text-[#16261B]">
                Nenhuma música no histórico ainda
              </p>
              <p className="font-mono-ui text-xs sm:text-sm text-[#4B5748] max-w-md mx-auto">
                Pesquise uma música por trecho de letra ou voz. As músicas identificadas
                aparecerão salvas aqui para acesso rápido.
              </p>
              <button type="button" onClick={aoVoltarBusca} className="forest-btn forest-btn-lime px-5 text-xs sm:text-sm">
                <IconePlay className="w-3.5 h-3.5" />
                <span>BUSCAR MÚSICA</span>
              </button>
            </div>
          ) : (
            <>
              <div className="space-y-3">
                {visiveis.map((registro) => {
                  const { musica } = registro.resultado;
                  const rotuloEpoca = musica.anoLancamento
                    ? `${musica.decada === "classic" ? "CLÁSSICO" : `ANOS ${musica.decada.slice(2, 4)}`} • ${musica.anoLancamento}`
                    : "CLÁSSICO";

                  return (
                    <article
                      key={registro.id}
                      className="forest-inset-box p-3 sm:p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                    >
                      <div className="min-w-0 flex items-center gap-3.5">
                        <div className="w-14 h-14 shrink-0 border-2 border-[#16261B] rounded-[3px] bg-white overflow-hidden flex items-center justify-center">
                          {musica.capa && !capasFalhas[registro.id] ? (
                            <img
                              src={musica.capa}
                              alt={`Capa de ${musica.titulo}`}
                              onError={() => setCapasFalhas((prev) => ({ ...prev, [registro.id]: true }))}
                              className="w-full h-full object-cover"
                            />
                          ) : (
                            <IconeVinil className="w-10 h-10" />
                          )}
                        </div>

                        <div className="min-w-0 space-y-1">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span className="inline-block px-2 py-0.5 text-[10px] font-hud font-bold border border-[#16261B] rounded-[2px] bg-[#F4DF74] text-[#16261B]">
                              {rotuloEpoca}
                            </span>
                            {musica.climaSemantico && (
                              <span className="inline-block px-2 py-0.5 text-[10px] font-hud border border-[#968F6D] rounded-[2px] bg-[#FAF7E8] text-[#1E5C75]">
                                {musica.climaSemantico}
                              </span>
                            )}
                            <span className="font-mono-ui text-[10px] text-[#4B5748]">
                              {formatarDataHistorico(registro.pesquisadoEm)}
                            </span>
                          </div>

                          <h3 className="font-display text-lg sm:text-xl font-bold text-[#16261B] leading-tight truncate">
                            {musica.titulo}
                          </h3>
                          <p className="font-mono-ui text-xs font-bold text-[#1E5C75] truncate">
                            {musica.artista}
                            {musica.album ? ` • ${musica.album}` : ""}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={() => aoAbrirRegistro(registro)}
                          className="forest-btn forest-btn-lime flex-1 sm:flex-initial px-3.5 text-xs"
                        >
                          <IconePlay className="w-3.5 h-3.5" />
                          <span>ABRIR RESULTADO</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => aoRemoverRegistro(registro.id)}
                          aria-label={`Remover ${musica.titulo} do histórico`}
                          title="Remover do histórico"
                          className="forest-btn forest-btn-cream w-[44px] px-0"
                        >
                          <IconeFechar className="w-4 h-4" />
                        </button>
                      </div>
                    </article>
                  );
                })}
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                {ocultos > 0 ? (
                  <button
                    type="button"
                    onClick={() => setMostrarTodos((prev) => !prev)}
                    className="forest-btn forest-btn-forest px-4 text-xs"
                  >
                    <span>
                      {mostrarTodos ? "EXIBIR MENOS" : `EXIBIR MAIS MÚSICAS (+${ocultos})`}
                    </span>
                  </button>
                ) : (
                  <span className="font-mono-ui text-xs text-[#4B5748]">
                    Mostrando todas as músicas salvas ({registros.length}).
                  </span>
                )}

                <button type="button" onClick={aoVoltarBusca} className="forest-btn forest-btn-cream px-4 text-xs">
                  <span>VOLTAR À BUSCA</span>
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    </section>
  );
}
