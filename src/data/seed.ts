import type {
  Application,
  CodeChunk,
  CodeSource,
  IngestionRun,
  PersistedState,
} from '../types';

const DAY_MS = 24 * 60 * 60 * 1000;

/** TTL padrão do índice RAG temporário (SDD: RAG_TTL_DAYS = 7). */
export const RAG_TTL_DAYS = 7;

/** Versão do schema persistido; mudar invalida o localStorage antigo. */
export const STATE_VERSION = 1;

/**
 * Constrói o estado de demonstração com datas relativas ao momento atual,
 * de forma que a aplicação READY expire em 7 dias e a aplicação EXPIRED
 * tenha expiração no passado.
 */
export function buildSeedState(now: number = Date.now()): PersistedState {
  const nowIso = new Date(now).toISOString();
  const readyExpires = new Date(now + RAG_TTL_DAYS * DAY_MS).toISOString();
  const pastStart = new Date(now - 10 * DAY_MS).toISOString();
  const pastExpires = new Date(now - 3 * DAY_MS).toISOString();

  const applications: Application[] = [
    {
      id: 'app-interface-pagamentos',
      name: 'Interface de Pagamentos',
      description:
        'Sistema legado fictício para roteamento de transações e geração de arquivos de liquidação.',
      status: 'ACTIVE',
      createdAt: nowIso,
      updatedAt: nowIso,
    },
    {
      id: 'app-emissor-cartoes',
      name: 'Emissor de Cartões',
      description:
        'Aplicação fictícia para processamento de emissão e manutenção de cartões.',
      status: 'ACTIVE',
      createdAt: nowIso,
      updatedAt: nowIso,
    },
    {
      id: 'app-antiga-relatorios',
      name: 'Antiga Aplicação de Relatórios',
      description: 'Exemplo de índice RAG expirado.',
      status: 'ACTIVE',
      createdAt: pastStart,
      updatedAt: pastStart,
    },
  ];

  const sources: CodeSource[] = [
    {
      id: 'source-interface-pagamentos',
      applicationId: 'app-interface-pagamentos',
      type: 'GIT',
      repositoryUrl: 'https://gitlab.example.internal/mainframe/interface-pagamentos',
      defaultBranch: 'main',
    },
    {
      id: 'source-emissor-cartoes',
      applicationId: 'app-emissor-cartoes',
      type: 'ZIP',
      archiveName: 'emissor-cartoes-demo.zip',
      archiveSizeBytes: 4_823_552,
    },
    {
      id: 'source-antiga-relatorios',
      applicationId: 'app-antiga-relatorios',
      type: 'GIT',
      repositoryUrl: 'https://gitlab.example.internal/mainframe/antiga-relatorios',
      defaultBranch: 'main',
    },
  ];

  const runs: IngestionRun[] = [
    {
      id: 'run-interface-001',
      applicationId: 'app-interface-pagamentos',
      sourceId: 'source-interface-pagamentos',
      status: 'READY',
      branch: 'main',
      commitHash: 'a1b2c3d4',
      startedAt: nowIso,
      completedAt: nowIso,
      expiresAt: readyExpires,
      statistics: {
        filesDiscovered: 14,
        filesIndexed: 11,
        filesSkipped: 3,
        chunksCreated: 38,
        embeddingsCreated: 38,
      },
    },
    {
      id: 'run-emissor-001',
      applicationId: 'app-emissor-cartoes',
      sourceId: 'source-emissor-cartoes',
      status: 'FAILED',
      startedAt: nowIso,
      completedAt: nowIso,
      expiresAt: readyExpires,
      statistics: {
        filesDiscovered: 0,
        filesIndexed: 0,
        filesSkipped: 0,
        chunksCreated: 0,
        embeddingsCreated: 0,
      },
      error: 'Arquivo contém extensão não permitida: .exe',
    },
    {
      id: 'run-antiga-001',
      applicationId: 'app-antiga-relatorios',
      sourceId: 'source-antiga-relatorios',
      status: 'READY',
      branch: 'main',
      commitHash: 'f9e8d7c6',
      startedAt: pastStart,
      completedAt: pastStart,
      expiresAt: pastExpires,
      statistics: {
        filesDiscovered: 9,
        filesIndexed: 7,
        filesSkipped: 2,
        chunksCreated: 21,
        embeddingsCreated: 21,
      },
    },
  ];

  const chunks: CodeChunk[] = [
    {
      id: 'chunk-pagt001-01',
      applicationId: 'app-interface-pagamentos',
      runId: 'run-interface-001',
      path: 'src/PAGT001.cbl',
      language: 'COBOL',
      startLine: 120,
      endLine: 188,
      content: [
        '      * Validação da transação e cálculo do valor',
        '       CALCULA-VALOR SECTION.',
        '           IF WS-TIPO-TRANSACAO = "PGTO"',
        '               COMPUTE WS-VALOR-TOTAL =',
        '                   WS-VALOR-BRUTO - WS-DESCONTO + WS-TARIFA',
        '           END-IF',
        '           IF WS-VALOR-TOTAL < ZERO',
        '               MOVE "VALOR-INVALIDO" TO WS-STATUS-TRANSACAO',
        '           END-IF.',
      ].join('\n'),
      expiresAt: readyExpires,
    },
    {
      id: 'chunk-transacao-01',
      applicationId: 'app-interface-pagamentos',
      runId: 'run-interface-001',
      path: 'copybooks/TRANSACAO.cpy',
      language: 'COBOL Copybook',
      startLine: 1,
      endLine: 65,
      content: [
        '      * Layout fictício da transação',
        '       01  REG-TRANSACAO.',
        '           05  TR-ID-TRANSACAO      PIC 9(12).',
        '           05  TR-VALOR             PIC 9(11)V99.',
        '           05  TR-MOEDA             PIC X(03).',
        '           05  TR-DATA-MOVIMENTO    PIC 9(08).',
        '           05  TR-CODIGO-CLIENTE    PIC X(10).',
      ].join('\n'),
      expiresAt: readyExpires,
    },
    {
      id: 'chunk-liquidacao-01',
      applicationId: 'app-interface-pagamentos',
      runId: 'run-interface-001',
      path: 'jcl/LIQUIDACAO.jcl',
      language: 'JCL',
      startLine: 10,
      endLine: 52,
      content: [
        '//LIQUIDA  JOB (ACCT),"LIQUIDACAO",CLASS=A,MSGCLASS=X',
        '//* Processamento fictício do arquivo de liquidação',
        '//STEP01   EXEC PGM=LIQPROC',
        '//ARQLIQ   DD DSN=FISERV.LIQUIDACAO.ARQ,DISP=SHR',
        '//SAIDA    DD DSN=FISERV.LIQUIDACAO.OUT,DISP=(NEW,CATLG)',
      ].join('\n'),
      expiresAt: readyExpires,
    },
    {
      id: 'chunk-cliente-ria-01',
      applicationId: 'app-interface-pagamentos',
      runId: 'run-interface-001',
      path: 'src/CLIENTE-RIA.cbl',
      language: 'COBOL',
      startLine: 40,
      endLine: 95,
      content: [
        '      * Regra fictícia específica para cliente/adquirente Riachuelo',
        '       REGRA-CLIENTE-RIA SECTION.',
        '           IF WS-CODIGO-CLIENTE = "RIACHUELO"',
        '               MOVE 0.015 TO WS-TAXA-ESPECIAL',
        '               PERFORM APLICA-TAXA-ESPECIAL',
        '           END-IF.',
      ].join('\n'),
      expiresAt: readyExpires,
    },
  ];

  return {
    version: STATE_VERSION,
    applications,
    sources,
    runs,
    chunks,
  };
}
