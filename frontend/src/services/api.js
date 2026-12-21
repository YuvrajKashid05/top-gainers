const API_BASE = (import.meta.env.VITE_API_URL || '').replace(/\/+$/, '');
const TOKEN_KEY = 'market-auth-token';

function authHeaders() {
  const token = window.sessionStorage.getItem(TOKEN_KEY);
  return token ? { Authorization: `Bearer ${token}` } : {};
}

function handleUnauthorized(path, status) {
  if (status === 401 && path !== '/api/auth/login') {
    window.sessionStorage.removeItem(TOKEN_KEY);
    window.dispatchEvent(new window.Event('market-auth-required'));
  }
}

async function request(path, options = {}) {
  const response = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...authHeaders(),
      ...(options.headers || {}),
    },
  });
  const data = await response.json().catch(() => ({}));
  handleUnauthorized(path, response.status);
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

async function download(format, params) {
  const path = `/api/market/history/export.${format}?${queryString(params)}`;
  const response = await fetch(`${API_BASE}${path}`, { headers: authHeaders() });
  handleUnauthorized(path, response.status);
  if (!response.ok) {
    const data = await response.json().catch(() => ({}));
    throw new Error(data.message || `Request failed (${response.status})`);
  }
  const blob = await response.blob();
  const url = window.URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = format === 'csv' ? 'nse-top-gainers-history.csv' : 'nse-top-gainers-history.json';
  link.click();
  setTimeout(() => window.URL.revokeObjectURL(url), 1000);
}

export const api = {
  authStatus: () => request('/api/health'),
  login: (username, password) =>
    request('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ username, password }),
    }),
  top: () => request('/api/market/top'),
  latest: () => request('/api/market/latest'),
  refresh: () => request('/api/market/refresh', { method: 'POST' }),
  status: () => request('/api/market/status'),
  settings: () => request('/api/settings'),
  saveSettings: (settings) =>
    request('/api/settings', {
      method: 'PUT',
      body: JSON.stringify(settings),
    }),
  history: (params) => request(`/api/market/history?${queryString(params)}`),
  symbolHistory: (symbol) => request(`/api/market/history/${encodeURIComponent(symbol)}`),
  downloadHistory: download,
};
