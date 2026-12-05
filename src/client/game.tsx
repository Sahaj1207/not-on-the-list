import './index.css';

import { StrictMode, useCallback, useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import type { InitResponse } from '../shared/api';
import { Door } from './Door';
import { Loading, Problem } from './components/Loading';
import { getBackend, HttpError, type Backend } from './lib/backend';
import { askToLogIn, toast } from './lib/platform';

type Load =
  | { kind: 'loading' }
  | { kind: 'ready'; backend: Backend; initial: InitResponse }
  | { kind: 'login' }
  | { kind: 'error'; message: string };

export const App = () => {
  const [load, setLoad] = useState<Load>({ kind: 'loading' });
  const [localToast, setLocalToast] = useState<string | null>(null);

  const fetchNight = useCallback(() => {
    void getBackend()
      .then(async (backend) =>
        setLoad({ kind: 'ready', backend, initial: await backend.init() })
      )
      .catch((e: unknown) => {
        if (e instanceof HttpError && e.status === 401)
          setLoad({ kind: 'login' });
        else
          setLoad({
            kind: 'error',
            message: e instanceof Error ? e.message : 'Could not load',
          });
      });
  }, []);
  useEffect(fetchNight, [fetchNight]);
  const retry = () => {
    setLoad({ kind: 'loading' });
    fetchNight();
  };

  const onToast = useCallback((text: string) => {
    toast(text, (t) => {
      setLocalToast(t);
      window.setTimeout(() => setLocalToast(null), 2500);
    });
  }, []);

  return (
    <div className="h-full relative">
      {load.kind === 'loading' && <Loading />}
      {load.kind === 'login' && (
        <Problem
          text="You need a Reddit account to work the door."
          action={{ label: 'Log in', run: askToLogIn }}
        />
      )}
      {load.kind === 'error' && (
        <Problem
          text={load.message}
          action={{ label: 'Try again', run: retry }}
        />
      )}
      {load.kind === 'ready' && (
        <Door backend={load.backend} initial={load.initial} onToast={onToast} />
      )}
      {localToast && (
        <div className="pop-in fixed bottom-4 left-1/2 -translate-x-1/2 bg-cream text-ink font-bold rounded-xl px-4 py-2 shadow-lg z-50 whitespace-pre text-sm">
          {localToast}
        </div>
      )}
    </div>
  );
};

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>
);
