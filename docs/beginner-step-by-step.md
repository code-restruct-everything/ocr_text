# 新手快速上手（中文）

目标：让你用最短路径把“前端 + OCR 后端”跑通。

## 第 1 步：先确认 VPS OCR 已可用

```bash
curl https://ocr_latex.ygkkk2302.dpdns.org/health
```

返回 `{"ok": true}` 说明后端活着。

## 第 2 步：部署 Pages（Functions 会一起发布）

```bash
cd apps/web
npm install
npm run build
npm run pages:deploy
```

## 第 3 步：配置 Cloudflare 传参

非敏感变量放 `wrangler.toml`：

```toml
[vars]
OCR_PROVIDER = "vps"
VPS_OCR_URL = "https://ocr_latex.ygkkk2302.dpdns.org"
```

敏感变量放 Secret：

```bash
npx wrangler pages secret put VPS_OCR_API_KEY --project-name latex-ocr-editor
```

## 第 4 步：验证前端 API 代理

```bash
curl -X POST https://<你的-pages-域名>/api/ocr -F "image=@formula.png"
```

## 第 5 步：如果失败，按这个顺序排查

1. VPS `/health` 是否正常。
2. `VPS_OCR_API_KEY` 是否与 VPS `.env` 的 `OCR_API_KEY` 一致。
3. 是否改完配置后重新部署了 Pages。
4. 看 `docs/troubleshooting-log.md` 对照错误信息修复。