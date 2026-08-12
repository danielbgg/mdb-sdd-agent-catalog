import type { ReactNode } from 'react';
import './Tooltip.css';

interface Props {
  label: ReactNode;
  text: string;
}

/** Tooltip curto acessível, exibido no hover e no foco. */
export function Tooltip({ label, text }: Props) {
  return (
    <span className="tooltip" tabIndex={0} aria-label={text}>
      {label}
      <span className="tooltip__bubble" role="tooltip">
        {text}
      </span>
    </span>
  );
}
