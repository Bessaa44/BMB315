// Bildiri deposu: örnek veriyi tarayıcıda (localStorage) saklar.
// Backend bağlandığında bu dosyadaki fonksiyonlar API çağrılarıyla değiştirilecek.
import { SEED_PAPERS } from './data/mockData.js';

const KEY = 'bmb315.bildiriler.v1';
let cache = null;

function read() {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) return JSON.parse(raw);
  } catch {
    /* depolama kapalı veya bozuk olabilir: örnek veriye dön */
  }
  return structuredClone(SEED_PAPERS);
}

function persist() {
  try {
    localStorage.setItem(KEY, JSON.stringify(cache));
  } catch {
    /* depolama kapalıysa veri yalnızca oturum boyunca bellekte kalır */
  }
}

export function getPapers() {
  if (!cache) cache = read();
  return cache;
}

export function getPaper(id) {
  return getPapers().find((p) => p.id === id) ?? null;
}

// Yeni bildiri ekler veya mevcut bildiriyi (data.id varsa) günceller.
export function savePaper(data) {
  const list = getPapers();

  if (data.id) {
    cache = list.map((p) => (p.id === data.id ? { ...p, ...data } : p));
    persist();
    return getPaper(data.id);
  }

  const id = list.reduce((max, p) => Math.max(max, p.id), 0) + 1;
  const created = {
    hakemler: [],
    degerlendirmeler: [],
    ...data,
    id,
    durum: 'Gönderildi',
    gonderimTarihi: new Date().toISOString(),
  };
  cache = [created, ...list];
  persist();
  return created;
}
