import type { ForumApi } from '../shared/api';
import type { AuthRequest, AuthState } from '../shared/auth';

export function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : '操作失败，请稍后重试';
}

async function request<T>(path: string, body?: unknown): Promise<T> {
  const response = await fetch(path, {
    ...(body === undefined
      ? {}
      : {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'X-Shuiyuan-Request': '1' },
          body: JSON.stringify(body),
        }),
    signal: AbortSignal.timeout(65000),
  });
  if (!response.headers.get('content-type')?.includes('application/json')) {
    throw new Error('页面连接已过期，请使用 MiniMax 工具栏刷新或重新打开水源');
  }
  const data: unknown = await response.json();
  if (!response.ok)
    throw new Error(
      typeof data === 'object' && data && 'error' in data
        ? String(data.error)
        : '请求失败，请稍后重试',
    );
  return data as T;
}

function call<K extends keyof ForumApi>(
  method: K,
  ...args: Parameters<ForumApi[K]>
): ReturnType<ForumApi[K]> {
  return request(`/api/forum/${method}`, { input: args[0] }) as ReturnType<ForumApi[K]>;
}

export function openExternal(value: string): void {
  const url = new URL(value);
  if (!['https:', 'http:'].includes(url.protocol) || url.username || url.password) return;
  window.open(url.href, '_blank', 'noopener,noreferrer');
}

const forum: ForumApi = {
  siteStructure: () => call('siteStructure'),
  topics: (input) => call('topics', input),
  topic: (input) => call('topic', input),
  posts: (input) => call('posts', input),
  locatePost: (id) => call('locatePost', id),
  bookmarks: () => call('bookmarks'),
  messages: () => call('messages'),
  notifications: () => call('notifications'),
  markNotificationsRead: () => call('markNotificationsRead'),
  counts: () => call('counts'),
  reply: (input) => call('reply', input),
  upload: (input) => call('upload', input),
  message: (input) => call('message', input),
  setBookmarked: (input) => call('setBookmarked', input),
  setLiked: (input) => call('setLiked', input),
};

export const shuiyuanClient = {
  ...forum,
  state: () => request<AuthState>('/api/auth/status'),
  startAuth: () => request<AuthRequest>('/api/auth/start', { mode: 'manual' }),
  bind: (payload: string) => request<AuthState>('/api/auth/bind', { payload }),
  unbind: () => request<AuthState>('/api/auth/disconnect', {}),
  openInBrowser: (id: number) => openExternal(`https://shuiyuan.sjtu.edu.cn/t/${id}`),
};
