import { useState } from 'react';
import type { SourceType } from '../types';
import { isValidHttpUrl, isZipFileName } from '../utils/validation';
import { formatBytes } from '../utils/format';

export interface NewApplicationData {
  name: string;
  description: string;
  type: SourceType;
  repositoryUrl?: string;
  defaultBranch?: string;
  archiveName?: string;
  archiveSizeBytes?: number;
}

interface Props {
  onSubmit: (data: NewApplicationData) => void;
  onCancel: () => void;
}

export function ApplicationForm({ onSubmit, onCancel }: Props) {
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [type, setType] = useState<SourceType>('GIT');
  const [repositoryUrl, setRepositoryUrl] = useState('');
  const [branch, setBranch] = useState('main');
  const [archiveName, setArchiveName] = useState<string | undefined>();
  const [archiveSizeBytes, setArchiveSizeBytes] = useState<number | undefined>();
  const [errors, setErrors] = useState<Record<string, string>>({});

  function handleFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) {
      setArchiveName(undefined);
      setArchiveSizeBytes(undefined);
      return;
    }
    if (!isZipFileName(file.name)) {
      setErrors((prev) => ({ ...prev, archive: 'Selecione um arquivo .zip.' }));
      setArchiveName(undefined);
      setArchiveSizeBytes(undefined);
      return;
    }
    setErrors((prev) => {
      const next = { ...prev };
      delete next.archive;
      return next;
    });
    setArchiveName(file.name);
    setArchiveSizeBytes(file.size);
  }

  function validate(): boolean {
    const next: Record<string, string> = {};
    if (name.trim().length < 3) next.name = 'Informe um nome (mínimo 3 caracteres).';
    if (name.trim().length > 120) next.name = 'Nome muito longo (máximo 120 caracteres).';
    if (!description.trim()) next.description = 'Informe uma descrição.';
    if (type === 'GIT') {
      if (!isValidHttpUrl(repositoryUrl)) {
        next.repositoryUrl = 'Informe uma URL HTTP(S) válida.';
      }
    } else {
      if (!archiveName) next.archive = 'Selecione um arquivo .zip.';
    }
    setErrors(next);
    return Object.keys(next).length === 0;
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!validate()) return;
    onSubmit({
      name: name.trim(),
      description: description.trim(),
      type,
      repositoryUrl: type === 'GIT' ? repositoryUrl.trim() : undefined,
      defaultBranch: type === 'GIT' ? branch.trim() || 'main' : undefined,
      archiveName: type === 'ZIP' ? archiveName : undefined,
      archiveSizeBytes: type === 'ZIP' ? archiveSizeBytes : undefined,
    });
  }

  return (
    <form onSubmit={handleSubmit} noValidate>
      <h2 id="nova-aplicacao-titulo">Nova aplicação</h2>

      <div className="field">
        <label htmlFor="app-name">Nome da aplicação</label>
        <input
          id="app-name"
          value={name}
          onChange={(e) => setName(e.target.value)}
          aria-invalid={!!errors.name}
          aria-describedby={errors.name ? 'app-name-error' : undefined}
        />
        {errors.name && (
          <span id="app-name-error" className="field__error">
            {errors.name}
          </span>
        )}
      </div>

      <div className="field">
        <label htmlFor="app-description">Descrição</label>
        <textarea
          id="app-description"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          aria-invalid={!!errors.description}
          aria-describedby={errors.description ? 'app-description-error' : undefined}
        />
        {errors.description && (
          <span id="app-description-error" className="field__error">
            {errors.description}
          </span>
        )}
      </div>

      <div className="field">
        <label htmlFor="app-type">Tipo de origem</label>
        <select
          id="app-type"
          value={type}
          onChange={(e) => setType(e.target.value as SourceType)}
        >
          <option value="GIT">Repositório Git</option>
          <option value="ZIP">Arquivo ZIP</option>
        </select>
      </div>

      {type === 'GIT' ? (
        <>
          <div className="field">
            <label htmlFor="app-url">URL do repositório</label>
            <input
              id="app-url"
              placeholder="https://gitlab.example.internal/grupo/projeto"
              value={repositoryUrl}
              onChange={(e) => setRepositoryUrl(e.target.value)}
              aria-invalid={!!errors.repositoryUrl}
              aria-describedby={errors.repositoryUrl ? 'app-url-error' : undefined}
            />
            {errors.repositoryUrl && (
              <span id="app-url-error" className="field__error">
                {errors.repositoryUrl}
              </span>
            )}
          </div>
          <div className="field">
            <label htmlFor="app-branch">Branch</label>
            <input
              id="app-branch"
              value={branch}
              onChange={(e) => setBranch(e.target.value)}
            />
            <span className="field__hint">Opcional. Padrão: main.</span>
          </div>
        </>
      ) : (
        <div className="field">
          <label htmlFor="app-file">Arquivo ZIP</label>
          <input id="app-file" type="file" accept=".zip" onChange={handleFile} />
          {archiveName && (
            <span className="field__hint">
              {archiveName} · {formatBytes(archiveSizeBytes)}
            </span>
          )}
          {errors.archive && <span className="field__error">{errors.archive}</span>}
        </div>
      )}

      <div className="row spread" style={{ marginTop: 'var(--space-4)' }}>
        <button type="button" className="btn btn--ghost" onClick={onCancel}>
          Cancelar
        </button>
        <button type="submit" className="btn btn--primary">
          Criar e importar
        </button>
      </div>
    </form>
  );
}
