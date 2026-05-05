# apps/web（Cloudflare Pages 前端 + Functions）

## 说明

本项目中的“Worker”就是 `functions/` 目录里的 Pages Functions，
不需要单独再创建一个 Worker 项目。

## 本地构建与部署

```bash
cd apps/web
npm install
npm run build
npm run pages:deploy
```

## 环境变量（传参）

### 非敏感变量（写在 `wrangler.toml` 的 `[vars]`）

```toml
[vars]
OCR_PROVIDER = "vps"
VPS_OCR_URL = "https://ocr_latex.ygkkk2302.dpdns.org"
```

### 敏感变量（写在 Pages Secret）

```bash
npx wrangler pages secret put VPS_OCR_API_KEY --project-name latex-ocr-editor
```

## 验证

```bash
curl -X POST https://<你的-pages-域名>/api/ocr -F "image=@formula.png"
```

## 避免误用 Cloudflare AI

1. 删除 `wrangler.toml` 中 `[ai]` 绑定。
2. 不配置 `CLOUDFLARE_AI_MODEL`。
3. 保持 `OCR_PROVIDER=vps`。
4. 重新执行 `npm run pages:deploy`。