import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import basicSsl from '@vitejs/plugin-basic-ssl';

// PHONE=1 (npm run dev:phone) serves the app over HTTPS on your Wi-Fi so a phone can open it.
// Phones only allow the motion sensor (step counter) and camera on HTTPS pages.
const phone = process.env.PHONE === '1';

// During development, API calls to /api and /uploads are forwarded to the Express server
export default defineConfig({
  plugins: [react(), ...(phone ? [basicSsl()] : [])],
  build: {
    rollupOptions: {
      output: { manualChunks: { react: ['react', 'react-dom', 'react-router-dom'], charts: ['recharts'] } },
    },
  },
  server: {
    port: 5173,
    host: phone ? true : undefined,
    proxy: {
      '/api': 'http://localhost:5000',
      '/uploads': 'http://localhost:5000',
    },
  },
});
