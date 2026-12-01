export function formatDate(iso) {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleDateString('tr-TR', { day: 'numeric', month: 'long', year: 'numeric' });
}

export function averageScore(reviews) {
  if (!reviews.length) return null;
  const total = reviews.reduce((sum, r) => sum + r.puan, 0);
  return Math.round((total / reviews.length) * 10) / 10;
}
