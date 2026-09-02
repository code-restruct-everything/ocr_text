# 新手快速上手（中文）

目标：让你用最短路径把“前端 + OCR 后端”跑通。

## 第 1 步：先确认 VPS OCR 已可用

```bash
curl https://<你的-VPS-域名>/health
```

返回 `{"ok": true}` 说明后端活着。

## 第 2 步：配置 Cloudflare 传参（要在部署之前做）

非敏感变量放 `wrangler.toml`：

```toml
[vars]
OCR_PROVIDER = "vps"
```

域名和密钥都放 Secret（不写进仓库）。**Pages 项目必须已经存在**，`secret put` 不会帮你自动创建项目——如果是第一次部署或者项目被删了，先建空项目：

```bash
cd apps/web
npx wrangler pages project create latex-ocr-editor --production-branch main   # 项目已存在则跳过这条
npx wrangler pages secret put VPS_OCR_URL --project-name latex-ocr-editor
npx wrangler pages secret put VPS_OCR_API_KEY --project-name latex-ocr-editor
```

`secret put` 本身不会部署代码，只是把值存到 Cloudflare 项目配置里，下一步部署时才会真正生效。

## 第 3 步：部署 Pages（Functions 会一起发布）

```bash
npm install
npm run build
npm run pages:deploy
```

这一步之后，Functions 才真正拿到第 2 步设置的变量。以后每次改了变量/Secret，都要记得再跑一次这一步，不然线上不会变。

## 第 4 步：验证前端 API 代理

```bash
curl -X POST https://<你的-pages-域名>/api/ocr -F "image=@formula.png"
```

## 第 5 步：如果失败，按这个顺序排查

1. VPS `/health` 是否正常。
2. `VPS_OCR_API_KEY` 是否与 VPS `.env` 的 `OCR_API_KEY` 一致。
3. 是否改完配置后重新部署了 Pages。
4. 看 `docs/troubleshooting-log.md` 对照错误信息修复。