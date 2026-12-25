import { useEffect, useRef } from 'react';
import Notifications from './Notifications.jsx';
import { CONFERENCE } from '../config.js';
import { logout } from '../auth.js';
import { navigate } from '../router.js';
import { ROLE_LABELS } from '../constants.js';

export default function Layout({ user, path, children }) {
  const mainRef = useRef(null);

  // Ekran değişince odağı ana alana taşı (ekran okuyucu ve klavye kullanıcıları için)
  useEffect(() => {
    mainRef.current?.focus({ preventScroll: true });
    window.scrollTo(0, 0);
  }, [path]);

  function handleLogout() {
    logout();
    navigate('/giris');
  }

  const inList = path.startsWith('/bildiriler') && path !== '/bildiriler/yeni';

  return (
    <>
      <a className="skip-link" href="#icerik" onClick={(e) => { e.preventDefault(); mainRef.current?.focus(); }}>
        İçeriğe geç
      </a>

      <header className="app-header">
        <div className="app-header__inner">
          <a className="brand" href={user ? '#/bildiriler' : '#/giris'}>
            <span className="brand__mark" aria-hidden="true">UYZS</span>
            <span>Bildiri Sistemi</span>
          </a>

          {user && (
            <>
              <nav className="main-nav" aria-label="Ana gezinme">
                <ul>
                  <li>
                    <a href="#/bildiriler" aria-current={inList ? 'page' : undefined}>Bildiriler</a>
                  </li>
                  {user.rol === 'yazar' && (
                    <li>
                      <a href="#/bildiriler/yeni" aria-current={path === '/bildiriler/yeni' ? 'page' : undefined}>
                        Yeni Bildiri
                      </a>
                    </li>
                  )}
                </ul>
              </nav>

              <div className="user-box">
                <span>
                  <span className="user-box__name">{user.ad}</span>{' '}
                  <span className="user-box__role">{ROLE_LABELS[user.rol] ?? user.rol}</span>
                </span>
                <button type="button" className="btn btn--sm btn--on-dark" onClick={handleLogout}>
                  Çıkış
                </button>
              </div>
            </>
          )}
        </div>
      </header>

      {user && <Notifications />}

      <main id="icerik" className="app-main" ref={mainRef} tabIndex={-1}>
        {children}
      </main>

      <footer className="app-footer">
        <div className="app-footer__inner">
          <p>
            © 2026 {CONFERENCE.ad} ({CONFERENCE.kisaAd}) · BMB315 Web Programlama dönem ödevi
          </p>
        </div>
      </footer>
    </>
  );
}
