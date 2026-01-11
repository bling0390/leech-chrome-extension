# Web API 文档

- Base URL: `http://<host>:8000`
- Auth: 可选 `X-API-Key: <API_KEY>`（设置 `API_KEY` 环境变量时必需）
- Request ID: 可选 `X-REQUEST-ID: <uuid>`（不传则服务端生成，并在响应头回传）
- Idempotency: 可选 `X-IDEMPOTENCY-KEY: <unique-key>`，命中后直接返回已存在的 task

## POST /leech
提交解析并入队下载任务

### Headers
- `Content-Type: application/json`
- `X-API-Key`（可选，开启 API_KEY 时必填）
- `X-REQUEST-ID`（可选）
- `X-IDEMPOTENCY-KEY`（可选，开启幂等）

### Request Body
```json
{
  "link": "https://example.com/file",
  "path": "115",
  "tool": "RCLONE"
}
```
- link: 必填，http/https/magnet，长度 <= 4096
- path: 可选，默认 `115`
- tool: 可选，默认 `RCLONE`

### Success Response 200
```json
{
  "code": 0,
  "message": "success",
  "requestId": "f3b7c4e4-0f7c-4f92-9c1e-2a8a5b75e6a2",
  "data": {
    "taskId": "celery-task-id",
    "status": "QUEUED"
  }
}
```

### Error Responses
- 400: `PARSE_FAILED` 或 `BAD_REQUEST`
- 401: `UNAUTHORIZED`
- 503: `QUEUE_UNAVAILABLE`
- 500: `INTERNAL_ERROR`
```json
{
  "code": 10000,
  "message": "Failed to parse link",
  "requestId": "uuid",
  "data": { "errors": [ { "field": "link", "reason": "..." } ] }
}
```

### curl 示例（完整）
```bash
curl -X POST http://localhost:8000/leech \
  -H 'Content-Type: application/json' \
  -H 'X-API-Key: your_api_key' \
  -H 'X-REQUEST-ID: demo-req-123' \
  -H 'X-IDEMPOTENCY-KEY: demo-123' \
  -d '{
    "link":"https://example.com/file",
    "path":"115",
    "tool":"RCLONE"
  }'
```

### curl 示例（最简）
```bash
curl -X POST http://localhost:8000/leech \
  -H 'Content-Type: application/json' \
  -d '{"link":"https://example.com/file"}'
```

## GET /healthz
健康检查
```json
{
  "code": 0,
  "message": "success",
  "requestId": "uuid",
  "data": { "status": "ok" }
}
```
