import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { GET as obterSaude } from "@/app/api/saude/route";
import { POST as buscarLetras } from "@/app/api/letras/buscar/route";
import { POST as aprenderLetra } from "@/app/api/letras/aprender/route";
import { POST as buscarMidia } from "@/app/api/midia/buscar/route";
import { GET as obterMusica, POST as buscarMusica } from "@/app/api/musica/buscar/route";
import { GET as obterSugestoes } from "@/app/api/musica/sugestoes/route";
import { configurarAprendizadoParaTeste } from "@/lib/aprendizado-letras";
import { limparCacheMemoria } from "@/lib/cache";
import { limparCacheAmbiente } from "@/lib/ambiente";
import os from "node:os";
import path from "node:path";
import { promises as fs } from "node:fs";

const respostaJson = (dados: unknown, status = 200) =>
  new Response(JSON.stringify(dados), {
    status,
    headers: { "Content-Type": "application/json" },
  });

function criarRequisicaoJson(url: string, corpo: unknown, ip = "198.51.100.10") {
  return new Request(url, {
    method: "POST",
    headers: { "Content-Type": "application/json", "x-forwarded-for": ip },
    body: JSON.stringify(corpo),
  });
}

describe("Testes de integração das rotas /api/*", () => {
  const fetchOriginal = globalThis.fetch;
  const envOriginal = { ...process.env };
  let arquivoAprendizadoTemp = "";

  beforeEach(() => {
    process.env = { ...envOriginal };
    delete process.env.GENIUS_ACCESS_TOKEN;
    delete process.env.KLIPY_API_KEY;
    delete process.env.GIPHY_API_KEY;
    delete process.env.UPSTASH_REDIS_REST_URL;
    delete process.env.UPSTASH_REDIS_REST_TOKEN;
    delete process.env.MEDIA_PROVIDERS_ORDER;
    delete process.env.MEME_PROVIDERS_ORDER;
    limparCacheAmbiente();
    limparCacheMemoria();
    arquivoAprendizadoTemp = path.join(os.tmpdir(), `rotas-aprendizado-${Date.now()}-${Math.random().toString(16).slice(2)}.json`);
    configurarAprendizadoParaTeste(arquivoAprendizadoTemp);
  });

  afterEach(async () => {
    globalThis.fetch = fetchOriginal;
    process.env = envOriginal;
    limparCacheAmbiente();
    configurarAprendizadoParaTeste(null);
    await fs.rm(arquivoAprendizadoTemp, { force: true }).catch(() => undefined);
    vi.restoreAllMocks();
  });

  it("GET /api/saude retorna provedores ativos sem expor segredos", async () => {
    process.env.GENIUS_ACCESS_TOKEN = "token-secreto-nao-expor";
    limparCacheAmbiente();

    const resposta = await obterSaude();
    expect(resposta.status).toBe(200);
    const json = await resposta.json();
    expect(json.sucesso).toBe(true);
    expect(json.status).toBe("ok");
    expect(json.provedores.letras.lrclib.ativo).toBe(true);
    expect(json.provedores.letras.genius.ativo).toBe(true);
    expect(json.provedores.midia.cartaoRetro.ativo).toBe(true);
    expect(JSON.stringify(json)).not.toContain("token-secreto-nao-expor");
  });

  it("POST /api/letras/buscar executa fluxo completo LRCLIB + MusicBrainz + iTunes + Openverse", async () => {
    globalThis.fetch = vi.fn(async (entrada: string | URL | Request) => {
      const url = typeof entrada === "string" ? entrada : entrada.toString();

      if (url.includes("lrclib.net/api/search")) {
        return respostaJson([
          {
            id: 42,
            trackName: "Evidências",
            artistName: "Chitãozinho & Xororó",
            albumName: "Cowboy do Asfalto",
            duration: 279,
            plainLyrics: "E nessa loucura de dizer que não te quero\nVou negando as aparências",
            syncedLyrics: "[00:12.00] E nessa loucura de dizer que não te quero",
          },
        ]);
      }
      if (url.includes("musicbrainz.org/ws/2/recording")) {
        return respostaJson({
          recordings: [
            {
              id: "mbid-evidencias",
              title: "Evidências",
              score: 99,
              "first-release-date": "1990-08-01",
              "artist-credit": [{ name: "Chitãozinho & Xororó" }],
              releases: [{ id: "rel-1", title: "Cowboy do Asfalto", date: "1990-08-01" }],
            },
          ],
        });
      }
      if (url.includes("coverartarchive.org")) {
        return respostaJson({ images: [{ front: true, image: "https://coverartarchive.org/capa.jpg" }] });
      }
      if (url.includes("itunes.apple.com/search")) {
        return respostaJson({
          results: [
            {
              trackName: "Evidências",
              artistName: "Chitãozinho & Xororó",
              collectionName: "Cowboy do Asfalto",
              releaseDate: "1990-08-01T00:00:00Z",
              artworkUrl100: "https://is1-ssl.mzstatic.com/100x100bb.jpg",
              trackViewUrl: "https://music.apple.com/br/album/evidencias/123",
              previewUrl: "https://audio-ssl.itunes.apple.com/previa.m4a",
            },
          ],
        });
      }
      if (url.includes("api.deezer.com/search")) {
        return respostaJson({ data: [] });
      }
      if (url.includes("api.openverse.org/v1/images")) {
        return respostaJson({
          results: [
            {
              id: "ov-1",
              title: "Chitãozinho & Xororó palco 1990",
              url: "https://upload.wikimedia.org/palco.jpg",
              thumbnail: "https://upload.wikimedia.org/palco-thumb.jpg",
              creator: "Fotógrafo CC",
              license: "by-sa",
              license_version: "4.0",
              foreign_landing_url: "https://commons.wikimedia.org/wiki/File:Palco.jpg",
            },
          ],
        });
      }

      return respostaJson({}, 404);
    }) as typeof fetch;

    const resposta = await buscarLetras(
      criarRequisicaoJson("http://localhost:3000/api/letras/buscar", {
        consulta: "E nessa loucura de dizer que não te quero",
      })
    );

    expect(resposta.status).toBe(200);
    const json = await resposta.json();
    expect(json.sucesso).toBe(true);
    expect(json.encontrada).toBe(true);
    expect(json.musica.titulo).toBe("Evidências");
    expect(json.musica.artista).toBe("Chitãozinho & Xororó");
    expect(json.musica.anoLancamento).toBe(1990);
    expect(json.musica.decada).toBe("1990s");
    expect(json.musica.urlPrevia).toBe("https://audio-ssl.itunes.apple.com/previa.m4a");
    expect(json.midia.fonte).toBe("openverse");
  });

  it("POST /api/letras/buscar bloqueia contaminação cruzada entre artistas diferentes", async () => {
    process.env.GENIUS_ACCESS_TOKEN = "token-teste";
    limparCacheAmbiente();

    globalThis.fetch = vi.fn(async (entrada: string | URL | Request) => {
      const url = typeof entrada === "string" ? entrada : entrada.toString();

      if (url.includes("api.genius.com/search")) {
        return respostaJson({
          response: {
            hits: [
              {
                type: "song",
                result: {
                  id: 1001,
                  title: "Amar Não É Pecado",
                  primary_artist: { name: "Luan Santana" },
                  release_date_for_display: "2011",
                  song_art_image_url: "https://images.genius.com/luan.jpg",
                  url: "https://genius.com/Luan-santana-amar-nao-e-pecado-lyrics",
                },
              },
            ],
          },
        });
      }
      if (url.includes("lrclib.net/api/search")) {
        return respostaJson([
          {
            id: 777,
            trackName: "esquema",
            artistName: "João Não",
            albumName: "Uma Nova História - EP",
            plainLyrics: "esquema errado",
          },
        ]);
      }
      if (url.includes("musicbrainz.org/ws/2/recording")) {
        return respostaJson({ recordings: [] });
      }
      if (url.includes("itunes.apple.com/search")) {
        return respostaJson({
          results: [
            {
              trackName: "esquema",
              artistName: "João Não",
              collectionName: "Uma Nova História",
              trackViewUrl: "https://music.apple.com/us/album/esquema/1",
              previewUrl: "https://audio.example/errado.m4a",
            },
            {
              trackName: "Amar Não É Pecado",
              artistName: "Luan Santana",
              collectionName: "Ao Vivo no Rio",
              releaseDate: "2011-04-01T00:00:00Z",
              trackViewUrl: "https://music.apple.com/br/album/amar-nao-e-pecado/999",
              previewUrl: "https://audio.example/luan-correto.m4a",
            },
          ],
        });
      }
      if (url.includes("api.deezer.com/search")) {
        return respostaJson({ data: [] });
      }
      return respostaJson({ results: [] });
    }) as typeof fetch;

    const resposta = await buscarLetras(
      criarRequisicaoJson("http://localhost:3000/api/letras/buscar", {
        consulta: "amar não é pecado e se eu tiver errado",
        incluirMidia: false,
      })
    );

    const json = await resposta.json();
    expect(resposta.status).toBe(200);
    expect(json.encontrada).toBe(true);
    expect(json.musica.titulo).toBe("Amar Não É Pecado");
    expect(json.musica.artista).toBe("Luan Santana");
    expect(json.musica.urlPrevia).toBe("https://audio.example/luan-correto.m4a");
    expect(json.musica.urlOuvir).toContain("amar-nao-e-pecado");
    expect(json.musica.urlSpotify).toContain("Luan%20Santana");
  });

  it("POST /api/letras/buscar retorna encontrada=false para verso longo inexistente", async () => {
    globalThis.fetch = vi.fn(async (entrada: string | URL | Request) => {
      const url = typeof entrada === "string" ? entrada : entrada.toString();
      if (url.includes("lrclib.net/api/search")) return respostaJson([]);
      return respostaJson({ recordings: [], results: [], data: [] });
    }) as typeof fetch;

    const resposta = await buscarLetras(
      criarRequisicaoJson("http://localhost:3000/api/letras/buscar", {
        consulta: "verso inventado totalmente inexistente que nunca esteve em nenhuma musica real",
        incluirMidia: false,
      })
    );

    const json = await resposta.json();
    expect(resposta.status).toBe(200);
    expect(json.sucesso).toBe(true);
    expect(json.encontrada).toBe(false);
    expect(json.musica).toBeNull();
  });

  it("POST /api/letras/buscar aplica rate limiting 429 após exceder o limite", async () => {
    globalThis.fetch = vi.fn(async () => respostaJson([])) as typeof fetch;

    let ultimoStatus = 400;
    for (let i = 0; i < 21; i++) {
      const res = await buscarLetras(
        criarRequisicaoJson(
          "http://localhost:3000/api/letras/buscar",
          { consulta: "ab", incluirMidia: false },
          "203.0.113.77"
        )
      );
      ultimoStatus = res.status;
    }

    expect(ultimoStatus).toBe(429);
  });

  it("POST /api/midia/buscar combina KLIPY + GIPHY em paralelo e avança provedor quando idsExcluidos esgota pool", async () => {
    process.env.KLIPY_API_KEY = "klipy-teste";
    process.env.GIPHY_API_KEY = "giphy-teste";
    limparCacheAmbiente();

    globalThis.fetch = vi.fn(async (entrada: string | URL | Request) => {
      const url = typeof entrada === "string" ? entrada : entrada.toString();
      if (url.includes("api.klipy.com") && url.includes("/gifs/search")) {
        return respostaJson({
          data: {
            data: [
              {
                id: "k1",
                title: "Queen rock show",
                file: { hd: { gif: { url: "https://media.klipy.com/k1.gif" } } },
              },
            ],
          },
        });
      }
      if (url.includes("api.klipy.com") && url.includes("/static-memes/search")) {
        return respostaJson({ data: { data: [] } });
      }
      if (url.includes("api.giphy.com/v1/gifs/search")) {
        return respostaJson({
          data: [
            {
              id: "g1",
              title: "Queen live reaction",
              url: "https://giphy.com/gifs/g1",
              images: {
                downsized: { url: "https://media.giphy.com/media/g1/giphy.gif" },
                fixed_width_small: { url: "https://media.giphy.com/media/g1/200w.gif" },
              },
            },
          ],
        });
      }
      if (url.includes("api.openverse.org/v1/images")) {
        return respostaJson({
          results: [
            {
              id: "ov-fallback",
              title: "Queen band concert 1975",
              url: "https://upload.wikimedia.org/queen.jpg",
              creator: "Arquivo",
              license: "cc0",
              license_version: "1.0",
              foreign_landing_url: "https://commons.wikimedia.org/wiki/File:Queen.jpg",
            },
          ],
        });
      }
      return respostaJson({ results: [] });
    }) as typeof fetch;

    const r1 = await buscarMidia(
      criarRequisicaoJson("http://localhost:3000/api/midia/buscar", {
        artista: "Queen",
        titulo: "Bohemian Rhapsody",
        anoLancamento: 1975,
        idsExcluidos: ["klipy:k1", "giphy:g1"],
      })
    );

    const j1 = await r1.json();
    expect(r1.status).toBe(200);
    expect(j1.sucesso).toBe(true);
    // Como klipy:k1 e giphy:g1 foram excluídos, deve avançar para openverse
    expect(j1.midia.fonte).toBe("openverse");
  });

  it("GET e POST /api/musica/buscar toleram falha parcial da Deezer", async () => {
    globalThis.fetch = vi.fn(async (entrada: string | URL | Request) => {
      const url = typeof entrada === "string" ? entrada : entrada.toString();
      if (url.includes("musicbrainz.org/ws/2/recording")) {
        return respostaJson({
          recordings: [
            {
              id: "mbid-bohemian",
              title: "Bohemian Rhapsody",
              score: 100,
              "first-release-date": "1975-10-31",
              "artist-credit": [{ name: "Queen" }],
            },
          ],
        });
      }
      if (url.includes("api.deezer.com/search")) {
        return respostaJson({ error: "unavailable" }, 503);
      }
      if (url.includes("itunes.apple.com/search")) {
        return respostaJson({ results: [] });
      }
      return respostaJson({}, 404);
    }) as typeof fetch;

    const rGet = await obterMusica(
      new Request("http://localhost:3000/api/musica/buscar?titulo=Bohemian%20Rhapsody&artista=Queen", {
        headers: { "x-forwarded-for": "198.51.100.22" },
      })
    );
    const jGet = await rGet.json();
    expect(rGet.status).toBe(200);
    expect(jGet.encontrada).toBe(true);
    expect(jGet.musica.titulo).toBe("Bohemian Rhapsody");

    const jPost = await buscarMusica(
      criarRequisicaoJson(
        "http://localhost:3000/api/musica/buscar",
        { titulo: "Bohemian Rhapsody", artista: "Queen" },
        "198.51.100.23"
      )
    );
    expect(jPost.status).toBe(200);
    const dadosPost = await jPost.json();
    expect(dadosPost.encontrada).toBe(true);
  });

  it("POST /api/letras/buscar corrige letra cantada aproximada usando variantes e validação real da letra", async () => {
    process.env.GENIUS_ACCESS_TOKEN = "token-teste";
    limparCacheAmbiente();

    globalThis.fetch = vi.fn(async (entrada: string | URL | Request) => {
      const url = typeof entrada === "string" ? entrada : entrada.toString();

      if (url.includes("api.genius.com/search")) {
        const q = decodeURIComponent(url.split("q=")[1] ?? "");
        // Na consulta literal com "para mim", Genius retorna falso positivo
        if (q.toLowerCase().includes("para mim")) {
          return respostaJson({
            response: {
              hits: [
                {
                  type: "song",
                  result: {
                    id: 501,
                    title: "Pensamentos Soltos",
                    primary_artist: { name: "A.D.N." },
                    url: "https://genius.com/adn-pensamentos-soltos",
                  },
                },
              ],
            },
          });
        }
        // Na variante coloquial/núcleo, Genius retorna a música verdadeira
        return respostaJson({
          response: {
            hits: [
              {
                type: "song",
                result: {
                  id: 502,
                  title: "Pássaro de Fogo",
                  primary_artist: { name: "Paula Fernandes" },
                  release_date_for_display: "2009",
                  url: "https://genius.com/paula-fernandes-passaro-de-fogo",
                },
              },
            ],
          },
        });
      }

      if (url.includes("lrclib.net/api/get") || url.includes("lrclib.net/api/search")) {
        if (url.includes("Pensamentos")) {
          return respostaJson(
            url.includes("/get")
              ? {
                  id: 9001,
                  trackName: "Pensamentos Soltos",
                  artistName: "A.D.N.",
                  plainLyrics: "Caminhando pela rua vendo a noite cair sem pensar em nada",
                }
              : [
                  {
                    id: 9001,
                    trackName: "Pensamentos Soltos",
                    artistName: "A.D.N.",
                    plainLyrics: "Caminhando pela rua vendo a noite cair sem pensar em nada",
                  },
                ]
          );
        }
        if (url.includes("ssaro") || url.includes("Paula")) {
          const item = {
            id: 9002,
            trackName: "Pássaro de Fogo",
            artistName: "Paula Fernandes",
            albumName: "Pássaro de Fogo",
            plainLyrics: "Vai se entregar pra mim\nComo a primeira vez\nVai delirar de amor\nSentir o meu calor",
          };
          return respostaJson(url.includes("/get") ? item : [item]);
        }
        return respostaJson([]);
      }

      if (url.includes("musicbrainz.org/ws/2/recording")) {
        return respostaJson({
          recordings: [
            {
              id: "mbid-passaro",
              title: "Pássaro de Fogo",
              score: 99,
              "first-release-date": "2009-04-18",
              "artist-credit": [{ name: "Paula Fernandes" }],
            },
          ],
        });
      }
      if (url.includes("itunes.apple.com/search")) {
        return respostaJson({ results: [] });
      }
      if (url.includes("api.deezer.com/search")) {
        return respostaJson({ data: [] });
      }
      return respostaJson({ results: [] });
    }) as typeof fetch;

    const res = await buscarLetras(
      criarRequisicaoJson(
        "http://localhost:3000/api/letras/buscar",
        {
          consulta: "vai se entregar para mim como a primeira vez",
          incluirMidia: false,
        },
        "198.51.100.88"
      )
    );
    const json = await res.json();
    expect(res.status).toBe(200);
    expect(json.encontrada).toBe(true);
    expect(json.musica.titulo).toBe("Pássaro de Fogo");
    expect(json.musica.artista).toBe("Paula Fernandes");
    expect(json.musica.indiceMatch).toBeGreaterThanOrEqual(80);
    expect(Array.isArray(json.alternativas)).toBe(true);
  });

  it("GET /api/musica/sugestoes retorna sugestões deduplicadas de iTunes e Deezer", async () => {
    globalThis.fetch = vi.fn(async (entrada: string | URL | Request) => {
      const url = typeof entrada === "string" ? entrada : entrada.toString();
      if (url.includes("itunes.apple.com/search")) {
        return respostaJson({
          results: [
            {
              trackName: "Pássaro de Fogo",
              artistName: "Paula Fernandes",
              collectionName: "Pássaro de Fogo",
              releaseDate: "2009-04-18T00:00:00Z",
              artworkUrl100: "https://is1-ssl.mzstatic.com/capa.jpg",
            },
          ],
        });
      }
      if (url.includes("api.deezer.com/search")) {
        return respostaJson({
          data: [
            {
              title: "Pássaro de Fogo",
              artist: { name: "Paula Fernandes" },
              album: { title: "Pássaro de Fogo", cover_medium: "https://cdn-images.dzcdn.net/capa.jpg" },
            },
            {
              title: "Pra Você",
              artist: { name: "Paula Fernandes" },
              album: { title: "Ao Vivo", cover_medium: "https://cdn-images.dzcdn.net/capa2.jpg" },
            },
          ],
        });
      }
      return respostaJson({});
    }) as typeof fetch;

    const res = await obterSugestoes(
      new Request("http://localhost:3000/api/musica/sugestoes?q=Paula%20Fernandes", {
        headers: { "x-forwarded-for": "198.51.100.90" },
      })
    );
    const json = await res.json();
    expect(res.status).toBe(200);
    expect(json.sucesso).toBe(true);
    expect(json.sugestoes).toHaveLength(2);
    expect(json.sugestoes[0].titulo).toBe("Pássaro de Fogo");
  });

  it("POST /api/letras/aprender aceita correção com letra correlacionada e bloqueia falso treinamento", async () => {
    globalThis.fetch = vi.fn(async (entrada: string | URL | Request) => {
      const url = typeof entrada === "string" ? entrada : entrada.toString();
      if (url.includes("musicbrainz.org/ws/2/recording")) {
        if (url.includes("Falsa")) {
          return respostaJson({
            recordings: [
              {
                id: "mbid-falsa",
                title: "Música Falsa Aleatória",
                score: 99,
                "first-release-date": "2020-01-01",
                "artist-credit": [{ name: "Artista Aleatório" }],
              },
            ],
          });
        }
        return respostaJson({
          recordings: [
            {
              id: "mbid-aprendido",
              title: "Tempo Perdido",
              score: 100,
              "first-release-date": "1986-07-20",
              "artist-credit": [{ name: "Legião Urbana" }],
            },
          ],
        });
      }
      if (url.includes("lrclib.net/api")) {
        if (url.includes("Falsa")) {
          const itemFalso = {
            id: 7001,
            trackName: "Música Falsa Aleatória",
            artistName: "Artista Aleatório",
            plainLyrics: "Banana abacaxi foguete espacial na lua distante",
          };
          return respostaJson(url.includes("/get") ? itemFalso : [itemFalso]);
        }
        if (url.includes("Tempo")) {
          const itemReal = {
            id: 7002,
            trackName: "Tempo Perdido",
            artistName: "Legião Urbana",
            plainLyrics: "Todos os dias quando acordo\nNão tenho mais o tempo que passou\nMas tenho muito tempo",
          };
          return respostaJson(url.includes("/get") ? itemReal : [itemReal]);
        }
        return respostaJson([]);
      }
      if (url.includes("itunes.apple.com/search")) return respostaJson({ results: [] });
      if (url.includes("api.deezer.com/search")) return respostaJson({ data: [] });
      if (url.includes("api.openverse.org")) return respostaJson({ results: [] });
      return respostaJson({ results: [] });
    }) as typeof fetch;

    // 1) Tentativa de FALSO treinamento (letra 0% correlacionada) -> NÃO deve ser gravada
    const falso = await aprenderLetra(
      criarRequisicaoJson(
        "http://localhost:3000/api/letras/aprender",
        {
          consulta: "todos os dias quando acordo nao tenho mais o tempo que passou",
          titulo: "Música Falsa Aleatória",
          artista: "Artista Aleatório",
          musicaAnterior: { titulo: "Tempo Perdido", artista: "Legião Urbana", indiceMatch: 95 },
          incluirMidia: false,
        },
        "198.51.100.91"
      )
    );
    const jsonFalso = await falso.json();
    expect(falso.status).toBe(200);
    expect(jsonFalso.musica.indiceMatch).toBeLessThan(30);

    // Próxima busca NÃO pode ter sido contaminada pelo falso treinamento
    const buscaPosFalso = await buscarLetras(
      criarRequisicaoJson(
        "http://localhost:3000/api/letras/buscar",
        {
          consulta: "todos os dias quando acordo nao tenho mais o tempo que passou",
          incluirMidia: false,
        },
        "198.51.100.92"
      )
    );
    const jsonPosFalso = await buscaPosFalso.json();
    expect(jsonPosFalso.musica?.titulo).not.toBe("Música Falsa Aleatória");

    // 2) Correção LEGÍTIMA (letra 100% correlacionada) -> salva silenciosamente
    const real = await aprenderLetra(
      criarRequisicaoJson(
        "http://localhost:3000/api/letras/aprender",
        {
          consulta: "todos os dias quando acordo nao tenho mais o tempo que passou",
          titulo: "Tempo Perdido",
          artista: "Legião Urbana",
          anoLancamento: 1986,
          incluirMidia: false,
        },
        "198.51.100.93"
      )
    );
    const jsonReal = await real.json();
    expect(real.status).toBe(200);
    expect(jsonReal.musica.indiceMatch).toBeGreaterThanOrEqual(90);

    // Próxima busca já encontra a música certa sem mencionar "aprendido"
    const buscaPosReal = await buscarLetras(
      criarRequisicaoJson(
        "http://localhost:3000/api/letras/buscar",
        {
          consulta: "todos os dias quando acordo nao tenho mais o tempo que passou",
          incluirMidia: false,
        },
        "198.51.100.94"
      )
    );
    const jsonPosReal = await buscaPosReal.json();
    expect(buscaPosReal.status).toBe(200);
    expect(jsonPosReal.encontrada).toBe(true);
    expect(jsonPosReal.musica.titulo).toBe("Tempo Perdido");
    expect(jsonPosReal.musica.artista).toBe("Legião Urbana");
    expect(jsonPosReal.musica.detalheMatch).not.toContain("Aprendido");
  });

  it("POST /api/letras/buscar desempata candidatos pela maior aderência real na letra (Item B)", async () => {
    process.env.GENIUS_ACCESS_TOKEN = "token-teste";
    limparCacheAmbiente();

    globalThis.fetch = vi.fn(async (entrada: string | URL | Request) => {
      const url = typeof entrada === "string" ? entrada : entrada.toString();
      if (url.includes("api.genius.com/search")) {
        return respostaJson({
          response: {
            hits: [
              {
                type: "song",
                result: {
                  id: 801,
                  title: "Faixa Parcial",
                  primary_artist: { name: "Artista Parcial" },
                  url: "https://genius.com/parcial",
                },
              },
              {
                type: "song",
                result: {
                  id: 802,
                  title: "Faixa Exata",
                  primary_artist: { name: "Artista Exato" },
                  release_date_for_display: "1998",
                  url: "https://genius.com/exata",
                },
              },
            ],
          },
        });
      }
      if (url.includes("lrclib.net/api")) {
        if (url.includes("Parcial")) {
          const item = {
            id: 8001,
            trackName: "Faixa Parcial",
            artistName: "Artista Parcial",
            plainLyrics: "Estrela distante brilha noite calma no horizonte",
          };
          return respostaJson(url.includes("/get") ? item : [item]);
        }
        if (url.includes("Exata")) {
          const item = {
            id: 8002,
            trackName: "Faixa Exata",
            artistName: "Artista Exato",
            plainLyrics: "Estrela distante brilha forte nesta madrugada de verão",
          };
          return respostaJson(url.includes("/get") ? item : [item]);
        }
        return respostaJson([]);
      }
      if (url.includes("musicbrainz.org/ws/2/recording")) {
        return respostaJson({
          recordings: [
            {
              id: "mbid-exata",
              title: "Faixa Exata",
              score: 99,
              "first-release-date": "1998-05-10",
              "artist-credit": [{ name: "Artista Exato" }],
            },
          ],
        });
      }
      if (url.includes("itunes.apple.com/search")) return respostaJson({ results: [] });
      if (url.includes("api.deezer.com/search")) return respostaJson({ data: [] });
      return respostaJson({});
    }) as typeof fetch;

    const res = await buscarLetras(
      criarRequisicaoJson(
        "http://localhost:3000/api/letras/buscar",
        {
          consulta: "estrela distante brilha forte nesta madrugada de verão",
          incluirMidia: false,
        },
        "198.51.100.99"
      )
    );
    const json = await res.json();
    expect(res.status).toBe(200);
    expect(json.encontrada).toBe(true);
    expect(json.musica.titulo).toBe("Faixa Exata");
    expect(json.musica.artista).toBe("Artista Exato");
    expect(json.musica.indiceMatch).toBe(100);
  });
});
