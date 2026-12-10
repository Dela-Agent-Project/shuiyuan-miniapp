# 代码来源与维护

本项目是独立 Mini App。复制基线：Dela `bcaa76dd1976f21567bfe8c644c00172098195f3`，复制日期 2026-12-10。源码来自 [Chang-Yo/Dela](https://github.com/Chang-Yo/Dela)。复制后由本项目独立维护，运行时不读取 Dela。

本次改编于 2026-12-10 完成，沿用 GPL-3.0-only。复制区域包含 ChangYo（Zhixi Hu）、DoroKnight 和 Uniseem 的贡献；基础设计变量中 beautiful-ui 的 MIT 许可另行保留。版权与依赖许可入口见 [NOTICE](../NOTICE)。

## 来源对应

| 本项目                                  | Dela 来源                                  | 修改原因                                                                           |
| --------------------------------------- | ------------------------------------------ | ---------------------------------------------------------------------------------- |
| `src/client/shuiyuan`                   | `src/sjtu/shuiyuan/view`                   | 保留信息流、阅读、楼层、草稿、互动；移除桌面专用判断，替换请求入口                 |
| `src/client/ui`                         | `src/ui` 中业务组件实际需要的文件          | 保留配色、组件、弹窗和图片查看，修复迁移后触发的无障碍规则                         |
| `src/client/editor/TextEditor.tsx`      | `src/modules/document/view/TextEditor.tsx` | 保留 CodeMirror 回复语义、中文输入和快捷键；去掉文件语言、工作台会话等无调用方功能 |
| `src/client/editor/MarkdownPreview.tsx` | Dela 回复预览的入口与样式                  | Markdown 转成 HTML 后使用同一隔离阅读器，不引入整个文档/聊天渲染模块               |
| `src/server/shuiyuan.ts`                | `src/sjtu/shuiyuan/main/api.ts`            | 保留数据结构、接口、字段转换；替换 Electron 凭据和网络请求                         |
| `src/shared/shuiyuan.ts`                | `src/sjtu/shuiyuan/contract.ts`            | 保留数据类型与帖子链接解析；去掉 Dela Bridge、工作台对象和模块注册                 |
| `src/client/shuiyuan/ExportDialog.tsx`  | Dela 的按楼层导出格式                      | 改为 Markdown 下载，保留线上资源链接                                               |

授权加密保存和 Mini App HTTP 生命周期使用本项目已有实现。原文件已被替换，没有保留另一套旧界面。

0.4.0 的 MCP 操作名、输入约束、分页和楼层批量读取参考同一基线下 `src/sjtu/shuiyuan/main/agent/skill/scripts`，Skill 参考其 `SKILL.md`。移除 Dela 的 Electron 脚本入口，改用 MCP 官方 TypeScript SDK。导出保留当前 Mini App 的在线资源链接方式，不复制 Dela 的项目注册与附件下载逻辑。

## 依赖方向

页面只通过 `client/api.ts` 发请求。Node 在 `server/index.ts` 验证输入，再调用水源接口。`server/mcp.ts` 仅接收同一个账号状态和只读业务方法，MCP 与页面共用数据缓存和授权；`server/export.ts` 负责新建本地 Markdown 文件。两侧只共用 `shared` 中的普通类型和少量纯函数。

`npm run boundaries` 会拒绝 client/server 相互导入、shared 反向依赖、Electron 导入和越过 src 的相对引用。`npm run check` 包含这项检查。没有添加 Manager、通用服务框架或 Dela 模块系统。

遇到问题先看对应文件：页面布局看 `client/shuiyuan`；水源返回字段变化看 `server/shuiyuan.ts`；授权和 429 看 `server/auth.ts`；MiniMax 启动问题看 `server/index.ts` 和两个官方清单。

## 复制时修正的问题

- 操作项可以没有 `count`，日期、标题、帖子流和搜索摘要可能缺省，采用 Dela 的兼容解析。
- 搜索下一页的 `page` 来自 URL 字符串，需要转换成数字。
- 创建私信成功后应打开 `topic_id`，不能把新回复的 `id` 当成主题 ID。
- 账号切换清除服务端结构缓存和未读计数缓存。
- 权限缺失时，后端在发送请求前拒绝写入；界面同步禁用相关操作。
- DOMPurify 升级至 3.5.1，不复制旧依赖的已知安全问题。
- 图片覆盖水源的 `/secure-uploads/` 路径。外层页面取回图片数据后传给隔离正文，由正文自行创建 Blob 地址；不能直接传外层 Blob 地址，否则浏览器会因来源隔离而拒绝加载。
- 按图片原有宽高预留显示比例，防止图片稍后加载时把跳转落点推到上一楼。

## 与 Dela 的差异

- 浏览器外部链接、HTTP 请求、DPAPI 保存替代 Electron 专用调用。
- 工作台「添加到项目」改为全帖 Markdown 下载，当前不打包图片和附件。
- 外站媒体、音视频、插件嵌入由原站显示。API key 不发送到外站。
- Dela 的七项查询与导出能力改为托管 MCP，未迁入后台抓取、设置系统和跨模块注册。
- 旧只读授权继续可用；重新授权才申请读写权限，更新程序不会自动撤销或替换账号。

## 后续维护

更新 MiniMax 时先核对官方清单、Node 生命周期和页面接口，再跑成品验证。水源变更主要集中到 `server/shuiyuan.ts` 和媒体/正文处理。Dela 的新修复需要人工比较后复制，不能直接跨项目导入。

复制页面的好处是沿用已经打磨的阅读交互；代价是两边以后不会自动同步。每次同步应更新此处的提交号和改编清单，并保留解析、授权兼容及 HTML 隔离的回归测试。
