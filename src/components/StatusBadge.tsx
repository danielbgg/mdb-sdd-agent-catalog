import type { IngestionStatus } from '../types';
import './StatusBadge.css';

const LABELS: Record<IngestionStatus, string> = {
  QUEUED: 'Na fila',
  FETCHING: 'Obtendo',
  CLASSIFYING: 'Classificando',
  CHUNKING: 'Fragmentando',
  EMBEDDING: 'Vetorizando',
  READY: 'Pronto',
  FAILED: 'Falhou',
  EXPIRED: 'Expirado',
};

const PROCESSING: IngestionStatus[] = [
  'QUEUED',
  'FETCHING',
  'CLASSIFYING',
  'CHUNKING',
  'EMBEDDING',
];

function variantFor(status: IngestionStatus): string {
  if (status === 'READY') return 'ready';
  if (status === 'FAILED') return 'failed';
  if (status === 'EXPIRED') return 'expired';
  if (status === 'QUEUED') return 'warning';
  if (PROCESSING.includes(status)) return 'processing';
  return 'processing';
}

interface Props {
  status: IngestionStatus;
  showSpinner?: boolean;
}

export function StatusBadge({ status, showSpinner = true }: Props) {
  const variant = variantFor(status);
  const isProcessing = PROCESSING.includes(status);
  return (
    <span
      className={`status-badge status-badge--${variant}`}
      role="status"
      aria-label={`Status: ${LABELS[status]}`}
    >
      {showSpinner && isProcessing && (
        <span className="status-badge__spinner" aria-hidden="true" />
      )}
      {LABELS[status]}
    </span>
  );
}
