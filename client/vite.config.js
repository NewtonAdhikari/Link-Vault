import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// The React dev server runs on :5173 and talks to the Express API on :5000
// through the absolute VITE_API_URL from client/.env, so the CORS
// configuration on the server is exercised during development.
export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    host: true, // listen on all addresses so the app can be previewed remotely
  },
});
