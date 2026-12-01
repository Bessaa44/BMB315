import '../styles/components.css';

const STATUS_VARIANTS = {
  'Gönderildi': 'info',
  'İncelemede': 'warn',
  'Revizyon İstendi': 'rev',
  'Kabul Edildi': 'ok',
  'Reddedildi': 'danger',
};

const RECOMMENDATION_VARIANTS = {
  Kabul: 'ok',
  Revizyon: 'rev',
  Red: 'danger',
};

// Bildirinin genel durumunu gösterir
export default function StatusBadge({ durum }) {
  return <span className={`badge badge--${STATUS_VARIANTS[durum] ?? 'info'}`}>{durum}</span>;
}

// Hakemin önerisini (Kabul / Revizyon / Red) gösterir
export function RecommendationBadge({ oneri }) {
  return <span className={`badge badge--${RECOMMENDATION_VARIANTS[oneri] ?? 'info'}`}>{oneri}</span>;
}
