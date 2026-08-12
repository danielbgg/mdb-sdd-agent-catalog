import { useCallback, useEffect, useRef } from 'react';
import { useAppContext } from '../state/AppContext';
import { startRun, type RunUpdate } from '../services/ingestionSimulator';

interface StartOptions {
  simulateError?: boolean;
}

/**
 * Aciona e observa a simulação de ingestão, despachando as atualizações ao
 * estado global. Cancela timers pendentes ao desmontar.
 */
export function useIngestion() {
  const { dispatch } = useAppContext();
  const cancelsRef = useRef<Record<string, () => void>>({});

  useEffect(() => {
    const cancels = cancelsRef.current;
    return () => {
      Object.values(cancels).forEach((cancel) => cancel());
    };
  }, []);

  const start = useCallback(
    (runId: string, applicationId: string, options: StartOptions = {}) => {
      // Cancela uma simulação anterior da mesma execução, se houver.
      cancelsRef.current[runId]?.();

      const onUpdate = (update: RunUpdate) => {
        if (update.status === 'READY') {
          dispatch({
            type: 'UPDATE_RUN',
            runId,
            patch: {
              status: 'READY',
              statistics: update.statistics,
              expiresAt: update.expiresAt,
              completedAt: update.completedAt,
              error: undefined,
            },
          });
          dispatch({
            type: 'SET_CHUNKS',
            runId,
            applicationId,
            chunks: update.chunks,
          });
          delete cancelsRef.current[runId];
          return;
        }

        if (update.status === 'FAILED') {
          dispatch({
            type: 'UPDATE_RUN',
            runId,
            patch: {
              status: 'FAILED',
              error: update.error,
              completedAt: update.completedAt,
            },
          });
          delete cancelsRef.current[runId];
          return;
        }

        dispatch({
          type: 'UPDATE_RUN',
          runId,
          patch: { status: update.status, statistics: update.statistics },
        });
      };

      const cancel = startRun({ runId, applicationId, ...options }, onUpdate);
      cancelsRef.current[runId] = cancel;
    },
    [dispatch],
  );

  return { start };
}
