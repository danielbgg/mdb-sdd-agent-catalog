import { useState } from 'react';
import type { CodeChunk } from '../types';
import './SearchResult.css';

interface Props {
  chunk: CodeChunk;
}

export function SearchResult({ chunk }: Props) {
  const [expanded, setExpanded] = useState(false);
  const scorePct = chunk.score ? Math.round(chunk.score * 100) : undefined;

  return (
    <article className="search-result card">
      <header className="search-result__header">
        <div className="row row--wrap" style={{ gap: 'var(--space-2)' }}>
          {scorePct !== undefined && (
            <span className="search-result__score" title="Relevância (score)">
              {scorePct}%
            </span>
          )}
          <span className="search-result__lang">{chunk.language}</span>
          <code className="search-result__path">{chunk.path}</code>
          <span className="muted">
            linhas {chunk.startLine}–{chunk.endLine}
          </span>
        </div>
        <button
          type="button"
          className="btn btn--sm btn--ghost"
          onClick={() => setExpanded((v) => !v)}
          aria-expanded={expanded}
        >
          {expanded ? 'Recolher' : 'Expandir'}
        </button>
      </header>

      <pre className={`search-result__content ${expanded ? 'is-expanded' : ''}`}>
        <code>{chunk.content}</code>
      </pre>
    </article>
  );
}
