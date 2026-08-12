# Mock — Catálogo e Ingestão de Ativos de Aplicação

Mock **navegável, funcional e 100% local** da POC _"Catálogo e Ingestão de Ativos de Aplicação"_ (Fiserv). O objetivo é validar **fluxo, UX, modelo de informação e narrativa técnica** — sem integrações reais com GitLab/Endeavor, MongoDB Atlas, Atlas Vector Search, Voyage AI, LLM, secrets ou upload em nuvem.

> Fonte de verdade: [`SDD_Catalogo_Ingestao_Ativos_Aplicacao.md`](./SDD_Catalogo_Ingestao_Ativos_Aplicacao.md).
> Artefatos de especificação: [`specs/001-catalogo-ingestao-mock/`](./specs/001-catalogo-ingestao-mock/).

## Pré-requisitos

- Node.js 18+ e npm 9+
- Navegador moderno (Chromium, Firefox ou Safari)

## Como executar

```bash
npm install
npm run dev        # http://localhost:5173
```

Outros comandos:

```bash
npm run build      # type-check (tsc) + build de produção (Vite)
npm run preview    # serve o build de produção
npm run lint       # ESLint (0 warnings)
npm run test       # Vitest (lógica de simulação e busca)
```

## Funcionalidades (telas)

1. **Catálogo** — lista de aplicações com fonte, status da última execução, contadores, expiração do índice, filtro por status (todos/pronto/processando/falhou/expirado) e busca por nome. Ação **Nova aplicação** e **Restaurar dados de demonstração**.
2. **Nova aplicação** (modal) — nome, descrição e origem **Repositório Git** (URL HTTP(S) + branch, padrão `main`) ou **Arquivo ZIP** (nome/tamanho, apenas `.zip`).
3. **Detalhe da aplicação** — dados de cadastro, origem, última execução (início/fim/expiração/métricas), **timeline** dos seis estados, e ações: _Executar nova importação_, _Consultar índice_ (apenas READY), _Simular erro de importação_, _Tentar novamente_ (FAILED) e _Reimportar para renovar índice_ (EXPIRED).
4. **Simulação de processamento** — avança automaticamente `QUEUED → FETCHING → CLASSIFYING → CHUNKING → EMBEDDING → READY` a cada 700–1000 ms, com métricas e mensagens progressivas; ao concluir, gera chunks mock e expiração de 7 dias.
5. **Consulta contextualizada** — busca simulada por palavras-chave que retorna apenas chunks da aplicação/execução (até 8 resultados) com score, linguagem, caminho, linhas e trecho expansível; aviso de expiração (TTL).

## Escopo mockado (o que é simulado)

- **Importação** (Git/ZIP): apenas validação de formato (URL HTTP(S) / extensão `.zip`); nenhuma clonagem, download ou descompactação real.
- **Processamento**: máquina de estados via `setTimeout` — não há classificação, chunking ou embedding reais.
- **Busca**: pontuação por palavras-chave sobre chunks mock — **sem** embeddings, vetores ou chamada de LLM.
- **Persistência**: `localStorage` do navegador — sem backend, banco ou rede.
- **Expiração (TTL)**: derivada da comparação `expiresAt` vs. agora — sem índice TTL de banco.

## Limitações explícitas

- Sem autenticação, multiusuário, RBAC ou conectividade de rede.
- Sem credenciais/tokens/URLs reais nem conteúdo real de cliente — todos os dados são fictícios.
- Uma fonte e apenas a **última execução** por aplicação (sem histórico).
- Sem telas fora do MVP: CI/CD, SDD oficial, aprovação humana, GraphRAG, diagramas ou modernização COBOL→Java.

## Dados de demonstração

Pré-carregados em `src/data/seed.ts`:

- **Interface de Pagamentos** — Git, última execução `READY`, 4 chunks de exemplo (`PAGT001.cbl`, `TRANSACAO.cpy`, `LIQUIDACAO.jcl`, `CLIENTE-RIA.cbl`).
- **Emissor de Cartões** — ZIP `emissor-cartoes-demo.zip`, `FAILED` (`Arquivo contém extensão não permitida: .exe`).
- **Antiga Aplicação de Relatórios** — Git, `EXPIRED` (índice vencido).

Use **Restaurar dados de demonstração** para voltar ao estado inicial a qualquer momento.

## Estrutura do código

```text
src/
├── types/            # Modelo do domínio (entidades e enums)
├── data/seed.ts      # Dados de demonstração (IDs estáveis)
├── services/         # storage, ingestionSimulator, search (lógica simulada)
├── state/            # Context + reducer (estado global)
├── hooks/            # useApplications, useIngestion
├── pages/            # CatalogPage, ApplicationDetailPage, SearchPage
├── components/       # StatusBadge, ApplicationForm, IngestionTimeline,
│                     # RunMetrics, SearchResult, TtlAlert, Tooltip, EmptyState
├── utils/            # date (TTL), format, validation, factories
└── styles/           # theme.css, global.css
tests/                # Vitest: ingestionSimulator, search
```

## Acessibilidade e UX

- Cores por estado: `READY` verde, processamento azul/âmbar (com indicador), `FAILED` vermelho, `EXPIRED` cinza.
- Navegação por teclado (cards com `role="button"` e foco visível), `aria` em status/erros e mensagens `role="alert"`.
- Tooltips curtos para **RAG temporário**, **chunk** e **TTL**.
- Estados de carregamento, vazios e de erro em todas as telas; layout responsivo (notebook/desktop).

## Mapeamento resumido para o SDD

| Mock | SDD |
|---|---|
| Estados `QUEUED…READY`, `FAILED`, `EXPIRED` | §7.3 `ingestion_runs` |
| Entidades Application/CodeSource/IngestionRun/CodeChunk | §7.1–7.4 |
| Importação Git/ZIP | §8.1, §8.2 |
| Consulta por aplicação/execução | §8.3 |
| TTL 7 dias | §5, §10 (`RAG_TTL_DAYS`) |
| topK = 8 resultados | §10 (`SEARCH_TOP_K`) |
| Telas Catálogo/Detalhe/Consulta | §12 |
| Critérios CA-01…CA-08 | §13 |
| Exclusões (CI/CD, SDD oficial, GraphRAG, COBOL→Java) | §4.2 |

## Decisões tomadas por ambiguidade

- **TTL**: adotados 7 dias (valor sugerido no SDD; GAP de prazo resolvido com o padrão).
- **Histórico de execuções**: mantida apenas a última execução por aplicação (o SDD prevê histórico; simplificado no mock).
- **Uma fonte por aplicação**: o SDD permite múltiplas fontes; o mock modela exatamente uma.
- **Reimportar/Tentar novamente**: reutilizam a origem cadastrada e substituem a última execução (sem reeditar a origem).
- **Segurança Git / TTL de banco**: exigências reais do SDD (secret manager, anti-SSRF, índice TTL) não se aplicam ao mock local; apenas o formato da URL é validado e a expiração é derivada.
- **Consulta como rota** (`/app/:id/consulta`) em vez de modal, para acomodar até 8 resultados expansíveis (o SDD permite página ou modal).
