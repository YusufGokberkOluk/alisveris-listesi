import react from '@vitejs/plugin-react'
import { defineConfig, type Plugin } from 'vite'
import { VitePWA } from 'vite-plugin-pwa'

// iPhone ekranları: genişlik x yükseklik (nokta) @ piksel oranı.
const IPHONE_SCREENS = [
  [375, 667, 2],
  [414, 896, 2],
  [375, 812, 3],
  [390, 844, 3],
  [393, 852, 3],
  [402, 874, 3],
  [414, 736, 3],
  [414, 896, 3],
  [420, 912, 3],
  [428, 926, 3],
  [430, 932, 3],
  [440, 956, 3],
]

// iOS açılış ekranını manifest'ten üretmez; her ekran boyutu için ayrı görsel ister.
function iosSplashScreens(): Plugin {
  return {
    name: 'ios-splash-screens',
    transformIndexHtml: () =>
      IPHONE_SCREENS.map(([w, h, ratio]) => ({
        tag: 'link',
        attrs: {
          rel: 'apple-touch-startup-image',
          href: `/splash/${w * ratio}x${h * ratio}.png`,
          media: `(device-width: ${w}px) and (device-height: ${h}px) and (-webkit-device-pixel-ratio: ${ratio}) and (orientation: portrait)`,
        },
        injectTo: 'head' as const,
      })),
  }
}

export default defineConfig({
  plugins: [
    react(),
    iosSplashScreens(),
    // Derlenen tüm dosyaları cihaza önbelleğe alan service worker'ı üretir;
    // uygulamanın internetsiz açılmasını sağlayan parça budur.
    VitePWA({
      registerType: 'autoUpdate',
      workbox: { globPatterns: ['**/*.{js,css,html,png}'], globIgnores: ['splash/**'] },
      manifest: {
        id: '/',
        name: 'Alışveriş listesi',
        short_name: 'Alışveriş',
        description: 'İnternetsiz de çalışan alışveriş listesi',
        lang: 'tr',
        start_url: '/',
        display: 'standalone',
        theme_color: '#0F5B46',
        background_color: '#EEF4F1',
        icons: [
          { src: 'icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
    }),
  ],
})
