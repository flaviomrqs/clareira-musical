"use client";

import { useCallback, useRef, useState } from "react";
import { useAudioFloresta } from "@/hooks/useAudioFloresta";
import { useHistoricoPesquisas } from "@/hooks/useHistoricoPesquisas";
import type {
  DadosIdentificacao,
  EstadoErroInterface,
  FaseAplicacao,
  RegistroHistorico,
  VisaoAtiva,
} from "@/types/interface";
import type { SugestaoMusica } from "@/types/musica";
import { AvisoErro } from "./AvisoErro";
import { BarraSuperior } from "./BarraSuperior";
import { CartaoResultado } from "./CartaoResultado";
import { CenarioFloresta } from "./CenarioFloresta";
import { MinigameGatos } from "./MinigameGatos";
import { PainelBusca } from "./PainelBusca";
import { PainelHistorico } from "./PainelHistorico";
import { TelaCarregamento } from "./TelaCarregamento";

const CHAVE_MIDIAS_SESSAO = "clareira-musical:midias-vistas:v1";

function carregarMidiasVistasSessao(): string[] {
  if (typeof window === "undefined") return [];
  try {
    const bruto = window.sessionStorage.getItem(CHAVE_MIDIAS_SESSAO);
    if (!bruto) return [];
    const parsed = JSON.parse(bruto);
    return Array.isArray(parsed)
      ? parsed.filter((item): item is string => typeof item === "string").slice(-24)
      : [];
  } catch {
    return [];
  }
}

function registrarMidiaVistaSessao(atual: string[], proximoId: string): string[] {
  const limpo = proximoId.trim();
  if (!limpo) return atual;
  const semDuplicata = [...atual.filter((id) => id !== limpo), limpo].slice(-24);
  if (typeof window !== "undefined") {
    try {
      window.sessionStorage.setItem(CHAVE_MIDIAS_SESSAO, JSON.stringify(semDuplicata));
    } catch {
      // ignora restrições de sessionStorage
    }
  }
  return semDuplicata;
}

function mapearErroApi(
  status: number,
  codigo?: string,
  mensagem?: string,
  tentarNovamenteEmSeg?: number
): EstadoErroInterface {
  if (status === 429 || codigo === "LIMITE_EXCEDIDO") {
    return {
      tipo: "LIMITE_EXCEDIDO",
      rotuloCodigo: "SERVIDOR EM COOLDOWN",
      titulo: "Muitas tentativas em sequência",
      mensagem: mensagem || "Atingimos o limite temporário de requisições por minuto.",
      dica: `Aguarde ${tentarNovamenteEmSeg ?? 30} segundos antes de enviar outra busca.`,
      tentarNovamenteEmSeg,
    };
  }
  return {
    tipo: "PROVEDOR_INDISPONIVEL",
    rotuloCodigo: "MODO OFFLINE / INDISPONÍVEL",
    titulo: "Serviço temporariamente indisponível",
    mensagem: mensagem || "Os provedores externos não responderam a tempo.",
    dica: "Tente novamente em instantes.",
  };
}

/**
 * Componente raiz da Clareira Musical: coordena buscas com proteção de concorrência
 * (AbortController), sorteio aleatório de mídias, histórico local, trilha 16-bit e minigame.
 */
export function ClareiraMusicalApp() {
  const [visaoAtiva, setVisaoAtiva] = useState<VisaoAtiva>("busca");
  const [fase, setFase] = useState<FaseAplicacao>("ocioso");
  const [consulta, setConsulta] = useState("");
  const [resultado, setResultado] = useState<DadosIdentificacao | null>(null);
  const [estadoErro, setEstadoErro] = useState<EstadoErroInterface | null>(null);
  const [midiasVistas, setMidiasVistas] = useState<string[]>([]);
  const [sorteandoMidia, setSorteandoMidia] = useState(false);
  const [corrigindoMusica, setCorrigindoMusica] = useState(false);
  const [avisoAprendido, setAvisoAprendido] = useState<string | null>(null);

  const historico = useHistoricoPesquisas();
  const audioFloresta = useAudioFloresta();
  const { definirAudioExternoAtivo, tocarSinoGato } = audioFloresta;

  const aoEncontrarGato = useCallback((vitoria: boolean) => tocarSinoGato(vitoria), [tocarSinoGato]);
  const aoAlterarPrevia = useCallback((tocando: boolean) => definirAudioExternoAtivo("previa", tocando), [definirAudioExternoAtivo]);
  const aoAlterarMicrofone = useCallback((ouvindo: boolean) => definirAudioExternoAtivo("microfone", ouvindo), [definirAudioExternoAtivo]);

  const abortBuscaRef = useRef<AbortController | null>(null);
  const abortSorteioRef = useRef<AbortController | null>(null);
  const seqBuscaRef = useRef(0);
  const seqSorteioRef = useRef(0);

  const cancelarRequisicoesPendentes = useCallback(() => {
    seqBuscaRef.current += 1;
    seqSorteioRef.current += 1;
    abortBuscaRef.current?.abort();
    abortBuscaRef.current = null;
    abortSorteioRef.current?.abort();
    abortSorteioRef.current = null;
  }, []);

  const enviarBuscaLetra = useCallback(
    async (textoSobrescrito?: string) => {
      const limpo = (textoSobrescrito ?? consulta).trim();
      if (limpo.length < 3) return;

      cancelarRequisicoesPendentes();
      const seq = seqBuscaRef.current;
      const controlador = new AbortController();
      abortBuscaRef.current = controlador;

      setVisaoAtiva("busca");
      setFase("processando");
      setEstadoErro(null);
      setSorteandoMidia(false);
      setAvisoAprendido(null);

      try {
        const idsExcluidos = Array.from(
          new Set([...carregarMidiasVistasSessao(), ...midiasVistas])
        ).slice(-24);

        const res = await fetch("/api/letras/buscar", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          signal: controlador.signal,
          body: JSON.stringify({ consulta: limpo, incluirMidia: true, idsExcluidos }),
        });
        const dados = await res.json();
        if (seq !== seqBuscaRef.current) return;

        if (!res.ok || !dados.sucesso) {
          setEstadoErro(
            mapearErroApi(res.status, dados?.erro?.codigo, dados?.erro?.mensagem, dados?.erro?.tentarNovamenteEmSeg)
          );
          setFase("erro");
          return;
        }

        if (!dados.encontrada || !dados.musica) {
          setResultado(null);
          setFase("nao_encontrado");
          return;
        }

        const proximoIdMidia = dados.midia?.id ? String(dados.midia.id) : "";
        const proximasVistas = proximoIdMidia
          ? registrarMidiaVistaSessao(idsExcluidos, proximoIdMidia)
          : idsExcluidos;

        const proximoResultado: DadosIdentificacao = {
          metodo: "letra",
          consultaOriginal: limpo,
          musica: dados.musica,
          letra: dados.letra ?? null,
          midia: dados.midia ?? null,
          alternativas: Array.isArray(dados.alternativas) ? dados.alternativas : [],
          fontesConsultadas: dados.meta?.fontesConsultadas ?? [],
        };

        setMidiasVistas(proximasVistas);
        setResultado(proximoResultado);
        setFase("sucesso");
        historico.registrarPesquisa(limpo, proximoResultado);
      } catch (erro) {
        if (erro instanceof Error && erro.name === "AbortError") return;
        if (seq !== seqBuscaRef.current) return;
        setEstadoErro({
          tipo: "ERRO_REDE",
          rotuloCodigo: "SEM CONEXÃO",
          titulo: "Falha de rede na pesquisa",
          mensagem: "Não foi possível conectar ao servidor agora.",
          dica: "Confira sua conexão e tente novamente.",
        });
        setFase("erro");
      }
    },
    [cancelarRequisicoesPendentes, consulta, historico, midiasVistas]
  );

  const sortearOutraMidia = useCallback(async () => {
    if (!resultado || sorteandoMidia) return;
    abortSorteioRef.current?.abort();

    const seq = ++seqSorteioRef.current;
    const seqBuscaInicio = seqBuscaRef.current;
    const controlador = new AbortController();
    abortSorteioRef.current = controlador;

    setSorteandoMidia(true);
    try {
      const idsExcluidos = Array.from(
        new Set([...carregarMidiasVistasSessao(), ...midiasVistas])
      ).slice(-24);

      const res = await fetch("/api/midia/buscar", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        signal: controlador.signal,
        body: JSON.stringify({
          artista: resultado.musica.artista,
          titulo: resultado.musica.titulo,
          anoLancamento: resultado.musica.anoLancamento,
          decada: resultado.musica.decada,
          idsExcluidos,
          trechoLetra: resultado.letra?.trecho ?? null,
        }),
      });
      const dados = await res.json();
      if (seq !== seqSorteioRef.current || seqBuscaInicio !== seqBuscaRef.current) return;

      if (res.ok && dados.sucesso && dados.midia) {
        setMidiasVistas(registrarMidiaVistaSessao(idsExcluidos, String(dados.midia.id)));
        setResultado((prev) => (prev ? { ...prev, midia: dados.midia } : prev));
      }
    } catch (erro) {
      if (erro instanceof Error && erro.name === "AbortError") return;
    } finally {
      if (seq === seqSorteioRef.current) setSorteandoMidia(false);
    }
  }, [midiasVistas, resultado, sorteandoMidia]);

  const corrigirEAprenderMusica = useCallback(
    async (sugestao: SugestaoMusica) => {
      if (!resultado?.consultaOriginal || corrigindoMusica) return;
      setCorrigindoMusica(true);
      setAvisoAprendido(null);

      try {
        const idsExcluidos = Array.from(
          new Set([...carregarMidiasVistasSessao(), ...midiasVistas])
        ).slice(-24);

        const res = await fetch("/api/letras/aprender", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            consulta: resultado.consultaOriginal,
            titulo: sugestao.titulo,
            artista: sugestao.artista,
            album: sugestao.album,
            anoLancamento: sugestao.anoLancamento,
            capa: sugestao.capa,
            musicaAnterior: {
              titulo: resultado.musica.titulo,
              artista: resultado.musica.artista,
              indiceMatch: resultado.musica.indiceMatch,
            },
            idsExcluidos,
          }),
        });
        const dados = await res.json();
        if (!res.ok || !dados.sucesso || !dados.musica) {
          setAvisoAprendido("Não foi possível salvar a correção agora. Tente novamente.");
          return;
        }

        const proximoIdMidia = dados.midia?.id ? String(dados.midia.id) : "";
        const proximasVistas = proximoIdMidia
          ? registrarMidiaVistaSessao(idsExcluidos, proximoIdMidia)
          : idsExcluidos;

        const atualizado: DadosIdentificacao = {
          metodo: "letra",
          consultaOriginal: resultado.consultaOriginal,
          musica: dados.musica,
          letra: dados.letra ?? null,
          midia: dados.midia ?? null,
          alternativas: (resultado.alternativas ?? []).filter(
            (a) => !(a.titulo === sugestao.titulo && a.artista === sugestao.artista)
          ),
          fontesConsultadas: dados.meta?.fontesConsultadas ?? [],
        };

        setMidiasVistas(proximasVistas);
        setResultado(atualizado);
        historico.registrarPesquisa(resultado.consultaOriginal, atualizado);
        setAvisoAprendido(
          `✓ Música atualizada para "${dados.musica.titulo} — ${dados.musica.artista}".`
        );
      } catch {
        setAvisoAprendido("Falha de conexão ao salvar a correção.");
      } finally {
        setCorrigindoMusica(false);
      }
    },
    [corrigindoMusica, historico, midiasVistas, resultado]
  );

  const voltarInicio = useCallback(() => {
    cancelarRequisicoesPendentes();
    setVisaoAtiva("busca");
    setConsulta("");
    setResultado(null);
    setEstadoErro(null);
    setMidiasVistas([]);
    setSorteandoMidia(false);
    setCorrigindoMusica(false);
    setAvisoAprendido(null);
    setFase("ocioso");
  }, [cancelarRequisicoesPendentes]);

  const abrirRegistroHistorico = useCallback(
    (registro: RegistroHistorico) => {
      cancelarRequisicoesPendentes();
      setVisaoAtiva("busca");
      setEstadoErro(null);
      setSorteandoMidia(false);
      setResultado({
        ...registro.resultado,
        consultaOriginal: registro.resultado.consultaOriginal ?? registro.consulta,
      });
      setMidiasVistas(registro.resultado.midia?.id ? [String(registro.resultado.midia.id)] : []);
      setFase("sucesso");
    },
    [cancelarRequisicoesPendentes]
  );

  const textoAcessibilidade =
    visaoAtiva === "historico"
      ? `Histórico de pesquisas com ${historico.registros.length} músicas salvas.`
      : fase === "processando"
        ? "Processando identificação musical e buscando reação visual da época."
        : fase === "sucesso" && resultado
          ? `Música identificada: ${resultado.musica.titulo} de ${resultado.musica.artista}.`
          : fase === "nao_encontrado"
            ? "Música não encontrada."
            : fase === "erro" && estadoErro
              ? `${estadoErro.titulo}. ${estadoErro.mensagem}`
              : "";

  return (
    <>
      <CenarioFloresta />
      <MinigameGatos aoEncontrarGato={aoEncontrarGato} />

      <div className="relative z-10 min-h-screen flex flex-col justify-between px-4 py-5 sm:px-6 sm:py-7 gap-6">
        <BarraSuperior
          visaoAtiva={visaoAtiva}
          totalHistorico={historico.registros.length}
          somAtivo={audioFloresta.ativo}
          volume={audioFloresta.volume}
          musicaTocando={audioFloresta.tocando}
          aguardandoInteracao={audioFloresta.aguardandoInteracao}
          aoSelecionarBusca={voltarInicio}
          aoSelecionarHistorico={() => setVisaoAtiva("historico")}
          aoAlternarSom={audioFloresta.alternarSom}
          aoAlterarVolume={audioFloresta.definirVolume}
        />

        <main className="flex-1 flex flex-col items-center justify-center w-full">
          <div className="sr-only" aria-live="polite">
            {textoAcessibilidade}
          </div>

          {visaoAtiva === "historico" ? (
            <PainelHistorico
              registros={historico.registros}
              aoAbrirRegistro={abrirRegistroHistorico}
              aoRemoverRegistro={historico.removerRegistro}
              aoVoltarBusca={voltarInicio}
            />
          ) : (
            <>
              {fase === "ocioso" && (
                <PainelBusca
                  consulta={consulta}
                  aoAlterarConsulta={setConsulta}
                  aoEnviarLetra={enviarBuscaLetra}
                  aoAlterarMicrofone={aoAlterarMicrofone}
                />
              )}

              {fase === "processando" && <TelaCarregamento />}

              {fase === "sucesso" && resultado && (
                <CartaoResultado
                  dados={resultado}
                  sorteandoMidia={sorteandoMidia}
                  corrigindoMusica={corrigindoMusica}
                  avisoAprendido={avisoAprendido}
                  aoSortearOutraMidia={() => void sortearOutraMidia()}
                  aoCorrigirMusica={(sug) => void corrigirEAprenderMusica(sug)}
                  aoVoltar={voltarInicio}
                  aoAlterarPreviaTocando={aoAlterarPrevia}
                />
              )}

              {(fase === "nao_encontrado" || fase === "erro") && (
                <AvisoErro
                  modo={fase === "nao_encontrado" ? "nao_encontrado" : "erro"}
                  erro={estadoErro}
                  aoTentarNovamente={voltarInicio}
                />
              )}
            </>
          )}
        </main>

        <footer className="w-full max-w-4xl mx-auto text-center">
          <p className="forest-footer-pill inline-block px-4 py-2 font-mono-ui text-[11px] sm:text-xs">
            Privacidade: o reconhecimento de voz roda diretamente no navegador • metadados e
            mídias creditam suas fontes originais.
          </p>
        </footer>
      </div>
    </>
  );
}
