# 公式识别与编辑平台（最新需求 Prompt）

本文档用于约束项目当前阶段的实现方向，按“可上线、可复现、低成本”优先。

## 1. 项目目标

构建一个可在线运行的 LaTeX 公式识别与编辑网站：
- 用户上传截图或直接粘贴图片后，识别为 LaTeX。
- 支持在线预览、编辑、复制、历史记录。
- 支持导出渲染结果为 PNG 图片。
- 前端部署在 Cloudflare Pages，后端 OCR 部署在自有 VPS。

## 2. 技术路线（以实际开发结论为准）

- 前端：`apps/web`（React + Vite + TypeScript）。
- 边缘函数：Cloudflare Pages Functions（`/api/ocr`）。
- OCR 后端：`services/ocr-vps`（FastAPI + Pix2Text + onnxruntime）。
- 公网接入：Cloudflare Tunnel 优先。
- 低配 CPU VPS 优先方案：Pix2Text，不使用原版 pix2tex。

## 3. 成本与安全约束

- 默认 OCR 提供方固定为 `vps`。
- 为避免误调用 Cloudflare AI 产生费用：
1. 移除 `apps/web/wrangler.toml` 的 `[ai]` 绑定。
2. 不配置 `CLOUDFLARE_AI_MODEL`。
3. 保持 `OCR_PROVIDER=vps`。
4. 修改后必须重新部署 Pages。

## 4. 功能要求

前端核心功能：
1. 图片上传（PNG/JPEG/WebP）。
2. 粘贴识别（Ctrl/Cmd+V + 按钮读取剪贴板）。
3. OCR 触发与结果展示。
4. LaTeX 编辑（CodeMirror）。
5. KaTeX 预览。
6. 复制 LaTeX、复制 Markdown。
7. 导出预览为 PNG。
8. 最近历史记录（localStorage）。

后端核心能力：
1. `GET /health` 健康检查。
2. `POST /ocr` 识别接口。
3. `X-API-Key` 认证。
4. 输入大小与格式校验。

## 5. 部署要求

必须同时维护两套可用部署文档：
1. Podman 版（支持镜像加速、代理、可选构建期预下载模型）。
2. 无容器版（venv + systemd + cloudflared）。

并在文档中明确：
- Worker 实际就是 Pages Functions，不需要单独再建 Worker 项目。
- Cloudflare Pages 的“传参”方式：
  - 普通变量：`[vars]`（如 `OCR_PROVIDER`）
  - 密钥/域名：Pages Secret（如 `VPS_OCR_API_KEY`、`VPS_OCR_URL`——域名也不写进仓库，避免暴露真实服务器地址）

## 6. 排障文档要求

需要沉淀真实踩坑与修复步骤，至少覆盖：
1. 容器/进程启动即退出（Exited 1）。
2. `ModuleNotFoundError: requests`。
3. Pix2Text 模型下载失败（网络/代理问题）。
4. `401 Unauthorized`（API Key 不一致）。
5. 改了 `wrangler.toml` 但线上未生效（未重新部署）。
6. VPS 无法使用本地局域网代理（例如 `192.168.1.4:7890`）。

## 7. 文档与编码规范

- 文档以中文为主，命令可直接复制执行。
- 文件统一 UTF-8（建议无 BOM），避免乱码。
- 目录中保留“快速上手 + 详细部署 + 排障回溯”。