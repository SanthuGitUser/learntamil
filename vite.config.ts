import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { VitePWA } from "vite-plugin-pwa";

// GitHub project page URL: https://<user>.github.io/<repo>/
// Production builds must use this base so asset URLs resolve under /learntamil/.
export default defineConfig(({ mode }) => {
  const base = mode === "production" ? "/learntamil/" : "/";
  return {
    base,
    plugins: [
      react(),
      VitePWA({
        registerType: "autoUpdate",
        includeAssets: ["icon.svg", "apple-touch-icon.png"],
        manifest: {
          name: "Learn Tamil Script",
          short_name: "Learn Tamil",
          description: "Learn Tamil script, words and phrases with audio — works offline.",
          lang: "en",
          start_url: base,
          scope: base,
          display: "standalone",
          background_color: "#0f1419",
          theme_color: "#0f1419",
          icons: [
            { src: "icon-192.png", sizes: "192x192", type: "image/png" },
            { src: "icon-512.png", sizes: "512x512", type: "image/png" },
            { src: "icon-maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
            { src: "icon.svg", sizes: "any", type: "image/svg+xml" },
          ],
        },
        workbox: {
          // App shell + fonts precached; audio and images cached as they are used.
          globPatterns: ["**/*.{js,css,html,svg,woff2}", "icon-*.png", "apple-touch-icon.png"],
          globIgnores: ["**/word-illustrations/**"],
          navigateFallback: `${base}index.html`,
          runtimeCaching: [
            {
              urlPattern: ({ url }) => /\/audio\/.*\.mp3$/.test(url.pathname),
              handler: "CacheFirst",
              options: {
                cacheName: "tamil-audio",
                expiration: { maxEntries: 1200 },
                rangeRequests: true,
                cacheableResponse: { statuses: [0, 200] },
              },
            },
            {
              urlPattern: ({ url }) => /\/write-guides\//.test(url.pathname),
              handler: "CacheFirst",
              options: { cacheName: "write-guides", expiration: { maxEntries: 300 } },
            },
          ],
        },
      }),
    ],
  };
});
