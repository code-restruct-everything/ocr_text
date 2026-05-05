# VPS Docker 部署指南（中文）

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

## 3. 直接构建并启动

```bash
docker compose up -d --build
```

## 4. 如果你习惯 `docker build`

```bash
docker build -t latex-ocr-api:latest .

docker run -d \
  --name latex-ocr-api \
  --env-file .env \
  -p 127.0.0.1:8000:8000 \
  --restart unless-stopped \
  latex-ocr-api:latest
```

说明：`--env-file .env` 已经是批量传参，不需要 `-e` 一条条写。

## 5. Podman 是否可用

可以。命令基本等价：

```bash
podman run -d \
  --name latex-ocr-api \
  --env-file .env \
  -p 127.0.0.1:8000:8000 \
  --restart unless-stopped \
  localhost/ocr_latex:0.0.1
```

## 6. 换源与代理加速（可选）

```bash
export APT_MIRROR=mirrors.tuna.tsinghua.edu.cn
export APT_SECURITY_MIRROR=mirrors.tuna.tsinghua.edu.cn
export PIP_INDEX_URL=https://pypi.tuna.tsinghua.edu.cn/simple
export PIP_TRUSTED_HOST=pypi.tuna.tsinghua.edu.cn
export PRELOAD_PIX2TEXT_MODEL=1
export HTTP_PROXY=http://<可达代理>:7890
export HTTPS_PROXY=http://<可达代理>:7890
docker compose build --no-cache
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