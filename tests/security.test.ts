import assert from 'node:assert/strict';
import { constants, generateKeyPairSync, publicEncrypt } from 'node:crypto';
import { test } from 'node:test';
import { fetchMedia, mediaUrl, ORIGIN } from '../src/server/media';
import { protectWindows } from '../src/server/credentials';
import { decryptPayload } from '../src/server/auth';
import { pagePath } from '../src/server/shuiyuan';

test('media URLs and pagination cannot escape Shuiyuan', () => {
  for (const value of [
    'http://shuiyuan.sjtu.edu.cn/uploads/a.png',
    'https://shuiyuan.sjtu.edu.cn.evil.test/uploads/a.png',
    'https://a:b@shuiyuan.sjtu.edu.cn/uploads/a.png',
    '/session/current.json',
    '/uploads/../user-api-key/revoke',
    '/secure-uploads/%2e%2e/session/current.json',
  ])
    assert.equal(mediaUrl(value), null);
  assert.equal(
    mediaUrl('/secure-uploads/optimized/4X/a/b/c/image.jpeg')?.pathname,
    '/secure-uploads/optimized/4X/a/b/c/image.jpeg',
  );
  assert.equal(pagePath('/latest?page=1'), '/latest.json?page=1');
  assert.throws(() => pagePath('https://evil.test/latest?page=1'));
  assert.throws(() => pagePath('/user-api-key/revoke'));
});

test('image redirects never send the user key to object storage', async () => {
  const calls: Array<{ url: string; headers: Headers }> = [];
  const fetcher: typeof fetch = async (input, init) => {
    calls.push({ url: String(input), headers: new Headers(init?.headers) });
    if (calls.length === 1)
      return new Response(null, {
        status: 302,
        headers: { location: 'https://shuiyuan.s3.jcloud.sjtu.edu.cn/original/image.png' },
      });
    return new Response(new Uint8Array([1, 2, 3]), { headers: { 'content-type': 'image/png' } });
  };
  await fetchMedia(
    `${ORIGIN}/secure-uploads/original/4X/a/b/c/image.png`,
    { key: 'test-secret', clientId: 'test-client' },
    new AbortController().signal,
    fetcher,
  );
  assert.equal(calls[0].headers.get('User-Api-Key'), 'test-secret');
  assert.equal(calls[1].headers.get('User-Api-Key'), null);
  assert.equal(calls[1].headers.get('User-Api-Client-Id'), null);
});

test('image proxy rejects login HTML, SVG and external redirects', async () => {
  for (const type of ['text/html', 'image/svg+xml'])
    await assert.rejects(
      fetchMedia(
        '/uploads/x',
        { key: 'x', clientId: 'y' },
        new AbortController().signal,
        async () =>
          new Response('<script>alert(1)</script>', { headers: { 'content-type': type } }),
      ),
      /可显示的图片/,
    );
  await assert.rejects(
    fetchMedia(
      '/uploads/x',
      { key: 'x', clientId: 'y' },
      new AbortController().signal,
      async () =>
        new Response(null, { status: 302, headers: { location: 'https://evil.test/image.png' } }),
    ),
    /不受支持/,
  );
});

test('authorization requires OAEP encryption and the matching nonce', () => {
  const pair = generateKeyPairSync('rsa', { modulusLength: 2048 });
  const pending = {
    privateKey: pair.privateKey.export({ type: 'pkcs8', format: 'pem' }).toString(),
    nonce: 'right-nonce',
  };
  const encrypt = (nonce: string) =>
    publicEncrypt(
      { key: pair.publicKey, padding: constants.RSA_PKCS1_OAEP_PADDING, oaepHash: 'sha1' },
      Buffer.from(JSON.stringify({ key: 'test-secret', nonce })),
    ).toString('base64');
  assert.equal(decryptPayload(pending, encrypt('right-nonce')), 'test-secret');
  assert.throws(() => decryptPayload(pending, encrypt('wrong-nonce')), /不匹配/);
  assert.throws(() => decryptPayload(pending, 'not-an-auth-code'), /格式/);
});

test(
  'Windows DPAPI roundtrip contains no plaintext and supports Unicode',
  { skip: process.platform !== 'win32' },
  async () => {
    const plain = JSON.stringify({ key: 'test-only-no-real-key', username: '测试同学' });
    const encrypted = await protectWindows(plain, 'Protect');
    assert.ok(!encrypted.includes('test-only'));
    assert.equal(await protectWindows(encrypted, 'Unprotect'), plain);
    await assert.rejects(protectWindows('broken', 'Unprotect'));
  },
);
