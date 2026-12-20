import { useEffect } from 'react';
import Layout from './components/Layout.jsx';
import LoginPage from './pages/LoginPage.jsx';
import PaperDetailPage from './pages/PaperDetailPage.jsx';
import PaperFormPage from './pages/PaperFormPage.jsx';
import PaperListPage from './pages/PaperListPage.jsx';
import RegisterPage from './pages/RegisterPage.jsx';
import { getUser } from './auth.js';
import { matchRoute, navigate, useHashPath } from './router.js';

// Oturum ve role göre yönlendirme kuralları
function getRedirect(path, route, user) {
  if (path === '/') return user ? '/bildiriler' : '/giris';
  if (!user && route.name !== 'giris' && route.name !== 'kayit') return '/giris';
  if (user && (route.name === 'giris' || route.name === 'kayit')) return '/bildiriler';
  if (user && user.rol !== 'yazar' && route.name === 'yeni') return '/bildiriler';
  if (user && user.rol === 'hakem' && route.name === 'duzenle') return '/bildiriler';
  return null;
}

function renderPage(route) {
  switch (route.name) {
    case 'giris':
      return <LoginPage />;
    case 'kayit':
      return <RegisterPage />;
    case 'liste':
      return <PaperListPage />;
    case 'detay':
      return <PaperDetailPage id={route.id} />;
    case 'yeni':
      return <PaperFormPage key="yeni" id={null} />;
    case 'duzenle':
      return <PaperFormPage key={`duzenle-${route.id}`} id={route.id} />;
    default:
      return (
        <section>
          <h1>Sayfa bulunamadı</h1>
          <p>
            Aradığınız sayfa mevcut değil. <a href="#/bildiriler">Bildiri listesine dön</a>.
          </p>
        </section>
      );
  }
}

export default function App() {
  const path = useHashPath();
  const user = getUser();
  const route = matchRoute(path);
  const redirect = getRedirect(path, route, user);

  useEffect(() => {
    if (redirect) navigate(redirect, { replace: true });
  }, [redirect]);

  if (redirect) return null;

  return (
    <Layout user={user} path={path}>
      {renderPage(route)}
    </Layout>
  );
}
