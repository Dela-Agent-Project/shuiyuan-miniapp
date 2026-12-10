import assert from 'node:assert/strict';
import { constants, publicEncrypt } from 'node:crypto';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { test } from 'node:test';
import { createConnection } from '../src/server/auth';
import { createShuiyuan } from '../src/server/shuiyuan';
import { writeCredential } from '../src/server/credentials';

const json = (value: unknown) =>
  new Response(JSON.stringify(value), { headers: { 'Content-Type': 'application/json' } });

test('Dela parsing accepts sparse action entries, optional fields, mixed tags and real usernames', async () => {
  const dir = await mkdtemp(join(tmpdir(), 'shuiyuan-forum-test-'));
  const visited: string[] = [];
  const post = {
    id: 101,
    post_number: 80,
    username: 'real-user',
    display_username: '显示名',
    cooked: '<p>正文</p>',
    actions_summary: [{ id: 2, acted: false, can_act: true }, { id: 3 }],
  };
  const connection = createConnection(dir, new AbortController().signal, async (url, init) => {
    const address = new URL(String(url));
    visited.push(address.pathname + address.search);
    assert.equal(init?.redirect, 'manual');
    switch (address.pathname) {
      case '/session/current.json':
        return json({ current_user: { username: 'test-user' } });
      case '/t/1/80.json':
        return json({
          id: 1,
          fancy_title: '测试主题',
          tags: ['A', { name: 'B' }],
          post_stream: { stream: [100, 101, 102], posts: [post] },
        });
      case '/t/1/posts.json':
        return json({ post_stream: { posts: [{ ...post, id: 102, post_number: 83 }] } });
      case '/search.json':
        return json({
          topics: [{ id: 1 }],
          posts: [{ topic_id: 1 }],
          grouped_search_result: {
            more_full_page_results: address.searchParams.get('page') === '1',
          },
        });
      case '/posts.json':
        return json({ ...post, id: 999, topic_id: 123 });
      default:
        throw new Error('Unexpected fixture request');
    }
  });
  try {
    const auth = await connection.startAuth();
    assert.equal(auth.mode, 'manual');
    const url = new URL(auth.url);
    assert.equal(url.pathname, '/user-api-key/new');
    assert.equal(url.searchParams.get('scopes'), 'read,write');
    assert.equal(url.searchParams.has('auth_redirect'), false);
    await connection.bind(
      publicEncrypt(
        { key: url.searchParams.get('public_key')!, padding: constants.RSA_PKCS1_OAEP_PADDING },
        Buffer.from(JSON.stringify({ key: 'fixture-key', nonce: url.searchParams.get('nonce') })),
      ).toString('base64'),
    );
    const api = createShuiyuan(connection);
    const topic = await api.topic({ id: 1, postNumber: 80 });
    assert.equal(topic.title, '测试主题');
    assert.deepEqual(topic.tags, ['A', 'B']);
    assert.equal(topic.posts[0].username, 'real-user');
    assert.equal(topic.posts[0].likeCount, null);
    assert.equal(topic.posts[0].createdAt, '');
    assert.equal((await api.posts({ topicId: 1, postIds: [102] }))[0].postNumber, 83);
    const feed = { kind: 'search' as const, query: '测试' };
    const first = await api.topics({ feed });
    assert.ok(first.moreUrl);
    assert.equal((await api.topics({ feed, moreUrl: first.moreUrl })).moreUrl, null);
    assert.ok(visited.some((path) => path.includes('page=2')));
    assert.equal(await api.message({ to: ['fixture'], title: 'Test', raw: 'Fixture only' }), 123);
  } finally {
    connection.dispose();
    assert.equal(dirname(resolve(dir)), resolve(tmpdir()));
    await rm(dir, { recursive: true, force: true });
  }
});

test(
  'an existing credential remains connected and read-only without any reauthorization',
  { skip: process.platform !== 'win32' },
  async () => {
    const dir = await mkdtemp(join(tmpdir(), 'shuiyuan-legacy-test-'));
    const signal = new AbortController().signal;
    try {
      await writeCredential(
        dir,
        { key: 'old-fixture-key', clientId: 'a'.repeat(32), username: 'legacy-user' },
        signal,
      );
      let calls = 0;
      const connection = createConnection(dir, signal, async () => {
        calls++;
        return json({});
      });
      const state = await connection.state();
      assert.equal(state.connected, true);
      assert.equal(state.canWrite, false);
      await assert.rejects(
        createShuiyuan(connection).reply({ topicId: 1, raw: 'Do not send' }),
        /只读授权/,
      );
      assert.equal(calls, 0);
      connection.dispose();
    } finally {
      assert.equal(dirname(resolve(dir)), resolve(tmpdir()));
      await rm(dir, { recursive: true, force: true });
    }
  },
);
