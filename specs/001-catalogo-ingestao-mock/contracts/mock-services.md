# Contract — Módulos de Serviço Simulados

**Feature**: Mock Navegável — Catálogo e Ingestão de Ativos de Aplicação
**Date**: 2026-08-12

Como o projeto é frontend-only e **não expõe API HTTP**, o "contrato" da aplicação é a **interface interna dos módulos de serviço** que a UI consome. Estes contratos substituem os endpoints do SDD (seção 9) por equivalentes locais/simulados. Nenhum realiza chamada de rede.

Mapeamento com o SDD:

| Endpoint SDD (seção 9) | Equivalente no mock |
|---|---|
| `POST /v1/applications` | `StorageService.createApplication` |
| `GET /v1/applications` | `StorageService.listApplications` |
| `GET /v1/applications/{id}` | `StorageService.getApplication` |
| `POST /.../sources/git` \| `.../sources/upload` | `IngestionSimulator.startRun` |
| `GET /v1/ingestion-runs/{runId}` | estado observável via Context/`useIngestionRun` |
| `POST /v1/applications/{id}/search` | `SearchService.search` |

---

## StorageService (`services/storage.ts`)

```ts
interface PersistedState {
  version: number;
  applications: Application[];
  sources: CodeSource[];
  runs: IngestionRun[];      // no máximo 1 por applicationId
  chunks: CodeChunk[];
}

interface StorageService {
  load(): PersistedState;              // retorna seed se vazio/incompatível
  save(state: PersistedState): void;   // persiste em localStorage (chave versionada)
  resetToSeed(): PersistedState;       // "Restaurar dados de demonstração"
}
```

**Comportamento**:

- `load()` retorna o estado persistido ou o seed quando ausente/`version` incompatível.
- `save()` serializa o estado completo sob a chave `mock-catalogo.v1`.
- `resetToSeed()` sobrescreve o armazenamento com o seed e o retorna.

## IngestionSimulator (`services/ingestionSimulator.ts`)

```ts
interface StartRunInput {
  applicationId: string;
  sourceId: string;
  simulateError?: boolean;   // aciona o modo "Simular erro de importação"
}

type RunUpdate =
  | { status: IngestionStatus; statistics: RunStatistics; message: string }
  | { status: 'READY'; statistics: RunStatistics; chunks: CodeChunk[]; expiresAt: string }
  | { status: 'FAILED'; error: string };

interface IngestionSimulator {
  // Avança QUEUED→…→READY (ou →FAILED) chamando onUpdate a cada 700–1000 ms.
  // Retorna uma função de cancelamento (limpa timers pendentes).
  startRun(input: StartRunInput, onUpdate: (u: RunUpdate) => void): () => void;
}
```

**Contrato de comportamento**:

- Emite os estados na ordem `QUEUED → FETCHING → CLASSIFYING → CHUNKING → EMBEDDING → READY`, um por vez, com intervalo aleatório de 700–1.000 ms (FR-013).
- Cada `RunUpdate` intermediário traz métricas incrementadas e uma `message` coerente por etapa (FR-014).
- Em `READY`: inclui `chunks` mock e `expiresAt = now + 7 dias` (FR-015).
- Se `simulateError` for `true`: interrompe em algum passo intermediário e emite `{ status: 'FAILED', error }` com mensagem fictícia compreensível (FR-016).
- A função de cancelamento evita atualizações após desmontagem/nova execução.

## SearchService (`services/search.ts`)

```ts
interface SearchInput {
  applicationId: string;
  runId: string;
  query: string;
  limit?: number;   // padrão e teto = 8 (topK)
}

interface SearchResultItem {
  chunk: CodeChunk;   // com score preenchido (0–1)
}

interface SearchService {
  search(input: SearchInput, chunks: CodeChunk[]): SearchResultItem[];
}
```

**Contrato de comportamento**:

- Filtra chunks por `applicationId` + `runId` + `expiresAt > now` (FR-021).
- Normaliza a consulta (lowercase, remove acentos) e pontua por grupos de palavras-chave (FR-019):
  - `valor` | `transacao` | `calcula` → prioriza `PAGT001.cbl`, `TRANSACAO.cpy`
  - `layout` | `arquivo` | `liquidacao` → prioriza `LIQUIDACAO.jcl`, `TRANSACAO.cpy`
  - `riachuelo` | `cliente` → prioriza `CLIENTE-RIA.cbl`
- Ordena por `score` decrescente e retorna no máximo `limit` (≤ 8) itens.
- Consulta sem correspondência → array vazio (a UI exibe estado vazio com sugestão) (FR-020).
- Nunca chama LLM nem serviços externos (FR-021/FR-026).

---

**Nota**: Estes contratos existem para orientar a implementação e os testes unitários (`tests/ingestionSimulator.test.ts`, `tests/search.test.ts`). Não há contrato de rede a versionar.
