import { formatDateTime, timeUntilExpiry } from '../utils/date';
import { Tooltip } from './Tooltip';
import './TtlAlert.css';

interface Props {
  expiresAt: string;
  expired?: boolean;
}

/** Aviso de expiração do índice RAG temporário. */
export function TtlAlert({ expiresAt, expired = false }: Props) {
  if (expired) {
    return (
      <div className="ttl-alert ttl-alert--expired" role="alert">
        <strong>Índice expirado.</strong> A busca está indisponível até uma nova
        importação. Reimporte a aplicação para renovar o{' '}
        <Tooltip
          label={<span>índice temporário</span>}
          text="RAG temporário: índice de recuperação com retenção limitada (TTL)."
        />
        .
      </div>
    );
  }

  return (
    <div className="ttl-alert ttl-alert--valid" role="status">
      Resultado baseado no índice temporário; {timeUntilExpiry(expiresAt)} (
      {formatDateTime(expiresAt)}).
    </div>
  );
}
