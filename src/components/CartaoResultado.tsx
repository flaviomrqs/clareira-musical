"use client";

import { useEffect, useRef, useState } from "react";
import { construirItemCartaoRetro } from "@/services/midia/cartao-retro";
import type { DadosIdentificacao } from "@/types/interface";
import type { ItemMidia } from "@/types/musica";
import {
  IconeAtualizar,
  IconeLinkExterno,
  IconeNotaMusical,
  IconeParar,
  IconePlay,
  IconeSpotify,
  IconeVinil,
  IconeVolume,
} from "./Icones";

interface PropsCartaoResultado {
  dados: DadosIdentificacao;
  sorteandoMidia: boolean;
  aoSortearOutraMidia: () => void;
  aoVoltar: () => void;
  aoAlterarPreviaTocando?: (tocando: boolean) => void;
}

export function CartaoResultado({
  dados,
  sorteandoMidia,
  aoSortearOutraMidia,
  aoVoltar,
  aoAlterarPreviaTocando,
}: PropsCartaoResultado) {
  const { musica, midia } = dados;
  const [capaFalhou, setCapaFalhou] = useState(false);
  const [midiaFalhou, setMidiaFalhou] = useState(false);
  const [tocandoPrevia, setTocandoPrevia] = useState(false);
  const [carregandoPrevia, setCarregandoPrevia] = useState(false);
  const [erroPrevia, setErroPrevia] = useState<string | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const callbackPreviaRef = useRef(aoAlterarPreviaTocando);

  useEffect(() => {
    callbackPreviaRef.current = aoAlterarPreviaTocando;
  }, [aoAlterarPreviaTocando]);

  useEffect(() => {
    callbackPreviaRef.current?.(tocandoPrevia);
  }, [tocandoPrevia]);

  useEffect(() => {
    setMidiaFalhou(false);
  }, [midia?.id, midia?.url]);

  useEffect(() => {
    setCapaFalhou(false);
    setTocandoPrevia(false);
    setCarregandoPrevia(false);
    setErroPrevia(null);
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.src = "";
      audioRef.current = null;
    }
  }, [musica.titulo, musica.artista, musica.urlPrevia]);

  useEffect(() => {
    return () => {
      callbackPreviaRef.current?.(false);
      if (audioRef.current) {
        audioRef.current.pause();
        audioRef.current.src = "";
        audioRef.current = null;
      }
    };
  }, []);

  const alternarPrevia = () => {
    if (!musica.urlPrevia) return;
    if (!audioRef.current) {
      const audio = new Audio(musica.urlPrevia);
      audio.preload = "auto";
      audio.onended = () => {
        setTocandoPrevia(false);
        setCarregandoPrevia(false);
      };
      audio.onplaying = () => {
        setTocandoPrevia(true);
        setCarregandoPrevia(false);
        setErroPrevia(null);
      };
      audio.onpause = () => {
        setTocandoPrevia(false);
        setCarregandoPrevia(false);
      };
      audio.onerror = () => {
        setTocandoPrevia(false);
        setCarregandoPrevia(false);
        setErroPrevia(
          "Não foi possível reproduzir a prévia neste navegador. Use 'OUVIR NO SPOTIFY' ou 'APPLE MUSIC'."
        );
      };
      audioRef.current = audio;
    }

    const audio = audioRef.current;
    if (tocandoPrevia) {
      audio.pause();
      setTocandoPrevia(false);
      setCarregandoPrevia(false);
    } else {
      setErroPrevia(null);
      setCarregandoPrevia(true);
      if (audio.ended) audio.currentTime = 0;
      void audio
        .play()
        .then(() => {
          setTocandoPrevia(true);
          setCarregandoPrevia(false);
        })
        .catch(() => {
          setTocandoPrevia(false);
          setCarregandoPrevia(false);
          setErroPrevia(
            "Não foi possível reproduzir a prévia neste navegador. Use 'OUVIR NO SPOTIFY' ou 'APPLE MUSIC'."
          );
        });
    }
  };

  const rotuloEpoca = musica.anoLancamento
    ? `${musica.decada === "classic" ? "CLÁSSICO" : `ANOS ${musica.decada.slice(2, 4)}`} • ${musica.anoLancamento}`
    : "CLÁSSICO ATEMPORAL";

  const midiaAtiva: ItemMidia =
    midia && !midiaFalhou
      ? midia
      : construirItemCartaoRetro({
          titulo: musica.titulo,
          artista: musica.artista,
          anoLancamento: musica.anoLancamento,
          decada: musica.decada,
        });

  const seloMidia =
    midiaAtiva.tipo === "cartao-retro"
      ? `CARD TEMÁTICO • ${musica.decada.toUpperCase()}`
      : midiaAtiva.tipo === "gif"
        ? `REAÇÃO ANIMADA • ${midiaAtiva.correspondeEpoca ? musica.decada.toUpperCase() : "ARTISTA"}`
        : midiaAtiva.fonte === "klipy"
          ? `ILUSTRAÇÃO • ${midiaAtiva.correspondeEpoca ? musica.decada.toUpperCase() : "ARTISTA"}`
          : `MÍDIA DA ÉPOCA • ${musica.decada.toUpperCase()}`;

  return (
    <section
      aria-label="Resultado da identificação musical"
      className="w-full max-w-5xl mx-auto forest-window-outer animate-card-enter"
    >
      <span className="forest-corner-pin top-[-2px] left-[-2px]" />
      <span className="forest-corner-pin top-[-2px] right-[-2px]" />
      <span className="forest-corner-pin bottom-[-2px] left-[-2px]" />
      <span className="forest-corner-pin bottom-[-2px] right-[-2px]" />

      <div className="forest-window-inner">
        <div className="forest-titlebar flex flex-wrap items-center justify-between gap-2 px-4 sm:px-6 py-2.5">
          <div className="flex items-center gap-2">
            <IconeNotaMusical className="w-4 h-4 text-[#A3D929] shrink-0" />
            <span className="font-hud text-xs sm:text-sm tracking-wide">
              ◆ TRACK_INFO.DAT — MATCH VERIFICADO ◆
            </span>
          </div>
          <span className="font-mono-ui text-[11px] text-[#CBE4CA]">
            Fontes: {musica.fontesUsadas.join(" + ")}
          </span>
        </div>

        <div className="p-5 sm:p-7 grid grid-cols-1 md:grid-cols-[1.15fr_1fr] gap-6 items-stretch">
          <div className="min-w-0 flex flex-col justify-between gap-5">
            <div className="space-y-4">
              <div className="flex items-start gap-4">
                <div className="w-20 h-20 sm:w-24 sm:h-24 shrink-0 border-2 border-[#16261B] rounded-[4px] bg-white overflow-hidden flex items-center justify-center shadow-[2px_2px_0_#16261B]">
                  {musica.capa && !capaFalhou ? (
                    <img
                      src={musica.capa}
                      alt={`Capa do álbum de ${musica.titulo}`}
                      onError={() => setCapaFalhou(true)}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <IconeVinil className="w-14 h-14" />
                  )}
                </div>

                <div className="min-w-0 space-y-1.5">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="inline-block px-2.5 py-0.5 text-[11px] font-hud font-bold border border-[#16261B] rounded-[3px] bg-[#F4DF74] text-[#16261B]">
                      {rotuloEpoca}
                    </span>
                    {musica.climaSemantico && (
                      <span className="inline-block px-2 py-0.5 text-[10px] font-hud font-bold border border-[#968F6D] rounded-[3px] bg-[#EFEAD1] text-[#1E5C75]">
                        {musica.climaSemantico}
                      </span>
                    )}
                  </div>
                  <h2 className="font-display text-2xl sm:text-3xl font-bold leading-tight text-[#16261B] break-words">
                    {musica.titulo}
                  </h2>
                  <p className="font-mono-ui text-sm sm:text-base font-bold text-[#1E5C75]">
                    {musica.artista}
                  </p>
                  {musica.album && (
                    <p className="font-mono-ui text-xs text-[#4B5748]">
                      Álbum: {musica.album}
                      {musica.anoLancamento ? ` (${musica.anoLancamento})` : ""}
                    </p>
                  )}
                </div>
              </div>

              <div className="flex items-center gap-1.5" aria-hidden="true">
                {Array.from({ length: 10 }).map((_, idx) => (
                  <span
                    key={idx}
                    className={`h-2.5 flex-1 max-w-[18px] rounded-[2px] border border-[#16261B] ${
                      idx < 9 ? "bg-[#5CC944]" : "bg-[#8F9689]"
                    }`}
                  />
                ))}
                <span className="ml-1 font-hud text-[11px] text-[#327323]">MATCH!</span>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {musica.urlSpotify && (
                <a
                  href={musica.urlSpotify}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="forest-btn forest-btn-spotify px-3.5 text-xs"
                >
                  <IconeSpotify className="w-4 h-4 shrink-0" />
                  <span>OUVIR NO SPOTIFY</span>
                  <IconeLinkExterno className="w-3.5 h-3.5 shrink-0" />
                </a>
              )}

              {musica.urlOuvir && !musica.idFaixaSpotify && (
                <a
                  href={musica.urlOuvir}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="forest-btn forest-btn-apple px-3.5 text-xs"
                >
                  <IconePlay className="w-3.5 h-3.5 shrink-0" />
                  <span>
                    {musica.provedorOuvir?.includes("Apple") ? "APPLE MUSIC" : "OUVIR FAIXA"}
                  </span>
                  <IconeLinkExterno className="w-3.5 h-3.5 shrink-0" />
                </a>
              )}

              {musica.urlPrevia ? (
                <button
                  type="button"
                  aria-pressed={tocandoPrevia}
                  onClick={alternarPrevia}
                  className="forest-btn forest-btn-cream px-3.5 text-xs"
                >
                  {tocandoPrevia ? (
                    <IconeParar className="w-4 h-4 shrink-0" />
                  ) : (
                    <IconeVolume className="w-4 h-4 shrink-0" />
                  )}
                  <span>
                    {tocandoPrevia ? "PAUSAR PRÉVIA" : carregandoPrevia ? "CARREGANDO..." : "PRÉVIA 30S"}
                  </span>
                </button>
              ) : (
                <span className="inline-flex items-center justify-center min-h-[44px] px-3 py-1.5 text-[11px] font-mono-ui border-2 border-dashed border-[#968F6D] rounded-[4px] text-[#4B5748] bg-[#EFEAD1] text-center">
                  Prévia de 30s indisponível
                </span>
              )}

              <button
                type="button"
                onClick={aoVoltar}
                className="forest-btn forest-btn-forest-dark px-3.5 text-xs"
              >
                <IconeAtualizar className="w-3.5 h-3.5 shrink-0" />
                <span>NOVA BUSCA</span>
              </button>
            </div>

            {erroPrevia && (
              <p
                role="status"
                className="font-mono-ui text-xs px-3 py-1.5 rounded-[4px] border border-[#16261B] bg-[#F4DF74] text-[#16261B]"
              >
                {erroPrevia}
              </p>
            )}

            {musica.idFaixaSpotify && (
              <div className="pt-1">
                <iframe
                  src={`https://open.spotify.com/embed/track/${encodeURIComponent(musica.idFaixaSpotify)}?utm_source=generator`}
                  width="100%"
                  height="80"
                  allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture"
                  loading="lazy"
                  title={`Player do Spotify para ${musica.titulo} de ${musica.artista}`}
                  className="w-full rounded-[4px] border-2 border-[#16261B] bg-black"
                />
              </div>
            )}
          </div>

          <div className="min-w-0 forest-inset-box flex flex-col justify-between gap-3 p-4 overflow-hidden">
            <div className="flex items-center justify-between gap-2">
              <span className="font-hud text-[11px] font-bold text-[#16261B]">{seloMidia}</span>
              <button
                type="button"
                disabled={sorteandoMidia}
                onClick={aoSortearOutraMidia}
                className="forest-btn forest-btn-cream min-h-[36px] px-2.5 py-1 text-[11px]"
              >
                <IconeAtualizar className="w-3.5 h-3.5" />
                <span>{sorteandoMidia ? "SORTEANDO..." : "OUTRA MÍDIA"}</span>
              </button>
            </div>

            <div className="relative w-full min-h-[220px] max-h-[300px] rounded-[4px] border-2 border-[#16261B] bg-[#16261B] overflow-hidden flex items-center justify-center">
              <img
                src={midiaAtiva.url}
                alt={midiaAtiva.textoAlternativo}
                onError={() => setMidiaFalhou(true)}
                className="w-full h-full max-h-[300px] object-contain"
              />
            </div>

            {midiaAtiva.legenda && midiaAtiva.fonte !== "cartao-retro" && (
              <p className="font-mono-ui text-xs font-bold leading-snug px-3 py-2 rounded-[4px] border-2 border-[#16261B] bg-[#F4DF74] text-[#16261B]">
                “{midiaAtiva.legenda}”
              </p>
            )}

            <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono-ui text-[#4B5748]">
              <span className="truncate max-w-full">{midiaAtiva.licenca.textoAtribuicao}</span>
              {midiaAtiva.licenca.urlFonte && (
                <a
                  href={midiaAtiva.licenca.urlFonte}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="underline font-bold shrink-0 text-[#1F442C]"
                >
                  Fonte ({midiaAtiva.fonte.toUpperCase()})
                </a>
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
