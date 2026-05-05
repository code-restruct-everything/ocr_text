import type { HistoryItem } from "../lib/history";

type HistoryPanelProps = {
  items: HistoryItem[];
  onRestore: (latex: string) => void;
  onClear: () => void;
};

function formatTime(value: string): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return value;
  }
  return date.toLocaleString();
}

export function HistoryPanel({ items, onRestore, onClear }: HistoryPanelProps) {
  return (
    <div className="mt-2 rounded-xl border border-slate-200 bg-slate-50 p-3">
      <div className="mb-2 flex items-center justify-between">
        <p className="text-sm text-slate-700">最近 10 条记录</p>
        <button type="button" onClick={onClear} className="text-xs text-slate-500 hover:text-slate-700">
          清空历史
        </button>
      </div>

      {items.length === 0 ? <p className="text-sm text-slate-500">暂无历史记录。</p> : null}

      <div className="space-y-2">
        {items.map((item) => (
          <button
            type="button"
            key={`${item.createdAt}-${item.latex}`}
            onClick={() => onRestore(item.latex)}
            className="block w-full rounded-md border border-slate-200 bg-white p-2 text-left hover:bg-slate-100"
          >
            <p className="line-clamp-2 break-all font-mono text-xs text-slate-800">{item.latex}</p>
            <p className="mt-1 text-[11px] text-slate-500">{formatTime(item.createdAt)} | provider: {item.provider}</p>
          </button>
        ))}
      </div>
    </div>
  );
}
