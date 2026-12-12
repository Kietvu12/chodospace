const API = '/api';
const TOKEN_KEY = 'chodo_admin_token';

let authToken = localStorage.getItem(TOKEN_KEY) || '';

export function setApiToken(token) {
  authToken = token || '';
}

export function getApiToken() {
  return authToken || localStorage.getItem(TOKEN_KEY) || '';
}

export async function api(path, options = {}) {
  const headers = { ...(options.headers || {}) };
  if (!(options.body instanceof FormData)) {
    headers['Content-Type'] = headers['Content-Type'] || 'application/json';
  }
  const auth = getApiToken();
  if (auth) headers.Authorization = `Bearer ${auth}`;

  let res;
  try {
    res = await fetch(`${API}${path}`, { ...options, headers });
  } catch {
    const err = new Error('Không kết nối được API');
    err.status = 0;
    err.network = true;
    throw err;
  }

  const text = await res.text();
  let data = null;
  try {
    data = text ? JSON.parse(text) : null;
  } catch {
    data = { error: text };
  }

  if (!res.ok) {
    const raw = (data && data.error) || res.statusText || 'Request failed';
    const message =
      raw === 'Missing bearer token' || raw === 'Invalid or expired token'
        ? 'Phiên đăng nhập hết hạn, vui lòng đăng nhập lại'
        : raw;
    const err = new Error(message);
    err.status = res.status;
    err.data = data;
    throw err;
  }
  return data;
}
