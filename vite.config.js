import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  base: './',  // Required for Electron to load assets from disk (relative paths)
  build: {
    outDir: 'dist',
    emptyOutDir: true,
  },
  server: {
    port: 5173,
    strictPort: true,  // Don't auto-switch ports (Electron waits on exactly 5173)
    proxy: {
      // Proxy Piston API calls to avoid CORS issues in dev
      '/piston-api': {
        target: 'https://emkc.org',
        changeOrigin: true,
        secure: true,
        rewrite: (path) => path.replace(/^\/piston-api/, '/api/v2/piston'),
      },
    },
  },
})
