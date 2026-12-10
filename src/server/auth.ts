import { constants, generateKeyPair, privateDecrypt, randomBytes } from 'node:crypto';
import { promisify } from 'node:util';
import { z } from 'zod';
import { fetchMedia, ORIGIN, upstreamHeaders } from './media';
import { readCredential, removeCredential, writeCredential, type Credential } from './credentials';
import type { AuthRequest, AuthState } from '../shared/auth';

export class AppError extends Error {
  constructor(
    message: string,
    readonly status = 400,
    readonly retryAfter?: number,
  ) {
    super(message);
  }
}

interface Pending {
  privateKey: string;
  clientId: string;
  nonce: string;
  request: AuthRequest;
  deviceCode?: string;
  nextPollAt: number;
  payload?: string;
}

export function decryptPayload(pending: Pick<Pending, 'privateKey' | 'nonce'>, payload: string) {
  const text = payload.replace(/\s+/g, '');
  if (!/^[a-zA-Z0-9+/]+={0,2}$/.test(text) || text.length > 1024)
    throw new AppError('授权码格式有误，请复制完整内容');
  let value: unknown;
  try {
    value = JSON.parse(
      privateDecrypt(
        { key: pending.privateKey, padding: constants.RSA_PKCS1_OAEP_PADDING, oaepHash: 'sha1' },
        Buffer.from(text, 'base64'),
      ).toString('utf8'),
    );
  } catch {
    throw new AppError('授权码无法解密，请确认使用的是本次授权页面');
  }
  const parsed = z.object({ key: z.string().min(1).max(2048), nonce: z.string() }).safeParse(value);
  if (!parsed.success || parsed.data.nonce !== pending.nonce)
    throw new AppError('授权码与本次请求不匹配，请重新授权');
  return parsed.data.key;
}

export function createConnection(
  dataDir: string,
  signal: AbortSignal,
  fetcher: typeof fetch = fetch,
) {
  let credential: Credential | null = null;
  let initialized: Promise<void> | null = null;
  let pending: Pending | null = null;
  let authBusy = false;
  let warning: string | undefined;
  let blockedUntil = 0;
  const cache = new Map<string, { expires: number; value: Promise<unknown> }>();
  const initialize = () =>
    (initialized ??= readCredential(dataDir, signal).then((value) => {
      credential = value;
    }));

  async function currentCredential() {
    await initialize();
    if (!credential) throw new AppError('请先连接水源账号', 401);
    return credential;
  }

  async function jsonRequest(
    path: string,
    options: { method?: string; body?: unknown; credential?: Credential } = {},
  ) {
    if (Date.now() < blockedUntil)
      throw new AppError(
        '水源请求较频繁，请稍后再试',
        429,
        Math.ceil((blockedUntil - Date.now()) / 1000),
      );
    const url = new URL(path, ORIGIN);
    if (url.origin !== ORIGIN) throw new AppError('请求地址无效');
    let response: Response;
    try {
      response = await fetcher(url, {
        method: options.method ?? 'GET',
        headers: {
          Accept: 'application/json',
          ...(options.credential ? upstreamHeaders(url, options.credential) : {}),
          ...(options.body && !(options.body instanceof FormData)
            ? { 'Content-Type': 'application/json' }
            : {}),
        },
        ...(options.body
          ? { body: options.body instanceof FormData ? options.body : JSON.stringify(options.body) }
          : {}),
        redirect: 'manual',
        signal: AbortSignal.any([
          signal,
          AbortSignal.timeout(options.body instanceof FormData ? 60000 : 20000),
        ]),
      });
    } catch {
      throw new AppError('暂时无法连接水源，请检查网络后重试', 502);
    }
    if (response.status === 429) {
      const retry = response.headers.get('retry-after');
      const seconds =
        retry && /^\d+$/.test(retry)
          ? Number(retry)
          : Math.ceil((Date.parse(retry ?? '') - Date.now()) / 1000);
      const delay = Number.isFinite(seconds) && seconds > 0 ? Math.min(seconds, 3600) : 60;
      blockedUntil = Date.now() + delay * 1000;
      await response.body?.cancel();
      throw new AppError(`水源请求较频繁，请 ${delay} 秒后再试`, 429, delay);
    }
    if (!response.ok) {
      await response.body?.cancel();
      if ([301, 302, 303, 307, 308, 401, 403].includes(response.status))
        throw new AppError('水源拒绝了请求：授权可能已过期，或账号无权查看此内容', 403);
      throw new AppError(
        `水源暂时无法提供此内容（${response.status}）`,
        response.status === 404 ? 404 : 502,
      );
    }
    if (response.status === 204) return null;
    if (!response.headers.get('content-type')?.includes('application/json')) {
      await response.body?.cancel();
      throw new AppError('水源返回了网页而非帖子数据，请稍后重试', 502);
    }
    const chunks: Uint8Array[] = [];
    let size = 0;
    if (!response.body) throw new AppError('水源返回了空内容', 502);
    for await (const chunk of response.body) {
      size += chunk.length;
      if (size > 8 * 1024 * 1024) throw new AppError('返回内容过大，请在原站查看', 502);
      chunks.push(chunk);
    }
    try {
      return JSON.parse(Buffer.concat(chunks).toString('utf8')) as unknown;
    } catch {
      throw new AppError('水源返回的数据无法识别', 502);
    }
  }

  async function get(path: string, ttl = 30000) {
    const current = await currentCredential();
    const existing = cache.get(path);
    if (existing && existing.expires > Date.now()) return existing.value;
    if (cache.size >= 80) cache.delete(cache.keys().next().value!);
    const value = jsonRequest(path, { credential: current });
    cache.set(path, { value, expires: Date.now() + ttl });
    try {
      return await value;
    } catch (error) {
      cache.delete(path);
      throw error;
    }
  }

  async function exclusive<T>(fn: () => Promise<T>): Promise<T> {
    if (authBusy) throw new AppError('正在处理授权，请稍候', 409);
    authBusy = true;
    try {
      return await fn();
    } finally {
      authBusy = false;
    }
  }

  async function state(): Promise<AuthState> {
    await initialize();
    if (pending && pending.request.expiresAt < Date.now()) pending = null;
    return {
      connected: !!credential,
      canWrite: credential?.scopes?.includes('write') ?? false,
      boundAt: credential?.boundAt ?? null,
      username: credential?.username ?? null,
      storage: process.platform === 'win32' ? 'windows-encrypted' : 'session',
      warning,
      pending: pending?.request ?? null,
    };
  }

  async function finish(payload: string) {
    const auth = pending;
    if (!auth || auth.request.expiresAt < Date.now())
      throw new AppError('本次授权已过期，请重新发起');
    const key = decryptPayload(auth, payload);
    const provisional = { key, clientId: auth.clientId, username: '' };
    const me = z
      .object({ current_user: z.object({ username: z.string().min(1) }) })
      .parse(await jsonRequest('/session/current.json', { credential: provisional }));
    const saved: Credential = {
      ...provisional,
      username: me.current_user.username,
      scopes: auth.request.scopes,
      boundAt: new Date().toISOString(),
    };
    // Keep the issued key in memory if durable storage fails, so it can still be revoked.
    credential = saved;
    cache.clear();
    try {
      await writeCredential(dataDir, saved, signal);
      warning = undefined;
    } catch {
      warning = 'Windows 未能保存授权，本次连接仅在当前运行期间有效。请先断开连接，再重试授权。';
    }
    pending = null;
    return state();
  }

  return {
    currentCredential,
    async request(path: string, init?: RequestInit): Promise<unknown> {
      const current = await currentCredential();
      if (!init?.method || init.method === 'GET') return get(path);
      if (!current.scopes?.includes('write'))
        throw new AppError('当前为只读授权。请在账号设置中重新授权读取与互动后使用此功能', 403);
      const body = typeof init.body === 'string' ? (JSON.parse(init.body) as unknown) : init.body;
      const result = await jsonRequest(path, { credential: current, method: init.method, body });
      cache.clear();
      return result;
    },
    state,
    startAuth: (mode: 'device' | 'manual' = 'manual') =>
      exclusive(async () => {
        await initialize();
        if (credential) throw new AppError('请先断开当前账号再重新连接');
        if (pending && pending.request.mode === mode && pending.request.expiresAt > Date.now())
          return pending.request;
        const pair = await promisify(generateKeyPair)('rsa', { modulusLength: 2048 });
        const clientId = randomBytes(16).toString('hex');
        const nonce = randomBytes(16).toString('hex');
        const params = {
          application_name: 'Shuiyuan for MiniMax Code',
          client_id: clientId,
          nonce,
          scopes: mode === 'manual' ? 'read,write' : 'read',
          padding: 'oaep',
          public_key: pair.publicKey.export({ type: 'spki', format: 'pem' }).toString(),
        };
        const request: AuthRequest = {
          mode,
          scopes: mode === 'manual' ? ['read', 'write'] : ['read'],
          url: `${ORIGIN}/user-api-key/new?${new URLSearchParams(params)}`,
          expiresAt: Date.now() + 10 * 60 * 1000,
          interval: 5000,
        };
        const auth: Pending = {
          privateKey: pair.privateKey.export({ type: 'pkcs8', format: 'pem' }).toString(),
          clientId,
          nonce,
          request,
          nextPollAt: 0,
        };
        if (mode === 'device') {
          const data = z
            .object({
              device_code: z.string(),
              user_code: z.string(),
              verification_uri_with_request: z.url(),
              expires_in: z.number().positive(),
              interval: z.number().positive(),
            })
            .parse(await jsonRequest('/user-api-key/device', { method: 'POST', body: params }));
          const verification = new URL(data.verification_uri_with_request);
          if (
            verification.origin !== ORIGIN ||
            verification.pathname !== '/user-api-key/activate' ||
            verification.username ||
            verification.password
          )
            throw new AppError('水源返回了异常的授权地址', 502);
          request.url = verification.href;
          request.userCode = data.user_code;
          request.expiresAt = Date.now() + Math.min(data.expires_in, 1800) * 1000;
          request.interval = Math.max(data.interval * 1000, 5000);
          auth.deviceCode = data.device_code;
        }
        pending = auth;
        return request;
      }),
    bind: (payload: string) => exclusive(() => finish(payload)),
    pollAuth: () =>
      exclusive(async () => {
        const status = await state();
        const auth = pending;
        if (status.connected || !auth?.deviceCode) return status;
        if (auth.payload) return finish(auth.payload);
        if (Date.now() < auth.nextPollAt) return status;
        auth.nextPollAt = Date.now() + auth.request.interval;
        const result = z.object({ status: z.string(), payload: z.string().optional() }).parse(
          await jsonRequest('/user-api-key/device/poll', {
            method: 'POST',
            body: { device_code: auth.deviceCode },
          }),
        );
        if (result.status === 'authorized' && result.payload) {
          auth.payload = result.payload;
          return finish(result.payload);
        }
        if (result.status === 'access_denied' || result.status === 'expired_token') {
          pending = null;
          throw new AppError(
            result.status === 'access_denied'
              ? '你已取消授权，可以随时重新连接'
              : '授权已过期，请重新连接',
          );
        }
        if (result.status !== 'authorization_pending')
          throw new AppError('水源返回了无法识别的授权状态', 502);
        return state();
      }),
    disconnect: () =>
      exclusive(async () => {
        await initialize();
        if (credential) {
          try {
            await jsonRequest('/user-api-key/revoke', { method: 'POST', credential });
          } catch (error) {
            if (!(error instanceof AppError && [403, 404].includes(error.status))) throw error;
          }
        }
        await removeCredential(dataDir);
        credential = null;
        pending = null;
        warning = undefined;
        cache.clear();
        return state();
      }),
    async media(url: string) {
      return fetchMedia(
        url,
        await currentCredential(),
        AbortSignal.any([signal, AbortSignal.timeout(20000)]),
        fetcher,
      );
    },
    dispose() {
      pending = null;
      credential = null;
      cache.clear();
    },
  };
}
