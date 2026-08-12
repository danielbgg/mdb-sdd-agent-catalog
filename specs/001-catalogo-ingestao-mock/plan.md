# Implementation Plan: Mock Navegável — Catálogo e Ingestão de Ativos de Aplicação

**Branch**: `001-catalogo-ingestao-mock` | **Date**: 2026-08-12 | **Spec**: [spec.md](./spec.md)

**Input**: Feature specification from `/specs/001-catalogo-ingestao-mock/spec.md`

## Summary

Construir um mock navegável, funcional e **totalmente local** (sem backend, banco ou rede) que demonstre os fluxos da POC descrita no SDD: cadastro de aplicação, importação simulada por Git/ZIP com timeline de estados (`QUEUED → FETCHING → CLASSIFYING → CHUNKING → EMBEDDING → READY`, além de `FAILED`/`EXPIRED`), consulta contextualizada simulada por palavras-chave (retornando apenas chunks da aplicação/execução, até 8 resultados) e visualização de expiração (TTL de 7 dias) do índice RAG temporário.

**Abordagem técnica**: SPA em React 18 + TypeScript + Vite, com roteamento por `react-router-dom`, estado global via React Context + `useReducer`, persistência em `localStorage` (com seed e "Restaurar dados de demonstração"), simulação de ingestão via máquina de estados baseada em `setTimeout`, e busca simulada por pontuação de palavras-chave sobre chunks mock. Estilização em CSS puro com variáveis de tema (design corporativo sóbrio, responsivo, acessível). Nenhuma chamada a serviços externos.

## Technical Context

**Language/Version**: TypeScript 5.x, React 18

**Primary Dependencies**: `react`, `react-dom`, `react-router-dom` (v6); dev: `vite`, `@vitejs/plugin-react`, `typescript`, `eslint` (+ plugins react/react-hooks/typescript), `vitest` + `@testing-library/react` (apenas para lógica pura de simulação/busca)

**Storage**: `localStorage` do navegador (chave versionada); seed de demonstração embutido no código

**Testing**: Vitest (unidade) para módulos de lógica pura — máquina de estados de ingestão e pontuação de busca; validação manual dos fluxos de UI

**Target Platform**: Navegadores modernos (Chromium/Firefox/Safari) em notebook e desktop; layout responsivo

**Project Type**: Single-page web application (frontend-only)

**Performance Goals**: Transições de estado a cada 700–1.000 ms; aplicação atinge `READY` em < 10 s (SC-001); interface fluida em resoluções de notebook/desktop

**Constraints**: 100% local e offline; sem backend/rede/credenciais; PT-BR integral; acessibilidade básica (contraste adequado, navegação por teclado, `aria` em estados/erros); dependências mínimas

**Scale/Scope**: 3 telas (Catálogo, Detalhe, Consulta) + modal "Nova aplicação"; 3 aplicações pré-carregadas; 1 fonte e 1 execução por aplicação; ~8 componentes reutilizáveis

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

O arquivo `.specify/memory/constitution.md` está em estado de **template não ratificado** (princípios em placeholder). Não há princípios vinculantes definidos para o projeto. Aplicam-se, portanto, as diretrizes gerais de simplicidade/YAGNI já refletidas na spec.

**Avaliação dos gates**:

- **Simplicidade / YAGNI**: PASS — sem backend, sem estado global pesado (apenas Context + reducer), dependências mínimas, escopo restrito ao MVP do SDD.
- **Escopo controlado**: PASS — funcionalidades fora do MVP (CI/CD, SDD oficial, GraphRAG, COBOL→Java, diagramas) explicitamente excluídas (FR-030).
- **Sem integrações reais**: PASS — toda lógica externa é simulada localmente (FR-021, FR-026).

**Resultado**: Sem violações. Nenhuma entrada em Complexity Tracking necessária.

**Re-check pós-Phase 1**: PASS — o design mantém frontend-only, dependências mínimas e módulos de serviço simulados; nenhum novo risco de complexidade introduzido.

## Project Structure

### Documentation (this feature)

```text
specs/001-catalogo-ingestao-mock/
├── plan.md              # Este arquivo (/speckit.plan)
├── research.md          # Phase 0 (/speckit.plan)
├── data-model.md        # Phase 1 (/speckit.plan)
├── quickstart.md        # Phase 1 (/speckit.plan)
├── contracts/           # Phase 1 (/speckit.plan)
│   └── mock-services.md # Contrato dos módulos de serviço simulados
├── checklists/
│   └── requirements.md  # Checklist de qualidade da spec
└── tasks.md             # Phase 2 (/speckit.tasks - NÃO criado aqui)
```

### Source Code (repository root)

O projeto Vite é criado na **raiz do repositório** (conforme "Implemente o projeto completo no diretório atual").

```text
index.html
package.json
tsconfig.json
tsconfig.node.json
vite.config.ts
.eslintrc.cjs
README.md

src/
├── main.tsx                  # Bootstrap React + Router
├── App.tsx                   # Layout raiz, rotas e providers
├── types/
│   └── index.ts              # Tipos do domínio (Application, CodeSource, IngestionRun, CodeChunk, enums)
├── data/
│   └── seed.ts               # Dados de demonstração (3 apps, execução run-interface-001, chunks)
├── services/
│   ├── storage.ts            # Carregar/salvar/restaurar estado em localStorage
│   ├── ingestionSimulator.ts # Máquina de estados de ingestão (setTimeout) + geração de chunks/métricas
│   └── search.ts             # Busca simulada por palavras-chave (topK=8) + scoring
├── state/
│   ├── AppContext.tsx        # Context + useReducer (aplicações, fontes, execuções, chunks)
│   └── reducer.ts            # Ações e transições de estado
├── hooks/
│   ├── useApplications.ts    # Seletores/ações de alto nível
│   └── useIngestionRun.ts    # Aciona/observa a simulação de uma execução
├── pages/
│   ├── CatalogPage.tsx       # Tela 1 — Catálogo
│   ├── ApplicationDetailPage.tsx # Tela 3 — Detalhe
│   └── SearchPage.tsx        # Tela 5 — Consulta (rota ou modal)
├── components/
│   ├── StatusBadge.tsx       # Badge de status por estado
│   ├── ApplicationForm.tsx   # Formulário "Nova aplicação" (Git/ZIP)
│   ├── IngestionTimeline.tsx # Timeline dos 6 estados
│   ├── RunMetrics.tsx        # Métricas da execução
│   ├── SearchResult.tsx      # Item/expansão de resultado de busca
│   ├── TtlAlert.tsx          # Alerta/aviso de expiração (TTL)
│   ├── Tooltip.tsx           # Tooltip curto (RAG temporário, chunk, TTL)
│   └── EmptyState.tsx        # Estados vazios reutilizáveis
├── utils/
│   ├── date.ts               # Formatação amigável de datas / cálculo de expiração
│   ├── validation.ts         # Validação de URL HTTP(S) e extensão .zip
│   └── format.ts             # Formatação de tamanho de arquivo, etc.
└── styles/
    ├── theme.css             # Variáveis de tema (cores por estado, tipografia)
    └── global.css            # Reset + layout responsivo base

tests/
├── ingestionSimulator.test.ts
└── search.test.ts
```

**Structure Decision**: SPA frontend-only na raiz do repositório. Separação clara entre `types` (modelo), `data` (seed), `services` (lógica de simulação/persistência), `state` (Context/reducer), `components`/`pages` (UI) e `utils`, atendendo ao requisito de "separar dados mock, tipos, lógica de simulação e componentes de UI" e à criação de componentes reutilizáveis (StatusBadge, ApplicationForm, IngestionTimeline, RunMetrics, SearchResult, TtlAlert).

## Complexity Tracking

> Sem violações de constituição. Nenhuma justificativa de complexidade necessária.
