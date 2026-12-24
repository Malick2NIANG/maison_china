import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// Relais /api -> backend Docker (port 8180) : l'app et l'API passent par le
// meme port en dev, donc pas de CORS a gerer et les URL de photos relatives
// (/api/v1/photos/...) fonctionnent telles quelles.
const relaisApi = {
  '/api': {
    target: process.env.API_UPSTREAM || 'http://localhost:8180',
    changeOrigin: true,
  },
}

export default defineConfig({
  plugins: [react()],
  // allowedHosts : Vite 6 refuse les en-tetes Host inconnus ; on accepte les
  // devtunnels Microsoft (Livreur sur le terrain, depuis un telephone).
  server: { port: 5184, strictPort: true, proxy: relaisApi, allowedHosts: ['.devtunnels.ms'] },
  preview: { port: 5184, strictPort: true, proxy: relaisApi, allowedHosts: ['.devtunnels.ms'] },
  test: {
    environment: 'jsdom',
    setupFiles: ['./src/test-setup.js'],
    include: ['src/**/*.test.{js,jsx}'],
  },
})
