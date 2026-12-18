import type { CalledNumberDTO } from "../types/game";

export function getBallGradient(num: number): string {
  if (num <= 19) return "from-rose-400 via-rose-500 to-pink-700 shadow-rose-500/40";
  if (num <= 39) return "from-amber-300 via-orange-500 to-red-600 shadow-amber-500/40";
  if (num <= 59) return "from-emerald-300 via-emerald-500 to-teal-700 shadow-emerald-500/40";
  if (num <= 79) return "from-sky-300 via-blue-500 to-indigo-700 shadow-sky-500/40";
  return "from-violet-300 via-purple-500 to-fuchsia-700 shadow-violet-500/40";
}

interface BallDisplayProps {
  latestNumber: CalledNumberDTO | null;
  calledNumbers: CalledNumberDTO[];
  remainingCount: number;
}

export function BallDisplay({ latestNumber, calledNumbers, remainingCount }: BallDisplayProps) {
  const recent = [...calledNumbers].reverse().slice(1, 8);

  return (
    <div className="rounded-2xl border border-white/10 bg-slate-900/60 p-4 backdrop-blur-md">
      <div className="flex items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          {latestNumber ? (
            <div
              key={latestNumber.number}
              className={`animate-ball-pop relative flex h-20 w-20 shrink-0 items-center justify-center rounded-full bg-gradient-to-br ${getBallGradient(
                latestNumber.number
              )} shadow-xl ring-4 ring-white/15`}
            >
              <div className="flex h-14 w-14 items-center justify-center rounded-full bg-white/95 text-slate-950 font-black text-3xl tracking-tight shadow-inner">
                {latestNumber.number}
              </div>
            </div>
          ) : (
            <div className="flex h-20 w-20 shrink-0 items-center justify-center rounded-full border-2 border-dashed border-white/20 bg-white/5 text-slate-500 font-bold text-xl">
              --
            </div>
          )}

          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-violet-300">
              Latest Number
            </p>
            <p className="text-lg font-bold text-white mt-0.5">
              {latestNumber ? `Call #${latestNumber.sequenceNumber}` : "Waiting to start"}
            </p>
            <p className="text-xs text-slate-400 mt-0.5">
              {calledNumbers.length} called • {remainingCount} remaining
            </p>
          </div>
        </div>
      </div>

      {recent.length > 0 && (
        <div className="mt-4 pt-3 border-t border-white/10">
          <p className="text-[11px] font-medium uppercase tracking-wider text-slate-400 mb-2">
            Recent Calls
          </p>
          <div className="flex items-center gap-2 overflow-x-auto pb-1">
            {recent.map((c) => (
              <div
                key={c.number}
                className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-gradient-to-br ${getBallGradient(
                  c.number
                )} text-xs font-extrabold text-white shadow`}
              >
                {c.number}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
