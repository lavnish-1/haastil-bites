import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

export default defineConfig({
  plugins: [react()],
  server: {
    // The browser only talks to Vite, which passes /api calls on to Express.
    // Both look like one website to the browser, so we do not need CORS.
    proxy: { '/api': 'http://localhost:5000' },
  },
});
