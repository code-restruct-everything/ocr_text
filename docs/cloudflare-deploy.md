# Cloudflare Pages / Functions 部署说明

## 1. 部署命令

```bash
cd apps/web
npm install
npm run build
npm run pages:deploy
```

## 2. 参数传递规则（重点）

你在 Dashboard 看到“此项目通过 wrangler.toml 管理变量”是正常提示。

- 普通变量：写在 `apps/web/wrangler.toml` 的 `[vars]`
- 机密变量：写在 Pages Secret

示例：

```toml
[vars]
OCR_PROVIDER = "vps"
VPS_OCR_URL = "your server ip:port"
```

```bash
npx wrangler pages secret put VPS_OCR_API_KEY --project-name latex-ocr-editor
```

## 3. 变量冲突优先级

同名变量不要同时在 `[vars]` 和 Secret 中都设置。
建议：

- `OCR_PROVIDER` 只放 `[vars]`
- `VPS_OCR_API_KEY` 只放 Secret

## 4. 避免产生 AI 费用

1. 删除 `wrangler.toml` 的 `[ai]` 绑定。
2. 不设置 `CLOUDFLARE_AI_MODEL`。
3. `OCR_PROVIDER` 固定为 `vps`。
4. 修改后重新部署 Pages。

## 5. 部署后验证

```bash
curl -X POST https://<你的-pages-域名>/api/ocr -F "image=@formula.png"
```
