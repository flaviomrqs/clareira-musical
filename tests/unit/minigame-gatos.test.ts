import { describe, expect, it } from "vitest";
import {
  ESCONDERIJOS_GATOS,
  obterProximaDicaGato,
  sortearGatosSecretos,
  TOTAL_GATOS_SECRETOS,
  URL_PLAYLIST_STARDEW,
} from "@/lib/minigame-gatos";

describe("minigame dos 7 gatos escondidos", () => {
  it("mantém pool amplo (>= 24 esconderijos) com IDs únicos", () => {
    expect(TOTAL_GATOS_SECRETOS).toBe(7);
    expect(ESCONDERIJOS_GATOS.length).toBeGreaterThanOrEqual(24);
    expect(new Set(ESCONDERIJOS_GATOS.map((g) => g.id)).size).toBe(ESCONDERIJOS_GATOS.length);
  });

  it("sorteia 7 posições únicas incluindo 2 gatos fujões, aplica jitter e varia entre partidas", () => {
    const sorteio = sortearGatosSecretos(7);
    expect(sorteio).toHaveLength(7);
    expect(new Set(sorteio.map((g) => g.id)).size).toBe(7);
    expect(sorteio.filter((g) => g.artimanha === "gato-fujao").length).toBeGreaterThanOrEqual(2);
    expect(sorteio.every((g) => typeof g.deslocamentoX === "number" && typeof g.deslocamentoY === "number")).toBe(true);

    const sequencias = new Set(
      Array.from({ length: 8 }, () => sortearGatosSecretos(7).map((g) => g.id).join(","))
    );
    expect(sequencias.size).toBeGreaterThan(1);
  });

  it("aponta para playlist oficial de Stardew Valley e retorna dicas corretas", () => {
    expect(URL_PLAYLIST_STARDEW).toBe("https://www.youtube.com/playlist?list=PLKDOdCjxOjzIFucHobwJpSK4-vAVXST90");
    const gatos = sortearGatosSecretos(7, () => 0.42);
    expect(obterProximaDicaGato(gatos, [])).toBe(gatos[0].dica);
    expect(obterProximaDicaGato(gatos, [gatos[0].id])).toBe(gatos[1].dica);
    expect(obterProximaDicaGato(gatos, gatos.map((g) => g.id))).toBeNull();
  });
});
