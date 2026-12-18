<div align="center">

# 🌿 ★ CLAREIRA MUSICAL ★ 🌿
### `16-BIT ADVENTURE EDITION`

*Descubra músicas por trechos de letra ou voz em uma clareira animada de 16 bits, com metadados verificados, prévia de áudio e reações visuais da época.*

![Versão](https://img.shields.io/badge/VERS%C3%83O-1.1-153322?style=for-the-badge&color=2F5E3B&labelColor=153322)
![Next.js](https://img.shields.io/badge/NEXT.JS-15-153322?style=for-the-badge&logo=next.js&logoColor=F4E285)
![React](https://img.shields.io/badge/REACT-19-1F442C?style=for-the-badge&logo=react&logoColor=A3D929)
![TypeScript](https://img.shields.io/badge/TYPESCRIPT-5.8-153322?style=for-the-badge&logo=typescript&logoColor=F5F2DC)
![Tailwind CSS](https://img.shields.io/badge/TAILWIND-V4-1F442C?style=for-the-badge&logo=tailwindcss&logoColor=A3D929)
![Web Audio API](https://img.shields.io/badge/TRILHA_16--BIT-WEB_AUDIO-153322?style=for-the-badge&color=2F5E3B&labelColor=153322)
![Vitest](https://img.shields.io/badge/TESTES-VITEST-1F442C?style=for-the-badge&logo=vitest&logoColor=F4E285)

</div>

---

## 🧭 Como a Clareira Musical funciona? (Explicação simples)

A ideia é direta: você lembra só de um pedacinho de uma música e quer redescobrir qual é.

1. **Você digita ou fala um trecho:** escreva algumas palavras do refrão na caixa de busca ou clique no microfone para ditar pelo próprio navegador (você pode revisar o texto antes de enviar).
2. **O servidor investiga a música certa:** o backend consulta bases musicais legítimas (**Genius** + **LRCLIB**) para identificar a faixa e depois confirma título, artista, álbum, ano original, capa e prévia de 30s em **MusicBrainz**, **Cover Art Archive**, **Apple Music / iTunes**, **Deezer** e **Spotify**.
3. **Filtro contra confusões:** um validador interno (`correspondencia-texto.ts`) confere se o artista e o título realmente batem — evitando misturar músicas ou cantores com nomes parecidos.
4. **Entrega completa + reação visual da época:** você recebe os dados verificados, links oficiais para ouvir, prévia de 30 segundos (quando disponível) e um GIF, imagem ou card temático sorteado aleatoriamente para aquele artista e década.

---

## ✨ Destaques da Experiência 16-Bit

| Recurso | O que faz na prática |
| --- | --- |
| 🌲 **Cenário Vivo em HD** | Fundos em pixel-art dedicados para Desktop (`16:9`) e Mobile (`9:16`), com raios de sol, vagalumes e folhas em movimento suave. |
| 🖱️ **Cursores Personalizados** | Ponteiros PNG `32×32` em pixel-art criados sob medida para navegação, botões e campos de texto. |
| 🎼 **Trilha Sonora & Prévia 30s** | Música calma de floresta sintetizada via `Web Audio API` (volume `0%–100%`) e prévia de 30s com barra de volume deslizável `5%–100%` (salva no navegador), além de links para **Spotify**, **Apple Music** e **YouTube Music**. |
| 🎭 **Reações Visuais Aleatórias** | Combina **KLIPY**, **GIPHY** (opcional), **Openverse**, **Wikimedia Commons** e um **Card Temático da Década** em SVG, evitando repetições recentes na sessão. |
| 📜 **Histórico Local** | Guarda suas últimas pesquisas no `localStorage` do navegador, exibindo as 3 mais recentes com expansão sob demanda. |
| 🎶 **Inspiração Musical** | Exibe uma frase ou verso poético sobre música sorteado entre 159 opções com autoria atribuída a cada visita. |
| 🐾 **Segredo da Floresta** | Quem observar com atenção as sombras e plantas da clareira pode despertar uma pequena caçada secreta de 16 bits... |

---

## 🆕 Novidades da Versão 1.1

- **Barra `MATCH!` 100% real baseada na letra:** cálculo de aderência comparando o trecho pesquisado diretamente com a letra oficial da música (cores dinâmicas e detalhamento de palavras confirmadas).
- **Busca mais inteligente e precisa:** janelas deslizantes automáticas para frases longas ou com ruído de microfone, confirmação por sequência contígua na letra e desempate automático pela maior aderência real.
- **Novo layout de botões + YouTube Music gratuito:** trio **Spotify + Apple Music / Ouvir Faixa + YT Music** na mesma linha, com **`NOVA BUSCA`** ao lado de **`NÃO É ESSA? CORRIGIR`**.
- **Controle de volume deslizável na Prévia 30s:** 20 níveis de `5%` em `5%` (clique ou arraste com mouse/toque), botão de mudo e volume salvo automaticamente no navegador.
- **Correção assistida com sugestões e Upstash Redis:** sugestões parecidas em 1 clique, autocomplete em tempo real (`/api/musica/sugestoes`), validação real contra falsas correções (`/api/letras/aprender`) e persistência global no **Upstash Redis**.
- **Minigame e Favicon animados:** troca para `secret-cat.gif`, pool expandido para 24 esconderijos com deslocamento aleatório (jitter) e 2 gatos fujões garantidos.
- **Acervo poético expandido:** 159 frases e versos musicais únicos com autoria atribuída.

<div align="center">

![Layout de Botões Escolhido — Clareira Musical v1.1](./public/images/layout-botoes-v1.1.jpg)

</div>

---

## 🗺️ Arquitetura do Projeto

<div align="center">

![Arquitetura do Sistema — Clareira Musical v1.1](./public/images/arquitetura-clareira-musical.png)

</div>

### Organização das Pastas (100% em Português BR)

```text
clareira-musical/
├── public/
│   ├── cursors/                   # Cursores PNG 32x32 em pixel-art
│   └── images/                    # Fundos HD (desktop 16:9, mobile 9:16), diagrama, layout e sprite secreto
├── src/
│   ├── app/
│   │   ├── api/
│   │   │   ├── saude/             # GET /api/saude
│   │   │   ├── letras/buscar/     # POST /api/letras/buscar
│   │   │   ├── midia/buscar/      # POST /api/midia/buscar
│   │   │   └── musica/buscar/     # GET/POST /api/musica/buscar
│   │   ├── globals.css            # Tema 16-bit da floresta, cursores e animações
│   │   ├── layout.tsx             # Fontes retrô e metadados
│   │   └── page.tsx               # Página inicial
│   ├── components/                # ClareiraMusicalApp, BarraSuperior, PainelBusca,
│   │                              # TelaCarregamento, CartaoResultado, PainelHistorico,
│   │                              # AvisoErro, CenarioFloresta, MinigameGatos, Icones
│   ├── hooks/                     # useAudioFloresta, useHistoricoPesquisas, useReconhecimentoVoz
│   ├── lib/                       # ambiente, cache, cliente-http, contexto-semantico,
│   │                              # correspondencia-texto, frases-musicais, limite-requisicoes,
│   │                              # minigame-gatos, provedores, registro-logs, resposta-api, trilha-floresta
│   ├── services/
│   │   ├── letras/                # genius.ts, lrclib.ts, orquestrador.ts, tipos.ts
│   │   ├── musica/                # musicbrainz.ts, itunes.ts, deezer.ts, spotify.ts, orquestrador.ts, tipos.ts
│   │   └── midia/                 # klipy.ts, giphy.ts, openverse.ts, wikimedia.ts, cartao-retro.ts, orquestrador.ts, tipos.ts
│   └── types/                     # musica.ts e interface.ts
├── tests/
│   ├── unit/                      # Testes unitários dos módulos principais
│   ├── integration/               # Testes de integração das rotas de API
│   └── live/                      # Testes opcionais em APIs públicas reais
├── .env.example                   # Modelo de variáveis sem chaves reais
└── next.config.ts                 # Cabeçalhos de segurança e política CSP
```

---

## 🛡️ Segurança e Proteção de Chaves

O projeto adota boas práticas de segurança adequadas para produção:

- **Chaves 100% isoladas no servidor:** nenhuma credencial usa prefixo `NEXT_PUBLIC_`; todas as consultas autenticadas acontecem apenas nos Route Handlers Node.js (`src/app/api/*`).
- **Blindagem no Git:** `.env.local` e `.env` ficam fora do repositório pelo `.gitignore`.
- **Logs sanitizados:** o módulo `src/lib/registro-logs.ts` mascara automaticamente qualquer campo sensível (`token`, `key`, `secret`, `authorization`).
- **Defesa contra abuso e injeção:** validação estrita com `zod`, limite de requisições por IP (`limite-requisicoes.ts`), timeouts obrigatórios com `AbortController`, escape XML nos SVGs gerados e cabeçalhos `Content-Security-Policy` + `X-Frame-Options` em `next.config.ts`.
- **Nota de escala:** o cache e o limite de requisições rodam em memória por padrão (ótimo para uso pessoal e portfólio). Em cenários de tráfego muito alto em ambiente serverless, basta preencher `UPSTASH_REDIS_REST_URL` e `UPSTASH_REDIS_REST_TOKEN` para ativar cache distribuído automaticamente.

---

## 🔌 Endpoints da API

| Método | Rota | Descrição |
| --- | --- | --- |
| `POST` | `/api/letras/buscar` | Identifica a faixa por trecho de letra (com janelas deslizantes, Match real baseado na letra e sugestões parecidas). |
| `POST` | `/api/letras/aprender` | Corrige a faixa com validação real de correlação na letra e persistência em Upstash Redis. |
| `GET` | `/api/musica/sugestoes` | Autocomplete rápido de músicas (iTunes + Deezer) para correção assistida. |
| `POST` | `/api/midia/buscar` | Sorteia uma nova reação visual contextualizada (botão **`OUTRA MÍDIA`**), respeitando `idsExcluidos`. |
| `GET` / `POST` | `/api/musica/buscar` | Consulta e enriquece metadados musicais diretamente. |
| `GET` | `/api/saude` | Retorna status da aplicação e disponibilidade dos provedores (sem expor segredos). |

---

## 🚀 Como Executar Localmente

### Pré-requisitos
- **Node.js 20+** e **npm**

```bash
# 1. Instale as dependências
npm install

# 2. Crie seu arquivo local de variáveis a partir do modelo
cp .env.example .env.local
# (No PowerShell: Copy-Item .env.example .env.local)

# 3. Preencha em .env.local as chaves gratuitas desejadas (ex.: GENIUS_ACCESS_TOKEN e KLIPY_API_KEY)

# 4. Inicie o ambiente de desenvolvimento
npm run dev
```

Acesse [http://localhost:3000](http://localhost:3000).

### Comandos de Qualidade e Testes

```bash
npm run typecheck   # Verificação de tipos TypeScript
npm test            # Testes unitários e de integração (Vitest)
npm run build       # Compilação otimizada de produção
npm run start       # Servidor de produção
```

---

## ☁️ Publicação Gratuita na Vercel

1. Envie o repositório para o **GitHub** (o `.env.local` nunca é enviado).
2. Conecte sua conta GitHub em [vercel.com](https://vercel.com/) e importe o repositório `clareira-musical`.
3. Em **Environment Variables**, cadastre suas chaves (`GENIUS_ACCESS_TOKEN`, `KLIPY_API_KEY`, `MEDIA_PROVIDERS_ORDER` etc.).
4. Clique em **Deploy** — o site entra no ar com **HTTPS automático** (necessário para o microfone funcionar fora do `localhost`).

---

<div align="center">
  <sub>🌿 Clareira Musical • Código limpo em Português BR, música e nostalgia 16-bit 🎶</sub>
</div>
