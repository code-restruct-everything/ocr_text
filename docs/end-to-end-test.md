# 端到端测试手册

## 1. 直测 VPS OCR

```bash
curl https://ocr_latex.ygkkk2302.dpdns.org/health
```

```bash
curl -X POST https://ocr_latex.ygkkk2302.dpdns.org/ocr \
  -H "X-API-Key: your-secret" \
  -F "image=@formula.png"
```

## 2. 测试 Pages Functions 代理

```bash
curl -X POST https://<你的-pages-域名>/api/ocr -F "image=@formula.png"
```

## 3. 测试前端页面交互

1. 上传图片识别。
2. 直接 Ctrl/Cmd+V 粘贴图片识别。
3. 检查 KaTeX 预览是否正常。
4. 点击导出 PNG，确认图片下载正确。

## 4. 结果判定

- 识别成功：返回 `ok=true` 且有 `latex`。
- 识别失败：对照 `docs/troubleshooting-log.md` 逐项排查。