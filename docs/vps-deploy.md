# VPS Podman 部署指南（中文）

适用场景：你希望用容器方式部署 OCR 后端。

## 1. 进入目录

```bash
cd services/ocr-vps
```

## 2. 配置运行参数

```bash
cp .env.example .env
```

编辑 `.env`：

```env
OCR_API_KEY=your-secret
MAX_IMAGE_MB=5
OCR_PROVIDER=pix2text
OCR_DEVICE=auto
```

## 3. 直接构建并启动（podman compose）

```bash
podman compose up -d --build
```

如果 `podman` 版本较老、没有内置 `compose` 子命令，先安装 `podman-compose`：

```bash
pip install podman-compose
podman-compose up -d --build
```

## 4. 如果你习惯手动 `podman build` / `podman run`

```bash
podman build -t latex-ocr-api:latest -f Containerfile .

podman run -d \
  --name latex-ocr-api \
  --env-file .env \
  -p 127.0.0.1:8000:8000 \
  --restart unless-stopped \
  latex-ocr-api:latest
```

说明：`--env-file .env` 已经是批量传参，不需要 `-e` 一条条写。

## 5. 是否可以用 Docker

可以。Podman 与 Docker 命令基本等价，直接把上面命令里的 `podman` 换成 `docker` 即可（`compose.yml` / `Containerfile` 对两者都通用，Docker 会自动把 `Containerfile` 当作 `-f` 指定的 Dockerfile 使用）。

## 6. 换源与代理加速（可选）

```bash
export APT_MIRROR=mirrors.tuna.tsinghua.edu.cn
export APT_SECURITY_MIRROR=mirrors.tuna.tsinghua.edu.cn
export PIP_INDEX_URL=https://pypi.tuna.tsinghua.edu.cn/simple
export PIP_TRUSTED_HOST=pypi.tuna.tsinghua.edu.cn
export PRELOAD_PIX2TEXT_MODEL=1
export HTTP_PROXY=http://<可达代理>:7890
export HTTPS_PROXY=http://<可达代理>:7890
podman compose build --no-cache
```

## 7. 验证

```bash
curl http://127.0.0.1:8000/health
```

```bash
curl -X POST http://127.0.0.1:8000/ocr \
  -H "X-API-Key: your-secret" \
  -F "image=@formula.png"
```

## 8. 公网接入建议

推荐 Cloudflare Tunnel 暴露 `127.0.0.1:8000`，可不使用 Nginx。

## 9. Rootless 与开机自启（Podman 特有）

Podman 默认支持 rootless 运行，无需常驻 daemon。如果希望容器随系统启动：

```bash
podman generate systemd --new --name latex-ocr-api --files
mkdir -p ~/.config/systemd/user
mv container-latex-ocr-api.service ~/.config/systemd/user/
systemctl --user daemon-reload
systemctl --user enable --now container-latex-ocr-api.service
loginctl enable-linger "$(whoami)"
```

`loginctl enable-linger` 确保用户未登录时该 systemd user 服务仍持续运行。
