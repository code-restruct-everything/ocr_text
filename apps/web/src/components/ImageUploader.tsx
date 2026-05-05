import { useEffect, useRef, useState, type DragEvent } from "react";

const MAX_IMAGE_BYTES = 5 * 1024 * 1024;
const ALLOWED_MIME_TYPES = new Set(["image/png", "image/jpeg", "image/webp"]);

type ImageUploaderProps = {
  image: File | null;
  previewUrl: string | null;
  onImageChange: (file: File | null) => void;
};

function validateImage(file: File): string | null {
  if (!ALLOWED_MIME_TYPES.has(file.type)) {
    return "Only PNG / JPG / JPEG / WebP images are supported.";
  }
  if (file.size > MAX_IMAGE_BYTES) {
    return "Image must be smaller than 5MB.";
  }
  return null;
}

export function ImageUploader({ image, previewUrl, onImageChange }: ImageUploaderProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [error, setError] = useState<string>("");
  const [dragActive, setDragActive] = useState(false);

  const applyFile = (file: File | null) => {
    if (!file) {
      onImageChange(null);
      return;
    }

    const validationError = validateImage(file);
    if (validationError) {
      setError(validationError);
      return;
    }

    setError("");
    onImageChange(file);
  };

  const handleClipboardRead = async () => {
    if (!navigator.clipboard || !("read" in navigator.clipboard)) {
      setError("Current browser does not support direct clipboard image read. Use Ctrl/Cmd + V.");
      return;
    }

    try {
      const items = await navigator.clipboard.read();
      for (const item of items) {
        const imageType = item.types.find((type) => type.startsWith("image/"));
        if (!imageType) {
          continue;
        }

        const blob = await item.getType(imageType);
        const file = new File([blob], `clipboard-${Date.now()}.${imageType.split("/")[1] || "png"}`, {
          type: imageType
        });
        applyFile(file);
        return;
      }

      setError("No image data found in clipboard.");
    } catch {
      setError("Clipboard permission denied or clipboard is empty.");
    }
  };

  useEffect(() => {
    const onPaste = (event: ClipboardEvent) => {
      if (!event.clipboardData) {
        return;
      }
      const fileItem = Array.from(event.clipboardData.items).find((item) => item.type.startsWith("image/"));
      if (!fileItem) {
        return;
      }
      const file = fileItem.getAsFile();
      if (!file) {
        return;
      }
      applyFile(file);
    };

    window.addEventListener("paste", onPaste);
    return () => window.removeEventListener("paste", onPaste);
  }, []);

  const onDrop = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    event.stopPropagation();
    setDragActive(false);
    applyFile(event.dataTransfer.files?.[0] ?? null);
  };

  const onDragOver = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    event.stopPropagation();
    setDragActive(true);
  };

  const onDragLeave = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    event.stopPropagation();
    setDragActive(false);
  };

  return (
    <div className="space-y-3">
      <input
        ref={inputRef}
        type="file"
        accept="image/png,image/jpeg,image/webp"
        className="hidden"
        onChange={(event) => applyFile(event.target.files?.[0] ?? null)}
      />

      <div
        className={`rounded-xl border-2 border-dashed p-6 text-center transition ${
          dragActive ? "border-cyan-500 bg-cyan-50" : "border-slate-300 bg-slate-50"
        }`}
        onDrop={onDrop}
        onDragOver={onDragOver}
        onDragLeave={onDragLeave}
      >
        <p className="text-sm text-slate-700">Drop an image, click to upload, or paste screenshot directly (Ctrl/Cmd + V)</p>
        <div className="mt-3 flex flex-wrap items-center justify-center gap-2">
          <button
            type="button"
            onClick={() => inputRef.current?.click()}
            className="rounded-md border border-slate-300 bg-white px-3 py-1.5 text-sm hover:bg-slate-100"
          >
            Choose Image
          </button>
          <button
            type="button"
            onClick={handleClipboardRead}
            className="rounded-md border border-cyan-300 bg-cyan-50 px-3 py-1.5 text-sm text-cyan-900 hover:bg-cyan-100"
          >
            Paste from Clipboard
          </button>
        </div>
        <p className="mt-2 text-xs text-slate-500">PNG / JPG / JPEG / WebP, max 5MB</p>
      </div>

      {error ? <p className="text-sm text-rose-600">{error}</p> : null}
      {image ? <p className="text-xs text-slate-500">Selected: {image.name}</p> : null}

      {previewUrl ? (
        <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
          <img src={previewUrl} alt="Formula preview" className="max-h-80 w-full object-contain" />
        </div>
      ) : null}
    </div>
  );
}
