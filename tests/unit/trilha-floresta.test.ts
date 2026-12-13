import { describe, expect, it } from "vitest";
import {
  BPM_TRILHA_FLORESTA,
  midiParaFrequencia,
  MotorTrilhaFloresta,
  PASSOS_BAIXO_FLORESTA,
  PASSOS_HARPA_FLORESTA,
  PASSOS_MELODIA_FLORESTA,
  TOTAL_PASSOS_TRILHA,
  VOLUME_PADRAO_TRILHA,
} from "@/lib/trilha-floresta";

describe("sintetizador 16-bit da floresta", () => {
  it("converte notas MIDI para frequências com precisão", () => {
    expect(midiParaFrequencia(69)).toBeCloseTo(440, 4);
    expect(midiParaFrequencia(60)).toBeCloseTo(261.6256, 3);
  });

  it("mantém loop válido de 128 passos em BPM calmo", () => {
    expect(BPM_TRILHA_FLORESTA).toBeGreaterThanOrEqual(66);
    expect(BPM_TRILHA_FLORESTA).toBeLessThanOrEqual(82);
    expect(TOTAL_PASSOS_TRILHA).toBe(128);
    expect(PASSOS_MELODIA_FLORESTA).toHaveLength(128);
    expect(PASSOS_HARPA_FLORESTA).toHaveLength(128);
    expect(PASSOS_BAIXO_FLORESTA).toHaveLength(128);
  });

  it("limita volume entre 0 e 1 e opera com segurança fora do navegador", async () => {
    const motor = new MotorTrilhaFloresta();
    expect(motor.obterVolume()).toBeCloseTo(VOLUME_PADRAO_TRILHA, 4);

    motor.definirVolume(2.5);
    expect(motor.obterVolume()).toBe(1);
    motor.definirVolume(-0.4);
    expect(motor.obterVolume()).toBe(0);
    motor.definirVolume(Number.NaN);
    expect(motor.obterVolume()).toBeCloseTo(VOLUME_PADRAO_TRILHA, 4);

    expect(await motor.iniciar()).toBe("nao_suportado");
    expect(motor.desbloquearSincrono()).toBe("nao_suportado");
    expect(() => motor.tocarSinoGato(false)).not.toThrow();
    expect(() => motor.tocarSinoGato(true)).not.toThrow();
    expect(() => motor.tocarCliqueBotao()).not.toThrow();
    expect(() => motor.pausar()).not.toThrow();
    expect(() => motor.encerrar()).not.toThrow();
    expect(motor.obterEstado()).toBe("parado");
  });
});
