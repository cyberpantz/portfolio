// @ts-check
import { defineConfig } from 'astro/config';
import react from '@astrojs/react';
import sitemap from '@astrojs/sitemap';
import tailwindcss from '@tailwindcss/vite';
import { halcyonDev } from './scripts/halcyon-dev.mjs';

// https://astro.build/config
export default defineConfig({
  integrations: [
    react(),
    /*
     * The sitemap includes every built page by default, which is exactly
     * why the filter matters here:
     *
     *  /v1     the previous portfolio. Nothing links to it, so today it is
     *          an orphan crawlers are unlikely to find — but publishing it
     *          in a sitemap is an explicit invitation to index a second
     *          page carrying the same name, bio and projects as `/`. That
     *          is duplicate content competing with the real homepage for
     *          searches on his own name. It is also noindex'd at the
     *          layout, so this is belt and braces.
     *  /thanks a form receipt. No search value, and landing on it from a
     *          results page is a dead end.
     */
    sitemap({
      /*  /explorations/tilt  hidden from the grid while the writing is
       *          revised. It builds and stays reachable by direct link, but
       *          nothing links to it, so listing it in the sitemap would be
       *          inviting crawlers to a draft. Also noindex'd at the layout.
       *  /explorations/halcyon-scene  the frame inside /explorations/halcyon.
       */
      filter: (page) => !/\/(v1|thanks|explorations\/tilt|explorations\/halcyon-scene)\/?$/.test(page),
      changefreq: 'monthly',
      lastmod: new Date(),
    }),
  ],
  site: 'https://frankyoung.dev',
  redirects: { '/explorations/chatbots': '/explorations/halcyon' },
  vite: {
    // Tailwind v4 runs as a Vite plugin rather than an Astro integration.
    // @astrojs/tailwind is retired and never declared support past Astro 5.
    plugins: [tailwindcss(), halcyonDev()],
    assetsInclude: ['**/*.glsl'],
    // Keep every hydrated island on the same React instance. This also
    // prevents Vite dependency re-optimization (for example, after adding
    // D3) from leaving a running dev session with split React runtimes.
    resolve: {
      dedupe: ['react', 'react-dom'],
    },
    // Codex and other external editors can replace files without emitting
    // the filesystem event Vite normally watches for. Polling keeps HMR
    // reliable in the shared workspace; this only applies to `astro dev`.
    server: {
      watch: {
        usePolling: true,
        interval: 200,
      },
    },
  },
});
