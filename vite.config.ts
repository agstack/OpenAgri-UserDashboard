import { VitePWA } from 'vite-plugin-pwa';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tsconfigPaths from 'vite-tsconfig-paths';

// https://vitejs.dev/config/
export default defineConfig({
    preview: {
        // allow cloudflared/ngrok tunnel hosts for mobile PWA testing
        allowedHosts: ['.trycloudflare.com', '.ngrok-free.app'],
    },
    plugins: [
        react(),
        tsconfigPaths(),
        VitePWA({
            registerType: 'autoUpdate',
            injectRegister: 'auto',

            pwaAssets: {
                disabled: false,
                config: true,
            },

            manifest: {
                id: '/',
                name: 'OpenAgri-UserDashboard',
                short_name: 'OAUserDash',
                description: 'Dashboard for all OpenAgri services',
                theme_color: '#1F4C82',
                background_color: '#ffffff',
                display: 'standalone',
                orientation: 'portrait',
                start_url: '/',
                scope: '/',
                screenshots: [
                    {
                        src: 'screenshot-wide.png',
                        sizes: '1280x720',
                        type: 'image/png',
                        form_factor: 'wide',
                        label: 'OpenAgri UserDashboard',
                    },
                    {
                        src: 'screenshot-mobile.png',
                        sizes: '720x1280',
                        type: 'image/png',
                        label: 'OpenAgri UserDashboard',
                    },
                ],
            },

            workbox: {
                globPatterns: ['**/*.{js,css,html,svg,png,ico,woff,woff2,ttf,otf}'],
                maximumFileSizeToCacheInBytes: 5 * 1024 * 1024,
                cleanupOutdatedCaches: true,
                clientsClaim: true,
                // also make sure it's not pre-cached
                // Offline copy: keep only the Inter alphabets used by the consortium languages
                // (Latin, Latin Extended, Greek); the others still load online if ever needed.
                globIgnores: ['**/env-config.js', '**/inter-cyrillic*', '**/inter-greek-ext*', '**/inter-vietnamese*'],
                // No navigation fallback from the precache: that copy is served with the headers it was
                // cached with, so a changed security policy never reached anyone who had the site open
                // before. The page is handled by the network-first rule below instead. The cost: offline,
                // only pages opened before answer; one never opened does not fall back to the start page.
                navigateFallback: undefined,
                // The runtime env file is never precached; it has its own network-first rule below.
                runtimeCaching: [
                    {
                        // The page itself from the network while online, so a change to the headers it is served
                        // with — the security policy above all — reaches people on their next visit instead of
                        // whenever the service worker happens to update. The precached copy answered with the
                        // policy it was cached with, which blocked reCAPTCHA's script on 21 December 2026 and left
                        // nobody able to sign in. Offline, the cache still answers.
                        urlPattern: ({ request }) => request.mode === 'navigate',
                        handler: 'NetworkFirst',
                        options: {
                            cacheName: 'oa-pages',
                            networkTimeoutSeconds: 5,
                            expiration: { maxEntries: 10 },
                        },
                    },
                    {
                        // The settings file, from the network whenever there is one (a changed GateKeeper address
                        // applies on the next load); offline, the last copy. It used to be network-only, and the
                        // app refuses to start without it, so an installed copy could never open without signal.
                        urlPattern: /\/env-config\.js$/,
                        handler: 'NetworkFirst',
                        options: {
                            cacheName: 'oa-env',
                            networkTimeoutSeconds: 3,
                            expiration: { maxEntries: 1 },
                        },
                    },
                    {
                        urlPattern: /^\/examples\//,
                        handler: 'NetworkOnly',
                    },
                    {
                        urlPattern: ({ request }) =>
                            request.method === 'GET' &&
                            /\/proxy\/(farmcalendar\/api\/v1\/FarmCalendarActivityTypes\/|pdm\/api\/v1\/(crop|disease|model|threat-model)\/?)/.test(
                                request.url,
                            ),
                        handler: 'StaleWhileRevalidate',
                        options: {
                            cacheName: 'oa-reference',
                            expiration: { maxEntries: 100, maxAgeSeconds: 7 * 24 * 60 * 60 },
                        },
                    },
                    {
                        urlPattern: ({ request }) =>
                            request.method === 'GET' &&
                            (/\/proxy\/farmcalendar\/api\/v1\/(Farm|FarmParcels|FarmAnimals|AgriculturalMachines|FarmCrops|Pesticides|Fertilizers)\//.test(
                                request.url,
                            ) ||
                                /\/me\/?(\?|$)/.test(request.url)),
                        // Online the network always comes first; the cache is the offline fallback ("Prepare for offline
                        // use" fills it), kept for OFFLINE_KEEP_DAYS (src/utils/prefetchOffline.ts) or until sign-out.
                        // The cache only answers when the network fails or is slower than networkTimeoutSeconds.
                        handler: 'NetworkFirst',
                        options: {
                            cacheName: 'oa-user-semi',
                            networkTimeoutSeconds: 10,
                            expiration: { maxEntries: 300, maxAgeSeconds: 7 * 24 * 60 * 60 },
                        },
                    },
                    {
                        urlPattern: ({ request }) =>
                            request.method === 'GET' &&
                            /\/proxy\/(farmcalendar\/api\/v1\/(FarmCalendarActivities|Observations|Alerts|CompostOperations|IrrigationOperations)\/|irrigation\/api\/v1\/(dataset|eto\/get-calculations)\/)/.test(
                                request.url,
                            ),
                        // As above: offline fallback for OFFLINE_KEEP_DAYS. One entry per parcel and month, so room for
                        // a year of every parcel on a large farm.
                        handler: 'NetworkFirst',
                        options: {
                            cacheName: 'oa-user-live',
                            networkTimeoutSeconds: 10,
                            expiration: { maxEntries: 1500, maxAgeSeconds: 7 * 24 * 60 * 60 },
                        },
                    },
                    {
                        urlPattern: ({ request }) =>
                            request.method === 'GET' &&
                            /\/proxy\/(weather_data\/api\/data\/(forecast5|flight-forecast5|spray-forecast)\/?|pdm\/api\/v1\/risk-forecast)/.test(
                                request.url,
                            ),
                        handler: 'NetworkFirst',
                        options: {
                            cacheName: 'oa-forecast-v2',
                            networkTimeoutSeconds: 10,
                            // long maxAge: cache is offline fallback only, online always refetches. Three forecasts per parcel.
                            expiration: { maxEntries: 300, maxAgeSeconds: 7 * 24 * 60 * 60 },
                        },
                    },
                ],
            },

            devOptions: {
                enabled: true,
                navigateFallback: 'index.html',
                suppressWarnings: true,
                type: 'module',
            },
        }),
        // {
        //   name: 'inject-env-config',
        //   transformIndexHtml(html, ctx) {
        //     if (ctx.bundle) {
        //       return html.replace(
        //         '</head>',
        //         '  <script src="/env-config.js"></script>\n</head>'
        //       )
        //     }
        //   },
        // }
    ],
});
