import { afterEach, describe, expect, it } from "vitest";
import { limparCacheAmbiente } from "@/lib/ambiente";
import { obterOrdemProvedoresMidia } from "@/lib/provedores";
import { calcularDecada, extrairAnoDeData } from "@/services/musica/tipos";

describe("utilitários musicais e ordem de provedores", () => {
  const ordemOriginal = process.env.MEDIA_PROVIDERS_ORDER;

  afterEach(() => {
    process.env.MEDIA_PROVIDERS_ORDER = ordemOriginal;
    limparCacheAmbiente();
  });

  it("extrai ano e calcula década corretamente", () => {
    expect(extrairAnoDeData("1990-08-15")).toBe(1990);
    expect(extrairAnoDeData("1975")).toBe(1975);
    expect(extrairAnoDeData("invalido")).toBeNull();

    expect(calcularDecada(1967)).toBe("1960s");
    expect(calcularDecada(1975)).toBe("1970s");
    expect(calcularDecada(1984)).toBe("1980s");
    expect(calcularDecada(1990)).toBe("1990s");
    expect(calcularDecada(2005)).toBe("2000s");
    expect(calcularDecada(2016)).toBe("2010s");
    expect(calcularDecada(2024)).toBe("2020s");
    expect(calcularDecada(null)).toBe("classic");
  });

  it("respeita ordem de provedores configurada por variável de ambiente", () => {
    process.env.MEDIA_PROVIDERS_ORDER = "klipy, wikimedia, invalido, openverse, klipy";
    limparCacheAmbiente();
    expect(obterOrdemProvedoresMidia()).toEqual(["klipy", "wikimedia", "openverse"]);
  });
});
