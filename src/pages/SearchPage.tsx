import { useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useApplicationView, useRunChunks } from '../hooks/useApplications';
import { search, type SearchResultItem } from '../services/search';
import { SearchResult } from '../components/SearchResult';
import { TtlAlert } from '../components/TtlAlert';
import { EmptyState } from '../components/EmptyState';
import { Tooltip } from '../components/Tooltip';
import './SearchPage.css';

const EXAMPLES = [
  'Onde é calculado o valor da transação?',
  'Qual é o layout do arquivo de liquidação?',
  'Existe regra específica para cliente Riachuelo?',
];

export function SearchPage() {
  const { id } = useParams();
  const view = useApplicationView(id);
  const run = view?.run;
  const chunks = useRunChunks(view?.application.id ?? '', run?.id);

  const [query, setQuery] = useState('');
  const [submitted, setSubmitted] = useState('');

  const results = useMemo<SearchResultItem[]>(() => {
    if (!submitted.trim() || !view?.application || !run) return [];
    return search(
      { applicationId: view.application.id, runId: run.id, query: submitted },
      chunks,
    );
  }, [submitted, view?.application, run, chunks]);

  if (!view || !view.application) {
    return (
      <EmptyState
        title="Aplicação não encontrada"
        action={
          <Link to="/" className="btn btn--primary">
            Voltar ao catálogo
          </Link>
        }
      />
    );
  }

  const canQuery = view.effectiveStatus === 'READY';

  function runSearch(text: string) {
    setQuery(text);
    setSubmitted(text);
  }

  return (
    <div className="stack">
      <div className="row" style={{ gap: 'var(--space-2)' }}>
        <Link to={`/app/${view.application.id}`} className="btn btn--ghost btn--sm">
          ← {view.application.name}
        </Link>
      </div>

      <div>
        <h1>Consulta ao índice de código</h1>
        <p className="muted">
          A busca retorna apenas{' '}
          <Tooltip
            label={<span>chunks</span>}
            text="Chunk: trecho de código indexado para recuperação contextualizada."
          />{' '}
          relevantes do índice temporário; nenhum repositório completo é enviado.
        </p>
      </div>

      {!canQuery ? (
        <EmptyState
          title="Índice indisponível"
          description="A consulta está disponível apenas quando o índice está pronto (READY) e dentro do prazo de validade."
          action={
            <Link to={`/app/${view.application.id}`} className="btn btn--primary">
              Voltar ao detalhe
            </Link>
          }
        />
      ) : (
        <>
          {run && <TtlAlert expiresAt={run.expiresAt} />}

          <div className="card">
            <div className="search-examples">
              <span className="muted">Exemplos:</span>
              {EXAMPLES.map((ex) => (
                <button
                  key={ex}
                  type="button"
                  className="btn btn--sm"
                  onClick={() => runSearch(ex)}
                >
                  {ex}
                </button>
              ))}
            </div>

            <form
              className="search-form"
              onSubmit={(e) => {
                e.preventDefault();
                runSearch(query);
              }}
            >
              <label htmlFor="search-query" className="visually-hidden">
                Pergunta
              </label>
              <input
                id="search-query"
                placeholder="Digite sua pergunta sobre o código…"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
              />
              <button type="submit" className="btn btn--primary">
                Buscar
              </button>
            </form>
          </div>

          {submitted.trim() && (
            <div className="stack">
              {results.length === 0 ? (
                <EmptyState
                  title="Nenhum resultado encontrado"
                  description="Tente reformular a pergunta usando termos técnicos presentes no código (ex.: valor, transação, layout, liquidação, cliente)."
                />
              ) : (
                <>
                  <p className="muted">
                    {results.length} resultado(s) recuperado(s) do índice temporário.
                  </p>
                  {results.map((r) => (
                    <SearchResult key={r.chunk.id} chunk={r.chunk} />
                  ))}
                </>
              )}
            </div>
          )}
        </>
      )}
    </div>
  );
}
