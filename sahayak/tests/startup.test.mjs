import { describe, it, expect, afterEach } from 'vitest';
import { spawn } from 'node:child_process';
import net from 'node:net';
import { mkdtempSync, cpSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { createAppServer } from '../server.mjs';

const ROOT = resolve(process.cwd());
const cleanups = [];

afterEach(async () => {
  while (cleanups.length > 0) {
    const fn = cleanups.pop();
    await fn();
  }
});

describe('server startup in keyless mode', () => {
  it('serves GET / with Sahayak title and root div, and /api/health returns llm:false', async () => {
    const tmpDist = mkdtempSync(join(tmpdir(), 'sahayak-dist-'));
    cleanups.push(() => rmSync(tmpDist, { recursive: true, force: true }));
    cpSync(join(ROOT, 'index.html'), join(tmpDist, 'index.html'));

    const server = createAppServer({
      distDir: tmpDist,
      apiDir: join(ROOT, 'api'),
    });

    await new Promise((resolveListen) => server.listen(0, '127.0.0.1', resolveListen));
    cleanups.push(
      () =>
        new Promise((resolveClose) => {
          server.close(() => resolveClose());
        }),
    );

    const addr = server.address();
    const port = typeof addr === 'object' && addr ? addr.port : 0;
    const base = `http://127.0.0.1:${port}`;

    const rootRes = await fetch(`${base}/`);
    expect(rootRes.status).toBe(200);
    const html = await rootRes.text();
    expect(html).toContain('<div id="root"></div>');
    expect(html).toContain('<title>Sahayak</title>');
    expect(html).not.toContain('fonts.googleapis.com');

    // Ask the OS for a free port instead of adding 1000 to an ephemeral
    // port, which can overflow past 65535 and make this test flaky.
    const probe = net.createServer();
    await new Promise((resolveListen) => probe.listen(0, '127.0.0.1', resolveListen));
    const childPort = probe.address().port;
    await new Promise((resolveClose) => probe.close(resolveClose));

    const child = spawn(process.execPath, ['server.mjs'], {
      cwd: ROOT,
      env: {
        PATH: process.env.PATH || '',
        PORT: String(childPort),
        SAHAYAK_SKIP_ENV_FILE: '1',
      },
      stdio: ['ignore', 'pipe', 'pipe'],
    });
    cleanups.push(
      () =>
        new Promise((resolveKill) => {
          if (child.killed || child.exitCode !== null) return resolveKill();
          child.once('exit', () => resolveKill());
          child.kill('SIGTERM');
        }),
    );

    await new Promise((resolveReady, rejectReady) => {
      const timer = setTimeout(() => rejectReady(new Error('server.mjs startup timeout')), 5000);
      child.stdout?.on('data', (chunk) => {
        if (String(chunk).includes('Sahayak listening')) {
          clearTimeout(timer);
          resolveReady();
        }
      });
      child.once('exit', (code) => {
        clearTimeout(timer);
        rejectReady(new Error(`server.mjs exited early with code ${code}`));
      });
    });

    const healthRes = await fetch(`http://127.0.0.1:${childPort}/api/health`);
    expect(healthRes.status).toBe(200);
    const health = await healthRes.json();
    expect(health).toEqual({ llm: false, stt: false, tts: false });

    const authCfgRes = await fetch(`http://127.0.0.1:${childPort}/api/auth-config`);
    expect(authCfgRes.status).toBe(200);
    const authCfg = await authCfgRes.json();
    expect(authCfg).toEqual({ configured: false });

    const syncRes = await fetch(`http://127.0.0.1:${childPort}/api/sync`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ visits: [{ id: 'visit-1' }, { id: 'visit-2' }] }),
    });
    expect(syncRes.status).toBe(200);
    const syncJson = await syncRes.json();
    expect(syncJson).toEqual({ ok: true, synced: ['visit-1', 'visit-2'] });
  });
});
