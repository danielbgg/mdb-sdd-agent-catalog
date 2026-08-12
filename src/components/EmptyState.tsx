import type { ReactNode } from 'react';

interface Props {
  title: string;
  description?: string;
  action?: ReactNode;
}

/** Estado vazio reutilizável. */
export function EmptyState({ title, description, action }: Props) {
  return (
    <div
      className="card"
      style={{ textAlign: 'center', padding: 'var(--space-6)' }}
    >
      <h3 style={{ marginBottom: 'var(--space-2)' }}>{title}</h3>
      {description && <p className="muted">{description}</p>}
      {action && <div style={{ marginTop: 'var(--space-3)' }}>{action}</div>}
    </div>
  );
}
