import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { VitePWA } from 'vite-plugin-pwa'

export default defineConfig({
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['favicon.svg', 'icons/*.png'],
      injectRegister: false,
      manifest: {
        id: '/app/',
        name: 'chōdo',
        short_name: 'chōdo',
        description: 'Tích điểm, QR và ưu đãi tại chōdo',
        theme_color: '#0e2f50',
        background_color: '#0e2f50',
        display: 'standalone',
        orientation: 'portrait',
        start_url: '/app/',
        scope: '/app/',
        lang: 'vi',
        categories: ['food', 'lifestyle'],
        icons: [
          { src: 'icons/icon-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
          { src: 'icons/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
          { src: 'icons/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: {
        navigateFallback: '/app/index.html',
        runtimeCaching: [
          {
            urlPattern: ({ url }) => url.pathname.startsWith('/api/'),
            handler: 'NetworkFirst',
            options: {
              cacheName: 'chodo-api',
              networkTimeoutSeconds: 8,
            },
          },
        ],
      },
    }),
  ],
  base: '/app/',
  server: {
    port: 5174,
    proxy: { '/api': 'http://127.0.0.1:3040' },
  },
  build: {
    outDir: 'dist',
    emptyOutDir: true,
  },
})
