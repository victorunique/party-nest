import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import type { IncomingMessage, ServerResponse } from 'node:http';
import { defineConfig, type Plugin } from 'vite';
import type { WorkerEnv } from './src/worker/env';
import { createInMemoryD1Database } from './src/worker/local-d1.adapter';
import { handleApiRequest } from './src/worker/router';

function readNodeRequestBody(req: IncomingMessage): Promise<string> {
  return new Promise((resolve, reject) => {
    const chunks: Buffer[] = [];
    req.on('data', (chunk: Buffer) => chunks.push(chunk));
    req.on('end', () => resolve(Buffer.concat(chunks).toString('utf-8')));
    req.on('error', reject);
  });
}

function createLocalWorkerApiPlugin(): Plugin {
  let localEnv: WorkerEnv | null = null;

  function getEnv(): WorkerEnv {
    if (!localEnv) {
      localEnv = {
        DB: createInMemoryD1Database(),
        ADMIN_PASSCODE_HASH: process.env.ADMIN_PASSCODE_HASH ?? 'PartyNest2027!',
        TURNSTILE_SECRET_KEY: '1x0000000000000000000000000000000AA'
      };
    }
    return localEnv;
  }

  return {
    name: 'party-nest-local-worker-api',
    configureServer(server) {
      server.middlewares.use(async (req: IncomingMessage, res: ServerResponse, next) => {
        const url = req.url ?? '/';
        if (!url.startsWith('/api/')) {
          return next();
        }
        try {
          const method = (req.method ?? 'GET').toUpperCase();
          const host = req.headers.host ?? 'localhost:5173';
          const fullUrl = `http://${host}${url}`;
          const headers = new Headers();
          for (const [k, v] of Object.entries(req.headers)) {
            if (typeof v === 'string') headers.set(k, v);
            else if (Array.isArray(v)) headers.set(k, v.join(', '));
          }
          const bodyText =
            method !== 'GET' && method !== 'HEAD' ? await readNodeRequestBody(req) : undefined;
          const webReq = new Request(fullUrl, {
            method,
            headers,
            body: bodyText && bodyText.length > 0 ? bodyText : undefined
          });
          const webRes = await handleApiRequest(webReq, getEnv());
          res.statusCode = webRes.status;
          webRes.headers.forEach((val, key) => res.setHeader(key, val));
          const buf = Buffer.from(await webRes.arrayBuffer());
          res.end(buf);
        } catch (err) {
          res.statusCode = 500;
          res.end(JSON.stringify({ error: { code: 'INTERNAL_ERROR', message: String(err) } }));
        }
      });
    }
  };
}

export default defineConfig({
  plugins: [react(), tailwindcss(), createLocalWorkerApiPlugin()],
  build: {
    outDir: 'dist/client',
    emptyOutDir: true
  }
});
