import { describe, expect, it } from "vitest";
import {
  avaliarAderenciaLetra,
  avaliarCorrespondenciaFaixa,
  faixaCorresponde,
  gerarVariantesConsultaLetra,
  normalizarTextoArtista,
  normalizarTextoFaixa,
} from "@/lib/correspondencia-texto";

describe("correspondência global de título e artista", () => {
  it("normaliza acentos, versões ao vivo e pontuação", () => {
    expect(normalizarTextoFaixa("Amar Não É Pecado (Ao Vivo)")).toBe("amar nao e pecado");
    expect(normalizarTextoFaixa("Bohemian Rhapsody - Remastered 2011")).toBe("bohemian rhapsody");
    expect(normalizarTextoArtista("Chitãozinho & Xororó")).toBe("chitaozinho xororo");
  });

  it("aceita correspondências legítimas e bloqueia artistas ou títulos diferentes", () => {
    expect(faixaCorresponde("Evidências", "Chitãozinho & Xororó", "Evidências (Ao Vivo)", "Chitãozinho e Xororó")).toBe(true);
    expect(faixaCorresponde("Bohemian Rhapsody", "Queen", "Bohemian Rhapsody - Remastered 2011", "Queen")).toBe(true);

    // Bloqueia homônimos e contaminação cruzada
    expect(faixaCorresponde("esquema", "João Não", "Esquema Dobrado", "João Gabriel")).toBe(false);
    expect(faixaCorresponde("Bohemian Rhapsody", "Queen", "Bohemian Rhapsody", "Queen Latifah")).toBe(false);
    expect(faixaCorresponde("Amar Não É Pecado", "Luan Santana", "Acredito ou Não", "MC Exemplo")).toBe(false);
  });

  it("informa motivo quando artista está ausente ou diverge", () => {
    const semArtista = avaliarCorrespondenciaFaixa("Evidências", "Chitãozinho & Xororó", "Evidências", "");
    expect(semArtista.corresponde).toBe(false);
    expect(semArtista.motivo).toBe("artista_ausente");
  });

  it("gera variantes coloquiais e núcleo para letras cantadas aproximadas", () => {
    const variantesPt = gerarVariantesConsultaLetra("Vai se entregar para mim, como a primeira vez");
    expect(variantesPt.length).toBeGreaterThanOrEqual(2);
    expect(variantesPt.some((v) => v.includes("pra mim"))).toBe(true);
    expect(variantesPt.some((v) => v.includes("entregar mim"))).toBe(true);

    const variantesEn = gerarVariantesConsultaLetra("I am going to give you up never");
    expect(variantesEn.some((v) => v.includes("gonna"))).toBe(true);
  });

  it("valida aderência real na letra e rejeita músicas que não contêm o verso", () => {
    const letraReal = "Vai se entregar pra mim\nComo a primeira vez\nVai delirar de amor\nSentir o meu calor";
    const ok = avaliarAderenciaLetra(
      "vai se entregar para mim como na primeira vez",
      letraReal,
      "Pássaro de Fogo",
      "Paula Fernandes"
    );
    expect(ok.corresponde).toBe(true);
    expect(ok.janelaProxima).toBe(true);

    const falsoPositivo = avaliarAderenciaLetra(
      "vai se entregar para mim como na primeira vez",
      "Hoje acordei cedo na cidade pensando em outras coisas sem sentido",
      "Pensamentos Soltos",
      "A.D.N."
    );
    expect(falsoPositivo.corresponde).toBe(false);
  });

  it("gera janelas deslizantes e confirma sequência contígua quando parte da frase tem ruído de voz", () => {
    const fraseComRuido = "rompe tá atrás distraiu-se dos quebrei a lança lancei no espaço";
    const variantes = gerarVariantesConsultaLetra(fraseComRuido);
    expect(variantes.some((v) => v.includes("quebrei a lança lancei no espaço"))).toBe(true);

    const letraReal =
      "Rompi tratados, traí os ritos\nQuebrei a lança, lancei no espaço\nUm grito, um desabafo";
    const aderencia = avaliarAderenciaLetra(
      fraseComRuido,
      letraReal,
      "Sangue Latino",
      "Secos & Molhados"
    );
    expect(aderencia.corresponde).toBe(true);
    expect(aderencia.indicePercentual).toBeGreaterThanOrEqual(80);
  });
});
