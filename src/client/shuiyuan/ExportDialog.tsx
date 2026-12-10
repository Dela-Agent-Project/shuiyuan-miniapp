import { useEffect, useRef, useState } from 'react';
import { Download } from 'lucide-react';
import DOMPurify from 'dompurify';
import TurndownService from 'turndown';
import { errorMessage, shuiyuanClient } from '../api';
import { Button } from '../ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '../ui/dialog';
import type { ShuiyuanPost } from '../../shared/shuiyuan';

// Dela's per-floor Markdown layout; Mini App downloads a document instead of adding a workspace entry.
function markdownFor(topicId: number, title: string, posts: readonly ShuiyuanPost[]): string {
  const markdown = new TurndownService({ headingStyle: 'atx', codeBlockStyle: 'fenced' });
  const url = `https://shuiyuan.sjtu.edu.cn/t/${topicId}`;
  const sections = ['# ' + title, `[水源原帖](${url})`];
  for (const post of posts) {
    const doc = new DOMParser().parseFromString(DOMPurify.sanitize(post.cooked), 'text/html');
    doc
      .querySelectorAll('script,style,iframe,svg,img.avatar,.lightbox .meta,.quote-controls')
      .forEach((node) => node.remove());
    for (const element of doc.querySelectorAll('img[src],a[href]')) {
      const attr = element.tagName === 'IMG' ? 'src' : 'href';
      try {
        const address = new URL(element.getAttribute(attr)!, 'https://shuiyuan.sjtu.edu.cn');
        if (
          ['https:', 'http:'].includes(address.protocol) &&
          !address.username &&
          !address.password
        )
          element.setAttribute(attr, address.href);
        else element.removeAttribute(attr);
      } catch {
        element.removeAttribute(attr);
      }
    }
    sections.push(
      `## 第 ${post.postNumber} 楼`,
      `${post.username} · ${post.createdAt} · [原楼](${url}/${post.postNumber})`,
      markdown.turndown(doc.body.innerHTML),
    );
  }
  return sections.join('\n\n') + '\n';
}

export function ExportDialog({
  open,
  onClose,
  topicId,
  topicTitle,
}: {
  open: boolean;
  onClose: () => void;
  topicId: number | null;
  topicTitle: string;
}) {
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState('');
  const [error, setError] = useState<string | null>(null);
  const cancelled = useRef(false);
  useEffect(
    () => () => {
      cancelled.current = true;
    },
    [],
  );
  const download = async () => {
    if (!topicId) return;
    cancelled.current = false;
    setBusy(true);
    setError(null);
    setProgress('正在读取帖子…');
    try {
      const topic = await shuiyuanClient.topic({ id: topicId });
      const posts = new Map(topic.posts.map((post) => [post.id, post]));
      const missing = topic.stream.filter((id) => !posts.has(id));
      for (let i = 0; i < missing.length; i += 100) {
        if (cancelled.current) return;
        setProgress(`正在读取楼层 ${posts.size} / ${topic.stream.length}`);
        // Leave room for the site's foreground request budget during large exports.
        await new Promise((resolve) => setTimeout(resolve, 3500));
        if (cancelled.current) return;
        for (const post of await shuiyuanClient.posts({
          topicId,
          postIds: missing.slice(i, i + 100),
        }))
          posts.set(post.id, post);
      }
      if (cancelled.current) return;
      if (topic.stream.some((id) => !posts.has(id)))
        throw new Error('部分楼层未能读取，请稍后重试');
      const contents = markdownFor(
        topicId,
        topic.title,
        [...posts.values()].sort((a, b) => a.postNumber - b.postNumber),
      );
      const url = URL.createObjectURL(
        new Blob([contents], { type: 'text/markdown;charset=utf-8' }),
      );
      const link = document.createElement('a');
      link.href = url;
      link.download = `shuiyuan-${topicId}.md`;
      document.body.append(link);
      link.click();
      link.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 60000);
      onClose();
    } catch (reason) {
      if (!cancelled.current) setError(errorMessage(reason));
    } finally {
      setBusy(false);
    }
  };
  return (
    <Dialog
      open={open}
      onOpenChange={(value) => {
        if (!value) {
          cancelled.current = true;
          onClose();
        }
      }}
    >
      <DialogContent>
        <DialogHeader>
          <DialogTitle>导出 Markdown</DialogTitle>
          <DialogDescription>{topicTitle}</DialogDescription>
        </DialogHeader>
        <p className="text-sm text-ink-2">
          读取所有可见楼层，下载为 Markdown。图片和附件保留原站链接；较长的帖子需要一些时间。
        </p>
        {busy ? <output className="text-sm text-ink-3">{progress}</output> : null}
        {error ? (
          <p role="alert" className="text-sm text-danger">
            {error}
          </p>
        ) : null}
        <DialogFooter>
          <Button
            variant="outline"
            onClick={() => {
              cancelled.current = true;
              onClose();
            }}
          >
            取消
          </Button>
          <Button disabled={busy} onClick={() => void download()}>
            <Download className="size-4" />
            {busy ? '正在导出…' : '下载'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
