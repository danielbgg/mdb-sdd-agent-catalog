import { useEffect, useRef } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useApplicationView } from '../hooks/useApplications';
import { useAppContext } from '../state/AppContext';
import { useIngestion } from '../hooks/useIngestion';
import { StatusBadge } from '../components/StatusBadge';
import { IngestionTimeline } from '../components/IngestionTimeline';
import { RunMetrics } from '../components/RunMetrics';
import { TtlAlert } from '../components/TtlAlert';
import { EmptyState } from '../components/EmptyState';
import { createRunForSource } from '../utils/factories';
import { formatDateTime } from '../utils/date';
import { formatBytes } from '../utils/format';
import type { IngestionStatus } from '../types';
import './ApplicationDetailPage.css';

const PROCESSING_STATES: IngestionStatus[] = [
  'QUEUED',
  'FETCHING',
  'CLASSIFYING',
  'CHUNKING',
  'EMBEDDING',
];

const STEP_MESSAGES: Partial<Record<IngestionStatus, string>> = {
  QUEUED: 'Execução na fila de processamento.',
  FETCHING: 'Obtendo código da origem cadastrada.',
  CLASSIFYING: 'Classificando arquivos COBOL, copybooks e JCL.',
  CHUNKING: 'Gerando fragmentos (chunks) de código.',
  EMBEDDING: 'Gerando embeddings dos chunks.',
};

export function ApplicationDetailPage() {
  const { id } = useParams();
  const view = useApplicationView(id);
  const { dispatch } = useAppContext();
  const { start } = useIngestion();
  const navigate = useNavigate();
  const startedRef = useRef<Set<string>>(new Set());

  const run = view?.run;
  const status = view?.effectiveStatus;

  // Auto-inicia a simulação para execuções em estados de processamento
  // (ex.: recém-criada em QUEUED) que ainda não foram iniciadas nesta sessão.
  useEffect(() => {
    if (!view?.application || !run) return;
    if (status && PROCESSING_STATES.includes(status) && !startedRef.current.has(run.id)) {
      startedRef.current.add(run.id);
      start(run.id, view.application.id);
    }
  }, [view?.application, run, status, start]);

  if (!view || !view.application) {
    return (
      <EmptyState
        title="Aplicação não encontrada"
        description="A aplicação pode ter sido removida ou o endereço está incorreto."
        action={
          <Link to="/" className="btn btn--primary">
            Voltar ao catálogo
          </Link>
        }
      />
    );
  }

  const { application, source } = view;

  function triggerRun(simulateError = false) {
    if (!source || !application) return;
    const newRun = createRunForSource(application.id, source);
    startedRef.current.add(newRun.id);
    dispatch({ type: 'START_RUN', run: newRun });
    start(newRun.id, application.id, { simulateError });
  }

  const isProcessing = status ? PROCESSING_STATES.includes(status) : false;
  const canQuery = status === 'READY';

  return (
    <div className="stack">
      <div className="row" style={{ gap: 'var(--space-2)' }}>
        <Link to="/" className="btn btn--ghost btn--sm">
          ← Catálogo
        </Link>
      </div>

      <div className="row spread row--wrap">
        <div>
          <h1 style={{ marginBottom: 'var(--space-1)' }}>{application.name}</h1>
          <p className="muted" style={{ maxWidth: 640 }}>
            {application.description}
          </p>
        </div>
        {status && <StatusBadge status={status} />}
      </div>

      <section className="card">
        <h2>Origem cadastrada</h2>
        {source?.type === 'GIT' ? (
          <dl className="detail-grid">
            <div>
              <dt>Tipo</dt>
              <dd>Repositório Git</dd>
            </div>
            <div>
              <dt>URL</dt>
              <dd>
                <code>{source.repositoryUrl}</code>
              </dd>
            </div>
            <div>
              <dt>Branch</dt>
              <dd>{source.defaultBranch ?? 'main'}</dd>
            </div>
          </dl>
        ) : (
          <dl className="detail-grid">
            <div>
              <dt>Tipo</dt>
              <dd>Arquivo ZIP</dd>
            </div>
            <div>
              <dt>Arquivo</dt>
              <dd>
                <code>{source?.archiveName}</code>
              </dd>
            </div>
            <div>
              <dt>Tamanho</dt>
              <dd>{formatBytes(source?.archiveSizeBytes)}</dd>
            </div>
          </dl>
        )}
      </section>

      <section className="card">
        <div className="row spread row--wrap">
          <h2 style={{ margin: 0 }}>Última execução</h2>
          {status && <StatusBadge status={status} />}
        </div>

        {run && (
          <>
            <dl className="detail-grid" style={{ marginTop: 'var(--space-3)' }}>
              <div>
                <dt>Início</dt>
                <dd>{formatDateTime(run.startedAt)}</dd>
              </div>
              <div>
                <dt>Conclusão</dt>
                <dd>{formatDateTime(run.completedAt)}</dd>
              </div>
              <div>
                <dt>Expiração</dt>
                <dd>{formatDateTime(run.expiresAt)}</dd>
              </div>
              {run.commitHash && (
                <div>
                  <dt>Commit</dt>
                  <dd>
                    <code>{run.commitHash}</code>
                  </dd>
                </div>
              )}
            </dl>

            {status !== 'FAILED' && status !== 'EXPIRED' && (
              <IngestionTimeline
                status={run.status}
                message={STEP_MESSAGES[run.status]}
              />
            )}

            <RunMetrics statistics={run.statistics} />

            {status === 'FAILED' && run.error && (
              <div className="detail-error" role="alert">
                <strong>Falha na importação:</strong> {run.error}
              </div>
            )}

            {status === 'EXPIRED' && (
              <div style={{ marginTop: 'var(--space-3)' }}>
                <TtlAlert expiresAt={run.expiresAt} expired />
              </div>
            )}
          </>
        )}

        <div className="row row--wrap" style={{ marginTop: 'var(--space-4)', gap: 'var(--space-2)' }}>
          <button
            type="button"
            className="btn btn--primary"
            disabled={isProcessing}
            onClick={() => triggerRun(false)}
          >
            Executar nova importação
          </button>

          <button
            type="button"
            className="btn"
            disabled={!canQuery}
            onClick={() => navigate(`/app/${application.id}/consulta`)}
            title={canQuery ? undefined : 'Disponível apenas com índice pronto (READY).'}
          >
            Consultar índice
          </button>

          {status === 'FAILED' && (
            <button type="button" className="btn" onClick={() => triggerRun(false)}>
              Tentar novamente
            </button>
          )}

          {status === 'EXPIRED' && (
            <button type="button" className="btn btn--primary" onClick={() => triggerRun(false)}>
              Reimportar para renovar índice
            </button>
          )}

          {!isProcessing && status !== 'FAILED' && (
            <button
              type="button"
              className="btn btn--ghost btn--sm"
              onClick={() => triggerRun(true)}
              title="Executa uma importação que termina em erro (demonstração)"
            >
              Simular erro de importação
            </button>
          )}
        </div>
      </section>
    </div>
  );
}
