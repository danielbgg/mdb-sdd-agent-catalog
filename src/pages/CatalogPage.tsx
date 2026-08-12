import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useApplications } from '../hooks/useApplications';
import { useAppContext } from '../state/AppContext';
import { StatusBadge } from '../components/StatusBadge';
import { EmptyState } from '../components/EmptyState';
import { Tooltip } from '../components/Tooltip';
import { ApplicationForm, type NewApplicationData } from '../components/ApplicationForm';
import { createApplicationEntities } from '../utils/factories';
import { formatDateTime, timeUntilExpiry } from '../utils/date';
import type { IngestionStatus } from '../types';
import './CatalogPage.css';

type Filter = 'ALL' | 'READY' | 'PROCESSING' | 'FAILED' | 'EXPIRED';

const FILTERS: { key: Filter; label: string }[] = [
  { key: 'ALL', label: 'Todos' },
  { key: 'READY', label: 'Pronto' },
  { key: 'PROCESSING', label: 'Processando' },
  { key: 'FAILED', label: 'Falhou' },
  { key: 'EXPIRED', label: 'Expirado' },
];

const PROCESSING_STATES: IngestionStatus[] = [
  'QUEUED',
  'FETCHING',
  'CLASSIFYING',
  'CHUNKING',
  'EMBEDDING',
];

function matchesFilter(status: IngestionStatus | undefined, filter: Filter): boolean {
  if (filter === 'ALL') return true;
  if (!status) return false;
  if (filter === 'PROCESSING') return PROCESSING_STATES.includes(status);
  return status === filter;
}

export function CatalogPage() {
  const views = useApplications();
  const { dispatch, restoreDemo } = useAppContext();
  const navigate = useNavigate();

  const [filter, setFilter] = useState<Filter>('ALL');
  const [term, setTerm] = useState('');
  const [showForm, setShowForm] = useState(false);

  const filtered = useMemo(
    () =>
      views.filter(
        (v) =>
          matchesFilter(v.effectiveStatus, filter) &&
          v.application.name.toLowerCase().includes(term.trim().toLowerCase()),
      ),
    [views, filter, term],
  );

  function handleCreate(data: NewApplicationData) {
    const { application, source, run } = createApplicationEntities(data);
    dispatch({ type: 'CREATE_APPLICATION', application, source, run });
    setShowForm(false);
    // A simulação é iniciada automaticamente na tela de detalhe (execução QUEUED).
    navigate(`/app/${application.id}`);
  }

  return (
    <div className="stack">
      <div className="row spread row--wrap">
        <div>
          <h1>Catálogo de Aplicações</h1>
          <p className="muted">
            Ativos de código preparados para busca contextualizada temporária.
          </p>
        </div>
        <div className="row">
          <button
            type="button"
            className="btn btn--ghost btn--sm"
            onClick={restoreDemo}
            title="Restaura as três aplicações de demonstração"
          >
            Restaurar dados de demonstração
          </button>
          <button
            type="button"
            className="btn btn--primary"
            onClick={() => setShowForm(true)}
          >
            Nova aplicação
          </button>
        </div>
      </div>

      <div className="catalog-toolbar card">
        <div className="catalog-filters" role="group" aria-label="Filtrar por status">
          {FILTERS.map((f) => (
            <button
              key={f.key}
              type="button"
              className={`btn btn--sm ${filter === f.key ? 'btn--primary' : ''}`}
              aria-pressed={filter === f.key}
              onClick={() => setFilter(f.key)}
            >
              {f.label}
            </button>
          ))}
        </div>
        <div className="field" style={{ margin: 0, minWidth: 220 }}>
          <label htmlFor="catalog-search" className="visually-hidden">
            Buscar por nome
          </label>
          <input
            id="catalog-search"
            placeholder="Buscar pelo nome da aplicação…"
            value={term}
            onChange={(e) => setTerm(e.target.value)}
          />
        </div>
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          title="Nenhuma aplicação encontrada"
          description="Ajuste os filtros ou cadastre uma nova aplicação."
          action={
            <button
              type="button"
              className="btn btn--primary"
              onClick={() => setShowForm(true)}
            >
              Nova aplicação
            </button>
          }
        />
      ) : (
        <div className="grid">
          {filtered.map((v) => {
            const status = v.effectiveStatus;
            const stats = v.run?.statistics;
            return (
              <article
                key={v.application.id}
                className="app-card card"
                onClick={() => navigate(`/app/${v.application.id}`)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') navigate(`/app/${v.application.id}`);
                }}
                tabIndex={0}
                role="button"
                aria-label={`Abrir ${v.application.name}`}
              >
                <div className="row spread">
                  <h3 className="app-card__name">{v.application.name}</h3>
                  {status && <StatusBadge status={status} />}
                </div>
                <p className="app-card__desc muted">{v.application.description}</p>
                <div className="app-card__meta">
                  <span>
                    Fonte: <strong>{v.source?.type === 'ZIP' ? 'ZIP' : 'Git'}</strong>
                  </span>
                  {stats && (
                    <span>
                      <Tooltip
                        label={<span>{stats.chunksCreated} chunks</span>}
                        text="Chunk: trecho de código indexado para recuperação."
                      />{' '}
                      · {stats.filesIndexed} arquivos
                    </span>
                  )}
                </div>
                {v.run && (
                  <div className="app-card__ttl muted">
                    {status === 'EXPIRED'
                      ? `Índice expirado em ${formatDateTime(v.run.expiresAt)}`
                      : status === 'READY'
                        ? `Índice ${timeUntilExpiry(v.run.expiresAt)}`
                        : status === 'FAILED'
                          ? 'Importação falhou'
                          : 'Processando…'}
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}

      {showForm && (
        <div
          className="modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-labelledby="nova-aplicacao-titulo"
          onClick={(e) => {
            if (e.target === e.currentTarget) setShowForm(false);
          }}
        >
          <div className="modal">
            <ApplicationForm
              onSubmit={handleCreate}
              onCancel={() => setShowForm(false)}
            />
          </div>
        </div>
      )}
    </div>
  );
}
