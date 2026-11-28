import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { VitePWA } from 'vite-plugin-pwa';

export default defineConfig(({ command }) => {
  const base = process.env.VITE_BASE_PATH ?? (command === 'build' ? '/ccar-study-hub/' : '/');

  return {
    base,
    plugins: [
      react(),
      tailwindcss(),
      VitePWA({
        registerType: 'autoUpdate',
        includeAssets: ['icons/icon.svg', 'icons/maskable-icon.svg'],
        manifest: {
          name: 'CCAR Study Hub — Claude Certified Architect',
          short_name: 'CCAR Hub',
          description: 'Anthropic CCAR-F / CCAR-P 問題駆動型学習 PWA',
          theme_color: '#F4EFE6',
          background_color: '#F4EFE6',
          display: 'standalone',
          orientation: 'portrait',
          start_url: '.',
          scope: '.',
          icons: [
            {
              src: 'icons/icon.svg',
              sizes: 'any',
              type: 'image/svg+xml',
              purpose: 'any',
            },
            {
              src: 'icons/maskable-icon.svg',
              sizes: 'any',
              type: 'image/svg+xml',
              purpose: 'maskable',
            },
          ],
        },
        workbox: {
          globPatterns: ['**/*.{js,css,html,svg,png,woff2}'],
        },
      }),
    ],
    server: {
      fs: {
        allow: ['..'],
      },
    },
  };
});
