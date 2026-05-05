import { useEffect, useMemo, useRef, useState } from "react";
import { toPng } from "html-to-image";
import { ImageUploader } from "./components/ImageUploader";
import { LatexEditor } from "./components/LatexEditor";
import { LatexPreview } from "./components/LatexPreview";
import { HistoryPanel } from "./components/HistoryPanel";
import { StatusMessage, type StatusKind } from "./components/StatusMessage";
import { recognizeFormula } from "./lib/api";
import { clearHistory, loadHistory, saveHistoryItem, type HistoryItem } from "./lib/history";

type StatusState = {
  kind: StatusKind;
  text: string;
} | null;

export default function App() {
  const [image, setImage] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [latex, setLatex] = useState<string>("");
  const [provider, setProvider] = useState<string>("mock");
  const [historyItems, setHistoryItems] = useState<HistoryItem[]>(() => loadHistory());
  const [status, setStatus] = useState<StatusState>(null);
  const [loading, setLoading] = useState(false);
  const previewRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!image) {
      setPreviewUrl(null);
      return;
    }

    const url = URL.createObjectURL(image);
    setPreviewUrl(url);

    return () => URL.revokeObjectURL(url);
  }, [image]);

  const canRecognize = useMemo(() => Boolean(image) && !loading, [image, loading]);

  const handleRecognize = async () => {
    if (!image) {
      setStatus({ kind: "error", text: "Please upload or paste an image first." });
      return;
    }

    setLoading(true);
    setStatus({ kind: "loading", text: "Recognizing formula..." });

    try {
      const result = await recognizeFormula(image);
      setLatex(result.latex);
      setProvider(result.provider);
      setHistoryItems(saveHistoryItem(result.latex, result.provider));
      setStatus({ kind: "success", text: "Recognition completed." });
    } catch (error) {
      const message = error instanceof Error ? error.message : "Recognition failed. Please retry.";
      setStatus({ kind: "error", text: message });
    } finally {
      setLoading(false);
    }
  };

  const handleCopyLatex = async () => {
    if (!latex.trim()) {
      setStatus({ kind: "error", text: "No LaTeX to copy." });
      return;
    }
    try {
      await navigator.clipboard.writeText(latex);
      setStatus({ kind: "success", text: "LaTeX copied." });
    } catch {
      setStatus({ kind: "error", text: "Copy failed. Check clipboard permission." });
    }
  };

  const handleCopyMarkdown = async () => {
    if (!latex.trim()) {
      setStatus({ kind: "error", text: "No Markdown formula to copy." });
      return;
    }

    const markdown = `$$\n${latex}\n$$`;
    try {
      await navigator.clipboard.writeText(markdown);
      setStatus({ kind: "success", text: "Markdown copied." });
    } catch {
      setStatus({ kind: "error", text: "Copy failed. Check clipboard permission." });
    }
  };

  const handleExportImage = async () => {
    if (!latex.trim()) {
      setStatus({ kind: "error", text: "No formula to export." });
      return;
    }
    if (!previewRef.current) {
      setStatus({ kind: "error", text: "Preview panel is not ready." });
      return;
    }

    try {
      const dataUrl = await toPng(previewRef.current, {
        pixelRatio: 2,
        cacheBust: true,
        backgroundColor: "#ffffff"
      });
      const link = document.createElement("a");
      link.download = `formula-${Date.now()}.png`;
      link.href = dataUrl;
      link.click();
      setStatus({ kind: "success", text: "PNG exported." });
    } catch {
      setStatus({ kind: "error", text: "Export failed." });
    }
  };

  const handleClear = () => {
    setImage(null);
    setLatex("");
    setStatus({ kind: "info", text: "Workspace cleared." });
  };

  const handleClearHistory = () => {
    clearHistory();
    setHistoryItems([]);
    setStatus({ kind: "info", text: "History cleared." });
  };

  return (
    <div className="app-shell min-h-screen text-slate-900">
      <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        <header className="mb-6 fade-up">
          <p className="text-xs uppercase tracking-[0.25em] text-slate-500">Formula Workspace</p>
          <h1 className="mt-2 text-3xl font-semibold tracking-tight sm:text-4xl">LaTeX OCR & Editor</h1>
          <p className="mt-2 text-sm text-slate-600">Inspired by modern online formula tools: upload or paste screenshot, edit LaTeX, preview instantly, export image.</p>
          <div className="mt-3 flex flex-wrap gap-2 text-xs">
            <span className="rounded-full border border-slate-300 bg-white px-2 py-1">Paste support: Ctrl/Cmd + V</span>
            <span className="rounded-full border border-slate-300 bg-white px-2 py-1">One-click PNG export</span>
            <span className="rounded-full border border-slate-300 bg-white px-2 py-1">Provider: {provider}</span>
          </div>
        </header>

        <StatusMessage status={status} />

        <div className="grid gap-6 lg:grid-cols-2">
          <section className="panel fade-up">
            <h2 className="panel-title">Input Image</h2>
            <ImageUploader image={image} previewUrl={previewUrl} onImageChange={setImage} />

            <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-5">
              <button type="button" onClick={handleRecognize} disabled={!canRecognize} className="btn btn-primary disabled:cursor-not-allowed disabled:opacity-50">
                {loading ? "Recognizing..." : "Recognize"}
              </button>
              <button type="button" onClick={handleCopyLatex} className="btn btn-secondary">Copy LaTeX</button>
              <button type="button" onClick={handleCopyMarkdown} className="btn btn-secondary">Copy MD</button>
              <button type="button" onClick={handleExportImage} className="btn btn-secondary">Export PNG</button>
              <button type="button" onClick={handleClear} className="btn btn-danger">Clear</button>
            </div>

            <div className="mt-6 space-y-2">
              <h2 className="panel-title">LaTeX Editor</h2>
              <LatexEditor value={latex} onChange={setLatex} />
            </div>
          </section>

          <section className="panel fade-up" style={{ animationDelay: "120ms" }}>
            <div>
              <h2 className="panel-title">Live Preview</h2>
              <LatexPreview latex={latex} containerRef={previewRef} />
            </div>

            <div className="mt-6">
              <h2 className="panel-title">Recent History</h2>
              <HistoryPanel items={historyItems} onRestore={setLatex} onClear={handleClearHistory} />
            </div>
          </section>
        </div>
      </main>
    </div>
  );
}
