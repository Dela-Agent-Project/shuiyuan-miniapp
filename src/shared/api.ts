import type {
  ShuiyuanBookmarkItem,
  ShuiyuanCounts,
  ShuiyuanFeed,
  ShuiyuanNotificationItem,
  ShuiyuanPost,
  ShuiyuanSiteStructure,
  ShuiyuanTopicDetail,
  ShuiyuanTopicLink,
  ShuiyuanTopicPage,
  ShuiyuanUpload,
} from './shuiyuan';

/** 页面与 Node 共用的业务接口。只传普通数据，不包含宿主对象或账号密钥。 */
export interface ForumApi {
  siteStructure(): Promise<ShuiyuanSiteStructure>;
  topics(input: { feed: ShuiyuanFeed; moreUrl?: string }): Promise<ShuiyuanTopicPage>;
  topic(input: { id: number; postNumber?: number }): Promise<ShuiyuanTopicDetail>;
  posts(input: { topicId: number; postIds: number[] }): Promise<ShuiyuanPost[]>;
  locatePost(id: number): Promise<ShuiyuanTopicLink>;
  bookmarks(): Promise<ShuiyuanBookmarkItem[]>;
  messages(): Promise<ShuiyuanTopicPage>;
  notifications(): Promise<ShuiyuanNotificationItem[]>;
  markNotificationsRead(): Promise<void>;
  counts(): Promise<ShuiyuanCounts>;
  reply(input: { topicId: number; raw: string; replyToPostNumber?: number }): Promise<ShuiyuanPost>;
  upload(input: { fileName: string; base64: string }): Promise<ShuiyuanUpload>;
  message(input: { to: string[]; title: string; raw: string }): Promise<number>;
  setBookmarked(input: { topicId: number; on: boolean }): Promise<boolean>;
  setLiked(input: { postId: number; liked: boolean }): Promise<void>;
}
