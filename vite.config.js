import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// XSS'e karşı ikinci savunma hattı: yalnızca kendi kaynağımızdan betik/stil yüklenebilir.
// Geliştirme sunucusu (HMR) inline betik kullandığından CSP yalnızca üretim derlemesine eklenir.
const csp = [
  "default-src 'self'",
  "script-src 'self'",
  "style-src 'self'",
  "img-src 'self' data:",
  "connect-src 'self'",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
].join('; ');

const cspPlugin = {
  name: 'csp-meta',
  apply: 'build',
  transformIndexHtml: (html) =>
    html.replace('<head>', `<head>\n    <meta http-equiv="Content-Security-Policy" content="${csp}" />`),
};

export default defineConfig({
  plugins: [react(), cspPlugin],
  server: {
    port: 5173,
    // /api istekleri ASP.NET Core API'ye, /socket.io bildirim servisine gider (CORS gerekmez)
    proxy: {
      '/api': 'http://localhost:5080',
      '/socket.io': { target: 'http://127.0.0.1:3001', ws: true },
    },
  },
});
