import type { CodeChunk } from '../types';
import { isExpired } from '../utils/date';

export interface SearchInput {
  applicationId: string;
  runId: string;
  query: string;
  limit?: number;
}

export interface SearchResultItem {
  chunk: CodeChunk;
}

/** Teto de resultados (SDD: SEARCH_TOP_K = 8). */
export const SEARCH_TOP_K = 8;

/** Normaliza texto: minúsculas e sem acentos. */
function normalize(text: string): string {
  return text
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');
}

interface KeywordRule {
  keywords: string[];
  /** trechos de caminho priorizados por esta regra */
  boostPaths: string[];
}

const RULES: KeywordRule[] = [
  {
    keywords: ['valor', 'transacao', 'calcula'],
    boostPaths: ['PAGT001.cbl', 'TRANSACAO.cpy'],
  },
  {
    keywords: ['layout', 'arquivo', 'liquidacao'],
    boostPaths: ['LIQUIDACAO.jcl', 'TRANSACAO.cpy'],
  },
  {
    keywords: ['riachuelo', 'cliente'],
    boostPaths: ['CLIENTE-RIA.cbl'],
  },
];

function pathMatches(path: string, needle: string): boolean {
  return normalize(path).includes(normalize(needle));
}

/**
 * Busca simulada por palavras-chave. Filtra por aplicação, execução e TTL,
 * pontua chunks por regras e conteúdo, e retorna no máximo `limit` resultados.
 */
export function search(
  input: SearchInput,
  chunks: CodeChunk[],
  now: number = Date.now(),
): SearchResultItem[] {
  const limit = Math.min(input.limit ?? SEARCH_TOP_K, SEARCH_TOP_K);
  const q = normalize(input.query);
  if (!q.trim()) return [];

  const candidates = chunks.filter(
    (c) =>
      c.applicationId === input.applicationId &&
      c.runId === input.runId &&
      !isExpired(c.expiresAt, now),
  );

  const queryTokens = q.split(/\s+/).filter(Boolean);

  const scored = candidates
    .map((chunk) => {
      let score = 0;

      // Pontuação por regras de palavra-chave → caminhos priorizados.
      for (const rule of RULES) {
        const queryHitsRule = rule.keywords.some((k) => q.includes(k));
        if (!queryHitsRule) continue;
        const pathBoosted = rule.boostPaths.some((p) => pathMatches(chunk.path, p));
        if (pathBoosted) {
          score += 0.6;
        }
      }

      // Pontuação por sobreposição de termos no conteúdo/caminho.
      const haystack = normalize(`${chunk.path} ${chunk.content} ${chunk.language}`);
      for (const token of queryTokens) {
        if (token.length >= 3 && haystack.includes(token)) {
          score += 0.12;
        }
      }

      return { chunk, rawScore: score };
    })
    .filter((s) => s.rawScore > 0)
    .sort((a, b) => b.rawScore - a.rawScore)
    .slice(0, limit);

  // Normaliza scores para uma faixa plausível (0,60–0,95).
  return scored.map((s, index) => {
    const display = Math.max(0.6, Math.min(0.95, 0.95 - index * 0.07));
    return {
      chunk: { ...s.chunk, score: Number(display.toFixed(2)) },
    };
  });
}
