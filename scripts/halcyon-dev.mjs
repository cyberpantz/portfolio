/**
 * Runs netlify/functions/halcyon.ts at /api/halcyon under `astro dev`, which
 * does not serve Netlify functions. Not part of the build.
 * HALCYON_CITY stands in for the city Netlify works out from the connection.
 */
import { existsSync } from 'node:fs';

/** @returns {import('vite').Plugin} */
export function halcyonDev() {
  return {
    name: 'halcyon-dev',
    apply: 'serve',
    configureServer(server) {
      server.middlewares.use('/api/halcyon', async (req, res) => {
        try {
          // Read on each request, so adding a key needs no restart.
          if (existsSync('.env')) process.loadEnvFile('.env');
          const chunks = [];
          for await (const c of req) chunks.push(c);
          const { default: handler } = await server.ssrLoadModule('/netlify/functions/halcyon.ts');
          const out = await handler(
            new Request(`http://${req.headers.host}/api/halcyon`, {
              method: req.method,
              headers: { origin: req.headers.origin ?? '' },
              body: req.method === 'POST' ? Buffer.concat(chunks) : undefined,
            }),
            { geo: { city: process.env.HALCYON_CITY } },
          );
          res.writeHead(out.status, { 'content-type': 'application/json' });
          res.end(await out.text());
        } catch (e) {
          server.config.logger.error(`halcyon: ${e instanceof Error ? e.message : e}`);
          res.writeHead(502).end();
        }
      });
    },
  };
}
