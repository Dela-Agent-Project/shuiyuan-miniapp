import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { basename, dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import type { MiniAppContext } from '../src/shared/miniapp';

const root = resolve(
  process.argv[2] ?? fileURLToPath(new URL('../packages/shuiyuan/', import.meta.url)),
);
const plugin = JSON.parse(await readFile(join(root, '.minimax-plugin/plugin.json'), 'utf8')) as {
  name: string;
  version: string;
  icon: string;
};
const metadata = JSON.parse(await readFile(join(root, 'package.json'), 'utf8')) as {
  version: string;
  license: string;
  mcode: { schemaVersion: number; miniApp: string };
};
assert.equal(basename(root), plugin.name);
assert.equal(metadata.version, plugin.version);
assert.equal(metadata.license, 'GPL-3.0-only');
assert.deepEqual(metadata.mcode, { schemaVersion: 2, miniApp: './miniapp/miniapp.json' });
assert.ok((await readFile(join(root, plugin.icon))).byteLength > 0);
assert.match(await readFile(join(root, 'LICENSE'), 'utf8'), /GNU GENERAL PUBLIC LICENSE/);
assert.match(await readFile(join(root, 'NOTICE'), 'utf8'), /Dela-Agent-Project\/shuiyuan-miniapp/);
assert.ok((await readFile(join(root, 'THIRD_PARTY_NOTICES.txt'))).byteLength > 0);
const dataDir = await mkdtemp(join(tmpdir(), 'shuiyuan-package-test-'));
const reservation = createServer();
await new Promise<void>((resolve) => reservation.listen(0, '127.0.0.1', resolve));
const address = reservation.address();
assert.ok(address && typeof address !== 'string');
const port = address.port;
await new Promise<void>((resolve) => reservation.close(() => resolve()));
const manifest = JSON.parse(await readFile(join(root, 'miniapp/miniapp.json'), 'utf8')) as {
  runtime: { entry: string };
};
const entry = (await import(pathToFileURL(join(root, manifest.runtime.entry)).href)) as {
  start(context: MiniAppContext): Promise<{ dispose(): Promise<void> }>;
};
const lifecycle = await entry.start({
  pluginId: 'shuiyuan',
  pluginRoot: root,
  dataDir,
  listen: { host: '127.0.0.1', port },
  signal: new AbortController().signal,
  logger: { info() {}, warn() {}, error() {} },
});
const origin = `http://127.0.0.1:${port}`;
try {
  const page = await fetch(origin);
  assert.equal(page.status, 200);
  assert.ok(page.headers.get('content-security-policy')?.includes("img-src 'self' data: blob:"));
  const html = await page.text();
  const asset = /src="([^"]+\.js)"/.exec(html)?.[1];
  assert.ok(asset);
  assert.equal((await fetch(new URL(asset, origin))).status, 200);
  const state = (await (await fetch(`${origin}/api/auth/status`)).json()) as { connected: boolean };
  assert.equal(state.connected, false);
  const malicious = await fetch(`${origin}/api/auth/start`, {
    method: 'POST',
    headers: {
      Origin: 'https://evil.test',
      'Content-Type': 'application/json',
      'X-Shuiyuan-Request': '1',
    },
    body: '{"mode":"manual"}',
  });
  assert.equal(malicious.status, 403);
  const invalid = await fetch(`${origin}/api/auth/start`, {
    method: 'POST',
    headers: { Origin: origin, 'Content-Type': 'application/json', 'X-Shuiyuan-Request': '1' },
    body: '{"mode":"invalid"}',
  });
  assert.equal(invalid.status, 400);
  assert.equal(
    (
      await fetch(`${origin}/api/forum/siteStructure`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'X-Shuiyuan-Request': '1' },
        body: '{}',
      })
    ).status,
    401,
  );
  assert.equal((await fetch(`${origin}/package.json`)).status, 404);
  const started = Date.now();
  await lifecycle.dispose();
  assert.ok(Date.now() - started < 2000);
  console.log('成品包验证通过：ESM 启动、静态资源、状态接口、输入校验、请求来源和资源回收。');
} finally {
  await lifecycle.dispose();
  assert.equal(dirname(resolve(dataDir)), resolve(tmpdir()));
  await rm(dataDir, { recursive: true, force: true });
}
