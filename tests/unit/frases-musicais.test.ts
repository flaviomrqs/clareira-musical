import { describe, expect, it } from "vitest";
import { FRASES_MUSICAIS, sortearFraseMusical } from "@/lib/frases-musicais";

describe("frases e versos musicais aleatórios", () => {
  it("contém pelo menos 120 frases válidas e 100% únicas", () => {
    expect(FRASES_MUSICAIS.length).toBeGreaterThanOrEqual(120);
    const textosUnicos = new Set<string>();
    for (const frase of FRASES_MUSICAIS) {
      const normalizado = frase.texto.trim().toLowerCase();
      expect(normalizado.length).toBeGreaterThan(10);
      expect(frase.autor.trim().length).toBeGreaterThan(2);
      expect(textosUnicos.has(normalizado)).toBe(false);
      textosUnicos.add(normalizado);
    }
    expect(textosUnicos.size).toBe(FRASES_MUSICAIS.length);
  });

  it("sortearFraseMusical nunca repete o índice excluído", () => {
    for (let excluido = 0; excluido < FRASES_MUSICAIS.length; excluido++) {
      const sorteada = sortearFraseMusical(excluido);
      expect(sorteada.indice).not.toBe(excluido);
      expect(sorteada.frase).toEqual(FRASES_MUSICAIS[sorteada.indice]);
    }
  });
});
