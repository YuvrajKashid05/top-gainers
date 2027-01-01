const API_BASE = (import.meta.env.VITE_API_URL || '').replace(/\/+$/, '');
const TOKEN_KEY = 'market-auth-token';
const DEFAULT_TIMEOUT_MS = 12_000;
const HEALTH_TIMEOUT_MS = 8_000;
const EXPORT_TIMEOUT_MS = 30_000;

function authHeaders() {
  const token = sessionStorage.getItem(TOKEN_KEY);
  return token ? { Authorization: `Bearer ${token}` } : {};
}

function handleUnauthorized(path, status, auth) {
  if (auth && status === 401 && path !== '/api/auth/login') {
    sessionStorage.removeItem(TOKEN_KEY);
    window.dispatchEvent(new Event('market-auth-required'));
  }
}

async function fetchWithTimeout(url, options, timeoutMs) {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, { ...options, signal: controller.signal });
  } catch (error) {
    if (error?.name === 'AbortError') {
      throw new Error('Connection timed out. Please verify the backend is running and try again.');
    }
    throw error;
  } finally {
    clearTimeout(timeoutId);
  }
}

async function request(path, options = {}) {
  const { auth = true, timeoutMs = DEFAULT_TIMEOUT_MS, headers = {}, ...fetchOptions } = options;
  const finalHeaders = {
    ...(fetchOptions.body !== undefined ? { 'Content-Type': 'application/json' } : {}),
    ...(auth ? authHeaders() : {}),
    ...headers,
  };
  const response = await fetchWithTimeout(
    `${API_BASE}${path}`,
    { ...fetchOptions, headers: finalHeaders },
    timeoutMs,
  );
  const data = await response.json().catch(() => ({}));
  handleUnauthorized(path, response.status, auth);
  if (!response.ok) throw new Error(data.message || `Request failed (${response.status})`);
  return data;
}

function queryString(params) {
  return new URLSearchParams(
    Object.entries(params).filter(
      ([, value]) => value !== '' && value !== undefined && value !== null,
    ),
  );
}

async function download(format, params = {}) {
  const exportParams = Object.fromEntries(
    Object.entries(params).filter(([key]) => key !== 'page' && key !== 'pageSize'),
  );
  const query = queryString(exportParams).toString();
  const path = `/api/market/history/export.${format}${query ? `?${query}` : ''}`;
  let response;
  try {
    response = await fetchWithTimeout(
      `${API_BASE}${path}`,
      { headers: authHeaders(), cache: 'no-store' },
      EXPORT_TIMEOUT_MS,
    );
  } catch (error) {
    if (error instanceof TypeError) {
      throw new Error(
        'Export failed to connect to the backend. Please verify the server is running and try again, or narrow the filters.',
      );
    }
    throw error;
  }
  handleUnauthorized(path, response.status, true);
  if (!response.ok) {
    const data = await response.json().catch(() => ({}));
    throw new Error(data.message || `Request failed (${response.status})`);
  }
  const blob = await response.blob();
  const url = window.URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  const categoryLabel =
    exportParams.category === 'losers'
      ? 'losers'
      : exportParams.category === 'gainers'
        ? 'gainers'
        : 'movers';
  link.download = `nse-top-${categoryLabel}-history.${format}`;
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => window.URL.revokeObjectURL(url), 10_000);
}

export const api = {
  authStatus: () =>
    request('/api/health', { auth: false, cache: 'no-store', timeoutMs: HEALTH_TIMEOUT_MS }),
  login: (username, password) =>
    request('/api/auth/login', {
      auth: false,
      method: 'POST',
      body: JSON.stringify({ username, password }),
    }),
  top: (category) =>
    request(
      category ? `/api/market/top?category=${encodeURIComponent(category)}` : '/api/market/top',
      { cache: 'no-store' },
    ),
  losers: () => request('/api/market/losers', { cache: 'no-store' }),
  settings: () => request('/api/settings', { cache: 'no-store' }),
  saveSettings: (settings) =>
    request('/api/settings', {
      method: 'PUT',
      body: JSON.stringify(settings),
    }),
  history: (params) => request(`/api/market/history?${queryString(params)}`, { cache: 'no-store' }),
  symbolHistory: (symbol) =>
    request(`/api/market/history/${encodeURIComponent(symbol)}`, { cache: 'no-store' }),
  downloadHistory: download,
};
