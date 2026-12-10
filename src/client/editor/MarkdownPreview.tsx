import { marked } from 'marked';
import { HtmlFrame } from '../ui/html-frame';
import { shuiyuanFrame } from '../shuiyuan/shuiyuan-html';

/** The standalone composer uses the same isolated HTML renderer as received posts. */
export function MarkdownPreview({
  text,
  resolveImage,
}: {
  text: string;
  resolveImage: (src: string, alt: string) => string | null;
}) {
  const renderer = new marked.Renderer();
  renderer.image = ({ href, title, text: alt }) => {
    const src = resolveImage(href, alt);
    if (!src) return '';
    const image = document.createElement('img');
    image.src = src;
    image.alt = alt;
    if (title) image.title = title;
    return image.outerHTML;
  };
  const html = marked.parse(text, { renderer, async: false });
  return (
    <div className="min-h-0 flex-1 overflow-auto border-y border-line p-5">
      <HtmlFrame
        {...shuiyuanFrame(document.documentElement.classList.contains('dark'))}
        html={html}
        title="回复预览"
      />
    </div>
  );
}
