import type { IngestionStatus } from '../types';
import { PROGRESS_STATES } from '../types';
import './IngestionTimeline.css';

const STEP_LABELS: Record<string, string> = {
  QUEUED: 'Na fila',
  FETCHING: 'Obtendo',
  CLASSIFYING: 'Classificando',
  CHUNKING: 'Fragmentando',
  EMBEDDING: 'Vetorizando',
  READY: 'Pronto',
};

interface Props {
  status: IngestionStatus;
  message?: string;
}

export function IngestionTimeline({ status, message }: Props) {
  const isFailed = status === 'FAILED';
  const currentIndex = PROGRESS_STATES.indexOf(status);

  return (
    <div className="timeline" aria-label="Linha do tempo do processamento">
      <ol className="timeline__list">
        {PROGRESS_STATES.map((step, index) => {
          const done = currentIndex > index && currentIndex !== -1;
          const active = currentIndex === index;
          const state = done ? 'done' : active ? 'active' : 'pending';
          return (
            <li key={step} className={`timeline__step timeline__step--${state}`}>
              <span className="timeline__dot" aria-hidden="true">
                {done ? '✓' : index + 1}
              </span>
              <span className="timeline__label">{STEP_LABELS[step]}</span>
            </li>
          );
        })}
      </ol>
      {message && !isFailed && <p className="timeline__message muted">{message}</p>}
    </div>
  );
}
