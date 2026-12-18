import { AlertCircle, CheckCircle2, Info, X, XCircle } from "lucide-react";
import { useGameStore } from "../store/gameStore";

export function ToastContainer() {
  const toasts = useGameStore((s) => s.toasts);
  const dismissToast = useGameStore((s) => s.dismissToast);

  if (toasts.length === 0) return null;

  return (
    <div className="fixed bottom-4 right-4 z-50 flex flex-col gap-2 max-w-sm w-full px-4 sm:px-0 pointer-events-none">
      {toasts.map((t) => {
        const styles =
          t.kind === "success"
            ? "border-emerald-500/40 bg-emerald-950/90 text-emerald-100"
            : t.kind === "error"
            ? "border-rose-500/40 bg-rose-950/90 text-rose-100"
            : t.kind === "warning"
            ? "border-amber-500/40 bg-amber-950/90 text-amber-100"
            : "border-violet-500/40 bg-slate-900/95 text-slate-100";

        const Icon =
          t.kind === "success"
            ? CheckCircle2
            : t.kind === "error"
            ? XCircle
            : t.kind === "warning"
            ? AlertCircle
            : Info;

        return (
          <div
            key={t.id}
            className={`pointer-events-auto flex items-start gap-3 rounded-xl border px-4 py-3 shadow-2xl backdrop-blur-md transition-all ${styles}`}
          >
            <Icon className="h-5 w-5 shrink-0 mt-0.5" />
            <div className="flex-1 min-w-0">
              <p className="text-sm font-semibold leading-tight">{t.title}</p>
              {t.message && <p className="text-xs opacity-85 mt-0.5 break-words">{t.message}</p>}
            </div>
            <button
              onClick={() => dismissToast(t.id)}
              className="opacity-60 hover:opacity-100 transition-opacity"
              aria-label="Dismiss notification"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        );
      })}
    </div>
  );
}
