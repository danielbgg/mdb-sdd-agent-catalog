import { describe, expect, it } from 'vitest';
import {
  startRun,
  type RunUpdate,
  type Scheduler,
} from '../src/services/ingestionSimulator';

/** Scheduler síncrono: executa o callback imediatamente, ignorando o atraso. */
const immediateScheduler: Scheduler = (cb) => {
  cb();
  return () => {};
};

function collect(simulateError = false): RunUpdate[] {
  const updates: RunUpdate[] = [];
  startRun(
    { runId: 'run-x', applicationId: 'app-x', simulateError },
    (u) => updates.push(u),
    immediateScheduler,
  );
  return updates;
}

describe('ingestionSimulator', () => {
  it('percorre os seis estados na ordem até READY', () => {
    const updates = collect();
    const statuses = updates.map((u) => u.status);
    expect(statuses).toEqual([
      'QUEUED',
      'FETCHING',
      'CLASSIFYING',
      'CHUNKING',
      'EMBEDDING',
      'READY',
    ]);
  });

  it('incrementa métricas progressivamente', () => {
    const updates = collect();
    const fetching = updates.find((u) => u.status === 'FETCHING');
    const classifying = updates.find((u) => u.status === 'CLASSIFYING');
    const ready = updates.find((u) => u.status === 'READY');
    expect(fetching && 'statistics' in fetching && fetching.statistics.filesDiscovered).toBeGreaterThan(0);
    expect(classifying && 'statistics' in classifying && classifying.statistics.filesIndexed).toBeGreaterThan(0);
    expect(ready && 'statistics' in ready && ready.statistics.embeddingsCreated).toBeGreaterThan(0);
  });

  it('gera chunks e expiração ao concluir em READY', () => {
    const updates = collect();
    const ready = updates.at(-1);
    expect(ready?.status).toBe('READY');
    if (ready && ready.status === 'READY') {
      expect(ready.chunks.length).toBeGreaterThan(0);
      expect(new Date(ready.expiresAt).getTime()).toBeGreaterThan(Date.now());
      expect(ready.chunks.every((c) => c.runId === 'run-x')).toBe(true);
    }
  });

  it('desvia para FAILED no modo de simulação de erro', () => {
    const updates = collect(true);
    const last = updates.at(-1);
    expect(last?.status).toBe('FAILED');
    if (last && last.status === 'FAILED') {
      expect(last.error).toBeTruthy();
    }
    expect(updates.some((u) => u.status === 'READY')).toBe(false);
  });
});
