import axios from 'axios';

// Base URL comes from client/.env (VITE_API_URL) with a localhost fallback,
// so the app works right after cloning without editing any source file.
const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'http://localhost:5000/api',
  timeout: 10000,
});

// Normalize errors: every rejected promise carries a readable `message`
// plus the server's per-field `errors` object when validation fails.
api.interceptors.response.use(
  (response) => response,
  (error) => {
    error.message = error.response?.data?.message || error.message || 'Request failed';
    error.errors = error.response?.data?.errors || null;
    return Promise.reject(error);
  }
);

export default api;
