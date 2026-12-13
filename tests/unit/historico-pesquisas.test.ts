import { describe, expect, it } from "vitest";
import {
  adicionarRegistroHistorico,
  ITENS_INICIAIS_HISTORICO,
  MAX_ITENS_HISTORICO,
  removerRegistroHistorico,
} from "@/hooks/useHistoricoPesquisas";
import type { DadosIdentificacao, RegistroHistorico } from "@/types/interface";

function criarResultado(titulo: string, artista: string): DadosIdentificacao {
  return {
    metodo: "letra",
    musica: {
      titulo,
      artista,
      album: "Álbum Teste",
      dataLancamento: "2011",
      anoLancamento: 2011,
      decada: "2010s",
      capa: null,
      urlOuvir: "https://music.apple.com/test",
      provedorOuvir: "Apple Music / iTunes",
      urlPrevia: null,
      urlSpotify: `https://open.spotify.com/search/${encodeURIComponent(`${titulo} ${artista}`)}`,
      idFaixaSpotify: null,
      mbid: null,
      releaseGroupMbid: null,
      fonte: "genius",
      fontesUsadas: ["genius"],
      correspondenciaVerificada: true,
    },
    letra: null,
    midia: null,
    fontesConsultadas: [],
  };
}

describe("histórico de pesquisas", () => {
  it("exibe 3 itens inicialmente e adiciona mais recente no topo", () => {
    expect(ITENS_INICIAIS_HISTORICO).toBe(3);

    let lista: RegistroHistorico[] = [];
    lista = adicionarRegistroHistorico(lista, "evidencias", criarResultado("Evidências", "Chitãozinho & Xororó"), "2026-12-13T10:00:00Z");
    lista = adicionarRegistroHistorico(lista, "bohemian", criarResultado("Bohemian Rhapsody", "Queen"), "2026-12-13T10:01:00Z");
    lista = adicionarRegistroHistorico(lista, "ipanema", criarResultado("Garota de Ipanema", "Tom Jobim"), "2026-12-13T10:02:00Z");
    lista = adicionarRegistroHistorico(lista, "amar", criarResultado("Amar Não É Pecado", "Luan Santana"), "2026-12-13T10:03:00Z");

    expect(lista).toHaveLength(4);
    expect(lista[0].resultado.musica.titulo).toBe("Amar Não É Pecado");
    expect(lista.slice(0, ITENS_INICIAIS_HISTORICO)).toHaveLength(3);
  });

  it("deduplica pela mesma música + artista e suporta remoção", () => {
    let lista: RegistroHistorico[] = [];
    lista = adicionarRegistroHistorico(lista, "evidencias", criarResultado("Evidências", "Chitãozinho & Xororó"));
    lista = adicionarRegistroHistorico(lista, "queen", criarResultado("Bohemian Rhapsody", "Queen"));
    lista = adicionarRegistroHistorico(lista, "e nessa loucura", criarResultado("Evidências (Ao Vivo)", "Chitãozinho e Xororó"));

    expect(lista).toHaveLength(2);
    expect(lista[0].consulta).toBe("e nessa loucura");

    const aposRemocao = removerRegistroHistorico(lista, lista[0].id);
    expect(aposRemocao).toHaveLength(1);
    expect(aposRemocao[0].resultado.musica.titulo).toBe("Bohemian Rhapsody");
  });

  it("respeita limite máximo MAX_ITENS_HISTORICO", () => {
    let lista: RegistroHistorico[] = [];
    const total = MAX_ITENS_HISTORICO + 5;
    for (let i = 0; i < total; i++) {
      const cod = `${String.fromCharCode(65 + Math.floor(i / 26))}${String.fromCharCode(65 + (i % 26))}`;
      lista = adicionarRegistroHistorico(lista, `q-${i}`, criarResultado(`Canção ${cod}${100 + i}`, `Banda ${cod}${200 + i}`));
    }
    expect(lista).toHaveLength(MAX_ITENS_HISTORICO);
  });
});
