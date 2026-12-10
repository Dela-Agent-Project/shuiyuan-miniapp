import { openExternal } from '../api';
import { useEffect, useRef, useState } from 'react';
import { mediaUrl } from '../../shared/media';
import { useRootFontSize } from './hooks/root-font-size';
import { useFrameMessages } from './hooks/use-frame-messages';
import { cn } from './lib/cn';
import { htmlFrameDocument, type HtmlFrameDocumentOptions } from './lib/html-frame-document';
import { openLightbox } from './lightbox';

type FrameMessage = {
  source?: unknown;
  height?: unknown;
  href?: unknown;
  src?: unknown;
  alt?: unknown;
  top?: unknown;
  id?: unknown;
};

/**
 * 所有外部网页（邮件、通知、帖子、作业描述、HTML 文件）的唯一出口。沙箱只给 allow-scripts：
 * 不透明源让外层摸不到内部，内部也摸不到外层，二者只经 postMessage 交换上报的事实。
 * 不透传 iframe 的原生 props，调用方改不了沙箱。
 */
function HtmlFrame({
  html,
  title,
  className,
  fill = false,
  initialHeight = 240,
  initialScroll,
  onScroll,
  onLink = openExternal,
  ...options
}: HtmlFrameDocumentOptions & {
  html: string;
  title: string;
  className?: string;
  /** 撑满容器、在内部滚动；否则随内容增高，由外层滚动。 */
  fill?: boolean;
  initialHeight?: number;
  initialScroll?: () => number;
  onScroll?: (top: number) => void;
  onLink?: (url: string) => void;
}) {
  const frameRef = useRef<HTMLIFrameElement>(null);
  const [height, setHeight] = useState(initialHeight);
  const rootSize = useRootFontSize();
  const document = htmlFrameDocument(html, { ...options, rootSize, fill });
  const media = useRef<{
    controller: AbortController;
    pending: Map<string, Promise<Blob>>;
    blobs: Set<string>;
  } | null>(null);
  useEffect(() => {
    const scope = {
      controller: new AbortController(),
      pending: new Map<string, Promise<Blob>>(),
      blobs: new Set<string>(),
    };
    media.current = scope;
    return () => {
      scope.controller.abort();
      for (const url of scope.blobs) URL.revokeObjectURL(url);
      if (media.current === scope) media.current = null;
    };
  }, [document]);

  // MiniMax authenticates requests made by its page. Keep the opaque post frame isolated,
  // and pass it only bitmap blobs fetched by the outer page from the allowlisted proxy.
  async function readImage(source: string) {
    const scope = media.current;
    if (!scope) throw new Error('正文已关闭');
    const url = new URL(source);
    if (
      url.origin !== window.location.origin ||
      url.pathname !== '/api/media' ||
      !mediaUrl(url.searchParams.get('url') ?? '')
    )
      throw new Error('图片地址无效');
    let pending = scope.pending.get(url.href);
    if (!pending) {
      pending = fetch(url, {
        signal: AbortSignal.any([scope.controller.signal, AbortSignal.timeout(25000)]),
      }).then(async (response) => {
        if (!response.ok || !response.headers.get('content-type')?.startsWith('image/'))
          throw new Error('图片暂时无法读取');
        const bytes = await response.blob();
        scope.controller.signal.throwIfAborted();
        if (bytes.size > 12 * 1024 * 1024) throw new Error('图片超过 12 MB');
        return bytes;
      });
      scope.pending.set(url.href, pending);
    }
    return pending;
  }

  useFrameMessages((event) => {
    if (event.source !== frameRef.current?.contentWindow) return;
    const data = event.data as FrameMessage | null;
    if (data?.source === 'dela-frame-height' && typeof data.height === 'number')
      setHeight(Math.max(0, Math.ceil(data.height)));
    else if (data?.source === 'dela-frame-link' && typeof data.href === 'string') onLink(data.href);
    else if (
      data?.source === 'dela-frame-media' &&
      typeof data.id === 'string' &&
      typeof data.src === 'string'
    ) {
      const target = frameRef.current?.contentWindow;
      const scope = media.current;
      const reply = (blob: Blob | null) => {
        if (
          scope &&
          media.current === scope &&
          !scope.controller.signal.aborted &&
          target === frameRef.current?.contentWindow
        )
          target?.postMessage({ source: 'dela-frame-media-result', id: data.id, blob }, '*');
      };
      void readImage(data.src).then(reply, () => reply(null));
    } else if (
      data?.source === 'dela-frame-image' &&
      typeof data.src === 'string' &&
      typeof data.alt === 'string'
    )
      openLightbox(async () => {
        const scope = media.current;
        const bytes = await readImage(String(data.src));
        if (!scope || media.current !== scope || scope.controller.signal.aborted)
          throw new Error('正文已关闭');
        const url = URL.createObjectURL(bytes);
        scope.blobs.add(url);
        return url;
      }, data.alt);
    else if (data?.source === 'dela-frame-scroll' && typeof data.top === 'number')
      onScroll?.(data.top);
  });

  return (
    <iframe
      className={cn('block w-full border-0', fill && 'h-full', className)}
      data-slot="html-frame"
      onLoad={(event) => {
        if (initialScroll)
          event.currentTarget.contentWindow?.postMessage(
            { source: 'dela-frame-scroll-to', top: initialScroll() },
            '*',
          );
      }}
      ref={frameRef}
      referrerPolicy="no-referrer"
      sandbox="allow-scripts"
      srcDoc={document}
      style={fill ? undefined : { height }}
      title={title}
    />
  );
}

export { HtmlFrame };
