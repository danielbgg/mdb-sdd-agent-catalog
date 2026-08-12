import type { Application, CodeSource, IngestionRun } from '../types';
import type { NewApplicationData } from '../components/ApplicationForm';
import { computeExpiry } from './date';
import { RAG_TTL_DAYS } from '../data/seed';

function newId(prefix: string): string {
  const rand =
    typeof crypto !== 'undefined' && 'randomUUID' in crypto
      ? crypto.randomUUID()
      : Math.random().toString(36).slice(2);
  return `${prefix}-${rand}`;
}

function fakeCommit(): string {
  return Math.random().toString(16).slice(2, 10);
}

function initialRun(applicationId: string, source: CodeSource): IngestionRun {
  const now = new Date().toISOString();
  return {
    id: newId('run'),
    applicationId,
    sourceId: source.id,
    status: 'QUEUED',
    branch: source.type === 'GIT' ? source.defaultBranch ?? 'main' : undefined,
    commitHash: source.type === 'GIT' ? fakeCommit() : undefined,
    startedAt: now,
    expiresAt: computeExpiry(RAG_TTL_DAYS),
    statistics: {
      filesDiscovered: 0,
      filesIndexed: 0,
      filesSkipped: 0,
      chunksCreated: 0,
      embeddingsCreated: 0,
    },
  };
}

/** Cria as entidades de uma nova aplicação (app + fonte + execução QUEUED). */
export function createApplicationEntities(data: NewApplicationData): {
  application: Application;
  source: CodeSource;
  run: IngestionRun;
} {
  const now = new Date().toISOString();
  const application: Application = {
    id: newId('app'),
    name: data.name,
    description: data.description,
    status: 'ACTIVE',
    createdAt: now,
    updatedAt: now,
  };
  const source: CodeSource = {
    id: newId('source'),
    applicationId: application.id,
    type: data.type,
    repositoryUrl: data.repositoryUrl,
    defaultBranch: data.defaultBranch,
    archiveName: data.archiveName,
    archiveSizeBytes: data.archiveSizeBytes,
  };
  const run = initialRun(application.id, source);
  return { application, source, run };
}

/** Cria uma nova execução QUEUED para uma fonte existente (reimportação/retry). */
export function createRunForSource(
  applicationId: string,
  source: CodeSource,
): IngestionRun {
  return initialRun(applicationId, source);
}
