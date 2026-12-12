import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  base: '/admin-chodo/',
  server: {
    port: 5173,
    proxy: {
      '/api': 'http://127.0.0.1:3040',
    },
  },
  build: {
    outDir: 'dist',
    emptyOutDir: true,
  },
})
