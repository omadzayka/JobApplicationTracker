import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    port: 5173,
    // During development the React app runs on :5173 and the API on :4000.
    // This proxy forwards every /api request to the API, so the browser thinks
    // both are the same site — cookies just work and no CORS setup is needed.
    proxy: {
      '/api': 'http://localhost:4000',
    },
  },
  test: {
    environment: 'node',
  },
});
