import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import fs from 'fs';
import path from 'path';
import {defineConfig} from 'vite';
import {VitePWA} from 'vite-plugin-pwa';

export default defineConfig(({command}) => {
  return {
    base: command === 'build' ? './' : '/',
    plugins: [
      react(),
      tailwindcss(),
      {
        name: 'disable-hmr-websocket-when-disabled',
        apply: 'serve',
        enforce: 'post',
        transform(code: string, id: string) {
          if (
            process.env.DISABLE_HMR === 'true' &&
            (id.includes('/vite/dist/client/client.mjs') || id.includes('@vite/client'))
          ) {
            let nextCode = code;
            const connectTarget = 'transport.connect(createHMRHandler(handleMessage));';
            if (nextCode.includes(connectTarget)) {
              nextCode = nextCode.replace(connectTarget, 'void 0;');
            }
            const sendThrowTarget = 'else throw new SendBeforeConnectError("send was called before connect");';
            if (nextCode.includes(sendThrowTarget)) {
              nextCode = nextCode.replace(sendThrowTarget, 'else return;');
            }
            if (nextCode !== code) {
              return { code: nextCode, map: null };
            }
          }
          return null;
        },
      },
      VitePWA({
        registerType: 'autoUpdate',
        includeAssets: [
          'favicon.svg',
          'favicon.ico',
          'favicon-32x32.png',
          'apple-touch-icon.png',
        ],
        manifest: {
          id: './',
          name: 'اتحاد طلبة كلية تقنية المعلومات | ITSU',
          short_name: 'ITSU',
          description:
            'المنصة الرقمية الرسمية لاتحاد طلبة كلية تقنية المعلومات بجامعة سبها (ITSU).',
          theme_color: '#0F172A',
          background_color: '#F8FAFC',
          display: 'standalone',
          dir: 'rtl',
          lang: 'ar',
          start_url: './',
          scope: './',
          icons: [
            {
              src: 'pwa-192x192.png',
              sizes: '192x192',
              type: 'image/png',
              purpose: 'any',
            },
            {
              src: 'pwa-512x512.png',
              sizes: '512x512',
              type: 'image/png',
              purpose: 'any',
            },
            {
              src: 'pwa-maskable-512x512.png',
              sizes: '512x512',
              type: 'image/png',
              purpose: 'maskable',
            },
          ],
        },
        workbox: {
          cleanupOutdatedCaches: true,
          clientsClaim: true,
          skipWaiting: true,
          navigateFallbackDenylist: [/^\/api\//],
          maximumFileSizeToCacheInBytes: 3 * 1024 * 1024,
          globPatterns: [
            'index.html',
            'favicon.{svg,ico}',
            'favicon-32x32.png',
            'apple-touch-icon.png',
            'pwa-*.png',
            'assets/index-*.{js,css}',
            'assets/vendor-react-*.js',
            'assets/vendor-motion-*.js',
            'assets/vendor-icons-*.js',
            'assets/vendor-firestore*.js',
            'assets/vendor-auth-*.js',
            'assets/rolldown-runtime-*.js',
            'assets/preload-helper-*.js',
            'assets/workbox-window*.js',
            'assets/hero_itsu_tech_lab-*.webp',
          ],
          globIgnores: ['**/assets/aistudio/**', 'src/assets/**'],
          runtimeCaching: [
            {
              urlPattern: /\/assets\/.*\.(?:js|css|webp|png|svg)$/i,
              handler: 'CacheFirst',
              options: {
                cacheName: 'itsu-hashed-assets-cache',
                expiration: {
                  maxEntries: 120,
                  maxAgeSeconds: 60 * 60 * 24 * 30,
                },
                cacheableResponse: {
                  statuses: [0, 200],
                },
              },
            },
            {
              urlPattern: /^https:\/\/fonts\.googleapis\.com\/.*/i,
              handler: 'CacheFirst',
              options: {
                cacheName: 'google-fonts-cache',
                expiration: {
                  maxEntries: 10,
                  maxAgeSeconds: 60 * 60 * 24 * 365,
                },
                cacheableResponse: {
                  statuses: [0, 200],
                },
              },
            },
            {
              urlPattern: /^https:\/\/fonts\.gstatic\.com\/.*/i,
              handler: 'CacheFirst',
              options: {
                cacheName: 'gstatic-fonts-cache',
                expiration: {
                  maxEntries: 10,
                  maxAgeSeconds: 60 * 60 * 24 * 365,
                },
                cacheableResponse: {
                  statuses: [0, 200],
                },
              },
            },
          ],
        },
        devOptions: {
          enabled: false,
          type: 'module',
        },
      }),
      // Copies src/assets into dist/ so root-relative URLs like
      // "/src/assets/images/..." (e.g. generate_image output) still resolve
      // in production builds. Do not remove.
      {
        name: 'copy-unbundled-src-assets',
        apply: 'build',
        closeBundle(error?: Error): void {
          if (error) {
            return;
          }
          const distDir = path.resolve(import.meta.dirname, 'dist');
          const srcAssets = path.resolve(import.meta.dirname, 'src/assets');
          const distAssets = path.resolve(distDir, 'src/assets');
          if (fs.existsSync(distDir) && fs.existsSync(srcAssets)) {
            fs.cpSync(srcAssets, distAssets, {recursive: true, force: true});
          }
        },
      },
    ],
    resolve: {
      alias: {
        '@': path.resolve(import.meta.dirname, '.'),
      },
    },
    optimizeDeps: {
      include: [
        'react',
        'react-dom',
        'lucide-react',
        'motion/react',
        'firebase/app',
        'firebase/auth',
        'firebase/firestore',
      ],
    },
    server: {
      // HMR is disabled in AI Studio via DISABLE_HMR env var.
      // Do not modify—file watching is disabled to prevent flickering during agent edits.
      hmr: process.env.DISABLE_HMR !== 'true',
      // Disable file watching when DISABLE_HMR is true to save CPU during agent edits.
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
    build: {
      chunkSizeWarningLimit: 550,
      rolldownOptions: {
        output: {
          codeSplitting: {
            groups: [
              {
                name: 'vendor-react',
                test: /node_modules\/(react|react-dom|scheduler)\//,
                priority: 40,
              },
              {
                name: 'vendor-motion',
                test: /node_modules\/(motion|framer-motion)\//,
                priority: 38,
              },
              {
                name: 'vendor-charts',
                test: /node_modules\/(recharts|d3-[^/]+|victory-vendor|react-smooth|react-is|react-transition-group|decimal\.js-light|eventemitter3|tiny-invariant|lodash)\//,
                priority: 35,
              },
              {
                name: 'vendor-firestore-net',
                test: /node_modules\/(@firebase\/webchannel-wrapper|@grpc\/)/,
                priority: 32,
              },
              {
                name: 'vendor-firestore',
                test: /node_modules\/(@firebase\/firestore|firebase\/firestore)\//,
                priority: 30,
              },
              {
                name: 'vendor-auth',
                test: /node_modules\/(@firebase\/auth|firebase\/auth)\//,
                priority: 30,
              },
              {
                name: 'vendor-storage',
                test: /node_modules\/(@firebase\/storage|firebase\/storage)\//,
                priority: 30,
              },
              {
                name: 'vendor-appcheck',
                test: /node_modules\/(@firebase\/app-check|firebase\/app-check)\//,
                priority: 30,
              },
              {
                name: 'vendor-firebase-core',
                test: /node_modules\/(@firebase\/|firebase\/)/,
                priority: 20,
              },
              {
                name: 'vendor-icons',
                test: /node_modules\/lucide-react\//,
                priority: 25,
              },
              {
                name: 'vendor-jsqr',
                test: /node_modules\/jsqr\//,
                priority: 25,
              },
              {
                name: 'vendor-qr',
                test: /node_modules\/qrcode\//,
                priority: 25,
              },
              {
                name: 'vendor-zod',
                test: /node_modules\/zod\//,
                priority: 25,
              },
            ],
          },
        },
      },
    },
  };
});
