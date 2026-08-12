# Phase 0 — Research & Decisions

**Feature**: Mock Navegável — Catálogo e Ingestão de Ativos de Aplicação
**Date**: 2026-08-12

A spec e o prompt já fixam a stack (React + TypeScript + Vite, CSS puro, `localStorage`, sem backend). Não restaram marcadores `NEEDS CLARIFICATION`. Este documento registra as decisões técnicas que orientam o design, com racional e alternativas consideradas.

---

## D1 — Roteamento entre telas

- **Decision**: Usar `react-router-dom` v6 com rotas `"/"` (Catálogo), `"/app/:id"` (Detalhe) e `"/app/:id/consulta"` (Consulta).
- **Rationale**: Três telas navegáveis com URL compartilhável e botão "voltar" nativo do navegador melhoram a experiência de demonstração; é uma dependência única, padrão e enxuta.
- **Alternatives considered**: Roteamento por estado interno (sem lib) — rejeitado por perder deep-linking e histórico do navegador, dificultando a demo. Frameworks de rota mais pesados — desnecessário.

## D2 — Gerência de estado

- **Decision**: React Context + `useReducer` em `state/AppContext.tsx`, expondo aplicações, fontes, execuções e chunks, com ações tipadas no `reducer.ts`.
- **Rationale**: Estado global pequeno e previsível; reducer facilita transições determinísticas da máquina de estados de ingestão e testes unitários da lógica pura.
- **Alternatives considered**: Redux/Zustand — excesso para o escopo (viola dependências mínimas). Prop drilling puro — inviável com 3 telas + modal compartilhando estado.

## D3 — Persistência local

- **Decision**: `localStorage` sob uma chave versionada (ex.: `mock-catalogo.v1`), serializando o estado completo. `storage.ts` provê `load()`, `save()` e `resetToSeed()`.
- **Rationale**: Atende FR-024 (persistir alterações + "Restaurar dados de demonstração") sem backend. Chave versionada evita corrupção ao evoluir o schema.
- **Alternatives considered**: Apenas memória — perde persistência entre recargas exigida pela spec. IndexedDB — complexidade desnecessária para volume pequeno.

## D4 — Simulação de ingestão (máquina de estados)

- **Decision**: `ingestionSimulator.ts` avança a execução por `QUEUED → FETCHING → CLASSIFYING → CHUNKING → EMBEDDING → READY` usando `setTimeout` com intervalo aleatório de 700–1.000 ms por transição; cada passo emite atualização de métricas e mensagem contextual; ao chegar em `READY`, gera chunks mock e `expiresAt = now + 7 dias`. Uma flag `simulateError` desvia para `FAILED` com erro fictício.
- **Rationale**: Cumpre FR-013…FR-016 e SC-002; `setTimeout` mantém a UI responsiva e a lógica isolada/testável (transições puras + agendador injetável).
- **Alternatives considered**: `setInterval` único — menos flexível para intervalos variáveis e para desvio em erro. Web Workers — desnecessário (sem trabalho pesado). Animações CSS apenas — não modelam métricas/estado.

## D5 — Busca simulada por palavras-chave

- **Decision**: `search.ts` normaliza a consulta (lowercase, sem acentos), aplica grupos de palavras-chave para pontuar chunks e retorna no máximo 8 resultados ordenados por score decrescente, filtrados por `applicationId` + `runId` + `expiresAt > now`. Regras: `valor|transação|calcula` → prioriza `PAGT001.cbl`/`TRANSACAO.cpy`; `layout|arquivo|liquidação` → `LIQUIDACAO.jcl`/`TRANSACAO.cpy`; `riachuelo|cliente` → `CLIENTE-RIA.cbl`. Sem correspondência → lista vazia (estado vazio na UI).
- **Rationale**: Cumpre FR-019/FR-020/FR-021 e SC-003/SC-004 sem LLM nem embeddings; scores sintéticos plausíveis (ex.: 0,60–0,95).
- **Alternatives considered**: Similaridade vetorial real — fora de escopo (FR-021/FR-026). TF-IDF/BM25 completo — complexidade injustificada para 4 chunks de demonstração.

## D6 — Estilização

- **Decision**: CSS puro com `theme.css` (variáveis: cores por estado, tipografia, espaçamentos) e `global.css` (reset + grid/flex responsivo). CSS por componente quando necessário. Cores de estado: `READY` verde, processando azul/âmbar, `FAILED` vermelho, `EXPIRED` cinza.
- **Rationale**: Atende à restrição "CSS simples e bem organizado; não usar biblioteca de componentes"; variáveis garantem consistência e contraste (FR-004, FR-028).
- **Alternatives considered**: Tailwind/Chakra/MUI — proibido pela restrição/dependências mínimas. CSS-in-JS — dependência extra desnecessária.

## D7 — Estratégia de identificadores

- **Decision**: IDs fictícios estáveis para o seed (ex.: `app-interface-pagamentos`, `run-interface-001`, `chunk-pagt001-01`); `crypto.randomUUID()` para entidades criadas pelo usuário.
- **Rationale**: Cumpre FR-025 (IDs estáveis para dados pré-carregados) e mantém unicidade para novos registros.
- **Alternatives considered**: UUID para tudo — perde estabilidade/legibilidade dos dados de demo. Índices incrementais — risco de colisão ao restaurar/adicionar.

## D8 — Expiração / TTL

- **Decision**: TTL derivado por comparação `expiresAt` vs `Date.now()`. `date.ts` formata data/hora amigável (pt-BR) e calcula "expira em X dias/horas". Ao carregar o seed, execuções `READY` recebem `expiresAt = createdAt + 7 dias`; a app "Antiga Aplicação de Relatórios" recebe `expiresAt` no passado (estado `EXPIRED`). Um seletor deriva `EXPIRED` quando `status === READY && expiresAt <= now`.
- **Rationale**: Cumpre FR-015/FR-022 e SC-005 sem índice TTL de banco (decisão registrada na spec: expiração apenas exibida/derivada).
- **Alternatives considered**: Job/timer para "expirar" em runtime — desnecessário; a derivação por comparação é suficiente e determinística.

## D9 — Testes

- **Decision**: Vitest para módulos de lógica pura: `ingestionSimulator` (ordem de transições, geração de chunks, desvio de erro) e `search` (priorização por palavra-chave, topK, filtro por execução, estado vazio). UI validada manualmente via quickstart.
- **Rationale**: Garante SC-002/SC-003/SC-004 com custo mínimo; evita suíte de testes de UI pesada fora do escopo.
- **Alternatives considered**: Cobertura E2E (Playwright/Cypress) — fora do escopo do mock. Sem testes — arriscado para a lógica de priorização de busca.

## D10 — Consulta como rota vs modal

- **Decision**: Implementar a Consulta como **rota dedicada** (`/app/:id/consulta`) acessível pelo botão "Consultar índice" do detalhe.
- **Rationale**: O painel de resultados + expansão de chunk se beneficia de espaço de tela cheia e deep-linking; a spec permite "página/modal".
- **Alternatives considered**: Modal — viável, mas mais apertado para exibir até 8 resultados com trechos de código expansíveis.

---

**Saída**: Todas as decisões necessárias resolvidas. Nenhum `NEEDS CLARIFICATION` pendente. Pronto para Phase 1.
