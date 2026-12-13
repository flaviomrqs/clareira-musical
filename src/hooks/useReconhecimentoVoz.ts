"use client";

import { useCallback, useEffect, useRef, useState } from "react";

export type StatusReconhecimentoVoz = "ocioso" | "ouvindo" | "erro";

interface AlternativaVoz {
  transcript: string;
}

interface ResultadoVoz {
  readonly isFinal: boolean;
  [index: number]: AlternativaVoz;
}

interface EventoResultadoVoz extends Event {
  readonly resultIndex: number;
  readonly results: { readonly length: number; [index: number]: ResultadoVoz };
}

interface EventoErroVoz extends Event {
  readonly error: string;
}

interface ReconhecimentoVozNavegador extends EventTarget {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  maxAlternatives: number;
  onstart: ((ev: Event) => void) | null;
  onresult: ((ev: EventoResultadoVoz) => void) | null;
  onerror: ((ev: EventoErroVoz) => void) | null;
  onend: ((ev: Event) => void) | null;
  start(): void;
  stop(): void;
  abort(): void;
}

type ConstrutorVoz = new () => ReconhecimentoVozNavegador;

function obterConstrutorVoz(): ConstrutorVoz | null {
  if (typeof window === "undefined") return null;
  const janela = window as unknown as {
    SpeechRecognition?: ConstrutorVoz;
    webkitSpeechRecognition?: ConstrutorVoz;
  };
  return janela.SpeechRecognition ?? janela.webkitSpeechRecognition ?? null;
}

function contextoMicrofoneSeguro(): boolean {
  if (typeof window === "undefined") return false;
  if (window.isSecureContext) return true;
  const host = window.location.hostname;
  return host === "localhost" || host === "127.0.0.1";
}

function traduzirErroVoz(codigo: string): string {
  switch (codigo) {
    case "not-allowed":
    case "service-not-allowed":
      return "Permissão de microfone negada. Libere o microfone na barra de endereço ou digite a letra manualmente.";
    case "audio-capture":
      return "Nenhum microfone ativo foi detectado neste dispositivo. Verifique o áudio ou pesquise por texto.";
    case "no-speech":
      return "Não detectamos voz durante a escuta. Aproxime o microfone e tente novamente, ou digite a letra.";
    case "network":
      return "Falha de rede no reconhecimento de voz do navegador. Tente novamente ou digite a letra.";
    case "aborted":
      return "";
    default:
      return "Não foi possível concluir o reconhecimento de voz neste navegador. Use a busca manual por texto.";
  }
}

// Encapsula a Web Speech API nativa do navegador para ditar trechos no campo de busca
export function useReconhecimentoVoz(opcoes: {
  idioma?: string;
  aoTranscrever: (texto: string, finalizado: boolean) => void;
}) {
  const [status, setStatus] = useState<StatusReconhecimentoVoz>("ocioso");
  const [suportado, setSuportado] = useState(true);
  const [contextoSeguro, setContextoSeguro] = useState(true);
  const [transcricaoParcial, setTranscricaoParcial] = useState("");
  const [mensagemErro, setMensagemErro] = useState<string | null>(null);

  const instanciaRef = useRef<ReconhecimentoVozNavegador | null>(null);
  const aoTranscreverRef = useRef(opcoes.aoTranscrever);
  aoTranscreverRef.current = opcoes.aoTranscrever;

  useEffect(() => {
    setSuportado(Boolean(obterConstrutorVoz()));
    setContextoSeguro(contextoMicrofoneSeguro());
  }, []);

  const pararEscuta = useCallback(() => {
    const rec = instanciaRef.current;
    if (rec) {
      try {
        rec.stop();
      } catch {
        try { rec.abort(); } catch {}
      }
    }
    setStatus("ocioso");
    setTranscricaoParcial("");
  }, []);

  const limparErro = useCallback(() => {
    setMensagemErro(null);
    setStatus((ant) => (ant === "erro" ? "ocioso" : ant));
  }, []);

  const iniciarEscuta = useCallback(() => {
    const Ctor = obterConstrutorVoz();
    const seguro = contextoMicrofoneSeguro();
    setSuportado(Boolean(Ctor));
    setContextoSeguro(seguro);

    if (!seguro) {
      setStatus("erro");
      setMensagemErro("O microfone exige HTTPS ou localhost no navegador. Use a busca manual por letra.");
      return;
    }
    if (!Ctor) {
      setStatus("erro");
      setMensagemErro("Este navegador não oferece suporte ao reconhecimento de voz. Tente Chrome/Edge ou digite a letra.");
      return;
    }

    if (instanciaRef.current) {
      try { instanciaRef.current.abort(); } catch {}
      instanciaRef.current = null;
    }

    const rec = new Ctor();
    rec.lang = opcoes.idioma ?? "pt-BR";
    rec.continuous = false;
    rec.interimResults = true;
    rec.maxAlternatives = 1;
    instanciaRef.current = rec;

    let bufferFinal = "";
    let recebeuTexto = false;
    let houveErro = false;

    setMensagemErro(null);
    setTranscricaoParcial("");
    setStatus("ouvindo");

    rec.onstart = () => setStatus("ouvindo");

    rec.onresult = (evento: EventoResultadoVoz) => {
      let parcial = "";
      for (let i = evento.resultIndex; i < evento.results.length; i++) {
        const res = evento.results[i];
        const texto = res?.[0]?.transcript ?? "";
        if (res?.isFinal) bufferFinal = `${bufferFinal} ${texto}`.trim();
        else parcial = `${parcial} ${texto}`.trim();
      }
      const combinado = `${bufferFinal} ${parcial}`.trim();
      if (combinado) {
        recebeuTexto = true;
        setTranscricaoParcial(combinado);
        aoTranscreverRef.current(combinado, Boolean(bufferFinal && !parcial));
      }
    };

    rec.onerror = (evento: EventoErroVoz) => {
      houveErro = true;
      const msg = traduzirErroVoz(evento.error);
      if (msg) {
        setStatus("erro");
        setMensagemErro(msg);
      } else {
        setStatus("ocioso");
      }
      setTranscricaoParcial("");
      instanciaRef.current = null;
    };

    rec.onend = () => {
      if (bufferFinal) {
        aoTranscreverRef.current(bufferFinal, true);
      } else if (!recebeuTexto && !houveErro) {
        setMensagemErro("Nenhuma fala foi reconhecida. Clique no microfone novamente ou digite a letra.");
        setStatus("erro");
        instanciaRef.current = null;
        return;
      }
      if (!houveErro) setStatus("ocioso");
      setTranscricaoParcial("");
      instanciaRef.current = null;
    };

    try {
      rec.start();
    } catch {
      instanciaRef.current = null;
      setStatus("erro");
      setMensagemErro("Não foi possível iniciar o microfone agora. Verifique permissões ou digite a letra.");
    }
  }, [opcoes.idioma]);

  useEffect(() => {
    const aoMudarAba = () => {
      if (document.hidden && instanciaRef.current) {
        instanciaRef.current.abort();
        instanciaRef.current = null;
        setStatus("ocioso");
        setTranscricaoParcial("");
      }
    };
    document.addEventListener("visibilitychange", aoMudarAba);
    return () => {
      document.removeEventListener("visibilitychange", aoMudarAba);
      if (instanciaRef.current) {
        try { instanciaRef.current.abort(); } catch {}
        instanciaRef.current = null;
      }
    };
  }, []);

  return {
    suportado,
    contextoSeguro,
    status,
    ouvindo: status === "ouvindo",
    transcricaoParcial,
    mensagemErro,
    iniciarEscuta,
    pararEscuta,
    limparErro,
  };
}
