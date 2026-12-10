export const FRAME_SCRIPT = `(() => {
  const post = (data) => parent.postMessage(data, '*');
  const linkOf = (event) => {
    const link = event.target.closest('a[href]');
    return link && !link.getAttribute('href').startsWith('#') ? link : null;
  };
  const reportLink = (event, link) => {
    event.preventDefault();
    post({ source: 'dela-frame-link', href: link.href });
  };
  document.addEventListener('click', (event) => {
    const image = event.target.closest('[data-dela-zoom]');
    if (image) {
      event.preventDefault();
      post({ source: 'dela-frame-image', src: image.dataset.delaZoom, alt: image.getAttribute('alt') ?? '' });
      return;
    }
    const link = linkOf(event);
    if (link) reportLink(event, link);
  });
  document.addEventListener('auxclick', (event) => {
    const link = event.button === 1 && linkOf(event);
    if (link) reportLink(event, link);
  });
  const lazy = new IntersectionObserver((entries) => {
    for (const { target, isIntersecting } of entries) {
      if (!isIntersecting) continue;
      post({ source: 'dela-frame-media', id: target.dataset.delaMediaId, src: target.dataset.delaLazy });
      lazy.unobserve(target);
    }
  });
  let nextMediaId = 0;
  const blobs = new Set();
  for (const image of document.querySelectorAll('img[data-dela-lazy]')) {
    image.dataset.delaMediaId = String(++nextMediaId);
    image.addEventListener('load', () => {
      if (image.naturalWidth) image.style.aspectRatio = image.naturalWidth + ' / ' + image.naturalHeight;
    });
    lazy.observe(image);
  }
  addEventListener('scroll', () => post({ source: 'dela-frame-scroll', top: scrollY }));
  addEventListener('message', (event) => {
    if (event.source !== parent) return;
    if (event.data?.source === 'dela-frame-scroll-to') scrollTo(0, event.data.top);
    if (event.data?.source === 'dela-frame-media-result') {
      const image = [...document.querySelectorAll('img[data-dela-media-id]')].find(item => item.dataset.delaMediaId === event.data.id);
      if (!image) return;
      if (event.data.blob instanceof Blob && event.data.blob.type.startsWith('image/')) {
        const url = URL.createObjectURL(event.data.blob);
        blobs.add(url);
        image.src = url;
      }
      else image.alt = '图片暂时无法读取，请打开原帖';
    }
  });
  addEventListener('pagehide', () => { for (const url of blobs) URL.revokeObjectURL(url); });
  const reportHeight = () => post({ source: 'dela-frame-height', height: document.body.scrollHeight });
  new ResizeObserver(reportHeight).observe(document.documentElement);
  reportHeight();
})();`;

export const FRAME_SCRIPT_HASH = "'sha256-tmSOJQYZl/lJwi04OajrDNPO+gYrPsxuCD1OVCMQ9/s='";
