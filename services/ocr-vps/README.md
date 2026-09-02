# services/ocr-vps（FastAPI + Pix2Text）

## 1. 运行前准备

```bash
cd services/ocr-vps
cp .env.example .env
```

`.env` 最少建议配置：

```env
OCR_API_KEY=change-this-to-a-long-random-secret
MAX_IMAGE_MB=5
OCR_PROVIDER=pix2text
OCR_DEVICE=auto
```

## 2. Podman 方式启动

```bash
podman compose up -d --build
podman compose logs -f
```

如果没有 `podman compose` 子命令，可安装 `podman-compose` 后使用 `podman-compose up -d --build`。

## 3. 换源与代理加速（构建期）

支持的 build args：
- `APT_MIRROR`、`APT_SECURITY_MIRROR`
- `PIP_INDEX_URL`、`PIP_TRUSTED_HOST`
- `PRELOAD_PIX2TEXT_MODEL`
- `HTTP_PROXY`、`HTTPS_PROXY`、`ALL_PROXY`、`NO_PROXY`

示例：

```bash
export PRELOAD_PIX2TEXT_MODEL=1
export HTTP_PROXY=http://<可从VPS访问的代理>:7890
export HTTPS_PROXY=http://<可从VPS访问的代理>:7890
export ALL_PROXY=http://<可从VPS访问的代理>:7890
export NO_PROXY=127.0.0.1,localhost
podman compose build --no-cache
```

说明：如果你在本地电脑上有代理 `192.168.1.4:7890`，云 VPS 通常无法直接访问该地址，
除非网络已经打通（专线/VPN/端口映射等）。

## 4. 健康检查与 OCR 测试

```bash
curl http://127.0.0.1:8000/health
```

```bash
curl -X POST http://127.0.0.1:8000/ocr \
  -H "X-API-Key: your-secret" \
  -F "image=@formula.png"
```

## 5. 常见问题

- `ModuleNotFoundError: requests`：需要确保镜像基于最新 `requirements.txt` 重建。
- `401 Unauthorized`：`X-API-Key` 与 `OCR_API_KEY` 不一致。
- 首次识别较慢：Pix2Text 首次会下载模型。