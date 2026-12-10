import { mkdtemp, realpath, stat, writeFile } from 'node:fs/promises';
import { isAbsolute, join } from 'node:path';
import { setTimeout } from 'node:timers/promises';
import TurndownService from 'turndown';
import { AppError } from './auth';
import type { ForumApi } from '../shared/api';

function onlineUrl(value: string | null): string | null {
  if (!value) return null;
  try {
    const url = new URL(value, 'https://shuiyuan.sjtu.edu.cn');
    if (!['http:', 'https:'].includes(url.protocol) || url.username || url.password) return null;
    return url.href.replace(/\(/g, '%28').replace(/\)/g, '%29');
  } catch {
    return null;
  }
}

export async function exportTopic(
  forum: Pick<ForumApi, 'topic' | 'posts'>,
  topicId: number,
  directory: string,
  signal: AbortSignal,
) {
  if (!isAbsolute(directory)) throw new AppError('导出需要用户指定一个已存在的本地绝对目录。');
  const parent = await realpath(directory).catch(() => {
    throw new AppError('导出目录不存在或无法访问。');
  });
  if (!(await stat(parent)).isDirectory()) throw new AppError('导出目标必须是目录。');
  signal.throwIfAborted();
  const topic = await forum.topic({ id: topicId });
  const posts = new Map(topic.posts.map((post) => [post.id, post]));
  const missing = topic.stream.filter((postId) => !posts.has(postId));
  for (let i = 0; i < missing.length; i += 100) {
    await setTimeout(3500, undefined, { signal });
    for (const post of await forum.posts({ topicId, postIds: missing.slice(i, i + 100) }))
      posts.set(post.id, post);
  }
  signal.throwIfAborted();
  if (!posts.size || topic.stream.some((postId) => !posts.has(postId)))
    throw new AppError('部分楼层无法读取，未生成导出文件。请稍后重试。', 502);

  const markdown = new TurndownService({ headingStyle: 'atx', codeBlockStyle: 'fenced' });
  markdown.addRule('safe-links', {
    filter: 'a',
    replacement(content, node) {
      const url = onlineUrl(node.getAttribute('href'));
      return url ? `[${content}](${url})` : content;
    },
  });
  markdown.addRule('online-images', {
    filter: 'img',
    replacement(_content, node) {
      const url = onlineUrl(node.getAttribute('src'));
      const alt = (node.getAttribute('alt') || '图片').replace(/[[\]\\\r\n]/g, ' ');
      return url ? `![${alt}](${url})` : '';
    },
  });
  markdown.addRule('omit-embedded-content', {
    filter(node) {
      return (
        ['SCRIPT', 'STYLE', 'IFRAME', 'SVG', 'OBJECT', 'EMBED'].includes(node.nodeName) ||
        (node.nodeName === 'IMG' && node.classList.contains('avatar')) ||
        node.classList.contains('quote-controls')
      );
    },
    replacement: () => '',
  });
  const url = `https://shuiyuan.sjtu.edu.cn/t/${topicId}`;
  const sections = [`# ${topic.title}`, `[水源原帖](${url})`, '图片和附件保留在线链接。'];
  for (const post of [...posts.values()].sort((a, b) => a.postNumber - b.postNumber)) {
    sections.push(
      `## 第 ${post.postNumber} 楼`,
      `${post.username} · ${post.createdAt} · [原楼](${url}/${post.postNumber})`,
      markdown.turndown(post.cooked),
    );
  }
  signal.throwIfAborted();
  const folder = await mkdtemp(join(parent, `shuiyuan-${topicId}-`));
  const path = join(folder, 'topic.md');
  await writeFile(path, sections.join('\n\n') + '\n', { encoding: 'utf8', flag: 'wx', signal });
  return { topicId, url, path, postsCount: posts.size, assets: 'online-links' };
}
