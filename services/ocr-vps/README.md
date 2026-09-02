# services/ocr-vps（FastAPI + Pix2Text）

> 完整部署文档见 `docs/vps-deploy.md`（含 Quadlet + systemd 接入 all 面板、镜像源配置）。
> 只依赖 `podman`，不需要 `podman-compose` / `docker-compose`。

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

## 2. 构建镜像（纯 `podman build`）

```bash
cp .env.build.example .env.build   # 可选：换源/代理加速，见第 3 节

# rootless（普通用户，镜像在 ~/.local/share/containers，适合快速验证）
bash build.sh

# rootful（配合 root Quadlet，镜像在 /var/lib/containers）
sudo bash build.sh
```

`build.sh` 内部就是 `podman build -t localhost/latex-ocr-api:latest -f Containerfile ...`，会自动读取 `.env.build` 里的镜像源/代理配置，不依赖 compose。

## 3. 启动

### 方式 A：Quadlet + systemd（推荐，可接入 all 面板、开机自启）

```bash
# 用 root 构建的镜像（见第 2 节 sudo bash build.sh）

sudo cp ../../quadlet/latex-ocr-api.container /etc/containers/systemd/
sudo systemctl daemon-reload
sudo systemctl start latex-ocr-api
```

Quadlet 单元不支持 `systemctl enable`（会报 `Unit ... is transient or generated`）——开机自启由 `.container` 文件里的 `WantedBy=multi-user.target` 通过 generator 自动处理，不需要也不能手动 enable。

### 方式 B：`podman run`（快速验证）

```bash
podman run -d \
  --name latex-ocr-api \
  --env-file .env \
  -p 127.0.0.1:8000:8000 \
  --restart unless-stopped \
  localhost/latex-ocr-api:latest

podman logs -f latex-ocr-api
```

## 4. 换源与代理加速（构建期）

把所有镜像源/代理写进 `.env.build`（先 `cp .env.build.example .env.build`），`build.sh` 会自动加载，优先镜像源、代理留空：

`.env.build` 关键项：
- `BASE_IMAGE=python:3.11-slim` —— 基础镜像走 Podman 镜像源
- `APT_MIRROR` / `APT_SECURITY_MIRROR` —— apt 清华源
- `PIP_INDEX_URL` / `PIP_TRUSTED_HOST` —— pip 清华源
- `PRELOAD_PIX2TEXT_MODEL` —— 构建期预装模型
- `HF_ENDPOINT=https://hf-mirror.com` —— Pix2Text 模型下载走 HuggingFace 镜像
- `HTTP_PROXY` 等 —— 仅镜像源不可用时才填

说明：如果你在本地电脑上有代理 `192.168.1.4:7890`，云 VPS 通常无法直接访问该地址，
除非网络已经打通（专线/VPN/端口映射等）。

## 5. 健康检查与 OCR 测试

```bash
curl http://127.0.0.1:8000/health
```

```bash
curl -X POST http://127.0.0.1:8000/ocr \
  -H "X-API-Key: your-secret" \
  -F "image=@formula.png"
```

## 6. 常见问题

- `ModuleNotFoundError: requests`：需要确保镜像基于最新 `requirements.txt` 重建（`bash build.sh` 重新构建）。
- `401 Unauthorized`：`X-API-Key` 与 `OCR_API_KEY` 不一致。
- 首次识别较慢：Pix2Text 首次会下载模型（`PRELOAD_PIX2TEXT_MODEL=1` 已在构建期预装，正常不会走到这一步）。
- Quadlet `systemctl start` 报 `no such image`：说明镜像不在 root 存储层，重新执行 `sudo bash build.sh`（不是 `bash build.sh`）。
