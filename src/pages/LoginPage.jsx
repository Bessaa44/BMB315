import { useState } from 'react';
import Field from '../components/Field.jsx';
import { login } from '../auth.js';
import { CONFERENCE } from '../config.js';
import { DEMO_USERS, ROLE_LABELS } from '../constants.js';
import { navigate } from '../router.js';
import usePageTitle from '../usePageTitle.js';
import '../styles/login.css';

export default function LoginPage() {
  usePageTitle('Giriş');

  const [eposta, setEposta] = useState('');
  const [sifre, setSifre] = useState('');
  const [sifreGorunur, setSifreGorunur] = useState(false);
  const [hata, setHata] = useState('');
  const [gonderiliyor, setGonderiliyor] = useState(false);

  async function handleSubmit(event) {
    event.preventDefault();

    if (!eposta.trim() || !sifre) {
      setHata('E-posta ve şifre alanlarını doldurun.');
      return;
    }

    setGonderiliyor(true);
    try {
      await login(eposta, sifre);
      navigate('/bildiriler');
    } catch (err) {
      setHata(err.message);
      setGonderiliyor(false);
    }
  }

  function fillDemo(user) {
    setEposta(user.eposta);
    setSifre(user.sifre);
    setHata('');
  }

  return (
    <div className="login">
      <section className="login__intro" aria-labelledby="tanitim-baslik">
        <p className="eyebrow">
          {CONFERENCE.kisaAd} · {CONFERENCE.tarih}
        </p>
        <h1 id="tanitim-baslik">{CONFERENCE.ad}</h1>
        <p>
          Bildirilerinizi gönderin, hakem değerlendirmelerini ve karar durumunu tek ekrandan takip edin.
        </p>
        <ul className="login__facts">
          <li>
            <strong>Son gönderim</strong>
            {CONFERENCE.sonGonderim}
          </li>
          <li>
            <strong>Yer</strong>
            {CONFERENCE.yer}
          </li>
        </ul>
      </section>

      <section className="login__panel" aria-labelledby="giris-baslik">
        <h2 id="giris-baslik">Hesabınıza giriş yapın</h2>

        <form onSubmit={handleSubmit} noValidate>
          {hata && (
            <p className="form-alert" role="alert">
              {hata}
            </p>
          )}

          <Field id="giris-eposta" label="E-posta" required>
            {(p) => (
              <input
                {...p}
                type="email"
                autoComplete="username"
                value={eposta}
                onChange={(e) => setEposta(e.target.value)}
              />
            )}
          </Field>

          <Field id="giris-sifre" label="Şifre" required>
            {(p) => (
              <div className="password-row">
                <input
                  {...p}
                  type={sifreGorunur ? 'text' : 'password'}
                  autoComplete="current-password"
                  value={sifre}
                  onChange={(e) => setSifre(e.target.value)}
                />
                <button
                  type="button"
                  className="btn btn--secondary"
                  aria-pressed={sifreGorunur}
                  onClick={() => setSifreGorunur((v) => !v)}
                >
                  {sifreGorunur ? 'Gizle' : 'Göster'}
                </button>
              </div>
            )}
          </Field>

          <button type="submit" className="btn btn--primary btn--block" disabled={gonderiliyor}>
            {gonderiliyor ? 'Giriş yapılıyor…' : 'Giriş Yap'}
          </button>
        </form>

        <p className="login__switch">
          Hesabınız yok mu? <a href="#/kayit">Kayıt olun</a>
        </p>

        <aside className="demo-box" aria-labelledby="demo-baslik">
          <h3 id="demo-baslik">Örnek kullanıcılar (demo)</h3>
          <ul>
            {DEMO_USERS.map((u) => (
              <li key={u.id}>
                <span>
                  <strong>{ROLE_LABELS[u.rol]}:</strong> <code>{u.eposta}</code>
                </span>
                <button type="button" className="btn btn--ghost btn--sm" onClick={() => fillDemo(u)}>
                  Bilgileri doldur
                </button>
              </li>
            ))}
          </ul>
        </aside>
      </section>
    </div>
  );
}
