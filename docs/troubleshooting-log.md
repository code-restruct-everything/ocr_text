# 排障回溯日志（基于真实问题）

## 1. 容器启动后闪退（Exited 1）

现象：容器几秒后退出。

排查：
```bash
podman logs <container-id>
# 若使用 Docker
docker logs <container-id>
```

## 2. `ModuleNotFoundError: No module named requests`

原因：`pix2text` 运行时依赖 `requests`，镜像未包含。

修复：
1. 确认 `services/ocr-vps/requirements.txt` 包含 `requests`。
2. 重新构建镜像并重启。

## 3. 模型下载失败（GitHub 拉取失败）

原因：网络不可达或代理配置不通。

修复：
1. 构建期传 `HTTP_PROXY/HTTPS_PROXY/ALL_PROXY`。
2. 使用 VPS 可访问的代理地址。
3. 可选在构建期预下载：`PRELOAD_PIX2TEXT_MODEL=1`。

## 4. `401 Unauthorized`

原因：请求头 `X-API-Key` 与后端 `OCR_API_KEY` 不一致。

修复：统一以下三处：
1. VPS `.env` 的 `OCR_API_KEY`
2. Pages Secret 的 `VPS_OCR_API_KEY`
3. 测试命令中的 `X-API-Key`

## 5. 改了 `wrangler.toml` 但线上没变化

原因：没有重新部署。

修复：再次执行：
```bash
cd apps/web
npm run pages:deploy
```

## 6. `192.168.1.4:7890` 代理不可用

原因：这是你本地局域网地址，云 VPS 通常无法直接访问。

修复：
1. 换成 VPS 可达的代理出口。
2. 或不走代理，改用可直连网络环境。

## 7. 如何确保不会调用 Cloudflare AI 计费

1. 删除 `[ai]` binding。
2. 不配置 `CLOUDFLARE_AI_MODEL`。
3. `OCR_PROVIDER=vps`。
4. 重部署后再验证接口返回来源。