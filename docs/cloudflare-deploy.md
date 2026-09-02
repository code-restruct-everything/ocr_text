# Cloudflare Pages / Functions 部署说明

## 0. 关于"部署"的一个关键点

`wrangler pages secret put`（改 Secret）和改 `wrangler.toml` 的 `[vars]` 都**不会自动生效**——Cloudflare Pages 的环境变量/Secret 是"部署时绑定"的：某次 `pages:deploy` 生成的版本，用的是**它被创建那一刻**项目上配置的值，不是实时读取。所以改完任何变量/Secret，**必须让 `pages:deploy` 是之后执行的最后一步**，才会生效；如果部署在前、改 Secret 在后，线上跑的还是没拿到新值的旧版本，需要再跑一次 `pages:deploy`。

## 1. 日常更新部署命令

```bash
cd apps/web
npm install
npm run build
npm run pages:deploy
```

改了代码但没改变量/Secret：直接跑这三条就够了。

## 2. 参数传递规则（重点）

你在 Dashboard 看到“此项目通过 wrangler.toml 管理变量”是正常提示。

- 不敏感、和具体部署无关的变量：写在 `apps/web/wrangler.toml` 的 `[vars]`（这个文件会提交进仓库）
- 域名、密钥这类因人而异或敏感的变量：一律用 Pages Secret，不写进 `wrangler.toml`，避免真实的服务器域名/IP 被提交进代码仓库

示例：

```toml
[vars]
OCR_PROVIDER = "vps"
```

```bash
npx wrangler pages secret put VPS_OCR_URL --project-name latex-ocr-editor
npx wrangler pages secret put VPS_OCR_API_KEY --project-name latex-ocr-editor
```

`VPS_OCR_URL` 不是传统意义上的"密钥"，但用 Secret 存的好处是它不会出现在仓库历史里——公开仓库时不会暴露你的后端服务器地址。Functions 代码读取 `env.VPS_OCR_URL` 时，Secret 和 `[vars]` 效果完全一样，不用改代码。

## 3. 变量冲突优先级

同名变量不要同时在 `[vars]` 和 Secret 中都设置，会导致行为不确定。
建议：

- `OCR_PROVIDER` 只放 `[vars]`
- `VPS_OCR_URL`、`VPS_OCR_API_KEY` 只放 Secret

## 4. 避免产生 AI 费用

1. 删除 `wrangler.toml` 的 `[ai]` 绑定。
2. 不设置 `CLOUDFLARE_AI_MODEL`。
3. `OCR_PROVIDER` 固定为 `vps`。
4. 修改后重新部署 Pages。

## 5. 部署后验证

```bash
curl -X POST https://<你的-pages-域名>/api/ocr -F "image=@formula.png"
```

## 6. 如果 Cloudflare 上的 Pages 项目被删了，怎么重建

删除项目会把该项目下的 `[vars]`、Secret、自定义域名绑定全部清空。按下面顺序重建——**先建项目、再设 Secret、最后才 deploy**，这样第一次真正跑起来的部署就已经带上了 Secret，不用因为顺序错了再多跑一次：

```bash
cd apps/web
npm install
npm run build

# 1. 先建空项目（这一步不产生部署，只是注册项目）
npx wrangler pages project create latex-ocr-editor --production-branch main

# 2. 再设置 Secret（项目已存在，Secret 才能挂上去）
npx wrangler pages secret put VPS_OCR_URL --project-name latex-ocr-editor
npx wrangler pages secret put VPS_OCR_API_KEY --project-name latex-ocr-editor

# 3. 最后才部署——这次生成的版本会带上刚设置的 Secret
npx wrangler pages deploy dist --project-name latex-ocr-editor
```

如果之前绑定过自定义域名：Cloudflare Dashboard → Pages → 新项目 → Custom domains → 重新添加。只用默认 `*.pages.dev` 域名的话跳过这步。

VPS 后端（Podman/Quadlet 起的服务）和 Cloudflare Pages 项目相互独立，删除/重建 Pages 项目不影响后端，不需要动 VPS 那边。
