# 安全说明

- 不要在前端暴露 API Key。
- 公网入口必须使用 HTTPS（Cloudflare Tunnel 默认提供 HTTPS）。
- VPS API 必须校验 `X-API-Key`。
- 生产环境建议设置防火墙。
- 可选只允许 Cloudflare 来源访问 VPS。
- 严格限制上传文件大小。
- 严格限制图片 MIME 类型。
- 不返回异常堆栈给用户。
- 日志不要输出密钥。
- 可选增加限流与防刷策略。
