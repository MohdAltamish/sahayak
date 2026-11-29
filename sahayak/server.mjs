// Minimal Node HTTP server for Sahayak.
// Serves static assets from dist/ with SPA fallback to index.html,
// and mounts /api/<name> handlers from api/<name>.js with no external dependencies.

// Load .env.local (then .env) for local development — no extra packages needed.
// Node 20.6+ has native --env-file; this fallback works on all LTS versions.
// Set SAHAYAK_SKIP_ENV_FILE=1 to ignore these files (used by the keyless startup test).
import { readFileSync, existsSync as envExists } from 'node:fs';
const envFiles = process.env.SAHAYAK_SKIP_ENV_FILE === '1' ? [] : ['.env.local', '.env'];
for (const envFile of envFiles) {
  if (envExists(envFile)) {
    for (const line of readFileSync(envFile, 'utf8').split('\n')) {
      const trimmed = line.trim();
      if (!trimmed || trimmed.startsWith('#')) continue;
      const eq = trimmed.indexOf('=');
      if (eq < 1) continue;
      const key = trimmed.slice(0, eq).trim();
      const val = trimmed.slice(eq + 1).trim().replace(/^['"]|['"]$/g, '');
      if (!(key in process.env)) process.env[key] = val;
    }
    break; // only load the first file found
  }
}

import http from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { extname, join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { gzipSync } from 'node:zlib';

const MAX_BODY_BYTES = 5 * 1024 * 1024; // 5 MB

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.mjs': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.webmanifest': 'application/manifest+json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.ico': 'image/x-icon',
  '.woff2': 'font/woff2',
  '.txt': 'text/plain; charset=utf-8',
};

const GZIP_EXTS = new Set(['.html', '.js', '.mjs', '.css', '.json', '.webmanifest', '.svg']);

function readBody(req) {
  return new Promise((resolveBody, reject) => {
    const chunks = [];
    let total = 0;
    let settled = false;

    req.on('data', (chunk) => {
      if (settled) return;
      total += chunk.length;
      if (total > MAX_BODY_BYTES) {
        settled = true;
        const err = new Error('Request body too large');
        err.statusCode = 413;
        reject(err);
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });

    req.on('end', () => {
      if (settled) return;
      settled = true;
      resolveBody(Buffer.concat(chunks).toString('utf8'));
    });

    req.on('error', (err) => {
      if (settled) return;
      settled = true;
      reject(err);
    });
  });
}

function createResShim(rawRes) {
  const shim = rawRes;
  let statusCode = 200;

  shim.status = function status(code) {
    statusCode = code;
    rawRes.statusCode = code;
    return shim;
  };

  shim.json = function json(obj) {
    if (rawRes.writableEnded) return shim;
    rawRes.statusCode = statusCode;
    rawRes.setHeader('Content-Type', 'application/json; charset=utf-8');
    rawRes.setHeader('Cache-Control', 'no-store');
    rawRes.end(JSON.stringify(obj));
    return shim;
  };

  shim.send = function send(body) {
    if (rawRes.writableEnded) return shim;
    rawRes.statusCode = statusCode;
    if (typeof body === 'object' && body !== null && !Buffer.isBuffer(body)) {
      return shim.json(body);
    }
    rawRes.end(body ?? '');
    return shim;
  };

  return shim;
}

export function createAppServer({
  distDir = resolve(process.cwd(), 'dist'),
  apiDir = resolve(process.cwd(), 'api'),
} = {}) {
  const handlerCache = new Map();

  async function getApiHandler(name) {
    if (!/^[a-zA-Z0-9_-]+$/.test(name)) return null;
    if (handlerCache.has(name)) return handlerCache.get(name);
    const filePath = join(apiDir, `${name}.js`);
    if (!existsSync(filePath)) return null;
    const mod = await import(pathToFileURL(filePath).href);
    if (typeof mod?.default !== 'function') return null;
    handlerCache.set(name, mod.default);
    return mod.default;
  }

  return http.createServer(async (req, res) => {
    const shimmedRes = createResShim(res);
    try {
      const urlObj = new URL(req.url || '/', 'http://localhost');
      const pathname = decodeURIComponent(urlObj.pathname);

      // 1. API routes: /api/<name>
      if (pathname.startsWith('/api/')) {
        const routeName = pathname.slice('/api/'.length).replace(/\/+$/, '');
        const handler = await getApiHandler(routeName);
        if (!handler) {
          return shimmedRes.status(404).json({ ok: false, error: 'API route not found' });
        }

        if (req.method !== 'GET' && req.method !== 'HEAD') {
          const rawBody = await readBody(req);
          if (rawBody.length > 0) {
            const contentType = String(req.headers['content-type'] || '');
            if (contentType.includes('application/json')) {
              try {
                req.body = JSON.parse(rawBody);
              } catch {
                return shimmedRes.status(400).json({ ok: false, error: 'Invalid JSON body' });
              }
            } else {
              req.body = rawBody;
            }
          } else {
            req.body = {};
          }
        } else {
          req.body = {};
        }

        await handler(req, shimmedRes);
        if (!res.writableEnded) res.end();
        return;
      }

      // 2. Static files from dist/ with SPA fallback
      const safeRelPath = pathname.replace(/^\/+/, '');
      let targetPath = resolve(distDir, safeRelPath || 'index.html');
      if (!targetPath.startsWith(distDir)) {
        res.statusCode = 403;
        res.end('Forbidden');
        return;
      }

      let isFile = false;
      if (existsSync(targetPath)) {
        const st = await stat(targetPath);
        if (st.isFile()) isFile = true;
      }

      if (!isFile) {
        // SPA fallback to index.html for client-side routes
        targetPath = join(distDir, 'index.html');
        if (!existsSync(targetPath)) {
          res.statusCode = 404;
          res.setHeader('Content-Type', 'text/plain; charset=utf-8');
          res.end('dist/index.html not found. Run npm run build first.');
          return;
        }
      }

      const ext = extname(targetPath).toLowerCase();
      const baseName = targetPath.split('/').pop() || '';
      const contentType = MIME_TYPES[ext] || 'application/octet-stream';
      const data = await readFile(targetPath);

      res.statusCode = 200;
      res.setHeader('Content-Type', contentType);
      res.setHeader('X-Content-Type-Options', 'nosniff');

      if (baseName === 'index.html' || baseName === 'sw.js' || baseName === 'registerSW.js') {
        res.setHeader('Cache-Control', 'no-cache');
      } else if (targetPath.includes(`${resolve(distDir, 'assets')}`)) {
        res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
      } else {
        res.setHeader('Cache-Control', 'no-cache');
      }

      const acceptEncoding = String(req.headers['accept-encoding'] || '');
      if (GZIP_EXTS.has(ext) && acceptEncoding.includes('gzip') && data.length > 512) {
        const gz = gzipSync(data);
        res.setHeader('Content-Encoding', 'gzip');
        res.setHeader('Vary', 'Accept-Encoding');
        res.end(req.method === 'HEAD' ? undefined : gz);
        return;
      }

      res.end(req.method === 'HEAD' ? undefined : data);
    } catch (err) {
      const code = err && typeof err.statusCode === 'number' ? err.statusCode : 500;
      if (!res.headersSent) {
        shimmedRes.status(code).json({
          ok: false,
          error: code === 413 ? 'Payload too large' : 'Internal server error',
        });
      } else if (!res.writableEnded) {
        res.end();
      }
    }
  });
}

const isDirectRun =
  process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href;

if (isDirectRun) {
  const port = Number(process.env.PORT || 3000);
  const server = createAppServer();
  server.listen(port, '0.0.0.0', () => {
    console.log(`Sahayak listening on http://0.0.0.0:${port}`);
  });
}
