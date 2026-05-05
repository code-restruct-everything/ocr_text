# LaTeX 公式识别平台

这是一个可上线的全栈项目：
- 前端与 API 中转：Cloudflare Pages + Pages Functions
- OCR 后端：VPS 上的 FastAPI + Pix2Text

## 快速入口

- 新手一步一步：`docs/beginner-step-by-step.md`
- Cloudflare 部署与传参：`docs/cloudflare-deploy.md`
- VPS 无 Docker 部署：`docs/vps-deploy-no-docker.md`
- VPS Docker 部署：`docs/vps-deploy.md`
- 端到端测试：`docs/end-to-end-test.md`
- 问题回溯与修复：`docs/troubleshooting-log.md`

## 架构

```text
浏览器
  -> Cloudflare Pages（前端）
  -> Pages Functions: POST /api/ocr
  -> VPS OCR API: POST /ocr (X-API-Key)
  -> Pix2Text
  -> 返回 LaTeX
```

## 当前推荐方案

1. OCR 后端部署到 VPS（FastAPI）。
2. 通过 Cloudflare Tunnel 暴露 HTTPS 地址（无需 Nginx 也可运行）。
3. Pages Functions 将图片转发到 VPS OCR。
4. 前端只调用 `/api/ocr`，不直连 VPS。

## 零意外收费建议

1. 在 `apps/web/wrangler.toml` 删除 `[ai]` 绑定。
2. 不设置 `CLOUDFLARE_AI_MODEL`。
3. `OCR_PROVIDER` 固定为 `vps`。
4. 每次配置变更后重新 `pages:deploy`。