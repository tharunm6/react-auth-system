import axios from 'axios';

const api = axios.create({
  baseURL: '/api',
  withCredentials: true, // send the HttpOnly refresh-token cookie automatically
});

// ── Request interceptor: attach access token from memory ──────────────────────
api.interceptors.request.use((config) => {
  const token = sessionStorage.getItem('accessToken');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// ── Response interceptor: silent token refresh on 401 ─────────────────────────
// Only retries requests that fail AFTER we already have a session (i.e. an
// access token exists).  Unauthenticated page loads (login, register, the
// initial AuthContext restore) are left alone so they never trigger a redirect
// loop — React Router + ProtectedRoute handle those navigations instead.

let isRefreshing = false;
let failedQueue = [];

const processQueue = (error, token = null) => {
  failedQueue.forEach((p) => (error ? p.reject(error) : p.resolve(token)));
  failedQueue = [];
};

api.interceptors.response.use(
  (res) => res,
  async (error) => {
    const original = error.config;

    const shouldRetry =
      error.response?.status === 401 &&
      !original._retry &&
      original.url !== '/auth/refresh' &&
      original.url !== '/auth/login' &&
      // Only attempt a silent refresh when we had an access token to begin with.
      // Without this guard, unauthenticated calls (e.g. the initial /user/me
      // session-restore) would trigger a refresh attempt → failure → hard
      // redirect → page reload → /user/me again → infinite loop.
      !!sessionStorage.getItem('accessToken');

    if (!shouldRetry) return Promise.reject(error);

    if (isRefreshing) {
      return new Promise((resolve, reject) =>
        failedQueue.push({ resolve, reject })
      ).then((token) => {
        original.headers.Authorization = `Bearer ${token}`;
        return api(original);
      });
    }

    original._retry = true;
    isRefreshing = true;

    try {
      const { data } = await api.post('/auth/refresh');
      sessionStorage.setItem('accessToken', data.accessToken);
      processQueue(null, data.accessToken);
      original.headers.Authorization = `Bearer ${data.accessToken}`;
      return api(original);
    } catch (err) {
      processQueue(err, null);
      sessionStorage.removeItem('accessToken');
      // Let ProtectedRoute redirect via React Router — no hard reload.
      return Promise.reject(err);
    } finally {
      isRefreshing = false;
    }
  }
);

export default api;
