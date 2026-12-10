import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { test } from 'node:test';
import { JSDOM } from 'jsdom';
import { FRAME_SCRIPT, FRAME_SCRIPT_HASH } from '../src/shared/frame-script';

test('untrusted forum HTML is isolated; only the pinned script and approved media survive', async () => {
  const dom = new JSDOM('', { url: 'http://127.0.0.1:12345/' });
  Object.assign(globalThis, {
    window: dom.window,
    document: dom.window.document,
    DOMParser: dom.window.DOMParser,
    NodeFilter: dom.window.NodeFilter,
  });
  try {
    const { htmlFrameDocument } = await import('../src/client/ui/lib/html-frame-document');
    const { shuiyuanFrame } = await import('../src/client/shuiyuan/shuiyuan-html');
    const result = htmlFrameDocument(
      '<script>parent.miniapp.agent.run()</script><img src="/secure-uploads/original/4X/a/b/c/a.png" width="600" height="400" onerror="alert(1)"><img src="http://127.0.0.1:12345/api/auth/status"><a href="javascript:alert(1)">bad</a><a href="/t/123/80">楼层</a><iframe src="/api/auth/status"></iframe><form><input name="miniapp"></form><style>body{display:none}</style><p data-dela-zoom="/api/auth/status">safe</p>',
      { ...shuiyuanFrame(false), rootSize: 16 },
    );
    const document = new dom.window.DOMParser().parseFromString(result, 'text/html');
    assert.equal(document.querySelectorAll('script').length, 1);
    assert.equal(document.querySelector('script')?.textContent, FRAME_SCRIPT);
    assert.equal(
      FRAME_SCRIPT_HASH,
      `'sha256-${createHash('sha256').update(FRAME_SCRIPT).digest('base64')}'`,
    );
    assert.doesNotMatch(
      result,
      /parent\.miniapp|onerror|javascript:|<iframe|<form|<input|display:none/,
    );
    assert.equal(document.querySelector('p[data-dela-zoom]'), null);
    assert.equal(document.querySelectorAll('img').length, 1);
    assert.equal(document.querySelector('img')!.style.aspectRatio, '600 / 400');
    assert.match(
      document.querySelector('img')!.getAttribute('data-dela-lazy')!,
      /^http:\/\/127\.0\.0\.1:12345\/api\/media\?url=/,
    );
    assert.equal(document.querySelectorAll('a')[1].href, 'https://shuiyuan.sjtu.edu.cn/t/123/80');
    assert.match(
      document.querySelector('meta[http-equiv]')!.getAttribute('content')!,
      /default-src 'none'/,
    );
    assert.match(
      document.querySelector('meta[http-equiv]')!.getAttribute('content')!,
      /img-src data: blob:;/,
    );
  } finally {
    dom.window.close();
  }
});
