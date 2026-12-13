"use client";

import type { EstadoErroInterface } from "@/types/interface";
import { IconeAlerta, IconeCaveira, IconePlay } from "./Icones";

interface PropsAvisoErro {
  modo: "nao_encontrado" | "erro";
  erro?: EstadoErroInterface | null;
  aoTentarNovamente: () => void;
}

export function AvisoErro({ modo, erro, aoTentarNovamente }: PropsAvisoErro) {
  if (modo === "nao_encontrado") {
    return (
      <section
        aria-label="Música não encontrada"
        className="w-full max-w-2xl mx-auto forest-window-outer animate-card-enter"
      >
        <span className="forest-corner-pin top-[-2px] left-[-2px]" />
        <span className="forest-corner-pin top-[-2px] right-[-2px]" />
        <span className="forest-corner-pin bottom-[-2px] left-[-2px]" />
        <span className="forest-corner-pin bottom-[-2px] right-[-2px]" />

        <div className="bg-[#15241B] text-[#F5F2DC] border-2 border-[#16261B] rounded-[2px] p-6 sm:p-8 flex flex-col items-center text-center gap-5">
          <IconeCaveira className="w-12 h-12" />

          <div className="space-y-2">
            <h2 className="font-arcade text-sm sm:text-base text-[#FF8A9B] leading-relaxed">
              NÃO FOI POSSÍVEL CONFIRMAR ESTA MÚSICA
            </h2>
            <p className="font-mono-ui text-xs sm:text-sm text-[#DCE7D8] max-w-md">
              Não encontramos uma correspondência segura entre música e artista nas bases consultadas.
            </p>
          </div>

          <ul className="w-full max-w-md bg-[#1F3427] border border-[#3B5E47] rounded-[4px] p-4 text-left space-y-1.5 font-mono-ui text-xs text-[#E8F0E4]">
            <li>• Digite pelo menos 5 palavras do refrão (ou título + artista).</li>
            <li>• Confira a grafia ou remova termos que não pertencem à letra.</li>
            <li>• Ao usar o microfone, revise o texto reconhecido antes de enviar.</li>
          </ul>

          <button type="button" onClick={aoTentarNovamente} className="forest-btn forest-btn-lime px-5 text-xs">
            <IconePlay className="w-3.5 h-3.5" />
            <span>NOVA BUSCA</span>
          </button>
        </div>
      </section>
    );
  }

  const estadoErro: EstadoErroInterface = erro ?? {
    tipo: "PROVEDOR_INDISPONIVEL",
    rotuloCodigo: "ERRO DE CONEXÃO",
    titulo: "Falha ao consultar serviços musicais",
    mensagem: "Não foi possível completar a solicitação agora.",
    dica: "Aguarde alguns segundos e tente novamente.",
  };

  return (
    <section role="alert" className="w-full max-w-2xl mx-auto forest-window-outer animate-card-enter">
      <span className="forest-corner-pin top-[-2px] left-[-2px]" />
      <span className="forest-corner-pin top-[-2px] right-[-2px]" />
      <span className="forest-corner-pin bottom-[-2px] left-[-2px]" />
      <span className="forest-corner-pin bottom-[-2px] right-[-2px]" />

      <div className="forest-window-inner">
        <div className="forest-titlebar flex items-center justify-center px-4 py-2">
          <span className="font-hud text-xs text-[#F4E285]">◆ {estadoErro.rotuloCodigo} ◆</span>
        </div>

        <div className="p-6 space-y-4">
          <div className="flex items-start gap-3">
            <span className="shrink-0 mt-0.5 text-[#D9483B]">
              <IconeAlerta className="w-6 h-6" />
            </span>
            <div className="space-y-1">
              <h2 className="font-display text-xl sm:text-2xl font-bold text-[#16261B]">{estadoErro.titulo}</h2>
              <p className="font-mono-ui text-xs sm:text-sm text-[#16261B]">{estadoErro.mensagem}</p>
              <p className="font-mono-ui text-xs text-[#4B5748]">{estadoErro.dica}</p>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row gap-2.5 pt-1">
            <button type="button" onClick={aoTentarNovamente} className="forest-btn forest-btn-lime px-5 text-xs">
              <IconePlay className="w-3.5 h-3.5" />
              <span>VOLTAR À BUSCA</span>
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
