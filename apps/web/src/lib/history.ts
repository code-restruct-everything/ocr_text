export type HistoryItem = {
  latex: string;
  provider: string;
  createdAt: string;
};

const STORAGE_KEY = "latex-ocr-history";
const MAX_HISTORY = 10;

export function loadHistory(): HistoryItem[] {
  if (typeof window === "undefined") {
    return [];
  }

  const raw = window.localStorage.getItem(STORAGE_KEY);
  if (!raw) {
    return [];
  }

  try {
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) {
      return [];
    }

    return parsed.filter((item): item is HistoryItem => {
      return (
        item &&
        typeof item === "object" &&
        typeof (item as HistoryItem).latex === "string" &&
        typeof (item as HistoryItem).provider === "string" &&
        typeof (item as HistoryItem).createdAt === "string"
      );
    });
  } catch {
    return [];
  }
}

export function saveHistoryItem(latex: string, provider: string): HistoryItem[] {
  const trimmed = latex.trim();
  if (!trimmed || typeof window === "undefined") {
    return loadHistory();
  }

  const current = loadHistory();
  const deduped = current.filter((item) => item.latex !== trimmed);
  const next: HistoryItem[] = [{ latex: trimmed, provider, createdAt: new Date().toISOString() }, ...deduped].slice(0, MAX_HISTORY);

  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  return next;
}

export function clearHistory(): void {
  if (typeof window === "undefined") {
    return;
  }
  window.localStorage.removeItem(STORAGE_KEY);
}
