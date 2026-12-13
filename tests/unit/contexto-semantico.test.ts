import { describe, expect, it } from "vitest";
import { construirContextoSemantico } from "@/lib/contexto-semantico";

describe("contexto semântico musical", () => {
  it("classifica corretamente o clima da faixa pela letra e título", () => {
    const sofrencia = construirContextoSemantico({
      titulo: "Evidências",
      artista: "Chitãozinho & Xororó",
      decada: "1990s",
      textoLetra: "E nessa loucura de dizer que não te quero / Tenho medo de chorar de saudade",
    });
    expect(sofrencia.clima).toBe("sofrencia");
    expect(sofrencia.versoDestaque).toBe("E nessa loucura de dizer que não te quero");

    const romantico = construirContextoSemantico({
      titulo: "Amar Não É Pecado",
      artista: "Luan Santana",
      decada: "2010s",
      textoLetra: "Amar não é pecado e se eu tiver errado / Que se dane o mundo, eu só quero você",
    });
    expect(romantico.clima).toBe("romantico");
    expect(romantico.legendaTematica.length).toBeGreaterThan(15);

    const rock = construirContextoSemantico({
      titulo: "Bohemian Rhapsody",
      artista: "Queen",
      decada: "1970s",
      textoLetra: "Is this the real life? Is this just fantasy?",
    });
    expect(rock.clima).toBe("rock_energia");
  });

  it("varia legendas quando deslocamentoVariante muda", () => {
    const c0 = construirContextoSemantico({
      titulo: "Garota de Ipanema",
      artista: "Tom Jobim",
      decada: "1960s",
      textoLetra: "Olha que coisa mais linda mais cheia de graça",
      deslocamentoVariante: 0,
    });
    const c1 = construirContextoSemantico({
      titulo: "Garota de Ipanema",
      artista: "Tom Jobim",
      decada: "1960s",
      textoLetra: "Olha que coisa mais linda mais cheia de graça",
      deslocamentoVariante: 1,
    });
    expect(c0.clima).toBe("leveza");
    expect(c0.legendaTematica).not.toBe(c1.legendaTematica);
  });
});
