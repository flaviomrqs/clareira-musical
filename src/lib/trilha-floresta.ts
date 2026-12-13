/**
 * Sintetizador 16-bit via Web Audio API para a trilha calma da Clareira Musical
 * e para os efeitos sonoros dos botões e do minigame.
 */

export const BPM_TRILHA_FLORESTA = 74;
export const TOTAL_PASSOS_TRILHA = 128;
export const VOLUME_PADRAO_TRILHA = 0.45;

export interface PassoNotaMusical {
  midi: number;
  duracaoPassos: number;
}

function limitarVolume(vol: number): number {
  if (!Number.isFinite(vol)) return VOLUME_PADRAO_TRILHA;
  return Math.max(0, Math.min(1, vol));
}

export function midiParaFrequencia(midi: number): number {
  return 440 * Math.pow(2, (midi - 69) / 12);
}

interface CompassoMusical {
  baixo: [number, number];
  harpa: [number, number, number, number, number, number, number, number];
  melodia: Array<[deslocamento: number, midi: number, duracaoPassos: number]>;
}

const COMPASSOS: CompassoMusical[] = [
  { baixo: [41, 48], harpa: [53, 57, 60, 64, 60, 57, 60, 64], melodia: [[0, 69, 2], [2, 72, 2], [4, 74, 3], [7, 72, 1]] },
  { baixo: [40, 48], harpa: [52, 55, 60, 64, 60, 55, 60, 55], melodia: [[0, 67, 3], [3, 69, 1], [4, 70, 2], [6, 69, 2]] },
  { baixo: [38, 45], harpa: [50, 53, 57, 60, 57, 53, 57, 60], melodia: [[0, 65, 2], [2, 69, 2], [4, 72, 3], [7, 70, 1]] },
  { baixo: [46, 48], harpa: [53, 58, 62, 65, 55, 60, 64, 60], melodia: [[0, 69, 4], [4, 67, 2]] },
  { baixo: [41, 48], harpa: [53, 57, 60, 64, 60, 57, 60, 64], melodia: [[0, 72, 2], [2, 74, 2], [4, 77, 3], [7, 76, 1]] },
  { baixo: [45, 52], harpa: [57, 60, 64, 67, 64, 60, 64, 60], melodia: [[0, 74, 2], [2, 72, 2], [4, 69, 4]] },
  { baixo: [43, 50], harpa: [55, 58, 62, 65, 62, 58, 62, 58], melodia: [[0, 70, 2], [2, 69, 2], [4, 67, 2], [6, 65, 2]] },
  { baixo: [36, 43], harpa: [55, 58, 60, 62, 60, 58, 55, 60], melodia: [[0, 67, 6]] },
  { baixo: [38, 45], harpa: [50, 53, 57, 64, 60, 57, 53, 57], melodia: [[0, 74, 3], [3, 76, 1], [4, 77, 2], [6, 76, 2]] },
  { baixo: [46, 53], harpa: [58, 62, 65, 69, 65, 62, 58, 62], melodia: [[0, 74, 4], [4, 69, 4]] },
  { baixo: [43, 50], harpa: [55, 58, 62, 65, 62, 58, 62, 58], melodia: [[0, 70, 2], [2, 72, 2], [4, 74, 2], [6, 72, 2]] },
  { baixo: [36, 48], harpa: [55, 58, 60, 64, 60, 55, 58, 60], melodia: [[0, 67, 4]] },
  { baixo: [41, 48], harpa: [53, 57, 60, 64, 60, 57, 60, 64], melodia: [[0, 69, 2], [2, 72, 2], [4, 76, 2], [6, 74, 2]] },
  { baixo: [38, 45], harpa: [50, 53, 57, 60, 57, 53, 57, 60], melodia: [[0, 72, 3], [3, 70, 1], [4, 69, 4]] },
  { baixo: [46, 48], harpa: [53, 58, 62, 65, 55, 60, 64, 67], melodia: [[0, 67, 2], [2, 69, 2], [4, 70, 2], [6, 67, 2]] },
  { baixo: [41, 48], harpa: [53, 57, 60, 67, 65, 60, 57, 53], melodia: [[0, 65, 6]] },
];

function montarSequencia() {
  const melodia: Array<PassoNotaMusical | null> = Array.from({ length: TOTAL_PASSOS_TRILHA }, () => null);
  const harpa: Array<PassoNotaMusical | null> = Array.from({ length: TOTAL_PASSOS_TRILHA }, () => null);
  const baixo: Array<PassoNotaMusical | null> = Array.from({ length: TOTAL_PASSOS_TRILHA }, () => null);

  COMPASSOS.forEach((compasso, idx) => {
    const base = idx * 8;
    baixo[base] = { midi: compasso.baixo[0], duracaoPassos: 4 };
    baixo[base + 4] = { midi: compasso.baixo[1], duracaoPassos: 4 };
    compasso.harpa.forEach((midi, i) => {
      harpa[base + i] = { midi, duracaoPassos: 1.6 };
    });
    compasso.melodia.forEach(([desl, midi, duracaoPassos]) => {
      if (desl >= 0 && desl < 8) melodia[base + desl] = { midi, duracaoPassos };
    });
  });

  return { melodia, harpa, baixo };
}

const SEQUENCIA = montarSequencia();
export const PASSOS_MELODIA_FLORESTA: readonly (PassoNotaMusical | null)[] = SEQUENCIA.melodia;
export const PASSOS_HARPA_FLORESTA: readonly (PassoNotaMusical | null)[] = SEQUENCIA.harpa;
export const PASSOS_BAIXO_FLORESTA: readonly (PassoNotaMusical | null)[] = SEQUENCIA.baixo;

export type StatusInicioTrilha = "tocando" | "suspenso" | "nao_suportado";
export type EstadoMotorTrilha = "tocando" | "suspenso" | "parado";

type ConstrutorAudioContext = typeof AudioContext;

function obterConstrutorAudioContext(): ConstrutorAudioContext | null {
  if (typeof window === "undefined") return null;
  const janela = window as unknown as {
    AudioContext?: ConstrutorAudioContext;
    webkitAudioContext?: ConstrutorAudioContext;
  };
  return janela.AudioContext ?? janela.webkitAudioContext ?? null;
}

export class MotorTrilhaFloresta {
  private ctx: AudioContext | null = null;
  private ganhoMaster: GainNode | null = null;
  private filtroCalor: BiquadFilterNode | null = null;
  private ganhoBrisa: GainNode | null = null;
  private fonteBrisa: AudioBufferSourceNode | null = null;
  private idAgendador: number | null = null;
  private proximoTempoPasso = 0;
  private passoAtual = 0;
  private tocando = false;
  private volume = VOLUME_PADRAO_TRILHA;
  private desejaTocar = false;
  private aoMudarEstado: ((estado: EstadoMotorTrilha) => void) | null = null;

  private readonly duracaoPassoSeg = 60 / BPM_TRILHA_FLORESTA / 2;

  private tratarMudancaEstadoAudio = (): void => {
    if (!this.ctx) return;
    if (this.ctx.state === "running" && this.desejaTocar && this.volume > 0) {
      this.iniciarLoopComFadeIn();
    }
    this.aoMudarEstado?.(this.obterEstado());
  };

  definirOuvinteEstado(cb: ((estado: EstadoMotorTrilha) => void) | null): void {
    this.aoMudarEstado = cb;
  }

  definirVolume(vol: number): void {
    this.volume = limitarVolume(vol);
    if (this.ctx && this.ganhoMaster && this.tocando && this.ctx.state === "running") {
      const agora = this.ctx.currentTime;
      this.ganhoMaster.gain.cancelScheduledValues(agora);
      this.ganhoMaster.gain.setValueAtTime(Math.max(0.0001, this.ganhoMaster.gain.value), agora);
      this.ganhoMaster.gain.linearRampToValueAtTime(Math.max(0.0001, this.volume * 0.85), agora + 0.08);
    }
  }

  obterVolume(): number {
    return this.volume;
  }

  private garantirContexto(): boolean {
    if (this.ctx && this.ganhoMaster && this.filtroCalor) return true;
    const Ctor = obterConstrutorAudioContext();
    if (!Ctor) return false;

    const ctx = new Ctor();
    ctx.addEventListener("statechange", this.tratarMudancaEstadoAudio);

    const ganhoMaster = ctx.createGain();
    ganhoMaster.gain.setValueAtTime(0.0001, ctx.currentTime);

    const filtroCalor = ctx.createBiquadFilter();
    filtroCalor.type = "lowpass";
    filtroCalor.frequency.setValueAtTime(3200, ctx.currentTime);
    filtroCalor.Q.setValueAtTime(0.6, ctx.currentTime);

    filtroCalor.connect(ganhoMaster);
    ganhoMaster.connect(ctx.destination);

    this.ctx = ctx;
    this.ganhoMaster = ganhoMaster;
    this.filtroCalor = filtroCalor;
    this.configurarBrisa(ctx, filtroCalor);
    return true;
  }

  private configurarBrisa(ctx: AudioContext, destino: AudioNode): void {
    try {
      const tamanho = ctx.sampleRate * 3;
      const buffer = ctx.createBuffer(1, tamanho, ctx.sampleRate);
      const canal = buffer.getChannelData(0);
      let ultimo = 0;
      for (let i = 0; i < tamanho; i++) {
        ultimo = (ultimo + 0.03 * (Math.random() * 2 - 1)) / 1.03;
        canal[i] = ultimo * 1.8;
      }

      const fonte = ctx.createBufferSource();
      fonte.buffer = buffer;
      fonte.loop = true;

      const filtro = ctx.createBiquadFilter();
      filtro.type = "bandpass";
      filtro.frequency.setValueAtTime(420, ctx.currentTime);
      filtro.Q.setValueAtTime(1.1, ctx.currentTime);

      const ganho = ctx.createGain();
      ganho.gain.setValueAtTime(0.005, ctx.currentTime);

      fonte.connect(filtro);
      filtro.connect(ganho);
      ganho.connect(destino);
      fonte.start();

      this.fonteBrisa = fonte;
      this.ganhoBrisa = ganho;
    } catch {
      // Ambientes sem suporte a noise buffer mantêm a música principal normalmente
    }
  }

  private agendarNotasPasso(indicePasso: number, tempoInicio: number): void {
    if (!this.ctx || !this.filtroCalor) return;

    const notaMelodia = PASSOS_MELODIA_FLORESTA[indicePasso];
    if (notaMelodia) {
      this.tocarFlauta(midiParaFrequencia(notaMelodia.midi), tempoInicio, notaMelodia.duracaoPassos * this.duracaoPassoSeg);
    }
    const notaHarpa = PASSOS_HARPA_FLORESTA[indicePasso];
    if (notaHarpa) {
      this.tocarHarpa(midiParaFrequencia(notaHarpa.midi), tempoInicio, notaHarpa.duracaoPassos * this.duracaoPassoSeg);
    }
    const notaBaixo = PASSOS_BAIXO_FLORESTA[indicePasso];
    if (notaBaixo) {
      this.tocarBaixo(midiParaFrequencia(notaBaixo.midi), tempoInicio, notaBaixo.duracaoPassos * this.duracaoPassoSeg);
    }
  }

  private tocarFlauta(freq: number, inicio: number, duracao: number): void {
    if (!this.ctx || !this.filtroCalor) return;
    const osc = this.ctx.createOscillator();
    osc.type = "triangle";
    osc.frequency.setValueAtTime(freq, inicio);

    const filtro = this.ctx.createBiquadFilter();
    filtro.type = "lowpass";
    filtro.frequency.setValueAtTime(1850, inicio);

    const ganho = this.ctx.createGain();
    const ataque = Math.min(0.075, duracao * 0.2);
    const queda = Math.min(0.24, duracao * 0.35);
    const fimSustain = Math.max(inicio + ataque + 0.02, inicio + duracao - queda);

    ganho.gain.setValueAtTime(0.0001, inicio);
    ganho.gain.linearRampToValueAtTime(0.11, inicio + ataque);
    ganho.gain.setValueAtTime(0.09, fimSustain);
    ganho.gain.exponentialRampToValueAtTime(0.0001, inicio + duracao + 0.05);

    const lfo = this.ctx.createOscillator();
    const ganhoLfo = this.ctx.createGain();
    lfo.type = "sine";
    lfo.frequency.setValueAtTime(4.8, inicio);
    ganhoLfo.gain.setValueAtTime(2.2, inicio);
    lfo.connect(ganhoLfo);
    ganhoLfo.connect(osc.frequency);

    osc.connect(filtro);
    filtro.connect(ganho);
    ganho.connect(this.filtroCalor);

    lfo.start(inicio + ataque);
    osc.start(inicio);
    lfo.stop(inicio + duracao + 0.08);
    osc.stop(inicio + duracao + 0.08);
  }

  private tocarHarpa(freq: number, inicio: number, duracao: number): void {
    if (!this.ctx || !this.filtroCalor) return;
    const osc = this.ctx.createOscillator();
    osc.type = "square";
    osc.frequency.setValueAtTime(freq, inicio);

    const filtro = this.ctx.createBiquadFilter();
    filtro.type = "lowpass";
    filtro.frequency.setValueAtTime(1050, inicio);

    const ganho = this.ctx.createGain();
    ganho.gain.setValueAtTime(0.0001, inicio);
    ganho.gain.linearRampToValueAtTime(0.036, inicio + 0.02);
    ganho.gain.exponentialRampToValueAtTime(0.0001, inicio + duracao + 0.12);

    osc.connect(filtro);
    filtro.connect(ganho);
    ganho.connect(this.filtroCalor);
    osc.start(inicio);
    osc.stop(inicio + duracao + 0.14);
  }

  private tocarBaixo(freq: number, inicio: number, duracao: number): void {
    if (!this.ctx || !this.filtroCalor) return;
    const osc = this.ctx.createOscillator();
    osc.type = "sine";
    osc.frequency.setValueAtTime(freq, inicio);

    const ganho = this.ctx.createGain();
    const fim = inicio + duracao;
    ganho.gain.setValueAtTime(0.0001, inicio);
    ganho.gain.linearRampToValueAtTime(0.085, inicio + 0.05);
    ganho.gain.setValueAtTime(0.072, Math.max(inicio + 0.06, fim - 0.18));
    ganho.gain.exponentialRampToValueAtTime(0.0001, fim + 0.05);

    osc.connect(ganho);
    ganho.connect(this.filtroCalor);
    osc.start(inicio);
    osc.stop(fim + 0.08);
  }

  private executarAgendador = (): void => {
    if (!this.ctx || !this.tocando || this.ctx.state !== "running") return;
    while (this.proximoTempoPasso < this.ctx.currentTime + 0.25) {
      this.agendarNotasPasso(this.passoAtual, this.proximoTempoPasso);
      this.proximoTempoPasso += this.duracaoPassoSeg;
      this.passoAtual = (this.passoAtual + 1) % TOTAL_PASSOS_TRILHA;
    }
  };

  private iniciarLoopComFadeIn(): void {
    if (!this.ctx || !this.ganhoMaster || this.volume <= 0) return;
    const agora = this.ctx.currentTime;
    this.ganhoMaster.gain.cancelScheduledValues(agora);
    this.ganhoMaster.gain.setValueAtTime(Math.max(0.0001, this.ganhoMaster.gain.value), agora);
    this.ganhoMaster.gain.linearRampToValueAtTime(Math.max(0.0001, this.volume * 0.85), agora + 0.55);

    if (!this.tocando) {
      this.tocando = true;
      this.proximoTempoPasso = agora + 0.06;
    }
    if (this.idAgendador === null && typeof window !== "undefined") {
      this.idAgendador = window.setInterval(this.executarAgendador, 100);
    }
    this.executarAgendador();
  }

  // Timeout curto impede travamento caso o navegador bloqueie autoplay antes da 1ª interação
  async iniciar(): Promise<StatusInicioTrilha> {
    this.desejaTocar = true;
    if (!this.garantirContexto() || !this.ctx || !this.ganhoMaster) {
      return "nao_suportado";
    }
    if (this.ctx.state === "suspended") {
      await Promise.race([
        this.ctx.resume().catch(() => {}),
        new Promise<void>((resolve) => setTimeout(resolve, 120)),
      ]);
    }
    if (!this.ctx || this.ctx.state !== "running") {
      this.aoMudarEstado?.("suspenso");
      return "suspenso";
    }
    this.iniciarLoopComFadeIn();
    this.aoMudarEstado?.("tocando");
    return "tocando";
  }

  // Chamado de forma síncrona dentro do primeiro clique/tecla para desbloquear o AudioContext
  desbloquearSincrono(): StatusInicioTrilha {
    this.desejaTocar = true;
    if (!this.garantirContexto() || !this.ctx || !this.ganhoMaster) {
      return "nao_suportado";
    }
    if (this.ctx.state === "running") {
      this.iniciarLoopComFadeIn();
      this.aoMudarEstado?.("tocando");
      return "tocando";
    }
    void this.ctx
      .resume()
      .then(() => {
        if (this.ctx?.state === "running" && this.desejaTocar && this.volume > 0) {
          this.iniciarLoopComFadeIn();
          this.aoMudarEstado?.("tocando");
        }
      })
      .catch(() => {});
    return "suspenso";
  }

  private tocarSequenciaEfeito(
    notas: readonly number[],
    passoSeg: number,
    duracaoUltimaSeg: number,
    duracaoNotaSeg: number,
    escalaGanho: number
  ): void {
    if (this.volume <= 0 || !this.garantirContexto() || !this.ctx) return;

    const disparar = () => {
      if (!this.ctx || this.ctx.state !== "running") return;
      const agora = this.ctx.currentTime + 0.005;
      const pico = Math.max(0.02, this.volume * escalaGanho);

      notas.forEach((midi, idx) => {
        if (!this.ctx) return;
        const inicio = agora + idx * passoSeg;
        const dur = idx === notas.length - 1 ? duracaoUltimaSeg : duracaoNotaSeg;

        const osc = this.ctx.createOscillator();
        osc.type = "triangle";
        osc.frequency.setValueAtTime(midiParaFrequencia(midi), inicio);

        const ganho = this.ctx.createGain();
        ganho.gain.setValueAtTime(0.0001, inicio);
        ganho.gain.linearRampToValueAtTime(pico, inicio + 0.012);
        ganho.gain.exponentialRampToValueAtTime(0.0001, inicio + dur);

        osc.connect(ganho);
        ganho.connect(this.ctx.destination);
        osc.start(inicio);
        osc.stop(inicio + dur + 0.025);
      });
    };

    if (this.ctx.state === "running") disparar();
    else void this.ctx.resume().then(disparar).catch(() => {});
  }

  tocarSinoGato(vitoria = false): void {
    if (vitoria) {
      this.tocarSequenciaEfeito([72, 76, 79, 84, 88], 0.095, 0.42, 0.16, 0.14);
    } else {
      this.tocarSequenciaEfeito([79, 86], 0.085, 0.16, 0.16, 0.14);
    }
  }

  tocarCliqueBotao(): void {
    this.tocarSequenciaEfeito([76, 81], 0.036, 0.075, 0.06, 0.095);
  }

  pausar(): void {
    this.desejaTocar = false;
    this.tocando = false;
    if (this.idAgendador !== null && typeof window !== "undefined") {
      window.clearInterval(this.idAgendador);
      this.idAgendador = null;
    }
    if (this.ctx && this.ganhoMaster) {
      const agora = this.ctx.currentTime;
      this.ganhoMaster.gain.cancelScheduledValues(agora);
      this.ganhoMaster.gain.setValueAtTime(Math.max(0.0001, this.ganhoMaster.gain.value), agora);
      this.ganhoMaster.gain.linearRampToValueAtTime(0.0001, agora + 0.25);
    }
    this.aoMudarEstado?.(this.obterEstado());
  }

  encerrar(): void {
    this.pausar();
    if (this.fonteBrisa) {
      try {
        this.fonteBrisa.stop();
        this.fonteBrisa.disconnect();
      } catch {
        // ignora se já encerrado
      }
      this.fonteBrisa = null;
    }
    if (this.ganhoBrisa) {
      this.ganhoBrisa.disconnect();
      this.ganhoBrisa = null;
    }
    if (this.ctx) {
      this.ctx.removeEventListener("statechange", this.tratarMudancaEstadoAudio);
      void this.ctx.close().catch(() => {});
      this.ctx = null;
    }
    this.ganhoMaster = null;
    this.filtroCalor = null;
    this.aoMudarEstado = null;
  }

  obterEstado(): EstadoMotorTrilha {
    if (!this.ctx) return "parado";
    if (this.tocando && this.ctx.state === "running") return "tocando";
    if (this.ctx.state === "suspended") return "suspenso";
    return "parado";
  }
}
