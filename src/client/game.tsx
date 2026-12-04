import './index.css';

import { StrictMode, useMemo, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { dateKeyOf, nightFor } from '../shared/game/daily';
import { Door } from './Door';

/** ?date=YYYY-MM-DD lets local previews replay any night. */
const tonightKey = (): string => {
  const param = new URLSearchParams(window.location.search).get('date');
  return param && /^\d{4}-\d{2}-\d{2}$/.test(param) ? param : dateKeyOf(new Date());
};

const copy = async (text: string): Promise<boolean> => {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    return false;
  }
};

export const App = () => {
  const night = useMemo(() => nightFor(tonightKey()), []);
  const [toast, setToast] = useState<string | null>(null);

  const share = (text: string) => {
    void copy(text).then((ok) => {
      setToast(ok ? 'Copied! Paste it in the comments.' : text);
      window.setTimeout(() => setToast(null), 2500);
    });
  };

  return (
    <div className="h-full relative">
      <Door night={night} onShare={share} />
      {toast && (
        <div className="pop-in fixed bottom-4 left-1/2 -translate-x-1/2 bg-cream text-ink font-bold rounded-xl px-4 py-2 shadow-lg z-50 whitespace-pre text-sm">
          {toast}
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
