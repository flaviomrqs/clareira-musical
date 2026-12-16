import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { promises as fs } from "node:fs";
import os from "node:os";
import path from "node:path";
import {
  buscarAprendizadoPorLetra,
  configurarAprendizadoParaTeste,
  registrarAprendizadoLetra,
} from "@/lib/aprendizado-letras";

describe("sistema de aprendizado local por correção de letra", () => {
  let arquivoTemp = "";

  beforeEach(async () => {
    arquivoTemp = path.join(os.tmpdir(), `clareira-aprendizado-${Date.now()}-${Math.random().toString(16).slice(2)}.json`);
    configurarAprendizadoParaTeste(arquivoTemp);
  });

  afterEach(async () => {
    configurarAprendizadoParaTeste(null);
    await fs.rm(arquivoTemp, { force: true }).catch(() => undefined);
  });

  it("salva correção e reconhece tanto busca exata quanto variação aproximada", async () => {
    await registrarAprendizadoLetra({
      consulta: "Vai se entregar para mim como a primeira vez",
      titulo: "Pássaro de Fogo",
      artista: "Paula Fernandes",
      anoLancamento: 2009,
    });

    const exato = await buscarAprendizadoPorLetra("Vai se entregar pra mim, como a primeira vez");
    expect(exato?.titulo).toBe("Pássaro de Fogo");
    expect(exato?.artista).toBe("Paula Fernandes");

    const aproximado = await buscarAprendizadoPorLetra("vai se entregar pra mim como na primeira vez");
    expect(aproximado?.titulo).toBe("Pássaro de Fogo");
  });

  it("atualiza o registro se o usuário corrigir para outra música", async () => {
    await registrarAprendizadoLetra({
      consulta: "trecho de teste exclusivo para sobrescrita",
      titulo: "Música A",
      artista: "Artista A",
    });

    await registrarAprendizadoLetra({
      consulta: "trecho de teste exclusivo para sobrescrita",
      titulo: "Música B",
      artista: "Artista B",
    });

    const encontrado = await buscarAprendizadoPorLetra("trecho de teste exclusivo para sobrescrita");
    expect(encontrado?.titulo).toBe("Música B");
    expect(encontrado?.artista).toBe("Artista B");
  });
});
