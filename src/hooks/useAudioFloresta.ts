"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { MotorTrilhaFloresta, VOLUME_PADRAO_TRILHA } from "@/lib/trilha-floresta";

const CHAVE_SOM = "clareira-musical:bgm-enabled:v1";
const CHAVE_VOLUME = "clareira-musical:bgm-volume:v1";

export type FonteAudioExterna = "previa" | "microfone";

/**
 * Controla a trilha ambiente 16-bit, o volume salvo no navegador,
 * o desbloqueio automático na 1ª interação, a pausa durante prévias/microfone
 * e o som de clique em todos os botões interativos.
 */
export function useAudioFloresta() {
  const [ativo, setAtivo] = useState(true);
  const [volume, setVolumeEstado] = useState(VOLUME_PADRAO_TRILHA);
  const [tocando, setTocando] = useState(false);
  const [aguardandoInteracao, setAguardandoInteracao] = useState(false);
  const [pausadoPorAudioExterno, setPausadoPorAudioExterno] = useState(false);

  const motorRef = useRef<MotorTrilhaFloresta | null>(null);
  const ativoRef = useRef(true);
  const volumeRef = useRef(VOLUME_PADRAO_TRILHA);
  const fontesExternasRef = useRef<Set<FonteAudioExterna>>(new Set());

  const obterMotor = useCallback(() => {
    if (!motorRef.current) {
      const motor = new MotorTrilhaFloresta();
      motor.definirVolume(volumeRef.current);
      motor.definirOuvinteEstado((estado) => {
        if (estado === "tocando") {
          setTocando(true);
          setAguardandoInteracao(false);
        } else if (estado === "suspenso" && ativoRef.current && volumeRef.current > 0) {
          setTocando(false);
          setAguardandoInteracao(true);
        } else {
          setTocando(false);
        }
      });
      motorRef.current = motor;
    }
    return motorRef.current;
  }, []);

  const podeTocarAgora = useCallback(() => {
    return (
      ativoRef.current &&
      volumeRef.current > 0 &&
      fontesExternasRef.current.size === 0 &&
      (typeof document === "undefined" || document.visibilityState !== "hidden")
    );
  }, []);

  const sincronizarReproducao = useCallback(async () => {
    const motor = obterMotor();
    motor.definirVolume(volumeRef.current);

    if (!podeTocarAgora()) {
      motor.pausar();
      setTocando(false);
      return;
    }

    const status = await motor.iniciar();
    if (status === "tocando") {
      setTocando(true);
      setAguardandoInteracao(false);
    } else if (status === "suspenso") {
      setTocando(false);
      setAguardandoInteracao(true);
    } else {
      setTocando(false);
      setAguardandoInteracao(false);
    }
  }, [obterMotor, podeTocarAgora]);

  useEffect(() => {
    let somSalvo = true;
    let volumeSalvo = VOLUME_PADRAO_TRILHA;
    try {
      if (window.localStorage.getItem(CHAVE_SOM) === "false") somSalvo = false;
      const brutoVol = window.localStorage.getItem(CHAVE_VOLUME);
      if (brutoVol !== null) {
        const parsed = Number(brutoVol);
        if (Number.isFinite(parsed) && parsed >= 0 && parsed <= 1) volumeSalvo = parsed;
      }
    } catch {
      somSalvo = true;
      volumeSalvo = VOLUME_PADRAO_TRILHA;
    }

    if (volumeSalvo === 0) somSalvo = false;
    ativoRef.current = somSalvo;
    volumeRef.current = volumeSalvo;
    setAtivo(somSalvo);
    setVolumeEstado(volumeSalvo);

    if (somSalvo && volumeSalvo > 0) void sincronizarReproducao();

    const aoMudarVisibilidade = () => void sincronizarReproducao();
    document.addEventListener("visibilitychange", aoMudarVisibilidade);
    return () => {
      document.removeEventListener("visibilitychange", aoMudarVisibilidade);
      motorRef.current?.encerrar();
      motorRef.current = null;
    };
  }, [sincronizarReproducao]);

  // Libera o áudio no primeiro clique ou tecla caso o navegador bloqueie autoplay
  useEffect(() => {
    if (!ativo || volume <= 0 || !aguardandoInteracao) return;

    const desbloquear = () => {
      if (!podeTocarAgora()) return;
      if (obterMotor().desbloquearSincrono() === "tocando") {
        setTocando(true);
        setAguardandoInteracao(false);
      }
    };

    const eventos: Array<keyof WindowEventMap> = ["pointerdown", "mousedown", "touchstart", "keydown", "click"];
    eventos.forEach((ev) => window.addEventListener(ev, desbloquear, { capture: true }));
    return () => {
      eventos.forEach((ev) => window.removeEventListener(ev, desbloquear, { capture: true }));
    };
  }, [aguardandoInteracao, ativo, obterMotor, podeTocarAgora, volume]);

  // Toca efeito sonoro 16-bit em todos os botões interativos (exceto gatos, que têm sino próprio)
  useEffect(() => {
    const aoClicarNoDocumento = (evento: MouseEvent) => {
      if (!ativoRef.current || volumeRef.current <= 0) return;
      const alvo = evento.target as HTMLElement | null;
      const interativo = alvo?.closest('button, a.forest-btn, [role="button"]') as HTMLElement | null;
      if (!interativo || interativo.hasAttribute("data-secret-cat")) return;
      if ((interativo as HTMLButtonElement).disabled || interativo.getAttribute("aria-disabled") === "true") return;
      obterMotor().tocarCliqueBotao();
    };

    document.addEventListener("click", aoClicarNoDocumento);
    return () => document.removeEventListener("click", aoClicarNoDocumento);
  }, [obterMotor]);

  const definirAudioExternoAtivo = useCallback(
    (fonte: FonteAudioExterna, emUso: boolean) => {
      const conjunto = fontesExternasRef.current;
      if (emUso === conjunto.has(fonte)) return;
      if (emUso) conjunto.add(fonte);
      else conjunto.delete(fonte);
      setPausadoPorAudioExterno(conjunto.size > 0);
      void sincronizarReproducao();
    },
    [sincronizarReproducao]
  );

  const alternarSom = useCallback(() => {
    if (ativoRef.current && volumeRef.current > 0 && aguardandoInteracao) {
      if (obterMotor().desbloquearSincrono() === "tocando") {
        setTocando(true);
        setAguardandoInteracao(false);
      }
      return;
    }

    const proximo = !ativoRef.current;
    if (proximo && volumeRef.current <= 0) {
      volumeRef.current = VOLUME_PADRAO_TRILHA;
      setVolumeEstado(VOLUME_PADRAO_TRILHA);
      try { window.localStorage.setItem(CHAVE_VOLUME, String(VOLUME_PADRAO_TRILHA)); } catch {}
    }

    ativoRef.current = proximo;
    setAtivo(proximo);
    if (!proximo) setAguardandoInteracao(false);
    try { window.localStorage.setItem(CHAVE_SOM, String(proximo)); } catch {}

    if (proximo) {
      const status = obterMotor().desbloquearSincrono();
      if (status === "tocando") {
        setTocando(true);
        setAguardandoInteracao(false);
      } else if (status === "suspenso") {
        setAguardandoInteracao(true);
      }
    } else {
      void sincronizarReproducao();
    }
  }, [aguardandoInteracao, obterMotor, sincronizarReproducao]);

  const definirVolume = useCallback(
    (valorBruto: number) => {
      const proximoVol = Math.max(0, Math.min(1, Number(valorBruto)));
      volumeRef.current = proximoVol;
      setVolumeEstado(proximoVol);
      try { window.localStorage.setItem(CHAVE_VOLUME, String(proximoVol)); } catch {}

      const motor = obterMotor();
      motor.definirVolume(proximoVol);

      if (proximoVol === 0) {
        ativoRef.current = false;
        setAtivo(false);
        setAguardandoInteracao(false);
        try { window.localStorage.setItem(CHAVE_SOM, "false"); } catch {}
        motor.pausar();
        setTocando(false);
        return;
      }

      if (!ativoRef.current) {
        ativoRef.current = true;
        setAtivo(true);
        try { window.localStorage.setItem(CHAVE_SOM, "true"); } catch {}
      }

      if (fontesExternasRef.current.size === 0 && motor.desbloquearSincrono() === "tocando") {
        setTocando(true);
        setAguardandoInteracao(false);
      }
    },
    [obterMotor]
  );

  const tocarSinoGato = useCallback(
    (vitoria = false) => {
      if (volumeRef.current <= 0) return;
      obterMotor().tocarSinoGato(vitoria);
    },
    [obterMotor]
  );

  return {
    ativo,
    volume,
    tocando,
    aguardandoInteracao,
    pausadoPorAudioExterno,
    alternarSom,
    definirVolume,
    definirAudioExternoAtivo,
    tocarSinoGato,
  };
}
