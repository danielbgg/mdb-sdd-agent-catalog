import type { PersistedState } from '../types';
import { STATE_VERSION, buildSeedState } from '../data/seed';

const STORAGE_KEY = 'mock-catalogo.v1';

function isBrowserStorageAvailable(): boolean {
  try {
    return typeof window !== 'undefined' && !!window.localStorage;
  } catch {
    return false;
  }
}

/** Carrega o estado persistido; retorna o seed se ausente/incompatível. */
export function load(): PersistedState {
  if (!isBrowserStorageAvailable()) {
    return buildSeedState();
  }
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      return persistSeed();
    }
    const parsed = JSON.parse(raw) as PersistedState;
    if (!parsed || parsed.version !== STATE_VERSION) {
      return persistSeed();
    }
    return parsed;
  } catch {
    return persistSeed();
  }
}

/** Persiste o estado completo em localStorage. */
export function save(state: PersistedState): void {
  if (!isBrowserStorageAvailable()) {
    return;
  }
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    /* Ignorar falhas de escrita (ex.: quota); mock continua em memória. */
  }
}

/** Restaura os dados de demonstração, sobrescrevendo o armazenamento. */
export function resetToSeed(): PersistedState {
  return persistSeed();
}

function persistSeed(): PersistedState {
  const seed = buildSeedState();
  save(seed);
  return seed;
}
