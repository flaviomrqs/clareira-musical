"use client";

import { useEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from "react";
import { construirItemCartaoRetro } from "@/services/midia/cartao-retro";
import type { DadosIdentificacao } from "@/types/interface";
import type { ItemMidia, SugestaoMusica } from "@/types/musica";
import {
  IconeAtualizar,
  IconeLinkExterno,
  IconeNotaMusical,
  IconeParar,
  IconePlay,
  IconeSpotify,
  IconeVinil,
  IconeVolume,
  IconeYouTubeMusic,
} from "./Icones";
import { PainelCorrecaoMusica } from "./PainelCorrecaoMusica";

const CHAVE_VOLUME_PREVIA = "clareira-musical:volume-previa:v1";
const PASSOS_VOLUME_PREVIA = 20; // 20 níveis de 5% em 5% (5% até 100%)

function carregarVolumePreviaSalvo(): number {
  if (typeof window === "undefined") return 0.75;
  try {
    const bruto = window.localStorage.getItem(CHAVE_VOLUME_PREVIA);
    if (!bruto) return 0.75;
    const numero = Number(bruto);
    if (!Number.isFinite(numero)) return 0.75;
    return Math.max(0, Math.min(1, Math.round(numero * 20) / 20));
  } catch {
    return 0.75;
  }
}

function salvarVolumePrevia(valor: number): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(CHAVE_VOLUME_PREVIA, String(valor));
  } catch {
    // ignora restrições de localStorage
  }
}

interface PropsCartaoResultado {
  dados: DadosIdentificacao;
  sorteandoMidia: boolean;
  corrigindoMusica?: boolean;
  avisoAprendido?: string | null;
  aoSortearOutraMidia: () => void;
  aoCorrigirMusica?: (sugestao: SugestaoMusica) => void;
  aoVoltar: () => void;
  aoAlterarPreviaTocando?: (tocando: boolean) => void;
}

export function CartaoResultado({
  dados,
  sorteandoMidia,
  corrigindoMusica = false,
  avisoAprendido = null,
  aoSortearOutraMidia,
  aoCorrigirMusica,
  aoVoltar,
  aoAlterarPreviaTocando,
}: PropsCartaoResultado) {
  const { musica, midia } = dados;
  const [capaFalhou, setCapaFalhou] = useState(false);
  const [midiaFalhou, setMidiaFalhou] = useState(false);
  const [tocandoPrevia, setTocandoPrevia] = useState(false);
  const [carregandoPrevia, setCarregandoPrevia] = useState(false);
  const [volumePrevia, setVolumePrevia] = useState(0.75);
  const [volumeAnteriorPrevia, setVolumeAnteriorPrevia] = useState(0.75);
  const [volumeHidratado, setVolumeHidratado] = useState(false);
  const [arrastandoVolume, setArrastandoVolume] = useState(false);
  const [erroPrevia, setErroPrevia] = useState<string | null>(null);
  const [exibirCorrecao, setExibirCorrecao] = useState(false);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const barraVolumeRef = useRef<HTMLDivElement | null>(null);
  const callbackPreviaRef = useRef(aoAlterarPreviaTocando);

  useEffect(() => {
    const salvo = carregarVolumePreviaSalvo();
    setVolumePrevia(salvo);
    if (salvo > 0) setVolumeAnteriorPrevia(salvo);
    setVolumeHidratado(true);
  }, []);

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
    setExibirCorrecao(false);
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.src = "";
      audioRef.current = null;
    }
  }, [musica.titulo, musica.artista, musica.urlPrevia]);

  useEffect(() => {
    const clamped = Math.max(0, Math.min(1, volumePrevia));
    if (audioRef.current) {
      audioRef.current.volume = clamped;
    }
    if (volumeHidratado) {
      salvarVolumePrevia(clamped);
    }
  }, [volumePrevia, volumeHidratado]);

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

  const rotuloOuvirFaixa = musica.provedorOuvir?.includes("Apple") ? "APPLE MUSIC" : "OUVIR FAIXA";
  const mensagemErroPrevia = `Não foi possível reproduzir a prévia neste navegador. Use 'SPOTIFY', '${rotuloOuvirFaixa}' ou 'YT MUSIC'.`;

  const alternarPrevia = () => {
    if (!musica.urlPrevia) return;
    if (!audioRef.current) {
      const audio = new Audio(musica.urlPrevia);
      audio.preload = "auto";
      audio.volume = Math.max(0, Math.min(1, volumePrevia));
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
        setErroPrevia(mensagemErroPrevia);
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
          setErroPrevia(mensagemErroPrevia);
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

  const indiceMatch = Math.max(0, Math.min(100, Math.round(musica.indiceMatch ?? 60)));
  const blocosMatch = Math.max(1, Math.min(10, Math.round(indiceMatch / 10)));
  const corBlocoMatch =
    indiceMatch >= 80
      ? "bg-[#5CC944]"
      : indiceMatch >= 50
        ? "bg-[#E5B82E]"
        : "bg-[#D96B27]";
  const rotuloMatch =
    indiceMatch >= 80
      ? `${indiceMatch}% MATCH!`
      : indiceMatch >= 50
        ? `${indiceMatch}% PARCIAL`
        : `${indiceMatch}% BAIXO`;
  const corTextoMatch =
    indiceMatch >= 80
      ? "text-[#327323]"
      : indiceMatch >= 50
        ? "text-[#8C6800]"
        : "text-[#A63D12]";

  const urlYouTubeMusic = `https://music.youtube.com/search?q=${encodeURIComponent(
    `${musica.titulo} ${musica.artista}`.trim()
  )}`;
  const blocosVolumePrevia = Math.round(volumePrevia * PASSOS_VOLUME_PREVIA);

  const definirVolumePasso = (passo: number) => {
    const passoSeguro = Math.max(0, Math.min(PASSOS_VOLUME_PREVIA, passo));
    const proximo = passoSeguro / PASSOS_VOLUME_PREVIA;
    if (proximo > 0) setVolumeAnteriorPrevia(proximo);
    setVolumePrevia(proximo);
  };

  // Calcula o nível de 5% em 5% (começando em 5%) a partir da posição X do ponteiro na barra
  const atualizarVolumePorPonteiro = (clientX: number) => {
    const el = barraVolumeRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    if (rect.width <= 0) return;
    const proporcao = Math.max(0, Math.min(1, (clientX - rect.left) / rect.width));
    const passo = Math.max(1, Math.min(PASSOS_VOLUME_PREVIA, Math.ceil(proporcao * PASSOS_VOLUME_PREVIA)));
    definirVolumePasso(passo);
  };

  const aoPressionarBarraVolume = (e: ReactPointerEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.currentTarget.setPointerCapture(e.pointerId);
    setArrastandoVolume(true);
    atualizarVolumePorPonteiro(e.clientX);
  };

  const aoMoverBarraVolume = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (!arrastandoVolume) return;
    atualizarVolumePorPonteiro(e.clientX);
  };

  const aoSoltarBarraVolume = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (!arrastandoVolume) return;
    setArrastandoVolume(false);
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
  };

  const alternarMudoPrevia = () => {
    if (volumePrevia > 0) {
      setVolumeAnteriorPrevia(volumePrevia);
      setVolumePrevia(0);
    } else {
      setVolumePrevia(volumeAnteriorPrevia > 0 ? volumeAnteriorPrevia : 0.75);
    }
  };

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

              <div className="space-y-1">
                <div
                  className="flex items-center gap-1.5"
                  role="meter"
                  aria-label="Nível real de correspondência com a letra"
                  aria-valuemin={0}
                  aria-valuemax={100}
                  aria-valuenow={indiceMatch}
                  data-testid="barra-match-real"
                >
                  {Array.from({ length: 10 }).map((_, idx) => (
                    <span
                      key={idx}
                      className={`h-2.5 flex-1 max-w-[18px] rounded-[2px] border border-[#16261B] transition-colors ${
                        idx < blocosMatch ? corBlocoMatch : "bg-[#8F9689]"
                      }`}
                    />
                  ))}
                  <span className={`ml-1 font-hud text-[11px] whitespace-nowrap ${corTextoMatch}`}>
                    {rotuloMatch}
                  </span>
                </div>
                {musica.detalheMatch && (
                  <p className="font-mono-ui text-[11px] text-[#4B5748]">
                    {musica.detalheMatch}
                  </p>
                )}
              </div>

              {avisoAprendido && (
                <p
                  role="status"
                  className="font-mono-ui text-xs font-bold px-3 py-2 rounded-[4px] border-2 border-[#16261B] bg-[#D8F3B8] text-[#153322]"
                >
                  {avisoAprendido}
                </p>
              )}
            </div>

            <div className="space-y-2.5">
              {/* Linha 1: Trio de streaming na mesma linha (Spotify + Apple/Faixa + YouTube Music) */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                {musica.urlSpotify && (
                  <a
                    href={musica.urlSpotify}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="forest-btn forest-btn-spotify px-2.5 text-[11px]"
                  >
                    <IconeSpotify className="w-4 h-4 shrink-0" />
                    <span className="truncate">SPOTIFY</span>
                    <IconeLinkExterno className="w-3 h-3 shrink-0" />
                  </a>
                )}

                {musica.urlOuvir && !musica.idFaixaSpotify && (
                  <a
                    href={musica.urlOuvir}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="forest-btn forest-btn-apple px-2.5 text-[11px]"
                  >
                    <IconePlay className="w-3.5 h-3.5 shrink-0" />
                    <span className="truncate">
                      {musica.provedorOuvir?.includes("Apple") ? "APPLE MUSIC" : "OUVIR FAIXA"}
                    </span>
                    <IconeLinkExterno className="w-3 h-3 shrink-0" />
                  </a>
                )}

                <a
                  href={urlYouTubeMusic}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="forest-btn forest-btn-ytmusic px-2.5 text-[11px]"
                >
                  <IconeYouTubeMusic className="w-4 h-4 shrink-0" />
                  <span className="truncate">YT MUSIC</span>
                  <IconeLinkExterno className="w-3 h-3 shrink-0" />
                </a>
              </div>

              {/* Linha 2: Prévia 30s + Controle de volume em 8 bloquinhos 16-bit (Ideia 2) */}
              {musica.urlPrevia ? (
                <div
                  data-testid="barra-previa-volume"
                  className="flex flex-wrap items-center justify-between gap-2.5 px-2.5 py-2 rounded-[4px] border-2 border-[#16261B] bg-[#FAF7E8] shadow-[2px_2px_0_#16261B]"
                >
                  <button
                    type="button"
                    aria-pressed={tocandoPrevia}
                    onClick={alternarPrevia}
                    className="inline-flex items-center gap-2 px-2.5 py-1.5 rounded-[3px] border-2 border-[#16261B] bg-[#EFEAD1] hover:bg-[#A3D929] text-[#16261B] font-hud text-[11px] font-bold transition-colors"
                  >
                    {tocandoPrevia ? (
                      <IconeParar className="w-3.5 h-3.5 shrink-0" />
                    ) : (
                      <IconePlay className="w-3.5 h-3.5 shrink-0" />
                    )}
                    <span>
                      {tocandoPrevia ? "PAUSAR PRÉVIA" : carregandoPrevia ? "CARREGANDO..." : "PRÉVIA 30S"}
                    </span>
                  </button>

                  <div className="flex items-center gap-2 ml-auto">
                    <button
                      type="button"
                      onClick={alternarMudoPrevia}
                      aria-label={volumePrevia === 0 ? "Reativar volume da prévia" : "Silenciar prévia"}
                      title={volumePrevia === 0 ? "Reativar som" : "Silenciar"}
                      className="p-1 rounded-[3px] text-[#16261B] hover:bg-[#EFEAD1]"
                    >
                      <IconeVolume className={`w-4 h-4 ${volumePrevia === 0 ? "opacity-40" : ""}`} />
                    </button>

                    <div
                      ref={barraVolumeRef}
                      role="slider"
                      tabIndex={0}
                      aria-label="Volume da prévia de 30 segundos"
                      aria-valuemin={0}
                      aria-valuemax={100}
                      aria-valuenow={Math.round(volumePrevia * 100)}
                      aria-valuetext={`${Math.round(volumePrevia * 100)}%`}
                      onPointerDown={aoPressionarBarraVolume}
                      onPointerMove={aoMoverBarraVolume}
                      onPointerUp={aoSoltarBarraVolume}
                      onPointerCancel={aoSoltarBarraVolume}
                      onKeyDown={(e) => {
                        if (e.key === "ArrowRight" || e.key === "ArrowUp") {
                          e.preventDefault();
                          definirVolumePasso(blocosVolumePrevia + 1);
                        } else if (e.key === "ArrowLeft" || e.key === "ArrowDown") {
                          e.preventDefault();
                          definirVolumePasso(Math.max(1, blocosVolumePrevia - 1));
                        }
                      }}
                      title="Clique ou arraste para ajustar o volume (5% a 100%)"
                      className="flex items-center gap-[2px] py-1 px-1 rounded-[3px] select-none touch-none cursor-pointer focus-visible:outline-2 focus-visible:outline-[#16261B]"
                    >
                      {Array.from({ length: PASSOS_VOLUME_PREVIA }).map((_, idx) => {
                        const nivel = idx + 1;
                        const ativo = nivel <= blocosVolumePrevia;
                        return (
                          <span
                            key={nivel}
                            aria-hidden="true"
                            className={`w-[5px] sm:w-[6px] h-5 rounded-[1px] border border-[#16261B] transition-colors ${
                              ativo ? "bg-[#5CC944]" : "bg-[#DED7B8]"
                            }`}
                          />
                        );
                      })}
                    </div>

                    <span className="font-mono-ui text-[10px] font-bold text-[#4B5748] w-8 text-right">
                      {Math.round(volumePrevia * 100)}%
                    </span>
                  </div>
                </div>
              ) : (
                <div className="inline-flex w-full items-center justify-center min-h-[42px] px-3 py-1.5 text-[11px] font-mono-ui border-2 border-dashed border-[#968F6D] rounded-[4px] text-[#4B5748] bg-[#EFEAD1] text-center">
                  Prévia de 30s indisponível para esta faixa
                </div>
              )}

              {/* Linha 3: NOVA BUSCA ao lado de NÃO É ESSA? CORRIGIR */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={aoVoltar}
                  className="forest-btn forest-btn-forest-dark px-3.5 text-xs"
                >
                  <IconeAtualizar className="w-3.5 h-3.5 shrink-0" />
                  <span>NOVA BUSCA</span>
                </button>

                {aoCorrigirMusica && dados.consultaOriginal && (
                  <button
                    type="button"
                    onClick={() => setExibirCorrecao((v) => !v)}
                    className="forest-btn forest-btn-dashed px-3.5 text-xs"
                  >
                    <span>
                      {exibirCorrecao ? "FECHAR CORREÇÃO" : "NÃO É ESSA? CORRIGIR"}
                    </span>
                  </button>
                )}
              </div>
            </div>

            {exibirCorrecao && aoCorrigirMusica && dados.consultaOriginal && (
              <PainelCorrecaoMusica
                consultaOriginal={dados.consultaOriginal}
                alternativas={dados.alternativas ?? []}
                corrigindo={corrigindoMusica}
                aoSelecionarSugestao={(sug) => aoCorrigirMusica(sug)}
                aoFechar={() => setExibirCorrecao(false)}
              />
            )}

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
