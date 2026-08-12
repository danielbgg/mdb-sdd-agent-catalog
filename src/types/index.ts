export type ApplicationStatus = 'ACTIVE' | 'ARCHIVED';

export type SourceType = 'GIT' | 'ZIP';

export type IngestionStatus =
  | 'QUEUED'
  | 'FETCHING'
  | 'CLASSIFYING'
  | 'CHUNKING'
  | 'EMBEDDING'
  | 'READY'
  | 'FAILED'
  | 'EXPIRED';

/** Os seis estados de progresso, em ordem, da máquina de ingestão. */
export const PROGRESS_STATES: IngestionStatus[] = [
  'QUEUED',
  'FETCHING',
  'CLASSIFYING',
  'CHUNKING',
  'EMBEDDING',
  'READY',
];

export interface Application {
  id: string;
  name: string;
  description: string;
  status: ApplicationStatus;
  createdAt: string;
  updatedAt: string;
}

export interface CodeSource {
  id: string;
  applicationId: string;
  type: SourceType;
  repositoryUrl?: string;
  defaultBranch?: string;
  archiveName?: string;
  archiveSizeBytes?: number;
}

export interface RunStatistics {
  filesDiscovered: number;
  filesIndexed: number;
  filesSkipped: number;
  chunksCreated: number;
  embeddingsCreated: number;
}

export interface IngestionRun {
  id: string;
  applicationId: string;
  sourceId: string;
  status: IngestionStatus;
  branch?: string;
  commitHash?: string;
  startedAt: string;
  completedAt?: string;
  expiresAt: string;
  statistics: RunStatistics;
  error?: string;
}

export interface CodeChunk {
  id: string;
  applicationId: string;
  runId: string;
  path: string;
  language: string;
  startLine: number;
  endLine: number;
  content: string;
  score?: number;
  expiresAt: string;
}

export interface PersistedState {
  version: number;
  applications: Application[];
  sources: CodeSource[];
  runs: IngestionRun[];
  chunks: CodeChunk[];
}
