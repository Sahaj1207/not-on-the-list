// Local preview outside Reddit: `npm run dev:local`. Serves the game with fake
// server data so the UI can be iterated on without uploading to Reddit.
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwind from '@tailwindcss/vite';

export default defineConfig({
  plugins: [react(), tailwind()],
  server: { port: 5173, strictPort: true },
});
