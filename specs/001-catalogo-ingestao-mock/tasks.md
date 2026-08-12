---
description: "Task list for Mock Navegável — Catálogo e Ingestão de Ativos de Aplicação"
---

# Tasks: Mock Navegável — Catálogo e Ingestão de Ativos de Aplicação

**Input**: Design documents from `/specs/001-catalogo-ingestao-mock/`

**Prerequisites**: [plan.md](./plan.md), [spec.md](./spec.md), [research.md](./research.md), [data-model.md](./data-model.md), [contracts/mock-services.md](./contracts/mock-services.md)

**Tests**: Incluídos apenas para os módulos de lógica pura (`ingestionSimulator`, `search`) via Vitest, conforme o plano. Sem testes de UI.

**Organization**: Tarefas agrupadas por user story (P1 → P3) para implementação e teste independentes.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Pode rodar em paralelo (arquivos diferentes, sem dependências pendentes)
- **[Story]**: US1, US2 ou US3
- Caminhos de arquivo exatos incluídos nas descrições

## Path Conventions

Projeto Vite frontend-only na raiz do repositório: `src/`, `tests/`, arquivos de config na raiz.

---

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: Inicialização do projeto e estrutura básica

- [X] T001 Criar scaffold do projeto Vite (React + TS) na raiz: `package.json`, `vite.config.ts`, `tsconfig.json`, `tsconfig.node.json`, `index.html`, `src/main.tsx`, `src/App.tsx` (shell mínimo)
- [X] T002 Adicionar dependências mínimas em `package.json`: `react`, `react-dom`, `react-router-dom`; dev: `vite`, `@vitejs/plugin-react`, `typescript`, `vitest`, `@testing-library/react`, `eslint` (+ plugins react/react-hooks/typescript)
- [X] T003 [P] Configurar `.eslintrc.cjs` e scripts `dev`/`build`/`preview`/`lint`/`test` em `package.json`
- [X] T004 [P] Criar `src/styles/theme.css` (variáveis: cores por estado READY/processando/FAILED/EXPIRED, tipografia, espaçamentos) e `src/styles/global.css` (reset + layout responsivo base), importados em `src/main.tsx`

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: Núcleo compartilhado que DEVE existir antes de qualquer user story

**⚠️ CRITICAL**: Nenhuma user story pode começar antes desta fase

- [X] T005 Definir tipos do domínio e enums em `src/types/index.ts` (`Application`, `CodeSource`, `IngestionRun`, `RunStatistics`, `CodeChunk`, `ApplicationStatus`, `SourceType`, `IngestionStatus`) conforme data-model.md
- [X] T006 [P] Criar dados de demonstração em `src/data/seed.ts` (3 apps com IDs estáveis, fonte por app, execução `run-interface-001` READY com métricas 14/11/3/38/38, 4 chunks de exemplo, app ZIP FAILED, app Git EXPIRED)
- [X] T007 Implementar `src/services/storage.ts` (`load`, `save`, `resetToSeed`; chave `mock-catalogo.v1`; fallback para seed) — depende de T005, T006
- [X] T008 Implementar `src/state/reducer.ts` (ações tipadas: criar app/fonte/execução, atualizar execução/métricas, substituir última execução, adicionar chunks, restaurar seed) — depende de T005
- [X] T009 Implementar `src/state/AppContext.tsx` (Context + Provider + `useReducer`, hidratação e persistência via storage) — depende de T007, T008
- [X] T010 [P] Implementar `src/utils/date.ts` (formatação amigável pt-BR, cálculo de expiração +7 dias, derivação de EXPIRED)
- [X] T011 [P] Implementar `src/utils/format.ts` (formatação de tamanho de arquivo em bytes → legível)
- [X] T012 [P] Implementar `src/utils/validation.ts` (validação de URL HTTP(S) e de extensão `.zip`)
- [X] T013 [P] Criar `src/components/StatusBadge.tsx` (badge por `IngestionStatus` com cores do tema)
- [X] T014 [P] Criar `src/components/Tooltip.tsx` (tooltip curto reutilizável) e `src/components/EmptyState.tsx` (estado vazio reutilizável)
- [X] T015 Configurar rotas em `src/App.tsx` (`/`, `/app/:id`, `/app/:id/consulta`) e envolver com `AppContext` Provider — depende de T009
- [X] T016 [US-shared] Criar `src/pages/CatalogPage.tsx` mínima (lista as apps do seed com `StatusBadge`, botão "Nova aplicação", navegação ao detalhe) como ponto de entrada compartilhado — depende de T013, T015

**Checkpoint**: Fundação pronta — user stories podem iniciar

---

## Phase 3: User Story 1 - Cadastrar aplicação e acompanhar a importação simulada (Priority: P1) 🎯 MVP

**Goal**: Permitir cadastrar aplicação (Git/ZIP) e acompanhar a simulação `QUEUED → … → READY` com métricas e timeline, incluindo modo de erro.

**Independent Test**: Clicar "Nova aplicação", preencher e submeter (Git válido ou `.zip`); observar redirecionamento ao detalhe e a execução avançar automaticamente até `READY` com métricas e timeline; acionar "Simular erro" e obter `FAILED`.

### Tests for User Story 1 (Vitest — lógica pura)

- [X] T017 [P] [US1] Testes de `ingestionSimulator` em `tests/ingestionSimulator.test.ts` (ordem das 6 transições, incremento de métricas, geração de chunks + `expiresAt` em READY, desvio para FAILED com `simulateError`)

### Implementation for User Story 1

- [X] T018 [US1] Implementar `src/services/ingestionSimulator.ts` (`startRun` com timers 700–1000 ms, `onUpdate`, mensagens por etapa, geração de chunks mock e TTL +7 dias, modo erro, função de cancelamento) — depende de T005, T006
- [X] T019 [US1] Implementar `src/hooks/useIngestionRun.ts` (aciona o simulador e despacha updates ao `AppContext`, com cleanup) — depende de T018, T009
- [X] T020 [P] [US1] Criar `src/components/ApplicationForm.tsx` (campos nome/descrição/origem; Git: URL obrigatória + branch padrão `main`; ZIP: seleção de arquivo com nome/tamanho; validações de interface) — depende de T012
- [X] T021 [P] [US1] Criar `src/components/IngestionTimeline.tsx` (linha do tempo dos 6 estados com estado atual/progresso) e `src/components/RunMetrics.tsx` (métricas da execução)
- [X] T022 [US1] Integrar modal/formulário "Nova aplicação" na `CatalogPage`: ao submeter, criar app+fonte+execução, navegar ao detalhe e iniciar simulação automaticamente — depende de T020, T019, T016
- [X] T023 [US1] Criar `src/pages/ApplicationDetailPage.tsx` (nome/descrição/status, origem cadastrada Git/ZIP, última execução com início/fim/expiração, `IngestionTimeline`, `RunMetrics`; auto-start da simulação para execução recém-criada) — depende de T021, T019
- [X] T024 [US1] Adicionar ações no detalhe: "Executar nova importação", ação secundária "Simular erro de importação" e "Tentar novamente" (FAILED) — reutilizam a origem e substituem a última execução — depende de T023

**Checkpoint**: US1 funcional e testável de forma independente (cadastro → acompanhamento → READY/FAILED)

---

## Phase 4: User Story 2 - Consultar o índice de código de forma contextualizada (Priority: P2)

**Goal**: Consulta simulada por palavras-chave que retorna apenas chunks relevantes da aplicação/execução (topK=8), com aviso de expiração.

**Independent Test**: A partir de uma app `READY`, abrir "Consultar índice", usar os exemplos e verificar a priorização de chunks esperada e o estado vazio para consulta sem correspondência.

### Tests for User Story 2 (Vitest — lógica pura)

- [X] T025 [P] [US2] Testes de `search` em `tests/search.test.ts` (priorização por grupos de palavras-chave, teto topK=8, filtro por `applicationId`+`runId`+`expiresAt>now`, retorno vazio sem correspondência)

### Implementation for User Story 2

- [X] T026 [US2] Implementar `src/services/search.ts` (normalização sem acento/lowercase, scoring por palavras-chave, ordenação desc, limite ≤ 8, filtro por app/execução/TTL) — depende de T005
- [X] T027 [P] [US2] Criar `src/components/SearchResult.tsx` (score, linguagem, caminho, intervalo de linhas, trecho; expansão do chunk)
- [X] T028 [US2] Criar `src/pages/SearchPage.tsx` (título, texto de apoio, exemplos clicáveis, campo de pergunta, botão Buscar, lista de resultados, `EmptyState` com sugestão, aviso de expiração amigável) — depende de T026, T027
- [X] T029 [US2] Adicionar botão "Consultar índice" no detalhe, habilitado somente quando `READY` e TTL válido, navegando para `/app/:id/consulta` — depende de T028, T023

**Checkpoint**: US2 funcional — busca contextualizada restrita à app/execução

---

## Phase 5: User Story 3 - Visualizar catálogo, estados e expiração (TTL) (Priority: P3)

**Goal**: Catálogo completo com fonte, status, contadores, expiração, filtros e busca por nome; estados FAILED/EXPIRED e restauração de demo.

**Independent Test**: Abrir o catálogo, aplicar filtros por status e busca por nome; abrir uma app `EXPIRED` e confirmar alerta + reimportação; usar "Restaurar dados de demonstração".

### Implementation for User Story 3

- [X] T030 [US3] Evoluir `src/pages/CatalogPage.tsx` para cards/tabela com nome, descrição, fonte, status da última execução, contadores resumidos, data de expiração e ações — depende de T016
- [X] T031 [US3] Adicionar filtro por status (todos/pronto/processando/falhou/expirado) e busca textual por nome na `CatalogPage` — depende de T030
- [X] T032 [P] [US3] Criar `src/components/TtlAlert.tsx` (aviso/alerta de expiração do índice)
- [X] T033 [US3] Tratar estado `EXPIRED` no detalhe: alerta de busca indisponível + botão "Reimportar para renovar índice" (reutiliza origem, renova TTL) — depende de T032, T023
- [X] T034 [US3] Adicionar ação "Restaurar dados de demonstração" (chama `resetToSeed`) acessível na `CatalogPage` — depende de T009, T030
- [X] T035 [P] [US3] Aplicar estilos de cor por estado (READY verde, processando azul/âmbar com progresso, FAILED vermelho, EXPIRED cinza) em `StatusBadge`, cards e alertas

**Checkpoint**: US3 funcional — navegação, filtros, estados e TTL completos

---

## Phase 6: Polish & Cross-Cutting Concerns

**Purpose**: Acabamento, qualidade e documentação

- [X] T036 [P] Criar `README.md` (pré-requisitos, comandos de execução, escopo mockado, limitações explícitas, mapeamento resumido para o SDD e decisões por ambiguidade)
- [X] T037 [P] Passagem de acessibilidade: `aria` em estados/erros, navegação por teclado, contraste, tooltips curtos para "RAG temporário", "chunk" e "TTL" (via `Tooltip`)
- [X] T038 [P] Verificar responsividade (notebook e desktop) e feedback de carregamento/estados vazios/erros nas três telas
- [X] T039 Rodar `npm run lint`, `npm run build` e `npm run test`; corrigir todos os erros de ESLint/TypeScript/build
- [X] T040 Validar o roteiro de demonstração do [quickstart.md](./quickstart.md) de ponta a ponta

---

## Dependencies & Execution Order

- **Phase 1 (Setup)** → **Phase 2 (Foundational)** → **Phases 3–5 (User Stories)** → **Phase 6 (Polish)**.
- **Foundational bloqueia todas as stories** (T005–T016).
- **US1 (P1)**: T017–T024. É o MVP e o ponto de entrada para reaproveitamento pelas demais stories.
- **US2 (P2)**: T025–T029. Depende do detalhe (T023) para o botão "Consultar índice", mas o serviço/página são independentes.
- **US3 (P3)**: T030–T035. Evolui a `CatalogPage` (T016) e o detalhe (T023).
- **Polish**: T036–T040 após as stories desejadas.

### Ordem de conclusão das stories

```text
Foundational ──► US1 (MVP) ──► US2 ──► US3 ──► Polish
                    │            │
                    └── independentes após a fundação (US2/US3 podem ser priorizadas conforme demo)
```

## Parallel Execution Examples

- **Setup**: T003 e T004 em paralelo.
- **Foundational**: T006, T010, T011, T012, T013, T014 em paralelo (arquivos distintos) após T005.
- **US1**: T017 (teste) em paralelo com T020 e T021 (componentes) enquanto T018/T019 avançam.
- **US2**: T025 (teste) e T027 (componente) em paralelo com T026 (serviço).
- **US3**: T032 e T035 em paralelo com T030/T031.
- **Polish**: T036, T037, T038 em paralelo.

## Implementation Strategy

- **MVP primeiro**: concluir Phases 1–2 + **US1** entrega um mock demonstrável (cadastrar → acompanhar → READY/FAILED).
- **Incremento 2**: **US2** adiciona a consulta contextualizada (diferencial da POC).
- **Incremento 3**: **US3** completa catálogo, filtros, estados e TTL.
- **Acabamento**: Phase 6 garante README, acessibilidade, responsividade e build/lint/test limpos.

## Task Summary

- **Total**: 40 tarefas
- **Setup**: 4 (T001–T004) · **Foundational**: 12 (T005–T016)
- **US1 (P1)**: 8 (T017–T024) · **US2 (P2)**: 5 (T025–T029) · **US3 (P3)**: 6 (T030–T035)
- **Polish**: 5 (T036–T040)
- **Testes (Vitest)**: T017, T025
- **MVP sugerido**: Phases 1–2 + US1
