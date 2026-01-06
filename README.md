# Link Text Parser (Chrome Extension, MV3)

一个 Manifest V3 的 Chrome 扩展：在链接上右键触发菜单，提取链接文本并发送到服务端解析（默认 mock），并通过系统通知或页面 toast 提示结果。

## 功能摘要

- 仅在链接上显示右键菜单项：**解析该链接文本**
- 优先使用 selection/linkText，兜底用 content script 记录的 `innerText`，再兜底 URL
- 支持 mock/real API 切换，统一错误处理
- 通知优先，失败时回退页面 toast

## 目录结构

```
src/
  assets/           # 图标
  background/       # service worker
  content/          # content script (toast + 右键目标缓存)
  utils/            # API / 配置 / 日志 / 类型
  manifest.json
scripts/
  build.mjs         # esbuild 打包脚本
```

## 开发与构建

```bash
npm i
npm run build
# 或
npm run watch
```

构建产物输出在 `dist/`，Chrome 加载该目录即可。

## Chrome 安装

1. 打开 `chrome://extensions/`
2. 开启开发者模式
3. 点击“加载已解压的扩展程序”，选择 `dist/`

## 验证步骤

- 右键普通文本：不出现菜单
- 右键链接：出现“解析该链接文本”
- 点击后先提示“正在解析…”
- 随机收到“解析成功/失败”提示（mock 模式）

## Mock / Real API

在 `src/utils/config.ts` 切换：

- `USE_MOCK: true` 使用 mock
- `USE_MOCK: false` 使用真实接口 `API_ENDPOINT`

请求格式：

```json
{
  "linkText": "OpenAI",
  "href": "https://openai.com",
  "pageUrl": "https://example.com",
  "timestamp": 1710000000000
}
```

成功响应：

```json
{ "ok": true, "result": { "summary": "xxx", "id": "abc123" } }
```

失败响应：

```json
{ "ok": false, "error": "Invalid link text" }
```

## Lint / Format / Typecheck

```bash
npm run lint
npm run format
npm run typecheck
```

## 说明

- 源码使用 alias `@/`，由 `tsconfig.json` 与 `esbuild` alias 支持。
- 产物中 import 由 esbuild 统一输出为 `.js`，可直接在 Chrome 中运行。
