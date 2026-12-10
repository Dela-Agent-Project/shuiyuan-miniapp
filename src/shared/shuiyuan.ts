export const SHUIYUAN_HOST = 'shuiyuan.sjtu.edu.cn';

export interface ShuiyuanTopicLink {
  readonly topicId: number;
  readonly postNumber?: number;
}

/** 识别 Discourse 的 /t/<id> 与 /t/<slug>/<id>/<post> 绝对链接。 */
export function shuiyuanTopicFromUrl(value: string): ShuiyuanTopicLink | null {
  try {
    const url = new URL(value);
    if (
      !['http:', 'https:'].includes(url.protocol) ||
      url.hostname !== SHUIYUAN_HOST ||
      url.username ||
      url.password
    )
      return null;
    const parts = url.pathname.split('/').filter(Boolean);
    if (parts[0] !== 't') return null;
    const idIndex = /^\d+$/.test(parts[1] ?? '') ? 1 : /^\d+$/.test(parts[2] ?? '') ? 2 : -1;
    if (idIndex < 0 || parts.length > idIndex + 2) return null;
    const topicId = Number(parts[idIndex]);
    const postNumber = /^\d+$/.test(parts[idIndex + 1] ?? '')
      ? Number(parts[idIndex + 1])
      : undefined;
    if (!Number.isSafeInteger(topicId) || topicId <= 0) return null;
    if (postNumber !== undefined && (!Number.isSafeInteger(postNumber) || postNumber <= 0))
      return null;
    return postNumber === undefined ? { topicId } : { topicId, postNumber };
  } catch {
    return null;
  }
}

export interface ShuiyuanState {
  readonly connected: boolean;
  readonly username: string | null;
  readonly boundAt: string | null;
}

export interface ShuiyuanTopicSummary {
  readonly id: number;
  readonly title: string;
  readonly excerpt: string | null;
  readonly categoryId: number | null;
  readonly tags: readonly string[];
  readonly postsCount: number;
  readonly views: number | null;
  readonly likeCount: number | null;
  readonly createdAt: string;
  readonly lastPostedAt: string | null;
  readonly pinned: boolean;
  readonly closed: boolean;
  readonly bookmarked: boolean;
  readonly archetype: string;
  readonly lastPosterUsername: string | null;
  /** 楼主用户名与头像模板：posters[] 联查 topic_list 顶层 users[] 得到，可能缺省。 */
  readonly authorUsername: string | null;
  readonly authorAvatarTemplate: string | null;
}

export interface ShuiyuanTopicPage {
  readonly topics: readonly ShuiyuanTopicSummary[];
  /** Discourse `more_topics_url`；null 表示没有下一页。翻页时原样回传。 */
  readonly moreUrl: string | null;
}

export interface ShuiyuanPost {
  readonly id: number;
  readonly postNumber: number;
  readonly username: string;
  readonly name: string | null;
  readonly avatarTemplate: string | null;
  readonly createdAt: string;
  /** 服务端消毒后的楼层 HTML（cooked），渲染前仍走本应用沙箱管线。 */
  readonly cooked: string;
  readonly replyToPostNumber: number | null;
  readonly likeCount: number | null;
  /** 当前用户是否已点赞（actions_summary id=2 acted）。 */
  readonly liked: boolean;
  readonly yours: boolean;
}

export interface ShuiyuanTopicDetail {
  readonly id: number;
  readonly title: string;
  readonly categoryId: number | null;
  readonly tags: readonly string[];
  readonly postsCount: number;
  /** 最大楼号；删楼后会大于 postsCount，楼层进度按它换算。 */
  readonly highestPostNumber: number;
  readonly likeCount: number | null;
  readonly views: number | null;
  readonly createdAt: string;
  readonly lastPostedAt: string | null;
  readonly closed: boolean;
  readonly archetype: string;
  readonly bookmarked: boolean;
  /** 楼层 post id 全量；`posts` 为已加载的一段，不一定从头开始。 */
  readonly stream: readonly number[];
  readonly posts: readonly ShuiyuanPost[];
}

export interface ShuiyuanCategory {
  readonly id: number;
  readonly name: string;
  readonly slug: string;
  readonly color: string;
  readonly parentId: number | null;
  readonly topicCount: number | null;
}

export interface ShuiyuanTag {
  readonly name: string;
  readonly topicCount: number | null;
}

/** 站点自定义 emoji（site.json custom_emoji）；标题里内联为远程图片。 */
export interface ShuiyuanCustomEmoji {
  readonly name: string;
  readonly url: string;
}

export interface ShuiyuanSiteStructure {
  readonly categories: readonly ShuiyuanCategory[];
  readonly tags: readonly ShuiyuanTag[];
  readonly customEmoji: readonly ShuiyuanCustomEmoji[];
}

export interface ShuiyuanNotificationItem {
  readonly id: number;
  readonly type: number;
  readonly count: number;
  readonly read: boolean;
  readonly highPriority: boolean;
  readonly createdAt: string;
  readonly topicId: number | null;
  readonly postNumber: number | null;
  readonly fancyTitle: string | null;
  readonly displayUsername: string | null;
  readonly originalPostId: number | null;
}

export interface ShuiyuanBookmarkItem {
  readonly id: number;
  readonly topicId: number;
  readonly title: string;
  readonly excerpt: string | null;
  readonly createdAt: string;
  readonly linkedPostNumber: number | null;
}

export type ShuiyuanFeed =
  | { readonly kind: 'latest' }
  | { readonly kind: 'featured' }
  | { readonly kind: 'category'; readonly categoryId: number }
  | { readonly kind: 'tag'; readonly tag: string }
  | { readonly kind: 'search'; readonly query: string };

export interface ShuiyuanCounts {
  readonly notifications: number;
  readonly messages: number;
}

/** Composer 附件上传结果；shortUrl 为 upload:// 形态，可直接写进 Markdown。 */
export interface ShuiyuanUpload {
  readonly shortUrl: string;
  readonly url: string | null;
  readonly originalFilename: string | null;
  /** 图片的显示尺寸（Discourse thumbnail_width/height），写进 `![名|宽x高]` 供站点排版。 */
  readonly width: number | null;
  readonly height: number | null;
}
