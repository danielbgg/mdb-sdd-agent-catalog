import { describe, expect, it } from 'vitest';
import { SEARCH_TOP_K, search } from '../src/services/search';
import type { CodeChunk } from '../src/types';

const future = new Date(Date.now() + 5 * 24 * 60 * 60 * 1000).toISOString();
const past = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();

function chunk(partial: Partial<CodeChunk> & { id: string; path: string }): CodeChunk {
  return {
    applicationId: 'app-1',
    runId: 'run-1',
    language: 'COBOL',
    startLine: 1,
    endLine: 10,
    content: '',
    expiresAt: future,
    ...partial,
  };
}

const chunks: CodeChunk[] = [
  chunk({ id: 'c-pagt', path: 'src/PAGT001.cbl', content: 'calcula valor da transacao' }),
  chunk({ id: 'c-transacao', path: 'copybooks/TRANSACAO.cpy', content: 'layout transacao valor' }),
  chunk({ id: 'c-liq', path: 'jcl/LIQUIDACAO.jcl', content: 'arquivo de liquidacao', language: 'JCL' }),
  chunk({ id: 'c-cliente', path: 'src/CLIENTE-RIA.cbl', content: 'regra cliente riachuelo' }),
];

describe('search', () => {
  it('prioriza PAGT001/TRANSACAO para "valor da transação"', () => {
    const results = search({ applicationId: 'app-1', runId: 'run-1', query: 'Onde é calculado o valor da transação?' }, chunks);
    const paths = results.map((r) => r.chunk.path);
    expect(paths[0]).toMatch(/PAGT001|TRANSACAO/);
    expect(paths).toContain('src/PAGT001.cbl');
    expect(paths).toContain('copybooks/TRANSACAO.cpy');
  });

  it('prioriza LIQUIDACAO para "layout do arquivo de liquidação"', () => {
    const results = search({ applicationId: 'app-1', runId: 'run-1', query: 'Qual é o layout do arquivo de liquidação?' }, chunks);
    const paths = results.map((r) => r.chunk.path);
    expect(paths).toContain('jcl/LIQUIDACAO.jcl');
  });

  it('prioriza CLIENTE-RIA para "cliente Riachuelo"', () => {
    const results = search({ applicationId: 'app-1', runId: 'run-1', query: 'Existe regra específica para cliente Riachuelo?' }, chunks);
    expect(results[0].chunk.path).toBe('src/CLIENTE-RIA.cbl');
  });

  it('retorna vazio para consulta sem correspondência', () => {
    const results = search({ applicationId: 'app-1', runId: 'run-1', query: 'kubernetes deployment yaml' }, chunks);
    expect(results).toHaveLength(0);
  });

  it('filtra por execução e por TTL vencido', () => {
    const expiredChunks = chunks.map((c) => ({ ...c, expiresAt: past }));
    const results = search({ applicationId: 'app-1', runId: 'run-1', query: 'valor transacao' }, expiredChunks);
    expect(results).toHaveLength(0);

    const otherRun = search({ applicationId: 'app-1', runId: 'run-2', query: 'valor transacao' }, chunks);
    expect(otherRun).toHaveLength(0);
  });

  it('respeita o teto topK', () => {
    const many = Array.from({ length: 20 }, (_, i) =>
      chunk({ id: `c-${i}`, path: `src/PAGT001-${i}.cbl`, content: 'valor transacao calcula' }),
    );
    const results = search({ applicationId: 'app-1', runId: 'run-1', query: 'valor transacao' }, many);
    expect(results.length).toBeLessThanOrEqual(SEARCH_TOP_K);
  });
});
