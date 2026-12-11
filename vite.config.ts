/// <reference types="vitest/config" />
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';
import { VitePWA } from 'vite-plugin-pwa';
import { BRAND } from './src/config/game';
import { t } from './src/i18n';
import { ICON_FILES, iconsPlugin } from './tools/icons/plugin';
import { splashPlugin } from './tools/splash';

const manifestIcons = ICON_FILES.filter((icon) => icon.variant !== 'square').map((icon) => ({
  src: `/${icon.file}`,
  sizes: `${icon.size}x${icon.size}`,
  type: 'image/png',
  purpose: icon.variant === 'maskable' ? 'maskable' : 'any',
}));

export default defineConfig({
  plugins: [
    react(),
    iconsPlugin(),
    splashPlugin(),
    VitePWA({
      // The new worker waits until every tab of the game is closed, so a running
      // game never mixes files from two versions.
      registerType: 'prompt',
      injectRegister: 'script-defer',
      // The glob below already picks up the icons.
      includeManifestIcons: false,
      manifest: {
        id: '/',
        name: t('app.name'),
        short_name: t('app.shortName'),
        description: t('app.description'),
        lang: 'id',
        dir: 'ltr',
        start_url: '/',
        scope: '/',
        display: 'standalone',
        orientation: 'any',
        background_color: BRAND.background,
        theme_color: BRAND.theme,
        categories: ['games', 'simulation'],
        icons: [
          ...manifestIcons,
          { src: '/favicon.svg', sizes: 'any', type: 'image/svg+xml', purpose: 'any' },
        ],
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,svg,png}'],
        navigateFallback: '/index.html',
        cleanupOutdatedCaches: true,
      },
    }),
  ],
  build: {
    target: 'es2022',
    sourcemap: false,
    // three.js alone is ~700 kB minified; it lives in its own long-cached chunk.
    chunkSizeWarningLimit: 800,
    rolldownOptions: {
      output: {
        codeSplitting: {
          groups: [
            { name: 'three', test: /node_modules[\\/]three[\\/]/, priority: 30 },
            {
              name: 'r3f',
              test: /node_modules[\\/](@react-three|react-reconciler|its-fine|suspend-react)[\\/]/,
              priority: 20,
            },
            {
              // Highest priority: a group also takes the packages its modules import, so
              // React must be claimed before r3f pulls it into the 3D-only chunk.
              name: 'react',
              test: /node_modules[\\/](react|react-dom|scheduler|zustand)[\\/]/,
              priority: 40,
            },
          ],
        },
      },
    },
  },
  test: {
    include: ['src/**/*.test.{ts,tsx}', 'tools/**/*.test.ts'],
    environment: 'node',
    // Seeded simulations play 70k+ ticks per run; with coverage on a shared CI runner one case takes ~7.5 s.
    testTimeout: 30_000,
    restoreMocks: true,
    coverage: {
      provider: 'v8',
      include: ['src/sim/**/*.ts'],
      exclude: ['src/sim/**/__tests__/**'],
      reporter: ['text-summary'],
      thresholds: { lines: 80, statements: 80 },
    },
  },
});
