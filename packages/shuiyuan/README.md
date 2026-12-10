# 水源 · Shuiyuan for MiniMax Code

在 MiniMax Code 中浏览、搜索和阅读水源社区。界面与数据处理复制、改编自 [Dela](https://github.com/Chang-Yo/Dela)，独立安装和运行。

这是社区项目，与水源社区、MiniMax 官方无隶属关系。当前版本 **0.4.0**，采用 **GPL-3.0-only**。

## 安装

需要 **MiniMax Code 桌面版 3.1.20 或更新版本**、本地会话，以及本人可用的水源账号。当前在 Windows 上验证；macOS 只在运行期间保留授权，尚未实机验证。

1. 打开 MiniMax Code 的插件页，点击「创建」。
2. 在「轻应用 / Mini App」下选择「从 Git 仓库导入」。
3. 粘贴下面的**插件目录链接**，完成导入：

   ```text
   https://github.com/Dela-Agent-Project/shuiyuan-miniapp/tree/main/packages/shuiyuan
   ```

4. 从轻应用列表打开「水源 · Shuiyuan」，或在本地会话中说「打开水源社区」。

安装包已经包含页面和 Node 后端，不需要运行 `npm install`。GitHub 导入方式见 [MiniMax 官方安装说明](https://github.com/MiniMax-AI/MiniMax-Code-MiniApps/blob/main/README.zh-CN.md#2-安装)。

也可以从 [Releases](https://github.com/Dela-Agent-Project/shuiyuan-miniapp/releases) 下载 `shuiyuan-<版本>.zip`，解压后把完整的 `shuiyuan` 文件夹复制到 MiniMax 的 `<dataDir>/plugins/` 下，保留 `.minimax-plugin` 隐藏目录，再重启客户端。默认 `<dataDir>` 是用户主目录下的 `.minimax`。更新时使用相同插件 ID `shuiyuan`，保留宿主的应用数据目录。

## 登录与授权

1. 点击「登录并授权」，打开水源官方授权页。
2. 在官网登录，核对应用名 **Shuiyuan for MiniMax Code** 和 `read,write` 权限，由本人确认。
3. 将水源页面给出的整段加密验证内容粘贴回 App，点击「绑定」。

验证内容只粘贴到 App 的绑定框。密码、验证内容和 API key 不应出现在聊天、Issue 或截图中。

旧版只读授权会继续使用，账号旁会显示权限。需要互动时，可以在账号菜单断开并撤销旧授权，再重新授权。旧版设备验证码流程仍由后端兼容，当前界面默认使用粘贴验证内容的方式。

## 功能

- 最新、精品、分类、标签、搜索和列表翻页。
- 连续阅读、前后补楼、按楼层跳转、引用跳转，返回列表时保留滚动位置。
- 水源图片、图片放大、自定义表情、深浅主题。
- 收藏列表、私信会话、通知、未读计数。
- 回复、楼层引用、点赞、收藏、发私信、上传附件、标记通知已读，需要写权限。
- 全帖 Markdown 下载，图片与附件保留原站链接。

音视频、外站图片和嵌入内容可通过「打开原帖」查看。已点赞的帖子需要到原站撤销点赞。Dela 的工作台和后台抓取没有迁入。

## 与 Agent 一起使用

安装包同时包含界面、一个托管 MCP 服务器和 `shuiyuan:shuiyuan` Skill，无需另填端口或密钥。在本地会话中 `@` 选中「水源 · Shuiyuan」，然后发送请求，例如「搜索水源上的选课经验」或「总结这个水源帖子：……」。宿主会启动服务并连接 MCP；只安装或启用插件不会启动服务。

MCP 与界面共用已授权账号。未登录时，工具会提示先打开 Mini App，由本人完成授权。Skill 参考 Dela 的水源流程，指导模型检索、按楼层分批阅读和引用原帖。

| 工具                       | 用途                                                        |
| -------------------------- | ----------------------------------------------------------- |
| `shuiyuan_status`          | 检查本机绑定状态，不返回授权内容                            |
| `search_shuiyuan_topics`   | 搜索及翻页                                                  |
| `list_shuiyuan_topics`     | 最新、精品、分类和标签列表                                  |
| `list_shuiyuan_categories` | 分类 ID 和标签                                              |
| `read_shuiyuan_topic`      | 读取帖子与第一批楼层                                        |
| `read_shuiyuan_posts`      | 按内部 ID 补读，每次最多 50 条                              |
| `link_shuiyuan_topic`      | 向用户指定的已存在目录导出 Markdown，新建子目录，不覆盖文件 |

前六个工具只查询数据。导出工具只向本地写文件，图片、附件保留在线链接。回复、点赞、收藏、私信发送和上传继续在界面操作。打包与托管方式见 [MiniMax 官方说明](https://agent.minimaxi.com/docs/miniapp/authors/agent)。

## Data & access

水源 API key 代表账号的访问权限；有写权限时，也能以该账号回复、点赞或发送私信。请只向自己信任的应用授权。应用通过水源 User API Key 协议连接账号，不保存水源密码。

- Windows 授权使用系统 DPAPI 加密，保存在宿主 `context.dataDir/credential.dpapi`，绑定当前 Windows 用户。macOS 不写入授权文件。
- API key 和临时私钥留在后端，页面只收到用户名、权限和连接状态。日志不记录密钥、验证内容或帖子正文。
- 认证头只发送给 `https://shuiyuan.sjtu.edu.cn`。图片还允许其 `shuiyuan.s3.jcloud.sjtu.edu.cn` 存储域名，跳转到存储域名时移除认证头。
- 正文经过 DOMPurify 清理，在隔离 iframe 中显示。正文无法访问外层账号接口或 Mini App SDK；图片由受限代理读取，单张上限 12 MB，附件上传上限 20 MB。
- 已读时间保存在页面本地存储；草稿、上传地址和帖子缓存只在本次运行保留。断开账号会清除当前界面数据。
- 应用没有申请主动运行 Agent、Connector 或聊天读取权限。**模型调用 MCP 后，返回的帖子内容会进入当前对话。** 工具只访问当前账号可见的内容；不要将无关的私密帖子用于对话或分享。账号密钥和授权验证内容不会通过 MCP 返回。
- MCP 使用 Mini App 的同一 Node 服务和宿主端口鉴权，不另开服务。导出只在用户选择的本地目录新建文件，导出的内容由用户自行保管。

## 开发

使用 Node.js 24，版本见 `.node-version`。在仓库根目录执行：

```sh
npm ci
npm run check
npm run build
npm run package
npm run verify:package
```

源码在 `src/`，**可直接导入的成品在 `packages/shuiyuan/`**。后者随源码一起提交，GitHub 自动检查会重新构建并确认两者一致。React、Vite、Tailwind 和 CodeMirror 是本项目的选择；代码检查与格式化使用 TypeScript、Oxlint 和 Oxfmt。

文件结构、更新步骤见 [开发说明](docs/development.md)，Dela 来源和模块边界见 [架构说明](docs/architecture.md)。修改后先运行 `npm run format`，再执行上面的检查和构建命令。

## Tested environment

最低需要 MiniMax Code 3.1.20。2026-12-10 在 Windows、MiniMax Code 3.1.24、Node.js 24.21.0 上验证了登录、最新/精品列表、搜索、帖子阅读、图片预览、楼层跳转和返回列表。自动检查覆盖字段解析、授权加解密、旧授权兼容、凭据保存及正文隔离；MCP 使用旧协议 HTTP 客户端验证工具发现、共用授权、翻页、分批读帖、本地导出和断开后拒绝访问，测试均使用虚构数据。

同日在桌面端将已有应用更新到 0.4.0，随后通过 `@水源` 验证了 7 个 MCP 工具发现、`shuiyuan:shuiyuan` Skill 加载和状态工具调用，原有本机账号绑定得到保留。这次 MCP 实机检查只调用状态工具，未读取真实帖子或写入社区。

回复、点赞、收藏、私信发送和附件上传的真实写入，以及完整 Markdown 导出，还需要账号本人验收。构建会提示主脚本超过 500 kB，目前保留该提示。

## 许可证与来源

本项目按 [GNU GPL v3 only](LICENSE) 发布。完整对应源码、构建脚本和依赖锁文件都在 [本仓库](https://github.com/Dela-Agent-Project/shuiyuan-miniapp)；每个 Release 的 `v<版本>` 标签及 Source code 下载对应同版本安装包。

Dela 的原有作者贡献、beautiful-ui 的 MIT 许可和 npm 依赖许可均予以保留，见 [NOTICE](NOTICE)、[LICENSES](LICENSES) 及安装包中的 `THIRD_PARTY_NOTICES.txt`。

官方文档核对日期：2026-12-10。

- [Mini App 概览](https://code.minimax.cn/docs/miniapp/overview)
- [包结构与清单](https://agent.minimaxi.com/docs/miniapp/authors/package)
- [Node 运行时](https://agent.minimaxi.com/docs/miniapp/authors/node-runtime)
- [页面接口](https://agent.minimaxi.com/docs/miniapp/reference/client-api)
- [安全模型](https://agent.minimaxi.com/docs/miniapp/host/security)
- [Discourse User API Key 规范](https://meta.discourse.org/t/user-api-keys-specification/48536)
