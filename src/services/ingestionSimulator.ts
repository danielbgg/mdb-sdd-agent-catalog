import type { CodeChunk, IngestionStatus, RunStatistics } from '../types';
import { computeExpiry } from '../utils/date';
import { RAG_TTL_DAYS } from '../data/seed';

export interface StartRunInput {
  runId: string;
  applicationId: string;
  simulateError?: boolean;
}

export type RunUpdate =
  | {
      status: Exclude<IngestionStatus, 'READY' | 'FAILED' | 'EXPIRED'>;
      statistics: RunStatistics;
      message: string;
    }
  | {
      status: 'READY';
      statistics: RunStatistics;
      message: string;
      chunks: CodeChunk[];
      expiresAt: string;
      completedAt: string;
    }
  | { status: 'FAILED'; message: string; error: string; completedAt: string };

/** Agenda um callback após `delayMs` e retorna uma função de cancelamento. */
export type Scheduler = (cb: () => void, delayMs: number) => () => void;

const defaultScheduler: Scheduler = (cb, delayMs) => {
  const id = setTimeout(cb, delayMs);
  return () => clearTimeout(id);
};

/** Intervalo aleatório entre 700 e 1000 ms. */
function randomDelay(): number {
  return 700 + Math.floor(Math.random() * 301);
}

const ZERO_STATS: RunStatistics = {
  filesDiscovered: 0,
  filesIndexed: 0,
  filesSkipped: 0,
  chunksCreated: 0,
  embeddingsCreated: 0,
};

/** Alvos plausíveis de métricas para uma nova execução. */
const TARGET_STATS: RunStatistics = {
  filesDiscovered: 12,
  filesIndexed: 9,
  filesSkipped: 3,
  chunksCreated: 30,
  embeddingsCreated: 30,
};

interface Step {
  status: RunUpdate['status'];
  message: string;
  stats: RunStatistics;
}

function buildSuccessSteps(): Step[] {
  return [
    {
      status: 'QUEUED',
      message: 'Execução na fila de processamento.',
      stats: { ...ZERO_STATS },
    },
    {
      status: 'FETCHING',
      message: 'Obtendo código da origem cadastrada.',
      stats: { ...ZERO_STATS, filesDiscovered: TARGET_STATS.filesDiscovered },
    },
    {
      status: 'CLASSIFYING',
      message: 'Classificando arquivos COBOL, copybooks e JCL.',
      stats: {
        ...ZERO_STATS,
        filesDiscovered: TARGET_STATS.filesDiscovered,
        filesIndexed: TARGET_STATS.filesIndexed,
        filesSkipped: TARGET_STATS.filesSkipped,
      },
    },
    {
      status: 'CHUNKING',
      message: 'Gerando fragmentos (chunks) de código.',
      stats: {
        ...TARGET_STATS,
        embeddingsCreated: 0,
      },
    },
    {
      status: 'EMBEDDING',
      message: 'Gerando embeddings dos chunks.',
      stats: { ...TARGET_STATS },
    },
    {
      status: 'READY',
      message: 'Índice temporário pronto para consulta.',
      stats: { ...TARGET_STATS },
    },
  ];
}

/**
 * Gera chunks mock para uma execução recém-concluída, reutilizando um conjunto
 * representativo (COBOL, copybook, JCL) para que a consulta simulada funcione.
 */
export function buildMockChunks(
  applicationId: string,
  runId: string,
  expiresAt: string,
): CodeChunk[] {
  const templates = [
    {
      suffix: 'pagt',
      path: 'src/PAGT001.cbl',
      language: 'COBOL',
      startLine: 120,
      endLine: 188,
      content: [
        '      * Validação da transação e cálculo do valor',
        '       CALCULA-VALOR SECTION.',
        '           COMPUTE WS-VALOR-TOTAL =',
        '               WS-VALOR-BRUTO - WS-DESCONTO + WS-TARIFA.',
      ].join('\n'),
    },
    {
      suffix: 'transacao',
      path: 'copybooks/TRANSACAO.cpy',
      language: 'COBOL Copybook',
      startLine: 1,
      endLine: 65,
      content: [
        '      * Layout fictício da transação',
        '       01  REG-TRANSACAO.',
        '           05  TR-VALOR    PIC 9(11)V99.',
        '           05  TR-MOEDA    PIC X(03).',
      ].join('\n'),
    },
    {
      suffix: 'liquidacao',
      path: 'jcl/LIQUIDACAO.jcl',
      language: 'JCL',
      startLine: 10,
      endLine: 52,
      content: [
        '//* Processamento fictício do arquivo de liquidação',
        '//STEP01   EXEC PGM=LIQPROC',
        '//ARQLIQ   DD DSN=FISERV.LIQUIDACAO.ARQ,DISP=SHR',
      ].join('\n'),
    },
    {
      suffix: 'cliente',
      path: 'src/CLIENTE-RIA.cbl',
      language: 'COBOL',
      startLine: 40,
      endLine: 95,
      content: [
        '      * Regra fictícia específica para cliente/adquirente Riachuelo',
        '           IF WS-CODIGO-CLIENTE = "RIACHUELO"',
        '               MOVE 0.015 TO WS-TAXA-ESPECIAL.',
      ].join('\n'),
    },
  ];

  return templates.map((t) => ({
    id: `chunk-${runId}-${t.suffix}`,
    applicationId,
    runId,
    path: t.path,
    language: t.language,
    startLine: t.startLine,
    endLine: t.endLine,
    content: t.content,
    expiresAt,
  }));
}

/**
 * Avança uma execução pelos estados de ingestão, emitindo atualizações a cada
 * 700–1000 ms. Retorna uma função de cancelamento que interrompe timers pendentes.
 */
export function startRun(
  input: StartRunInput,
  onUpdate: (update: RunUpdate) => void,
  scheduler: Scheduler = defaultScheduler,
): () => void {
  const steps = buildSuccessSteps();
  // Passo em que o modo de erro interrompe a execução (após classificar).
  const errorAtIndex = 2;

  let cancelled = false;
  let cancelCurrent: (() => void) | null = null;

  const cancel = () => {
    cancelled = true;
    if (cancelCurrent) cancelCurrent();
  };

  const runStep = (index: number) => {
    if (cancelled) return;

    if (input.simulateError && index === errorAtIndex) {
      onUpdate({
        status: 'FAILED',
        message: 'Falha ao classificar os arquivos importados.',
        error:
          'Arquivo malformado detectado durante a classificação (simulação de erro).',
        completedAt: new Date().toISOString(),
      });
      return;
    }

    const step = steps[index];
    if (step.status === 'READY') {
      const expiresAt = computeExpiry(RAG_TTL_DAYS);
      onUpdate({
        status: 'READY',
        statistics: step.stats,
        message: step.message,
        chunks: buildMockChunks(input.applicationId, input.runId, expiresAt),
        expiresAt,
        completedAt: new Date().toISOString(),
      });
      return;
    }

    onUpdate({
      status: step.status as Exclude<
        IngestionStatus,
        'READY' | 'FAILED' | 'EXPIRED'
      >,
      statistics: step.stats,
      message: step.message,
    });

    cancelCurrent = scheduler(() => runStep(index + 1), randomDelay());
  };

  // Emite QUEUED imediatamente e agenda os próximos passos.
  runStep(0);

  return cancel;
}
