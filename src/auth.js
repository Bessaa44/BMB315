// Sahte (mock) oturum yönetimi.
// Gerçek kimlik doğrulama (JWT + ASP.NET Core Identity) backend aşamasında eklenecek.
import { DEMO_USERS } from './data/mockData.js';

const KEY = 'bmb315.oturum.v1';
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

export function login(eposta, sifre) {
  const found = DEMO_USERS.find((u) => u.eposta === eposta.trim().toLowerCase() && u.sifre === sifre);
  if (!found) return null;

  const { sifre: _gizli, ...safe } = found;
  current = safe;
  try {
    sessionStorage.setItem(KEY, JSON.stringify(safe));
  } catch {
    /* depolama kapalı olabilir */
  }
  return safe;
}

export function logout() {
  current = null;
  try {
    sessionStorage.removeItem(KEY);
  } catch {
    /* depolama kapalı olabilir */
  }
}
