// Oturum yönetimi: JWT, backend'in /api/auth/login ucundan alınır ve sessionStorage'da tutulur.
import { api, setToken, setUnauthorizedHandler } from './api.js';
import { navigate } from './router.js';

const KEY = 'bmb315.oturum.v2';
let current = null;

try {
  const raw = sessionStorage.getItem(KEY);
  current = raw ? JSON.parse(raw) : null;
} catch {
  current = null;
}

export function getUser() {
  return current;
}

export async function login(eposta, sifre) {
  const sonuc = await api.post('/auth/login', { eposta: eposta.trim(), sifre });
  return startSession(sonuc);
}

// Yeni hesap açar ve doğrudan oturum başlatır (yönetici rolü dışarıdan açılamaz)
export async function register({ ad, eposta, sifre, rol }) {
  const sonuc = await api.post('/auth/register', { ad: ad.trim(), eposta: eposta.trim(), sifre, rol });
  return startSession(sonuc);
}

function startSession(sonuc) {
  setToken(sonuc.token);
  current = sonuc.kullanici;
  try {
    sessionStorage.setItem(KEY, JSON.stringify(current));
  } catch {
    /* depolama kapalı olabilir */
  }
  return current;
}

export function logout() {
  current = null;
  setToken(null);
  try {
    sessionStorage.removeItem(KEY);
  } catch {
    /* depolama kapalı olabilir */
  }
}

// Token süresi dolduysa veya sunucu 401 döndürdüyse oturumu kapat
setUnauthorizedHandler(() => {
  if (!current) return;
  logout();
  navigate('/giris', { replace: true });
  window.location.reload();
});
