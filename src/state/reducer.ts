import type {
  Application,
  CodeChunk,
  CodeSource,
  IngestionRun,
  PersistedState,
  RunStatistics,
} from '../types';

export type Action =
  | { type: 'HYDRATE'; state: PersistedState }
  | { type: 'RESET'; state: PersistedState }
  | {
      type: 'CREATE_APPLICATION';
      application: Application;
      source: CodeSource;
      run: IngestionRun;
    }
  | {
      type: 'START_RUN';
      run: IngestionRun; // substitui a última execução da aplicação
    }
  | {
      type: 'UPDATE_RUN';
      runId: string;
      patch: Partial<Omit<IngestionRun, 'id'>> & { statistics?: RunStatistics };
    }
  | { type: 'SET_CHUNKS'; runId: string; applicationId: string; chunks: CodeChunk[] };

/** Remove execuções e chunks de uma aplicação (mantém apenas a última execução). */
function withoutApplicationRuns(
  state: PersistedState,
  applicationId: string,
): PersistedState {
  return {
    ...state,
    runs: state.runs.filter((r) => r.applicationId !== applicationId),
    chunks: state.chunks.filter((c) => c.applicationId !== applicationId),
  };
}

export function reducer(state: PersistedState, action: Action): PersistedState {
  switch (action.type) {
    case 'HYDRATE':
    case 'RESET':
      return action.state;

    case 'CREATE_APPLICATION':
      return {
        ...state,
        applications: [action.application, ...state.applications],
        sources: [...state.sources, action.source],
        runs: [...state.runs, action.run],
      };

    case 'START_RUN': {
      const cleared = withoutApplicationRuns(state, action.run.applicationId);
      return {
        ...cleared,
        runs: [...cleared.runs, action.run],
      };
    }

    case 'UPDATE_RUN':
      return {
        ...state,
        runs: state.runs.map((r) =>
          r.id === action.runId ? { ...r, ...action.patch } : r,
        ),
      };

    case 'SET_CHUNKS':
      return {
        ...state,
        chunks: [
          ...state.chunks.filter((c) => c.applicationId !== action.applicationId),
          ...action.chunks,
        ],
      };

    default:
      return state;
  }
}
