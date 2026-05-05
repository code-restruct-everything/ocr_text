export type StatusKind = "loading" | "success" | "error" | "info";

type StatusMessageProps = {
  status: {
    kind: StatusKind;
    text: string;
  } | null;
};

const STYLE_MAP: Record<StatusKind, string> = {
  loading: "border-cyan-200 bg-cyan-50 text-cyan-700",
  success: "border-emerald-200 bg-emerald-50 text-emerald-700",
  error: "border-rose-200 bg-rose-50 text-rose-700",
  info: "border-slate-200 bg-slate-50 text-slate-700"
};

const LABEL_MAP: Record<StatusKind, string> = {
  loading: "Working",
  success: "Success",
  error: "Error",
  info: "Info"
};

export function StatusMessage({ status }: StatusMessageProps) {
  if (!status) {
    return null;
  }

  return (
    <div className={`mb-4 rounded-xl border px-3 py-2 text-sm ${STYLE_MAP[status.kind]}`} role="status" aria-live="polite">
      <span className="mr-2 text-xs font-semibold uppercase tracking-wide">{LABEL_MAP[status.kind]}</span>
      {status.text}
    </div>
  );
}
