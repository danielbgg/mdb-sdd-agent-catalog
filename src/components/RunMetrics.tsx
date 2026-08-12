import type { RunStatistics } from '../types';
import './RunMetrics.css';

const ITEMS: { key: keyof RunStatistics; label: string }[] = [
  { key: 'filesDiscovered', label: 'Arquivos descobertos' },
  { key: 'filesIndexed', label: 'Arquivos indexados' },
  { key: 'filesSkipped', label: 'Arquivos ignorados' },
  { key: 'chunksCreated', label: 'Chunks' },
  { key: 'embeddingsCreated', label: 'Embeddings' },
];

export function RunMetrics({ statistics }: { statistics: RunStatistics }) {
  return (
    <dl className="run-metrics" aria-label="Métricas da execução">
      {ITEMS.map((item) => (
        <div key={item.key} className="run-metrics__item">
          <dt>{item.label}</dt>
          <dd>{statistics[item.key]}</dd>
        </div>
      ))}
    </dl>
  );
}
