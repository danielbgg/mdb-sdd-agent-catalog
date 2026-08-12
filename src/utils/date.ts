import type { IngestionRun, IngestionStatus } from '../types';

const DAY_MS = 24 * 60 * 60 * 1000;

const dateFormatter = new Intl.DateTimeFormat('pt-BR', {
  day: '2-digit',
  month: '2-digit',
  year: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
});

/** Formata uma data ISO em data/hora amigável pt-BR. */
export function formatDateTime(iso: string | undefined): string {
  if (!iso) return '—';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '—';
  return dateFormatter.format(date);
}

/** Calcula a data de expiração a partir de agora somando `days`. */
export function computeExpiry(days: number, from: number = Date.now()): string {
  return new Date(from + days * DAY_MS).toISOString();
}

/** Indica se uma data ISO já passou. */
export function isExpired(iso: string, now: number = Date.now()): boolean {
  const date = new Date(iso).getTime();
  if (Number.isNaN(date)) return false;
  return date <= now;
}

/**
 * Status efetivo da execução: deriva EXPIRED quando a execução está READY
 * porém o TTL já venceu.
 */
export function effectiveStatus(
  run: Pick<IngestionRun, 'status' | 'expiresAt'>,
  now: number = Date.now(),
): IngestionStatus {
  if (run.status === 'READY' && isExpired(run.expiresAt, now)) {
    return 'EXPIRED';
  }
  return run.status;
}

/** Texto amigável do tempo restante até a expiração (ou "expirado"). */
export function timeUntilExpiry(iso: string, now: number = Date.now()): string {
  const diff = new Date(iso).getTime() - now;
  if (Number.isNaN(diff)) return '—';
  if (diff <= 0) return 'expirado';
  const days = Math.floor(diff / DAY_MS);
  if (days >= 1) {
    return `expira em ${days} dia${days > 1 ? 's' : ''}`;
  }
  const hours = Math.max(1, Math.floor(diff / (60 * 60 * 1000)));
  return `expira em ${hours} hora${hours > 1 ? 's' : ''}`;
}
