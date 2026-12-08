import axios from 'axios';

const baseURL = import.meta.env.VITE_API_BASE_URL || '/api/v1';

/**
 * Centralised API client. Authentication lives in HttpOnly cookies, so nothing sensitive is stored in JS.
 * Axios copies the XSRF-TOKEN cookie into the X-XSRF-TOKEN header for unsafe methods automatically.
 */
export const api = axios.create({
  baseURL,
  withCredentials: true,
  xsrfCookieName: 'XSRF-TOKEN',
  xsrfHeaderName: 'X-XSRF-TOKEN',
  timeout: 20_000,
});

let refreshInFlight = null;

export function normalizeError(error) {
  const data = error?.response?.data;
  let message = data?.message;
  if (!message) {
    message = error?.code === 'ERR_NETWORK'
      ? 'Cannot reach the server. Check your connection and try again.'
      : 'Something went wrong. Please try again.';
  }
  const normalized = new Error(message);
  normalized.status = error?.response?.status;
  normalized.errors = data?.errors || {};
  return normalized;
}

api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const original = error.config;
    const url = original?.url || '';
    const isAuthEndpoint = url.includes('/auth/');
    if (error.response?.status === 401 && original && !original._retried && !isAuthEndpoint) {
      original._retried = true;
      try {
        // Share one refresh request between concurrent failures to avoid refresh loops and races.
        refreshInFlight ??= api.post('/auth/refresh').finally(() => { refreshInFlight = null; });
        await refreshInFlight;
        return api(original);
      } catch (refreshError) {
        window.dispatchEvent(new Event('auth:expired'));
        throw normalizeError(refreshError);
      }
    }
    throw normalizeError(error);
  },
);

/** Downloads a CSV from an authenticated endpoint. */
export async function downloadCsv(path, params, filename) {
  const response = await api.get(path, { params, responseType: 'blob' });
  const url = URL.createObjectURL(response.data);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}
