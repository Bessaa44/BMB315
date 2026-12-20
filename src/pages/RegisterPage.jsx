import { useState } from 'react';
import Field from '../components/Field.jsx';
import { register } from '../auth.js';
import { CONFERENCE } from '../config.js';
import { navigate } from '../router.js';
import usePageTitle from '../usePageTitle.js';
import '../styles/login.css';

// Sunucudaki kurallarla aynı (sunucu yine de ayrıca doğrular; ön yüze güvenilmez)
const HTML_TAG = /<\s*\/?\s*[a-zA-Z!?]/;

function dogrula(v) {
  const hatalar = {};
  const ad = v.ad.trim();
  if (ad.length < 2 || ad.length > 100) hatalar.ad = 'Ad soyad 2-100 karakter olmalı.';
  else if (HTML_TAG.test(ad)) hatalar.ad = 'Ad soyad HTML etiketi içeremez.';

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.eposta.trim())) hatalar.eposta = 'Geçerli bir e-posta adresi girin.';

  if (v.sifre.length < 8 || !/\p{L}/u.test(v.sifre) || !/\d/.test(v.sifre))
    hatalar.sifre = 'Şifre en az 8 karakter olmalı ve en az bir harf ile bir rakam içermeli.';
  else if (new TextEncoder().encode(v.sifre).length > 72) hatalar.sifre = 'Şifre çok uzun (en fazla 72 bayt).';

  if (v.sifre2 !== v.sifre) hatalar.sifre2 = 'Şifreler eşleşmiyor.';
  return hatalar;
}

export default function RegisterPage() {
  usePageTitle('Kayıt Ol');

  const [v, setV] = useState({ ad: '', eposta: '', sifre: '', sifre2: '', rol: 'yazar' });
  const [hatalar, setHatalar] = useState({});
  const [genelHata, setGenelHata] = useState('');
  const [gonderiliyor, setGonderiliyor] = useState(false);

  const set = (alan) => (e) => setV((onceki) => ({ ...onceki, [alan]: e.target.value }));

  async function handleSubmit(event) {
    event.preventDefault();
    setGenelHata('');

    const yerel = dogrula(v);
    setHatalar(yerel);
    if (Object.keys(yerel).length > 0) return;

    setGonderiliyor(true);
    try {
      await register({ ad: v.ad, eposta: v.eposta, sifre: v.sifre, rol: v.rol });
      navigate('/bildiriler');
    } catch (err) {
      // Sunucunun alan bazlı hataları ilgili alanın altında gösterilir
      if (err.hatalar) setHatalar(err.hatalar);
      setGenelHata(err.message);
      setGonderiliyor(false);
    }
  }

  return (
    <div className="login">
      <section className="login__intro" aria-labelledby="kayit-tanitim">
        <p className="eyebrow">
          {CONFERENCE.kisaAd} · {CONFERENCE.tarih}
        </p>
        <h1 id="kayit-tanitim">Hesap oluşturun</h1>
        <p>
          Yazar olarak bildirinizi gönderebilir, hakem olarak size atanan bildirileri değerlendirebilirsiniz.
          Yönetici hesapları yalnızca program komitesi tarafından tanımlanır.
        </p>
      </section>

      <section className="login__panel" aria-labelledby="kayit-baslik">
        <h2 id="kayit-baslik">Kayıt ol</h2>

        <form onSubmit={handleSubmit} noValidate>
          {genelHata && (
            <p className="form-alert" role="alert">
              {genelHata}
            </p>
          )}

          <Field id="kayit-ad" label="Ad soyad" required error={hatalar.ad}>
            {(p) => <input {...p} type="text" autoComplete="name" value={v.ad} onChange={set('ad')} />}
          </Field>

          <Field id="kayit-eposta" label="E-posta" required error={hatalar.eposta}>
            {(p) => <input {...p} type="email" autoComplete="username" value={v.eposta} onChange={set('eposta')} />}
          </Field>

          <Field
            id="kayit-sifre"
            label="Şifre"
            required
            hint="En az 8 karakter; en az bir harf ve bir rakam."
            error={hatalar.sifre}
          >
            {(p) => (
              <input {...p} type="password" autoComplete="new-password" value={v.sifre} onChange={set('sifre')} />
            )}
          </Field>

          <Field id="kayit-sifre2" label="Şifre (tekrar)" required error={hatalar.sifre2}>
            {(p) => (
              <input {...p} type="password" autoComplete="new-password" value={v.sifre2} onChange={set('sifre2')} />
            )}
          </Field>

          <Field id="kayit-rol" label="Hesap türü" required error={hatalar.rol}>
            {(p) => (
              <select {...p} value={v.rol} onChange={set('rol')}>
                <option value="yazar">Yazar (bildiri gönderir)</option>
                <option value="hakem">Hakem (bildiri değerlendirir)</option>
              </select>
            )}
          </Field>

          <button type="submit" className="btn btn--primary btn--block" disabled={gonderiliyor}>
            {gonderiliyor ? 'Kaydediliyor…' : 'Kayıt Ol'}
          </button>
        </form>

        <p className="login__switch">
          Zaten hesabınız var mı? <a href="#/giris">Giriş yapın</a>
        </p>
      </section>
    </div>
  );
}
