import type { CalledNumberDTO } from "../types/game";

interface NumberBoardProps {
  calledNumbers: CalledNumberDTO[];
  latestNumber: number | null;
}

export function NumberBoard({ calledNumbers, latestNumber }: NumberBoardProps) {
  const calledSet = new Set(calledNumbers.map((c) => c.number));

  return (
    <div className="rounded-2xl border border-emerald-200 bg-[#f6fbf7] p-4">
      <div className="flex items-center justify-between mb-3">
        <h3 className="text-sm font-bold uppercase tracking-wider text-emerald-950">
          Number Board (1–90)
        </h3>
        <span className="text-xs font-bold text-emerald-700">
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
                  ? "bg-gradient-to-br from-amber-400 to-orange-500 text-slate-950 ring-2 ring-amber-300 shadow-md scale-105"
                  : isCalled
                  ? "bg-emerald-600 text-white border border-emerald-700/30 shadow-sm"
                  : "bg-white text-emerald-900/40 border border-emerald-200/70"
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
