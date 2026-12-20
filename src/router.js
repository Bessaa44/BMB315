// Küçük hash tabanlı yönlendirici (ek bağımlılık gerektirmez).
// Adresler: #/giris, #/kayit, #/bildiriler, #/bildiriler/yeni, #/bildiriler/3, #/bildiriler/3/duzenle
import { useEffect, useState } from 'react';

function currentPath() {
  const raw = window.location.hash.replace(/^#/, '');
  return raw === '' ? '/' : raw;
}

export function useHashPath() {
  const [path, setPath] = useState(currentPath);

  useEffect(() => {
    const onChange = () => setPath(currentPath());
    window.addEventListener('hashchange', onChange);
    return () => window.removeEventListener('hashchange', onChange);
  }, []);

  return path;
}

export function navigate(path, { replace = false } = {}) {
  if (replace) {
    // Geri tuşuna basınca yönlendirme döngüsüne girmemek için geçmişi değiştirmeden yönlendir
    window.location.replace(window.location.pathname + window.location.search + '#' + path);
  } else {
    window.location.hash = path;
  }
}

const ROUTES = [
  { name: 'giris', pattern: /^\/giris$/ },
  { name: 'kayit', pattern: /^\/kayit$/ },
  { name: 'liste', pattern: /^\/bildiriler$/ },
  { name: 'yeni', pattern: /^\/bildiriler\/yeni$/ },
  { name: 'duzenle', pattern: /^\/bildiriler\/(\d+)\/duzenle$/ },
  { name: 'detay', pattern: /^\/bildiriler\/(\d+)$/ },
];

export function matchRoute(path) {
  for (const route of ROUTES) {
    const match = path.match(route.pattern);
    if (match) return { name: route.name, id: match[1] ? Number(match[1]) : null };
  }
  return { name: 'bulunamadi', id: null };
}
