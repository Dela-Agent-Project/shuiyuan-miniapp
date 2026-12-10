import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { basename, dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { StreamableHTTPClientTransport } from '@modelcontextprotocol/sdk/client/streamableHttp.js';
import { z } from 'zod';
import type { MiniAppContext } from '../src/shared/miniapp';

const root = resolve(
  process.argv[2] ?? fileURLToPath(new URL('../packages/shuiyuan/', import.meta.url)),
);
const plugin = JSON.parse(await readFile(join(root, '.minimax-plugin/plugin.json'), 'utf8')) as {
  name: string;
  version: string;
  icon: string;
  mcpServers: string[];
  skills: string[];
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
assert.deepEqual(plugin.mcpServers, ['servers.mcp.json']);
assert.deepEqual(plugin.skills, ['skills/shuiyuan/SKILL.md']);
await readFile(join(root, plugin.skills[0]), 'utf8');
const mcpConfig = JSON.parse(await readFile(join(root, plugin.mcpServers[0]), 'utf8')) as {
  mcpServers: { shuiyuan: { url: string; headers: Record<string, string> } };
};
assert.equal(mcpConfig.mcpServers.shuiyuan.url, 'http://127.0.0.1:9/mcp/shuiyuan');
assert.deepEqual(mcpConfig.mcpServers.shuiyuan.headers, {});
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
const mcpClient = new Client({ name: 'package-verifier', version: '1.0.0' });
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
  await mcpClient.connect(new StreamableHTTPClientTransport(new URL('/mcp/shuiyuan', origin)));
  assert.equal(mcpClient.getServerVersion()?.version, metadata.version);
  assert.equal((await mcpClient.listTools()).tools.length, 7);
  const mcpState = await mcpClient.callTool({ name: 'shuiyuan_status', arguments: {} });
  z.object({ connected: z.literal(false) }).parse(mcpState.structuredContent);
  assert.equal(
    (await mcpClient.callTool({ name: 'search_shuiyuan_topics', arguments: { query: 'test' } }))
      .isError,
    true,
  );
  const crossOriginMcp = await fetch(`${origin}/mcp/shuiyuan`, {
    method: 'POST',
    headers: { Origin: 'https://evil.test', 'Content-Type': 'application/json' },
    body: '{"jsonrpc":"2.0","id":1,"method":"tools/list"}',
  });
  assert.equal(crossOriginMcp.status, 403);
  await mcpClient.close();
  const started = Date.now();
  await lifecycle.dispose();
  assert.ok(Date.now() - started < 2000);
  console.log(
    '成品包验证通过：页面、MCP 握手与 7 个工具、未登录行为、Skill 文件、请求来源和资源回收。',
  );
} finally {
  await mcpClient.close();
  await lifecycle.dispose();
  assert.equal(dirname(resolve(dataDir)), resolve(tmpdir()));
  await rm(dataDir, { recursive: true, force: true });
}
