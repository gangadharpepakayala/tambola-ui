import type { CalledNumberDTO } from "../types/game";

interface NumberBoardProps {
  calledNumbers: CalledNumberDTO[];
  latestNumber: number | null;
}

export function NumberBoard({ calledNumbers, latestNumber }: NumberBoardProps) {
  const calledSet = new Set(calledNumbers.map((c) => c.number));

  return (
    <div className="rounded-2xl border border-amber-700/40 bg-[#0b231b]/80 p-4 backdrop-blur-md">
      <div className="flex items-center justify-between mb-3">
        <h3 className="text-sm font-bold uppercase tracking-wider text-amber-100">
          Number Board (1–90)
        </h3>
        <span className="text-xs font-medium text-emerald-300">
          {calledNumbers.length} / 90
        </span>
      </div>

      <div className="grid grid-cols-10 gap-1.5">
        {Array.from({ length: 90 }, (_, idx) => {
          const num = idx + 1;
          const isCalled = calledSet.has(num);
          const isLatest = latestNumber === num;

          return (
            <div
              key={num}
              data-testid={`board-num-${num}`}
              className={`flex aspect-square items-center justify-center rounded-lg text-xs sm:text-sm font-bold transition-all ${
                isLatest
                  ? "bg-gradient-to-br from-amber-400 to-orange-500 text-slate-950 ring-2 ring-amber-200 shadow-lg shadow-amber-500/40 scale-105"
                  : isCalled
                  ? "bg-emerald-600/85 text-white border border-emerald-400/45 shadow-sm"
                  : "bg-white/5 text-emerald-200/40 border border-white/5"
              }`}
            >
              {num}
            </div>
          );
        })}
      </div>
    </div>
  );
}
