# 开发与发布

源码和可安装包放在同一个 Git 仓库。MiniMax 的 GitHub 导入只读取已存在的运行文件，不会替用户构建，所以 `packages/shuiyuan` 必须随源码一同提交。

## 文件结构

```text
shuiyuan-miniapp/
├── .github/workflows/check.yml   # Windows 自动检查和成品一致性检查
├── .minimax-plugin/plugin.json   # 插件清单源文件
├── servers.mcp.json              # 托管 MCP 的占位地址，由宿主改写
├── skills/shuiyuan/SKILL.md       # 与应用一起安装的 Skill
├── miniapp/
│   ├── miniapp.json              # 官方运行清单源文件
│   ├── client/                   # 本机构建输出，不提交
│   └── node/server.mjs           # 本机构建输出，不提交
├── src/
│   ├── client/
│   │   ├── shuiyuan/             # 水源业务组件
│   │   ├── ui/                   # 实际用到的基础组件和样式
│   │   ├── editor/               # 回复编辑与预览
│   │   └── api.ts                # 页面请求与外部链接
│   ├── server/                   # 生命周期、授权、字段解析、媒体代理
│   └── shared/                   # 两侧共用的类型与纯函数
├── scripts/                      # 构建、打包、验证、依赖边界检查
├── tests/                        # 使用虚构数据的回归测试
├── packages/shuiyuan/            # 提交到 GitHub 的完整安装目录
│   ├── .minimax-plugin/plugin.json
│   ├── package.json              # 版本、许可、仓库地址及 mcode 声明
│   ├── servers.mcp.json
│   ├── skills/shuiyuan/SKILL.md
│   ├── icon-<内容摘要>.png
│   ├── miniapp/
│   │   ├── miniapp.json
│   │   ├── client/
│   │   └── node/server.mjs
│   ├── README.md
│   ├── LICENSE
│   ├── NOTICE
│   └── THIRD_PARTY_NOTICES.txt
├── docs/
├── LICENSES/
├── LICENSE
├── NOTICE
└── package.json
```

安装目录遵循 [MiniMax 官方包结构](https://github.com/MiniMax-AI/MiniMax-Code-MiniApps/blob/main/docs/package-contract.md)。`shuiyuan` 目录名与插件 ID 一致。`plugin.json` 引用 MCP 与 Skill；`miniapp.json.mcpEndpoints` 把同一个 MCP 挂到 `/mcp/shuiyuan`。MCP SDK 随 Node 产物打包，用户无需另装依赖。

## 本地修改

```sh
npm ci
npm run format
npm run check
npm run build
npm run package
npm run verify:package
```

`check` 包含 TypeScript、依赖边界检查、Oxlint、Oxfmt 和回归测试。依赖边界检查会拒绝页面引用后端、后端引用页面、共享目录依赖两侧，以及跨项目引用。

`build` 生成 `miniapp/client` 和 `miniapp/node`；`package` 复制运行产物与许可说明到 `packages/shuiyuan`，不复制 `node_modules`、开发输出或账号数据。不要直接编辑这些生成文件。图标从 `src/client/shuiyuan/shuiyuan-icon.tsx` 生成，文件名包含内容摘要，便于宿主更新缓存。

`verify:package` 使用独立临时数据目录启动成品，检查静态资源、未登录状态、MCP 握手和工具发现、Skill 文件、输入和请求来源校验、进程关闭。它不会读取本机 MiniMax 的账号数据，也不会向水源发送请求。可指定另一份包目录：

```sh
npm run verify:package -- /path/to/shuiyuan
```

在 MiniMax Code 的本地会话中提供 `packages/shuiyuan` 的绝对路径，请 Agent 使用 `miniapp publish`、`inspect`、`open` 本地安装和打开。

## 更新版本

1. 用 `npm version <版本> --no-git-tag-version` 同步 `package.json` 和锁文件，再更新 `.minimax-plugin/plugin.json` 的同一版本号及 README。
2. 运行格式化、检查、构建、打包与成品验证。打包脚本会拒绝版本号不一致。
3. 检查并提交源码与 `packages/shuiyuan`。GitHub Actions 会在 Windows 上重复检查、构建，并在生成结果与已提交包不同时报错。
4. 为通过检查的提交创建 `v<版本>` 标签及 GitHub Release。安装 ZIP 的顶层是 `shuiyuan/`，必须包含 `.minimax-plugin` 隐藏目录。Release 附带的同标签 Source code 是对应源码入口。

不要上传 `.env`、`credential.dpapi`、会话日志、真实帖子缓存或截图中的账号信息。运行数据属于宿主的 `context.dataDir`，不属于发布目录。

首次发布使用 MiniMax 官方社区仓库的 `scripts/validate.mjs` 校验安装目录，校验器版本为 `b00781f135fc11b2bd0fe20559d154f70c9eba1f`。后续宿主升级时，先核对官方文档和校验器，再更新本项目。
