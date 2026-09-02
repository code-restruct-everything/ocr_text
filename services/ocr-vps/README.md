# services/ocr-vps（FastAPI + Pix2Text）

> 完整部署文档见 `docs/vps-deploy.md`（含 Quadlet + systemd 接入 all 面板、镜像源配置）。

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

### 方式 A：Quadlet + systemd（推荐，可接入 all 面板、开机自启）

```bash
# 以 root 构建镜像（root Quadlet 服务读 /var/lib/containers，必须 sudo；不能直接 sudo source，用 bash -c 包装）
sudo bash -c 'set -a; source .env.build; set +a; podman compose build'

# 安装 Quadlet 单元并启用
sudo cp ../../quadlet/latex-ocr-api.container /etc/containers/systemd/
sudo systemctl daemon-reload
sudo systemctl enable --now latex-ocr-api
```

### 方式 B：podman compose（快速验证）

```bash
podman compose up -d --build
podman compose logs -f
```

如果没有 `podman compose` 子命令，可安装 `podman-compose` 后使用 `podman-compose up -d --build`。

## 3. 换源与代理加速（构建期）

把所有镜像源/代理写进 `.env.build`（先 `cp .env.build.example .env.build`），构建时加载即可，优先镜像源、代理留空：

```bash
set -a; source .env.build; set +a
podman compose build
```

`.env.build` 关键项：
- `BASE_IMAGE=python:3.11-slim` —— 基础镜像走 Podman 镜像源
- `APT_MIRROR` / `APT_SECURITY_MIRROR` —— apt 清华源
- `PIP_INDEX_URL` / `PIP_TRUSTED_HOST` —— pip 清华源
- `PRELOAD_PIX2TEXT_MODEL` —— 构建期预装模型
- `HF_ENDPOINT=https://hf-mirror.com` —— Pix2Text 模型下载走 HuggingFace 镜像
- `HTTP_PROXY` 等 —— 仅镜像源不可用时才填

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