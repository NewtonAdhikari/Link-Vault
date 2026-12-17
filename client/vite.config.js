import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// The React dev server runs on :5173 and talks to the Express API on :5000.
// Two ways to point the client at the API:
//   1. Default — client/.env sets VITE_API_URL=http://localhost:5000/api, so
//      cross-origin requests exercise the server's CORS whitelist.
//   2. Same-origin preview — start the dev server with VITE_API_URL=/api
//      (e.g. `VITE_API_URL=/api npm run dev`); the proxy below forwards /api
//      to Express, so the app also works when the dev server is reached
//      through a forwarded or remote address.
export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    host: true, // listen on all addresses so the app can be previewed remotely
    proxy: {
      '/api': {
        target: 'http://localhost:5000',
        changeOrigin: true,
      },
    },
  },
});
