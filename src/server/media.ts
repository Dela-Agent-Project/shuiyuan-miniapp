import { ORIGIN, mediaUrl } from '../shared/media';
export { ORIGIN, mediaUrl, proxyMedia } from '../shared/media';

// The key is attached to Shuiyuan requests only, including every redirect hop.
export function upstreamHeaders(
  url: URL,
  credential: { key: string; clientId: string },
): Record<string, string> {
  return url.origin === ORIGIN
    ? { 'User-Api-Key': credential.key, 'User-Api-Client-Id': credential.clientId }
    : {};
}

export async function fetchMedia(
  input: string,
  credential: { key: string; clientId: string },
  signal: AbortSignal,
  fetcher: typeof fetch = fetch,
) {
  let url = mediaUrl(input);
  if (!url) throw new Error('图片地址不在允许的水源资源范围内');
  for (let hop = 0; hop < 5; hop++) {
    const response: Response = await fetcher(url, {
      headers: upstreamHeaders(url, credential),
      redirect: 'manual',
      signal,
    });
    if ([301, 302, 303, 307, 308].includes(response.status)) {
      const location: string | null = response.headers.get('location');
      await response.body?.cancel();
      url = location ? mediaUrl(new URL(location, url).href) : null;
      if (!url) throw new Error('图片跳转到了不受支持的地址');
      continue;
    }
    const contentType = response.headers.get('content-type')?.split(';')[0].trim() ?? '';
    if (
      !response.ok ||
      !/^image\/(png|jpeg|gif|webp|avif|x-icon|vnd.microsoft.icon)$/.test(contentType)
    ) {
      await response.body?.cancel();
      throw new Error('水源没有返回可显示的图片');
    }
    if (Number(response.headers.get('content-length')) > 12 * 1024 * 1024) {
      await response.body?.cancel();
      throw new Error('图片超过 12 MB，请在原站查看');
    }
    const chunks: Uint8Array[] = [];
    let size = 0;
    if (!response.body) throw new Error('图片内容为空');
    for await (const chunk of response.body) {
      size += chunk.length;
      if (size > 12 * 1024 * 1024) throw new Error('图片超过 12 MB，请在原站查看');
      chunks.push(chunk);
    }
    return { bytes: Buffer.concat(chunks), contentType };
  }
  throw new Error('图片跳转次数过多');
}
