// Backend (ASP.NET Core) ile konuşan ince fetch sarmalayıcısı.
// Geliştirmede /api istekleri Vite proxy'si ile http://localhost:5080 adresine yönlenir (vite.config.js).

const TOKEN_KEY = 'bmb315.token.v1';

export class ApiError extends Error {
  constructor(status, message, hatalar = null) {
    super(message);
    this.status = status;
    this.hatalar = hatalar; // alan bazlı doğrulama hataları: { baslik: '...', ... }
  }
}

export function getToken() {
  try {
    return sessionStorage.getItem(TOKEN_KEY);
  } catch {
    return null;
  }
}

export function setToken(token) {
  try {
    if (token) sessionStorage.setItem(TOKEN_KEY, token);
    else sessionStorage.removeItem(TOKEN_KEY);
  } catch {
    /* depolama kapalı olabilir */
  }
}

let onUnauthorized = () => {};
export function setUnauthorizedHandler(fn) {
  onUnauthorized = fn;
}

export async function request(method, path, body) {
  const headers = {};
  const token = getToken();
  if (token) headers.Authorization = `Bearer ${token}`;
  if (body !== undefined) headers['Content-Type'] = 'application/json';

  let res;
  try {
    res = await fetch(`/api${path}`, {
      method,
      headers,
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  } catch {
    throw new ApiError(0, 'Sunucuya ulaşılamadı. API çalışıyor mu?');
  }

  if (res.status === 204) return null;

  let data = null;
  try {
    data = await res.json();
  } catch {
    /* gövde yok veya JSON değil */
  }

  if (!res.ok) {
    // Süresi dolmuş / geçersiz oturum: giriş ekranına dön (giriş denemesinin kendisi hariç)
    if (res.status === 401 && !path.startsWith('/auth/login') && !path.startsWith('/auth/register')) onUnauthorized();
    throw new ApiError(res.status, data?.mesaj ?? 'Beklenmeyen bir hata oluştu.', data?.hatalar ?? null);
  }
  return data;
}

export const api = {
  get: (path) => request('GET', path),
  post: (path, body) => request('POST', path, body ?? {}),
  put: (path, body) => request('PUT', path, body),
  patch: (path, body) => request('PATCH', path, body),
  delete: (path) => request('DELETE', path),
};
