import { afterEach, describe, expect, it, vi } from "vitest";
import { limparCacheAmbiente } from "@/lib/ambiente";
import { comCache, construirChaveCache, limparCacheMemoria } from "@/lib/cache";
import { extrairIpCliente, verificarLimiteRequisicoes } from "@/lib/limite-requisicoes";

describe("cache e limite de requisições", () => {
  afterEach(() => {
    limparCacheMemoria();
    limparCacheAmbiente();
  });

  it("armazena resultados válidos e nunca grava listas vazias em cache", async () => {
    const chave = construirChaveCache("teste", "item-a");
    let chamadas = 0;

    const r1 = await comCache(chave, 60, async () => {
      chamadas++;
      return { ok: true };
    });
    const r2 = await comCache(chave, 60, async () => {
      chamadas++;
      return { ok: false };
    });

    expect(r1.cacheAtivo).toBe(false);
    expect(r2.cacheAtivo).toBe(true);
    expect(r2.valor).toEqual({ ok: true });
    expect(chamadas).toBe(1);

    const chaveVazia = construirChaveCache("teste", "vazio");
    const carregadorVazio = vi.fn(async () => [] as string[]);
    await comCache(chaveVazia, 60, carregadorVazio);
    await comCache(chaveVazia, 60, carregadorVazio);
    expect(carregadorVazio).toHaveBeenCalledTimes(2);
  });

  it("aplica rate limiting por IP e extrai IP de cabeçalhos proxy", async () => {
    const cab = new Headers({ "x-forwarded-for": "203.0.113.10, 10.0.0.1" });
    expect(extrairIpCliente(cab)).toBe("203.0.113.10");

    const d1 = await verificarLimiteRequisicoes("203.0.113.10", "rota_teste", 2, 60);
    const d2 = await verificarLimiteRequisicoes("203.0.113.10", "rota_teste", 2, 60);
    const d3 = await verificarLimiteRequisicoes("203.0.113.10", "rota_teste", 2, 60);

    expect(d1.permitido).toBe(true);
    expect(d2.permitido).toBe(true);
    expect(d3.permitido).toBe(false);
    expect(d3.tentarNovamenteEmSeg).toBe(60);
  });
});
