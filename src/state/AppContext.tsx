import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useReducer,
  type ReactNode,
} from 'react';
import type { PersistedState } from '../types';
import { load, resetToSeed, save } from '../services/storage';
import { reducer, type Action } from './reducer';

interface AppContextValue {
  state: PersistedState;
  dispatch: React.Dispatch<Action>;
  restoreDemo: () => void;
}

const AppContext = createContext<AppContextValue | undefined>(undefined);

export function AppProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(reducer, undefined, load);

  // Persiste o estado a cada mudança.
  useEffect(() => {
    save(state);
  }, [state]);

  const value = useMemo<AppContextValue>(
    () => ({
      state,
      dispatch,
      restoreDemo: () => dispatch({ type: 'RESET', state: resetToSeed() }),
    }),
    [state],
  );

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

// eslint-disable-next-line react-refresh/only-export-components
export function useAppContext(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) {
    throw new Error('useAppContext deve ser usado dentro de <AppProvider>.');
  }
  return ctx;
}
