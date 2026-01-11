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
- 收到页面右上角提示，显示任务提交结果（状态与 taskId）

## 实际 API

- 配置：`src/utils/config.ts`（`API_ENDPOINT`、`DEFAULT_PATH`、`DEFAULT_TOOL`、`API_KEY`、`REQUEST_TIMEOUT_MS`）
- 请求体：

```json
{
  "link": "https://example.com/file",
  "path": "115",
  "tool": "RCLONE"
}
```

- 响应示例：

```json
{
  "code": 0,
  "message": "success",
  "requestId": "uuid",
  "data": { "taskId": "celery-task-id", "status": "QUEUED" }
}
```
- 扩展会自动附带 `X-REQUEST-ID`（32 位随机字符串），如配置了 `API_KEY` 会附带 `X-API-Key`。

## Lint / Format / Typecheck

```bash
npm run lint
npm run format
npm run typecheck
```

## 说明

- 源码使用 alias `@/`，由 `tsconfig.json` 与 `esbuild` alias 支持。
- 产物中 import 由 esbuild 统一输出为 `.js`，可直接在 Chrome 中运行。
