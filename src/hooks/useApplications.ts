import { useMemo } from 'react';
import { useAppContext } from '../state/AppContext';
import type { Application, CodeChunk, CodeSource, IngestionRun } from '../types';
import { effectiveStatus } from '../utils/date';

export interface ApplicationView {
  application: Application;
  source?: CodeSource;
  run?: IngestionRun;
  effectiveStatus: IngestionRun['status'] | undefined;
}

/** Seletores de alto nível derivados do estado global. */
export function useApplications() {
  const { state } = useAppContext();

  const views = useMemo<ApplicationView[]>(() => {
    return state.applications.map((application) => {
      const source = state.sources.find(
        (s) => s.applicationId === application.id,
      );
      const run = state.runs.find((r) => r.applicationId === application.id);
      return {
        application,
        source,
        run,
        effectiveStatus: run ? effectiveStatus(run) : undefined,
      };
    });
  }, [state.applications, state.sources, state.runs]);

  return views;
}

/** Retorna a visão completa de uma aplicação por id. */
export function useApplicationView(id: string | undefined): ApplicationView | undefined {
  const views = useApplications();
  return useMemo(
    () => views.find((v) => v.application.id === id),
    [views, id],
  );
}

/** Chunks vigentes de uma execução. */
export function useRunChunks(applicationId: string, runId: string | undefined): CodeChunk[] {
  const { state } = useAppContext();
  return useMemo(
    () =>
      runId
        ? state.chunks.filter(
            (c) => c.applicationId === applicationId && c.runId === runId,
          )
        : [],
    [state.chunks, applicationId, runId],
  );
}
