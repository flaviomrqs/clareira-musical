import { describe, expect, it } from "vitest";
import { provedorLrclib } from "@/services/letras/lrclib";
import { provedorMusicBrainz } from "@/services/musica/musicbrainz";
import { provedorItunes } from "@/services/musica/itunes";
import { provedorOpenverse } from "@/services/midia/openverse";

describe("Smoke tests ao vivo — APIs abertas (sem chave)", () => {
  it("LRCLIB responde para busca real de letra", async () => {
    const resultado = await provedorLrclib.buscar({ consulta: "Is this the real life Bohemian Rhapsody" });
    expect(resultado?.titulo).toBeTruthy();
  });

  it("MusicBrainz retorna metadados de Bohemian Rhapsody", async () => {
    const resultado = await provedorMusicBrainz.buscarFaixa({ titulo: "Bohemian Rhapsody", artista: "Queen" });
    expect(resultado?.artista?.toLowerCase()).toContain("queen");
  });

  it("iTunes Search API retorna faixa e prévia válida", async () => {
    const resultado = await provedorItunes.buscarFaixa({ titulo: "Bohemian Rhapsody", artista: "Queen" });
    expect(resultado?.urlOuvir).toContain("apple.com");
  });

  it("Openverse retorna imagens com licença CC", async () => {
    const itens = await provedorOpenverse.buscar({
      artista: "Queen",
      titulo: "Bohemian Rhapsody",
      anoLancamento: 1975,
      decada: "1970s",
    });
    expect(itens.length).toBeGreaterThan(0);
  });
});
