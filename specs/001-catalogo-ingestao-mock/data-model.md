# Phase 1 — Data Model

**Feature**: Mock Navegável — Catálogo e Ingestão de Ativos de Aplicação
**Date**: 2026-08-12

Modelo do frontend, coerente com o SDD (seções 7.1–7.4) e com os tipos TypeScript definidos no prompt. Todo o estado vive no cliente (`localStorage`); não há schema de banco.

## Enums

```ts
type ApplicationStatus = 'ACTIVE' | 'ARCHIVED';
type SourceType = 'GIT' | 'ZIP';
type IngestionStatus =
  | 'QUEUED'
  | 'FETCHING'
  | 'CLASSIFYING'
  | 'CHUNKING'
  | 'EMBEDDING'
  | 'READY'
  | 'FAILED'
  | 'EXPIRED';
```

- `ApplicationStatus`: no mock todas as aplicações permanecem `ACTIVE`; `ARCHIVED` existe por fidelidade ao SDD, sem ação de UI (Clarification Q5).
- `IngestionStatus`: os seis primeiros formam a máquina de estados de progresso; `FAILED` e `EXPIRED` são terminais.

## Entidades

### Application

| Campo | Tipo | Regras |
|---|---|---|
| `id` | string | Estável no seed; `crypto.randomUUID()` para novos |
| `name` | string | Obrigatório, 3–120 caracteres (SDD 7.1) |
| `description` | string | Obrigatória, ≤ 2.000 caracteres (SDD 7.1) |
| `status` | ApplicationStatus | `ACTIVE` no mock |
| `createdAt` | string (ISO) | Definido na criação |
| `updatedAt` | string (ISO) | Atualizado a cada mudança |

### CodeSource

| Campo | Tipo | Regras |
|---|---|---|
| `id` | string | Estável no seed; UUID para novos |
| `applicationId` | string | FK → Application |
| `type` | SourceType | `GIT` ou `ZIP` |
| `repositoryUrl?` | string | Obrigatório se `GIT`; formato HTTP(S) |
| `defaultBranch?` | string | Opcional; padrão `main` (Git) |
| `archiveName?` | string | Presente se `ZIP` |
| `archiveSizeBytes?` | number | Presente se `ZIP` |

Regra: cada aplicação possui **exatamente uma** fonte no mock (Clarification Q2).

### IngestionRun

| Campo | Tipo | Regras |
|---|---|---|
| `id` | string | Estável no seed (ex.: `run-interface-001`); UUID para novos |
| `applicationId` | string | FK → Application |
| `sourceId` | string | FK → CodeSource |
| `status` | IngestionStatus | Estado atual |
| `branch?` | string | Quando disponível |
| `commitHash?` | string | Fictício quando `GIT` |
| `startedAt` | string (ISO) | Início da execução |
| `completedAt?` | string (ISO) | Preenchido em `READY`/`FAILED` |
| `expiresAt` | string (ISO) | `startedAt + 7 dias` (READY); passado no seed EXPIRED |
| `statistics` | RunStatistics | Métricas progressivas |
| `error?` | string | Mensagem em `FAILED` |

```ts
interface RunStatistics {
  filesDiscovered: number;
  filesIndexed: number;
  filesSkipped: number;
  chunksCreated: number;
  embeddingsCreated: number;
}
```

Regra: o mock mantém **apenas a última execução** por aplicação; nova importação substitui a anterior (Clarification Q1).

### CodeChunk

| Campo | Tipo | Regras |
|---|---|---|
| `id` | string | Estável no seed; UUID para novos |
| `applicationId` | string | FK → Application |
| `runId` | string | FK → IngestionRun |
| `path` | string | Caminho fictício do arquivo |
| `language` | string | Ex.: `COBOL`, `COBOL Copybook`, `JCL` |
| `startLine` | number | Linha inicial |
| `endLine` | number | Linha final |
| `content` | string | Trecho fictício |
| `score?` | number | Preenchido apenas em resultados de busca (0–1) |
| `expiresAt` | string (ISO) | Igual à execução de origem |

## Relacionamentos

```text
Application 1 ── 1 CodeSource
Application 1 ── 1 IngestionRun (última)
IngestionRun 1 ── N CodeChunk
```

## Transições de estado (IngestionRun)

```text
QUEUED → FETCHING → CLASSIFYING → CHUNKING → EMBEDDING → READY
   │                                                        │
   └────────────── (Simular erro) ──────────────────────► FAILED
READY ── (expiresAt <= now, derivado) ─────────────────► EXPIRED
FAILED  ── (Tentar novamente) ──► QUEUED (nova execução, substitui)
EXPIRED ── (Reimportar) ─────────► QUEUED (nova execução, substitui)
```

- Cada transição de progresso ocorre a cada 700–1.000 ms e atualiza `statistics` e a mensagem exibida.
- `EXPIRED` é **derivado** (não persistido como troca ativa): um seletor considera `EXPIRED` quando `status === 'READY' && expiresAt <= now`.

## Validações (camada de UI/serviço)

- **URL Git**: deve casar com `^https?://` e ter host/path válidos (regex simples); vazio bloqueia submissão (FR-006).
- **Arquivo ZIP**: nome deve terminar em `.zip`; exibir `archiveName` e `archiveSizeBytes` formatado (FR-007). Sem descompactar.
- **Nome/Descrição**: obrigatórios; limites conforme SDD 7.1.

## Dados de seed (resumo)

- **`app-interface-pagamentos`** — "Interface de Pagamentos", Git, `run-interface-001` = `READY`, expiração +7 dias. Métricas: descobertos 14, indexados 11, ignorados 3, chunks 38, embeddings 38. 4 chunks de exemplo: `src/PAGT001.cbl` (120–188, COBOL), `copybooks/TRANSACAO.cpy` (1–65, COBOL Copybook), `jcl/LIQUIDACAO.jcl` (10–52, JCL), `src/CLIENTE-RIA.cbl` (40–95, COBOL).
- **`app-emissor-cartoes`** — "Emissor de Cartões", ZIP `emissor-cartoes-demo.zip`, execução `FAILED`, erro `Arquivo contém extensão não permitida: .exe`.
- **`app-antiga-relatorios`** — "Antiga Aplicação de Relatórios", Git, execução `EXPIRED` (`expiresAt` no passado), sem chunks válidos.
