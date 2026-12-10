import assert from 'node:assert/strict';
import { constants, publicEncrypt } from 'node:crypto';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { test } from 'node:test';
import { createConnection as createShuiyuan } from '../src/server/auth';

const response = (value: unknown) =>
  new Response(JSON.stringify(value), { headers: { 'content-type': 'application/json' } });

test('device approval binds read-only credentials, keeps secrets out of the page, persists and revokes', async () => {
  const dir = await mkdtemp(join(tmpdir(), 'shuiyuan-auth-test-'));
  let params: { nonce: string; public_key: string; scopes: string; padding: string };
  let revoked = false;
  const fetcher: typeof fetch = async (input, init) => {
    const path = new URL(String(input)).pathname;
    if (path === '/user-api-key/device') {
      params = JSON.parse(String(init?.body));
      assert.equal(params.scopes, 'read');
      assert.equal(params.padding, 'oaep');
      return response({
        device_code: 'server-only-device-code',
        user_code: 'ABCD-EFGH',
        verification_uri_with_request:
          'https://shuiyuan.sjtu.edu.cn/user-api-key/activate?request=test',
        expires_in: 600,
        interval: 5,
      });
    }
    if (path === '/user-api-key/device/poll') {
      const payload = publicEncrypt(
        { key: params.public_key, padding: constants.RSA_PKCS1_OAEP_PADDING, oaepHash: 'sha1' },
        Buffer.from(JSON.stringify({ key: 'test-api-secret', nonce: params.nonce })),
      ).toString('base64');
      return response({ status: 'authorized', payload });
    }
    if (path === '/session/current.json') {
      assert.equal(new Headers(init?.headers).get('User-Api-Key'), 'test-api-secret');
      return response({ current_user: { username: 'test-user' } });
    }
    if (path === '/user-api-key/revoke') {
      revoked = true;
      return response({ success: 'OK' });
    }
    throw new Error(`Unexpected test path: ${path}`);
  };
  try {
    const app = createShuiyuan(dir, new AbortController().signal, fetcher);
    const auth = await app.startAuth('device');
    assert.equal(auth.userCode, 'ABCD-EFGH');
    assert.doesNotMatch(JSON.stringify(await app.state()), /privateKey|server-only-device-code/);
    const status = await app.pollAuth();
    assert.equal(status.connected, true);
    assert.equal(status.username, 'test-user');
    assert.doesNotMatch(JSON.stringify(status), /test-api-secret|privateKey|device_code/);
    if (process.platform === 'win32') {
      const restarted = createShuiyuan(dir, new AbortController().signal, fetcher);
      assert.equal((await restarted.state()).connected, true);
      restarted.dispose();
    }
    await app.disconnect();
    assert.equal(revoked, true);
    assert.equal((await app.state()).connected, false);
    assert.equal(
      (await createShuiyuan(dir, new AbortController().signal, fetcher).state()).connected,
      false,
    );
    app.dispose();
  } finally {
    assert.equal(dirname(resolve(dir)), resolve(tmpdir()));
    await rm(dir, { recursive: true, force: true });
  }
});

test('manual paste is the default; a failed revoke keeps the connection for a later retry', async () => {
  const dir = await mkdtemp(join(tmpdir(), 'shuiyuan-revoke-test-'));
  try {
    const fetcher: typeof fetch = async (input) => {
      if (String(input).includes('/session/current.json'))
        return response({ current_user: { username: 'test-user' } });
      throw new Error('offline');
    };
    const app = createShuiyuan(dir, new AbortController().signal, fetcher);
    const request = await app.startAuth();
    const url = new URL(request.url);
    assert.equal(request.mode, 'manual');
    assert.equal(url.pathname, '/user-api-key/new');
    assert.equal(url.searchParams.get('scopes'), 'read,write');
    assert.equal(url.searchParams.has('auth_redirect'), false);
    const encrypted = publicEncrypt(
      { key: url.searchParams.get('public_key')!, padding: constants.RSA_PKCS1_OAEP_PADDING },
      Buffer.from(JSON.stringify({ key: 'test-api-secret', nonce: url.searchParams.get('nonce') })),
    ).toString('base64');
    const status = await app.bind(encrypted);
    assert.equal(status.connected, true);
    assert.equal(status.canWrite, true);
    assert.doesNotMatch(JSON.stringify(status), /test-api-secret|privateKey/);
    await assert.rejects(app.disconnect(), /无法连接/);
    assert.equal((await app.state()).connected, true);
    app.dispose();
  } finally {
    assert.equal(dirname(resolve(dir)), resolve(tmpdir()));
    await rm(dir, { recursive: true, force: true });
  }
});
