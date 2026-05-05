# VPS 无 Docker 部署指南（FastAPI + systemd + Tunnel）

适用场景：低配 VPS，尽量节省空间，直接跑 Python 服务。

## 1. 安装依赖

```bash
sudo apt update
sudo apt install -y python3.11 python3.11-venv python3-pip libgl1 libglib2.0-0 curl
```

## 2. 拉代码并进入目录

```bash
cd /opt
git clone <your-repo-url> latex-ocr-platform
cd latex-ocr-platform/services/ocr-vps
```

## 3. 创建虚拟环境

```bash
python3.11 -m venv .venv
source .venv/bin/activate
pip install -U pip
pip install -r requirements.txt
```

## 4. 配置 `.env`

```bash
cp .env.example .env
```

```env
OCR_API_KEY=your-secret
MAX_IMAGE_MB=5
OCR_PROVIDER=pix2text
OCR_DEVICE=auto
```

## 5. 先手动启动验证

```bash
source .venv/bin/activate
uvicorn app.main:app --host 127.0.0.1 --port 8000 --workers 1
```

新开终端：

```bash
curl http://127.0.0.1:8000/health
```

## 6. 配置 systemd

```bash
sudo cp latex-ocr-api.service.example /etc/systemd/system/latex-ocr-api.service
sudo nano /etc/systemd/system/latex-ocr-api.service
```

按实际路径修改 `User`、`WorkingDirectory`、`EnvironmentFile`、`ExecStart`，然后：

```bash
sudo systemctl daemon-reload
sudo systemctl enable --now latex-ocr-api
sudo systemctl status latex-ocr-api
```

## 7. 配置 Cloudflare Tunnel

```bash
cloudflared tunnel login
cloudflared tunnel create latex-ocr
cloudflared tunnel route dns latex-ocr ocr.example.com
```

```bash
sudo mkdir -p /etc/cloudflared
sudo cp cloudflared-config.yml.example /etc/cloudflared/config.yml
sudo cp cloudflared.service.example /etc/systemd/system/cloudflared.service
sudo systemctl daemon-reload
sudo systemctl enable --now cloudflared
sudo systemctl status cloudflared
```

## 8. Pages 侧传参

`apps/web/wrangler.toml`：

```toml
[vars]
OCR_PROVIDER = "vps"
VPS_OCR_URL = "https://ocr.example.com"
```

Secret：

```bash
npx wrangler pages secret put VPS_OCR_API_KEY --project-name latex-ocr-editor
```

## 9. 常见问题

1. 首次启动慢：模型首次下载属正常。
2. 401：检查 `X-API-Key` 与 `.env` 是否一致。
3. Tunnel 不通：查看 `journalctl -u cloudflared -f`。
4. 配置改完不生效：Pages 需要重新部署。