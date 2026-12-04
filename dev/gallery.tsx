import '../src/client/index.css';
import { createRoot } from 'react-dom/client';
import { GuestArt } from '../src/client/components/GuestArt';
import { allGuests } from '../src/shared/game/guest';
import { seeded, shuffle } from '../src/shared/game/random';

const sample = shuffle(seeded('gallery'), allGuests()).slice(0, 48);

createRoot(document.getElementById('root')!).render(
  <div style={{ background: '#1d1233', minHeight: '100vh', padding: 16, display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(110px, 1fr))', gap: 12 }}>
    {sample.map((g, i) => (
      <div key={i} style={{ background: '#2b1d4a', borderRadius: 12, padding: 6 }}>
        <GuestArt guest={g} className="w-full" />
      </div>
    ))}
  </div>
);
