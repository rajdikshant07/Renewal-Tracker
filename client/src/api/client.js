const TOKEN_KEY = 'renewal_tracker_token';
const RAW_BASE_URL = (import.meta.env.VITE_API_URL || '').trim().replace(/\/+$/, '');

let unauthorizedHandler = null;

export class ApiError extends Error {
  constructor(status, message, fields = {}) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.fields = fields;
  }
}

export function getToken() {
  try {
    return localStorage.getItem(TOKEN_KEY);
  } catch {
    return null;
  }
}

export function setToken(token) {
  try {
    localStorage.setItem(TOKEN_KEY, token);
  } catch {
    // Ignore storage quota errors cleanly
  }
}

export function clearToken() {
  try {
    localStorage.removeItem(TOKEN_KEY);
  } catch {
    // Ignore storage errors cleanly
  }
}

export function setUnauthorizedHandler(handler) {
  unauthorizedHandler = handler;
}

function buildUrl(path, query) {
  if (!RAW_BASE_URL) {
    throw new ApiError(0, 'VITE_API_URL is not configured. Check client/.env.example.');
  }

  const normalizedPath = path.startsWith('/') ? path : `/${path}`;
  const url = `${RAW_BASE_URL}${normalizedPath}`;

  if (!query) return url;

  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(query)) {
    if (value !== undefined && value !== null && value !== '') {
      params.set(key, String(value));
    }
  }

  const qs = params.toString();
  return qs ? `${url}?${qs}` : url;
}

export async function apiRequest(path, { method = 'GET', body, query, auth = true } = {}) {
  const url = buildUrl(path, query);
  const headers = {};
  const token = auth ? getToken() : null;

  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  if (body !== undefined) {
    headers['Content-Type'] = 'application/json';
  }

  let response;
  try {
    response = await fetch(url, {
      method,
      headers,
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
  } catch {
    throw new ApiError(0, 'Could not reach the server. Please check your connection and try again.');
  }

  if (response.status === 204) {
    return null;
  }

  let payload = null;
  const contentType = response.headers.get('content-type') || '';
  if (contentType.includes('application/json')) {
    try {
      payload = await response.json();
    } catch {
      payload = null;
    }
  }

  if (!response.ok) {
    const message = payload?.error?.message || `Request failed (${response.status})`;
    const fields = payload?.error?.fields || {};

    if (response.status === 401 && auth) {
      clearToken();
      if (typeof unauthorizedHandler === 'function') {
        unauthorizedHandler();
      }
    }

    throw new ApiError(response.status, message, fields);
  }

  return payload;
}

export const authApi = {
  register(data) {
    return apiRequest('/auth/register', { method: 'POST', body: data, auth: false });
  },
  login(data) {
    return apiRequest('/auth/login', { method: 'POST', body: data, auth: false });
  },
  me() {
    return apiRequest('/auth/me');
  },
};

export const renewalsApi = {
  list(query) {
    return apiRequest('/renewals', { query });
  },
  summary() {
    return apiRequest('/renewals/summary');
  },
  get(id) {
    return apiRequest(`/renewals/${id}`);
  },
  create(data) {
    return apiRequest('/renewals', { method: 'POST', body: data });
  },
  update(id, data) {
    return apiRequest(`/renewals/${id}`, { method: 'PUT', body: data });
  },
  remove(id) {
    return apiRequest(`/renewals/${id}`, { method: 'DELETE' });
  },
  renew(id) {
    return apiRequest(`/renewals/${id}/renew`, { method: 'PATCH' });
  },
};
