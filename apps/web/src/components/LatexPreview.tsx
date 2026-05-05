import { type RefObject } from "react";
import katex from "katex";

type LatexPreviewProps = {
  latex: string;
  containerRef?: RefObject<HTMLDivElement | null>;
};

export function LatexPreview({ latex, containerRef }: LatexPreviewProps) {
  if (!latex.trim()) {
    return (
      <div ref={containerRef} className="katex-preview mt-2 rounded-xl border border-slate-200 bg-slate-50 p-4 text-sm text-slate-500">
        暂无公式，请先识别或输入 LaTeX。
      </div>
    );
  }

  try {
    const html = katex.renderToString(latex, {
      displayMode: true,
      throwOnError: false
    });
    return <div ref={containerRef} className="katex-preview mt-2 rounded-xl border border-slate-200 bg-white p-4" dangerouslySetInnerHTML={{ __html: html }} />;
  } catch (error) {
    const message = error instanceof Error ? error.message : "LaTeX 渲染失败。";
    return (
      <div ref={containerRef} className="katex-preview mt-2 rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700">
        {message}
      </div>
    );
  }
}
