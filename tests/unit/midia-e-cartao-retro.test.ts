import { describe, expect, it } from "vitest";
import {
  construirItemCartaoRetro,
  escolherLegendaDecada,
  gerarCartaoDecadaRetro,
  LEGENDAS_POR_DECADA,
} from "@/services/midia/cartao-retro";
import { midiaEhRelevante } from "@/services/midia/tipos";
import type { Decada } from "@/types/musica";

describe("relevância de mídia visual e cartão retrô", () => {
  it("aceita artista com/sem acento e rejeita resultados sem relação ou com ruído", () => {
    expect(midiaEhRelevante("Chitaozinho e Xororo show ao vivo 1990", "Chitãozinho & Xororó", "Evidências")).toBe(true);
    expect(midiaEhRelevante("Freddie Mercury Queen rock concert Wembley 1986", "Queen", "Bohemian Rhapsody")).toBe(true);
    expect(midiaEhRelevante("Cute cat sleeping on sofa funny gif", "Chitãozinho & Xororó", "Evidências")).toBe(false);
    expect(midiaEhRelevante("The Norbreck Castle Hotel, Queens Promenade", "Queen", "Bohemian Rhapsody")).toBe(false);
    expect(midiaEhRelevante("VAI CHOVER NÃO", "João Não", "esquema")).toBe(false);
    expect(midiaEhRelevante("João Não cantando ao vivo", "João Não", "esquema")).toBe(true);
  });

  it("gera cartões retrô válidos para todas as décadas e respeita idsExcluidos", () => {
    expect(escolherLegendaDecada("1990s", 0)).toBe(LEGENDAS_POR_DECADA["1990s"][0]);

    const primeiro = construirItemCartaoRetro({
      titulo: "Evidências",
      artista: "Chitãozinho & Xororó",
      anoLancamento: 1990,
      decada: "1990s",
    });
    const segundo = construirItemCartaoRetro({
      titulo: "Evidências",
      artista: "Chitãozinho & Xororó",
      anoLancamento: 1990,
      decada: "1990s",
      idsExcluidos: [primeiro.id],
    });
    expect(segundo.id).not.toBe(primeiro.id);

    const decadas: Decada[] = ["1960s", "1970s", "1980s", "1990s", "2000s", "2010s", "2020s", "classic"];
    for (const decada of decadas) {
      const card = gerarCartaoDecadaRetro({
        titulo: "Evidências",
        artista: "Chitãozinho & Xororó",
        anoLancamento: decada === "classic" ? null : 1990,
        decada,
      });
      expect(card.svgDataUri.startsWith("data:image/svg+xml;charset=utf-8,")).toBe(true);
    }
  });

  it("escapa caracteres XML no SVG para evitar injeção", () => {
    const item = construirItemCartaoRetro({
      titulo: '<script>alert("xss")</script>',
      artista: "Banda & Teste",
      anoLancamento: 1995,
      decada: "1990s",
    });
    const svg = decodeURIComponent(item.url.replace("data:image/svg+xml;charset=utf-8,", ""));
    expect(svg).not.toContain("<script>");
    expect(svg).toContain("&lt;script&gt;");
    expect(svg).toContain("&amp;");
    expect(item.fonte).toBe("cartao-retro");
  });
});
