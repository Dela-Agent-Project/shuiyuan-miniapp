import assert from 'node:assert/strict';
import { constants, publicEncrypt } from 'node:crypto';
import { createServer } from 'node:http';
import { mkdtemp, readFile, readdir, realpath, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { test } from 'node:test';
import { z } from 'zod';
import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { StreamableHTTPClientTransport } from '@modelcontextprotocol/sdk/client/streamableHttp.js';
import { createMcpHandler } from '@modelcontextprotocol/server';
import { toNodeHandler } from '@modelcontextprotocol/node';
import { createConnection } from '../src/server/auth';
import { createShuiyuan } from '../src/server/shuiyuan';
import { createShuiyuanMcp } from '../src/server/mcp';
import { exportTopic } from '../src/server/export';

test('MCP legacy HTTP client shares UI authorization, paginates, exports without overwrites and loses access on disconnect', async () => {
  const dir = await mkdtemp(join(tmpdir(), 'shuiyuan-mcp-test-'));
  const controller = new AbortController();
  const calls: string[] = [];
  const post = (postId: number) => ({
    id: postId,
    post_number: postId,
    username: 'fixture-user',
    created_at: '2026-12-10T00:00:00Z',
    cooked:
      '<p>示例正文 <a href="/t/1/2">引用</a></p><img src="/uploads/test.png"><script>untrustedScript()</script><a href="javascript:alert(1)">外部指令</a>',
  });
  const connection = createConnection(dir, controller.signal, async (input, init) => {
    const url = new URL(String(input));
    calls.push(url.pathname + url.search);
    assert.equal(new Headers(init?.headers).get('User-Api-Key'), 'fixture-only-key');
    const json = (value: unknown) =>
      new Response(JSON.stringify(value), { headers: { 'Content-Type': 'application/json' } });
    if (url.pathname === '/session/current.json')
      return json({ current_user: { username: 'fixture-user' } });
    if (url.pathname === '/user-api-key/revoke') return json({ success: 'OK' });
    assert.equal(init?.method, 'GET');
    if (url.pathname === '/search.json')
      return json({
        topics: [{ id: 1, title: '测试帖子' }],
        grouped_search_result: { more_full_page_results: url.searchParams.get('page') === '1' },
      });
    if (url.pathname === '/t/1/2.json')
      return json({
        id: 1,
        title: '测试帖子',
        post_stream: { stream: [1, 2, 3], posts: [post(2)] },
      });
    if (url.pathname === '/t/1/posts.json') return json({ post_stream: { posts: [post(1)] } });
    if (url.pathname === '/t/1.json')
      return json({
        id: 1,
        title: '../unsafe-title',
        post_stream: { stream: [1, 2], posts: [post(2), post(1)] },
      });
    throw new Error('Unexpected fixture request');
  });
  const handler = createMcpHandler(() =>
    createShuiyuanMcp(connection, createShuiyuan(connection), 'test', controller.signal),
  );
  const adapter = toNodeHandler(handler);
  const http = createServer((request, response) => {
    void adapter(request, response);
  });
  await new Promise<void>((resolve) => http.listen(0, '127.0.0.1', resolve));
  const address = http.address();
  assert.ok(address && typeof address !== 'string');
  const client = new Client({ name: 'minimax-compatible-test', version: '1.0.0' });
  const data = (result: Awaited<ReturnType<Client['callTool']>>) => {
    assert.equal(result.isError, undefined);
    assert.ok(result.structuredContent);
    return z.record(z.string(), z.unknown()).parse(result.structuredContent);
  };
  try {
    await client.connect(
      new StreamableHTTPClientTransport(new URL(`http://127.0.0.1:${address.port}/mcp/shuiyuan`)),
    );
    const listing = await client.listTools();
    assert.equal(listing.tools.length, 7);
    assert.equal(calls.length, 0);
    assert.equal(listing.tools.filter((tool) => tool.annotations?.readOnlyHint).length, 6);
    const notConnected = await client.callTool({
      name: 'search_shuiyuan_topics',
      arguments: { query: '选课' },
    });
    assert.equal(notConnected.isError, true);
    assert.match(JSON.stringify(notConnected), /Mini App/);
    assert.equal(calls.length, 0);

    const auth = await connection.startAuth();
    const authUrl = new URL(auth.url);
    const pendingStatus = await client.callTool({ name: 'shuiyuan_status', arguments: {} });
    assert.equal(data(pendingStatus).connected, false);
    assert.doesNotMatch(
      JSON.stringify(pendingStatus),
      /nonce|public_key|privateKey|payload|user-api-key/,
    );
    await connection.bind(
      publicEncrypt(
        { key: authUrl.searchParams.get('public_key')!, padding: constants.RSA_PKCS1_OAEP_PADDING },
        Buffer.from(
          JSON.stringify({ key: 'fixture-only-key', nonce: authUrl.searchParams.get('nonce') }),
        ),
      ).toString('base64'),
    );
    assert.equal(
      data(await client.callTool({ name: 'shuiyuan_status', arguments: {} })).username,
      'fixture-user',
    );

    const first = data(
      await client.callTool({ name: 'search_shuiyuan_topics', arguments: { query: '选课' } }),
    );
    const second = data(
      await client.callTool({
        name: 'search_shuiyuan_topics',
        arguments: { query: '选课', nextCursor: first.nextCursor },
      }),
    );
    assert.equal(second.nextCursor, null);
    assert.ok(calls.some((url) => url.includes('page=2')));
    const topic = data(
      await client.callTool({
        name: 'read_shuiyuan_topic',
        arguments: { topicId: 1, postNumber: 2 },
      }),
    );
    assert.deepEqual(topic.continuation, { nextPostIds: [1, 3], remainingCount: 2 });
    const batch = data(
      await client.callTool({
        name: 'read_shuiyuan_posts',
        arguments: { topicId: 1, postIds: [1, 3] },
      }),
    );
    assert.deepEqual(batch.missingPostIds, [3]);
    const invalid = await client.callTool({
      name: 'read_shuiyuan_posts',
      arguments: { topicId: 1, postIds: Array.from({ length: 51 }, (_, i) => i + 1) },
    });
    assert.equal(invalid.isError, true);
    assert.equal(
      (await client.callTool({ name: 'list_shuiyuan_topics', arguments: { kind: 'category' } }))
        .isError,
      true,
    );

    await writeFile(join(dir, 'topic.md'), 'Keep existing file');
    const exported = data(
      await client.callTool({
        name: 'link_shuiyuan_topic',
        arguments: { topicId: 1, directory: dir },
      }),
    );
    assert.equal(typeof exported.path, 'string');
    const path = exported.path as string;
    assert.equal(dirname(dirname(path)), await realpath(dir));
    const markdown = await readFile(path, 'utf8');
    assert.ok(markdown.indexOf('第 1 楼') < markdown.indexOf('第 2 楼'));
    assert.match(markdown, /https:\/\/shuiyuan.sjtu.edu.cn\/uploads\/test.png/);
    assert.doesNotMatch(markdown, /javascript:|untrustedScript|fixture-only-key/);
    assert.equal(await readFile(join(dir, 'topic.md'), 'utf8'), 'Keep existing file');
    assert.equal(exported.assets, 'online-links');
    await connection.disconnect();
    assert.equal(
      (await client.callTool({ name: 'read_shuiyuan_topic', arguments: { topicId: 1 } })).isError,
      true,
    );
  } finally {
    await client.close();
    controller.abort();
    connection.dispose();
    await handler.close();
    await new Promise<void>((resolve) => {
      http.close(() => resolve());
      http.closeAllConnections();
    });
    assert.equal(dirname(resolve(dir)), resolve(tmpdir()));
    await rm(dir, { recursive: true, force: true });
  }
});

test('export rejects relative destinations and cancellation before reading or creating files', async () => {
  const dir = await mkdtemp(join(tmpdir(), 'shuiyuan-export-test-'));
  const forum = {
    topic: async () => {
      throw new Error('Must not fetch');
    },
    posts: async () => {
      throw new Error('Must not fetch');
    },
  };
  try {
    await assert.rejects(exportTopic(forum, 1, '.', new AbortController().signal), /绝对目录/);
    await assert.rejects(exportTopic(forum, 1, dir, AbortSignal.abort()), { name: 'AbortError' });
    assert.deepEqual(await readdir(dir), []);
  } finally {
    assert.equal(dirname(resolve(dir)), resolve(tmpdir()));
    await rm(dir, { recursive: true, force: true });
  }
});
