# VPS Podman 部署指南（中文）

适用场景：你希望用容器方式部署 OCR 后端。**只依赖 `podman` 本体，不需要安装 `podman-compose` 或 `docker-compose`**——构建用纯 `podman build`（封装在 `build.sh` 里），启动用 `podman run` 或 Quadlet + systemd。

> 推荐使用第 8 节的 **Quadlet + systemd** 方式（可接入 `/home/hupenghui/Documents/all` 面板统一管理、开机自启）。以下 1–7 节先讲基础配置与构建，第 8 节是最终部署。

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

## 3. 构建镜像（`build.sh`，纯 `podman build`）

```bash
bash build.sh
```

`build.sh` 就是一条 `podman build -t localhost/latex-ocr-api:latest -f Containerfile ...`，会自动读取同目录下的 `.env.build`（如果存在）拿镜像源/代理参数，不需要额外装任何 compose 工具。

## 4. 直接启动（`podman run`，快速验证）

```bash
podman run -d \
  --name latex-ocr-api \
  --env-file .env \
  -p 127.0.0.1:8000:8000 \
  --restart unless-stopped \
  localhost/latex-ocr-api:latest
```

说明：`--env-file .env` 已经是批量传参，不需要 `-e` 一条条写。

## 5. 是否可以用 Docker

可以。把上面命令里的 `podman` 换成 `docker` 即可（`Containerfile` 对两者都通用，Docker 会自动把它当作 `-f` 指定的 Dockerfile 使用）。`build.sh` 内部调的是 `podman build`，如果你想用 Docker 构建，直接手动执行同样的 `docker build -t latex-ocr-api:latest -f Containerfile --build-arg ...` 即可，不需要改这个仓库的文件。

## 6. 换源与代理加速（可选）

构建时如需在国内网络直连构建，优先使用镜像源（比代理快）。把镜像配置写入 `.env.build`（不入版本库）：

```bash
cp .env.build.example .env.build
```

编辑 `.env.build`：

```env
BASE_IMAGE=python:3.11-slim           # 基础镜像走 Podman 镜像源
APT_MIRROR=mirrors.tuna.tsinghua.edu.cn
APT_SECURITY_MIRROR=mirrors.tuna.tsinghua.edu.cn
PIP_INDEX_URL=https://pypi.tuna.tsinghua.edu.cn/simple
PIP_TRUSTED_HOST=pypi.tuna.tsinghua.edu.cn
PRELOAD_PIX2TEXT_MODEL=1
PIX2TEXT_MODEL_NAME=mfr-1.5
PIX2TEXT_MODEL_BACKEND=onnx
HF_ENDPOINT=https://hf-mirror.com    # Pix2Text 模型下载走 HuggingFace 镜像
```

构建时 `build.sh` 会自动 `source .env.build`，不用手动 `set -a; source ...`：

```bash
cd services/ocr-vps
# rootless（普通用户，镜像在 ~/.local/share/containers）
bash build.sh

# rootful（sudo，镜像在 /var/lib/containers，配合 root Quadlet，见第 8 节）
sudo bash build.sh
```

镜像源覆盖：基础镜像（Podman 镜像源）→ apt（清华源）→ pip（清华源）→ 模型（hf-mirror）。正常情况下不需要代理；仅当镜像源不可用时才设置 `HTTP_PROXY` / `HTTPS_PROXY`。

## 7. 验证

```bash
curl http://127.0.0.1:8000/health
```

```bash
curl -X POST http://127.0.0.1:8000/ocr \
  -H "X-API-Key: your-secret" \
  -F "image=@formula.png"
```

公网接入建议：推荐 Cloudflare Tunnel 暴露 `127.0.0.1:8000`，可不使用 Nginx。

## 8. Quadlet + systemd 部署（推荐，可接入 all 面板）

Quadlet 让容器由 systemd 统一管理生命周期和开机自启，与项目根目录的 `quadlet/latex-ocr-api.container` 配套，是本机服务台账面板（`/home/hupenghui/Documents/all`）推荐的部署方式。全程只用 `podman`，不涉及 compose。

先以 root 身份构建镜像（Quadlet root 服务读取 root 存储 `/var/lib/containers`，所以构建也必须进这一层；如已有代码更新可重跑）：

```bash
cd services/ocr-vps
sudo bash build.sh
```

> 为什么用 sudo：`.container` 的 `Image=localhost/latex-ocr-api:latest` 是本地构建镜像。rootless（普通用户）构建的镜像在 `~/.local/share/containers`，而 root Quadlet 服务读的是 `/var/lib/containers`，两者不互通。必须 `sudo bash build.sh` 让镜像进 root 存储层，否则服务启动会报 `no such image`。

安装 Quadlet 单元并启动（root 方式，监听 127.0.0.1:8000）：

```bash
sudo cp /home/hupenghui/Documents/ocr_text/quadlet/latex-ocr-api.container \
  /etc/containers/systemd/latex-ocr-api.container
sudo systemctl daemon-reload
sudo systemctl start latex-ocr-api
```

说明：
- **不要执行 `systemctl enable`**：Quadlet 单元由 systemd generator 在每次 `daemon-reload`/开机时动态生成到 `/run/systemd/generator/`，不是普通磁盘 unit 文件，`enable` 会报 `Unit ... is transient or generated`。开机自启已经由 `.container` 里 `[Install]` 段的 `WantedBy=multi-user.target` 通过 generator 自动生效，只要 `.container` 文件还在 `/etc/containers/systemd/`，每次开机都会自动挂到 `multi-user.target`，不需要额外操作。
- Quadlet 通过 `EnvironmentFile` 读取 `services/ocr-vps/.env`（运行参数），确保该文件已配置。
- `Image=localhost/latex-ocr-api:latest` 指向本地构建的镜像；`build.sh` 已经把镜像固定标记为这个名字，和 Quadlet 保持一致，不需要额外 tag。如需改镜像名，`build.sh` 里的 `-t` 和 `.container` 的 `Image=` 要同步改。
- 校验：`systemctl status latex-ocr-api`、`journalctl -u latex-ocr-api -f`。
- 若之前用 `podman run` 起的同名容器，先 `podman rm -f latex-ocr-api` 再启用 systemd，避免端口/容器名冲突。

## 9. Rootless 与开机自启（备选，不用 Quadlet 时）

Podman 默认支持 rootless 运行，无需常驻 daemon。如不希望以 root 运行 systemd 服务，可用第 4 节 `podman run` 起好容器后，生成 user 服务：

```bash
podman generate systemd --new --name latex-ocr-api --files
mkdir -p ~/.config/systemd/user
mv container-latex-ocr-api.service ~/.config/systemd/user/
systemctl --user daemon-reload
systemctl --user enable --now container-latex-ocr-api.service
loginctl enable-linger "$(whoami)"
```

`loginctl enable-linger` 确保用户未登录时该 systemd user 服务仍持续运行。
