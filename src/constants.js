// Ön yüzde kullanılan sabit listeler (sunucudaki değerlerle aynı olmalıdır)
export const TRACKS = [
  'Yapay Zekâ',
  'Yazılım Mühendisliği',
  'Siber Güvenlik',
  'Veri Bilimi',
  'Ağlar ve Dağıtık Sistemler',
  'İnsan-Bilgisayar Etkileşimi',
];

export const STATUSES = ['Gönderildi', 'İncelemede', 'Revizyon İstendi', 'Kabul Edildi', 'Reddedildi'];

export const RECOMMENDATIONS = ['Kabul', 'Revizyon', 'Red'];

export const ROLE_LABELS = { yazar: 'Yazar', hakem: 'Hakem', yonetici: 'Yönetici' };

// Giriş ekranındaki "Bilgileri doldur" düğmeleri için demo hesaplar (sunucu seed verisiyle aynı)
export const DEMO_USERS = [
  { id: 1, rol: 'yazar', eposta: 'yazar@ornek.com', sifre: 'Yazar123!' },
  { id: 2, rol: 'hakem', eposta: 'hakem@ornek.com', sifre: 'Hakem123!' },
  { id: 3, rol: 'yonetici', eposta: 'yonetici@ornek.com', sifre: 'Yonetici123!' },
];
