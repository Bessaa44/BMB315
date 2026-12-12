import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    // /api isteklerini ASP.NET Core API'ye yönlendir (CORS gerekmez)
    proxy: { '/api': 'http://localhost:5080' },
  },
});
