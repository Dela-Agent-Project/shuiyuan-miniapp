import { createServer, type IncomingMessage, type ServerResponse } from 'node:http';
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { z, ZodError } from 'zod';
import { createMcpHandler } from '@modelcontextprotocol/server';
import { toNodeHandler } from '@modelcontextprotocol/node';
import { AppError, createConnection } from './auth';
import { createShuiyuan } from './shuiyuan';
import { createShuiyuanMcp } from './mcp';
import { FRAME_SCRIPT_HASH } from '../shared/frame-script';
import type { ForumApi } from '../shared/api';
import type { MiniAppContext } from '../shared/miniapp';

async function readBody(request: IncomingMessage, maximum = 65536) {
  if (!request.headers['content-type']?.startsWith('application/json'))
    throw new AppError('请求必须使用 JSON', 415);
  const chunks: Buffer[] = [];
  let size = 0;
  for await (const chunk of request) {
    size += chunk.length;
    if (size > maximum) throw new AppError('请求内容过长', 413);
    chunks.push(chunk);
  }
  try {
    return JSON.parse(Buffer.concat(chunks).toString('utf8')) as unknown;
  } catch {
    throw new AppError('请求内容无效');
  }
}

function json(response: ServerResponse, value: unknown, status = 200) {
  response.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
  });
  response.end(JSON.stringify(value));
}

export async function start(context: MiniAppContext) {
  const controller = new AbortController();
  const signal = AbortSignal.any([context.signal, controller.signal]);
  const connection = createConnection(context.dataDir, signal);
  const shuiyuan: ForumApi = createShuiyuan(connection);
  const metadata = JSON.parse(await readFile(join(context.pluginRoot, 'package.json'), 'utf8')) as {
    version: string;
  };
  const mcp = createMcpHandler(
    () => createShuiyuanMcp(connection, shuiyuan, metadata.version, signal),
    {
      maxRequestBodySize: 65536,
      onerror: () => context.logger.warn('shuiyuan.mcp.failed'),
    },
  );
  const handleMcp = toNodeHandler(mcp, {
    maxRequestBodySize: 65536,
    onerror: () => context.logger.warn('shuiyuan.mcp.failed'),
  });
  const origin = `http://${context.listen.host}:${context.listen.port}`;
  const staticTypes: Record<string, string> = {
    js: 'text/javascript; charset=utf-8',
    css: 'text/css; charset=utf-8',
    woff2: 'font/woff2',
  };

  async function handle(request: IncomingMessage, response: ServerResponse) {
    response.setHeader('X-Content-Type-Options', 'nosniff');
    response.setHeader('Referrer-Policy', 'no-referrer');
    response.setHeader(
      'Content-Security-Policy',
      `default-src 'self'; script-src 'self' ${FRAME_SCRIPT_HASH}; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; connect-src 'self'; base-uri 'none'; object-src 'none'; frame-src 'self' about:; form-action 'none'`,
    );
    if (request.headers.host !== new URL(origin).host) throw new AppError('请求来源无效', 403);
    const url = new URL(request.url ?? '/', origin);
    const path = url.pathname;
    if (path === '/mcp/shuiyuan') {
      if (request.headers.origin && request.headers.origin !== origin)
        throw new AppError('请求来源无效', 403);
      response.setHeader('Cache-Control', 'no-store');
      return handleMcp(request, response);
    }
    if (request.method === 'POST') {
      if (
        request.headers['x-shuiyuan-request'] !== '1' ||
        (request.headers.origin && request.headers.origin !== origin)
      )
        throw new AppError('请求来源无效', 403);
      const body = await readBody(request, path === '/api/forum/upload' ? 29 * 1024 * 1024 : 65536);
      if (path === '/api/auth/start') {
        const input = z
          .object({ mode: z.enum(['device', 'manual']).default('manual') })
          .parse(body);
        return json(response, await connection.startAuth(input.mode));
      }
      if (path === '/api/auth/bind') {
        const input = z.object({ payload: z.string().min(1).max(4096) }).parse(body);
        return json(response, await connection.bind(input.payload));
      }
      if (path === '/api/auth/check') return json(response, await connection.pollAuth());
      if (path === '/api/auth/disconnect') return json(response, await connection.disconnect());
      if (path.startsWith('/api/forum/')) {
        const input = z.object({ input: z.unknown().optional() }).parse(body).input;
        const id = z.number().int().positive().max(Number.MAX_SAFE_INTEGER);
        switch (path.slice('/api/forum/'.length)) {
          case 'siteStructure':
            return json(response, await shuiyuan.siteStructure());
          case 'topics': {
            const value = z
              .object({
                feed: z.discriminatedUnion('kind', [
                  z.object({ kind: z.literal('latest') }),
                  z.object({ kind: z.literal('featured') }),
                  z.object({ kind: z.literal('category'), categoryId: id }),
                  z.object({ kind: z.literal('tag'), tag: z.string().min(1).max(60) }),
                  z.object({ kind: z.literal('search'), query: z.string().min(1).max(200) }),
                ]),
                moreUrl: z.string().max(500).optional(),
              })
              .parse(input);
            return json(response, await shuiyuan.topics(value));
          }
          case 'topic':
            return json(
              response,
              await shuiyuan.topic(z.object({ id, postNumber: id.optional() }).parse(input)),
            );
          case 'posts':
            return json(
              response,
              await shuiyuan.posts(
                z.object({ topicId: id, postIds: z.array(id).min(1).max(100) }).parse(input),
              ),
            );
          case 'locatePost':
            return json(response, await shuiyuan.locatePost(id.parse(input)));
          case 'bookmarks':
            return json(response, await shuiyuan.bookmarks());
          case 'messages':
            return json(response, await shuiyuan.messages());
          case 'notifications':
            return json(response, await shuiyuan.notifications());
          case 'counts':
            return json(response, await shuiyuan.counts());
          case 'markNotificationsRead':
            await shuiyuan.markNotificationsRead();
            return json(response, null);
          case 'reply':
            return json(
              response,
              await shuiyuan.reply(
                z
                  .object({
                    topicId: id,
                    raw: z.string().max(20000),
                    replyToPostNumber: id.optional(),
                  })
                  .parse(input),
              ),
            );
          case 'upload':
            return json(
              response,
              await shuiyuan.upload(
                z
                  .object({
                    fileName: z.string().min(1).max(255),
                    base64: z.string().max(28 * 1024 * 1024),
                  })
                  .parse(input),
              ),
            );
          case 'message':
            return json(
              response,
              await shuiyuan.message(
                z
                  .object({
                    to: z.array(z.string()).min(1).max(10),
                    title: z.string().max(255),
                    raw: z.string().max(20000),
                  })
                  .parse(input),
              ),
            );
          case 'setBookmarked':
            return json(
              response,
              await shuiyuan.setBookmarked(z.object({ topicId: id, on: z.boolean() }).parse(input)),
            );
          case 'setLiked':
            await shuiyuan.setLiked(z.object({ postId: id, liked: z.boolean() }).parse(input));
            return json(response, null);
        }
      }
    } else if (request.method === 'GET') {
      if (path === '/api/auth/status') return json(response, await connection.state());
      if (path === '/api/media') {
        const media = await connection.media(
          z.string().min(1).max(4096).parse(url.searchParams.get('url')),
        );
        response.writeHead(200, {
          'Content-Type': media.contentType,
          'Cache-Control': 'private, max-age=300',
          'Content-Length': media.bytes.length,
          'Content-Security-Policy': "default-src 'none'; sandbox",
        });
        response.end(media.bytes);
        return;
      }
      const asset = /^\/assets\/([a-zA-Z0-9_-]+\.(js|css|woff2))$/.exec(path);
      if (path === '/' || asset) {
        try {
          const file = join(
            context.pluginRoot,
            'miniapp/client',
            asset ? `assets/${asset[1]}` : 'index.html',
          );
          const bytes = await readFile(file);
          response.writeHead(200, {
            'Content-Type': asset ? staticTypes[asset[2]] : 'text/html; charset=utf-8',
            'Cache-Control': asset ? 'public, max-age=31536000, immutable' : 'no-cache',
          });
          response.end(bytes);
          return;
        } catch {
          throw new AppError('页面文件缺失，请重新构建并发布插件', 500);
        }
      }
    }
    throw new AppError('没有找到此内容', 404);
  }

  const server = createServer((request, response) => {
    void handle(request, response).catch((error: unknown) => {
      if (response.headersSent || response.destroyed) {
        response.destroy();
        return;
      }
      const status =
        error instanceof AppError ? error.status : error instanceof ZodError ? 400 : 500;
      const message =
        error instanceof AppError
          ? error.message
          : error instanceof ZodError
            ? '返回数据或输入格式不符合要求，请刷新后重试'
            : '处理失败，请稍后重试';
      if (error instanceof AppError && error.retryAfter)
        response.setHeader('Retry-After', error.retryAfter);
      if (status >= 500) context.logger.warn('shuiyuan.request.failed');
      json(response, { error: message }, status);
    });
  });
  server.requestTimeout = 30000;
  server.headersTimeout = 10000;
  await new Promise<void>((resolve, reject) => {
    server.once('error', reject);
    server.listen(context.listen.port, context.listen.host, () => {
      server.off('error', reject);
      resolve();
    });
  });
  context.logger.info('shuiyuan.runtime.ready');

  let disposal: Promise<void> | undefined;
  function dispose() {
    return (disposal ??= (async () => {
      context.signal.removeEventListener('abort', onAbort);
      controller.abort();
      connection.dispose();
      await mcp.close();
      await new Promise<void>((resolve) => {
        server.close(() => resolve());
        server.closeAllConnections();
      });
    })());
  }
  const onAbort = () => {
    void dispose();
  };
  context.signal.addEventListener('abort', onAbort, { once: true });
  if (context.signal.aborted) await dispose();
  return { dispose };
}
