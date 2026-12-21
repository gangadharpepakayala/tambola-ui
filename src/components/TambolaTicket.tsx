import { Check } from "lucide-react";
import type { TambolaTicketDTO } from "../types/game";

interface TambolaTicketProps {
  ticket: TambolaTicketDTO;
  calledNumbers: Set<number>;
  latestNumber: number | null;
  interactive?: boolean;
  compact?: boolean;
  onToggleNumber?: (ticketId: string, num: number, nextMarked: boolean) => void;
}

export function TambolaTicket({
  ticket,
  calledNumbers,
  latestNumber,
  interactive = true,
  compact = false,
  onToggleNumber,
}: TambolaTicketProps) {
  const markedSet = new Set(ticket.markedNumbers);

  return (
    <div
      className={`rounded-2xl border border-amber-700/50 bg-[#1a1109]/92 shadow-xl shadow-black/40 ${
        compact ? "p-2 sm:p-2.5" : "p-3 sm:p-4"
      }`}
    >
      <div className={`flex items-center justify-between ${compact ? "mb-1.5" : "mb-2.5"}`}>
        <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-amber-300">
          Ticket #{ticket.ticketNumber}
        </span>
        <span className="text-[11px] font-medium text-emerald-200/80">
          {markedSet.size} / 15 marked
        </span>
      </div>

      <div className={`grid grid-cols-9 ${compact ? "gap-1 sm:gap-1.5" : "gap-1 sm:gap-1.5"}`}>
        {ticket.grid.map((row, rIdx) =>
          row.map((num, cIdx) => {
            if (num === null) {
              return (
                <div
                  key={`${rIdx}-${cIdx}`}
                  className={`${
                    compact ? "h-8 sm:h-10 lg:h-12" : "aspect-[4/3] sm:aspect-square"
                  } rounded-lg bg-[#082018]/75 border border-emerald-500/15`}
                />
              );
            }

            const isCalled = calledNumbers.has(num);
            const isMarked = markedSet.has(num);
            const isLatest = latestNumber === num;

            return (
              <button
                key={`${rIdx}-${cIdx}`}
                type="button"
                disabled={!interactive || !isCalled}
                onClick={() => {
                  if (interactive && isCalled && onToggleNumber) {
                    onToggleNumber(ticket.id, num, !isMarked);
                  }
                }}
                aria-label={`Ticket ${ticket.ticketNumber} number ${num}`}
                className={`relative flex ${
                  compact ? "h-8 sm:h-10 lg:h-12 text-xs sm:text-sm lg:text-base" : "aspect-[4/3] sm:aspect-square text-sm sm:text-base"
                } items-center justify-center rounded-lg font-extrabold transition-all ${
                  isMarked
                    ? "bg-gradient-to-br from-emerald-500 via-emerald-600 to-teal-700 text-white shadow-lg shadow-emerald-600/40 ring-1 ring-amber-300/80"
                    : isLatest
                    ? "bg-amber-500/35 text-amber-100 border-2 border-amber-400 animate-pulse cursor-pointer"
                    : isCalled
                    ? "bg-amber-500/20 text-amber-100 border border-amber-400/50 hover:bg-amber-500/35 cursor-pointer"
                    : "bg-[#0e3427] text-emerald-50/95 border border-emerald-500/25 cursor-default"
                }`}
              >
                <span>{num}</span>
                {isMarked && (
                  <Check className="absolute top-0.5 right-0.5 h-2.5 w-2.5 text-white/90 stroke-[3]" />
                )}
              </button>
            );
          })
        )}
      </div>
    </div>
  );
}
