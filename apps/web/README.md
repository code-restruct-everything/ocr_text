# apps/web（Cloudflare Pages 前端 + Functions）

## 说明

本项目中的“Worker”就是 `functions/` 目录里的 Pages Functions，
不需要单独再创建一个 Worker 项目。

## 本地构建与部署

首次部署，或者环境变量/Secret 有改动，先看下面"环境变量"一节配置好，**再**跑这几条（Secret/`[vars]` 是部署时绑定的，改了不重新部署不会生效）：

```bash
cd apps/web
npm install
npm run build
npm run pages:deploy
```

## 环境变量（传参）

### 非敏感、和部署无关的变量（写在 `wrangler.toml` 的 `[vars]`，会提交进仓库）

```toml
[vars]
OCR_PROVIDER = "vps"
```

### 域名/密钥类变量（写在 Pages Secret，不进仓库）

`VPS_OCR_URL` 虽然不是密钥，但也用 Secret 存，避免把真实服务器域名提交进代码仓库：

```bash
npx wrangler pages secret put VPS_OCR_URL --project-name latex-ocr-editor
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