export const ORIGIN = 'https://shuiyuan.sjtu.edu.cn';
const MEDIA_ORIGINS = new Set([ORIGIN, 'https://shuiyuan.s3.jcloud.sjtu.edu.cn']);

export function mediaUrl(input: string): URL | null {
  try {
    const url = new URL(input, ORIGIN);
    if (!MEDIA_ORIGINS.has(url.origin) || url.username || url.password) return null;
    // Prevent the image route from becoming an arbitrary authenticated API proxy.
    if (
      url.origin === ORIGIN &&
      !/^\/(uploads|secure-uploads|user_avatar|letter_avatar_proxy|images|emoji)\//.test(
        url.pathname,
      )
    )
      return null;
    return url;
  } catch {
    return null;
  }
}

export function proxyMedia(input: string): string | null {
  const url = mediaUrl(input);
  return url ? `/api/media?url=${encodeURIComponent(url.href)}` : null;
}
