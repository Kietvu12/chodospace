const API = '/api';
const TOKEN_KEY = 'chodo_customer_token';

let token = localStorage.getItem(TOKEN_KEY) || '';

export function setToken(t) {
  token = t || '';
}

export function getToken() {
  return token || localStorage.getItem(TOKEN_KEY) || '';
}

export async function api(path, options = {}) {
  const headers = { ...(options.headers || {}) };
  if (!(options.body instanceof FormData)) {
    headers['Content-Type'] = headers['Content-Type'] || 'application/json';
  }
  const auth = getToken();
  if (auth) headers.Authorization = `Bearer ${auth}`;

  let res;
  try {
    res = await fetch(`${API}${path}`, { ...options, headers });
  } catch {
    const err = new Error('Không kết nối được máy chủ');
    err.status = 0;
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
    const raw = (data && data.error) || res.statusText || 'Lỗi';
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
