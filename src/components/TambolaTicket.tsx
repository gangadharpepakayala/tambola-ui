import { Check } from "lucide-react";
import type { TambolaTicketDTO } from "../types/game";

interface TambolaTicketProps {
  ticket: TambolaTicketDTO;
  calledNumbers: Set<number>;
  latestNumber: number | null;
  interactive?: boolean;
  onToggleNumber?: (ticketId: string, num: number, nextMarked: boolean) => void;
}

export function TambolaTicket({
  ticket,
  calledNumbers,
  latestNumber,
  interactive = true,
  onToggleNumber,
}: TambolaTicketProps) {
  const markedSet = new Set(ticket.markedNumbers);

  return (
    <div className="rounded-2xl border border-violet-400/25 bg-gradient-to-b from-[#171236] to-[#0f0c24] p-3 sm:p-4 shadow-xl">
      <div className="flex items-center justify-between mb-2.5">
        <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-violet-300">
          Ticket #{ticket.ticketNumber}
        </span>
        <span className="text-xs text-slate-400">
          {markedSet.size} / 15 marked
        </span>
      </div>

      <div className="grid grid-cols-9 gap-1 sm:gap-1.5">
        {ticket.grid.map((row, rIdx) =>
          row.map((num, cIdx) => {
            if (num === null) {
              return (
                <div
                  key={`${rIdx}-${cIdx}`}
                  className="aspect-[4/3] sm:aspect-square rounded-lg bg-white/[0.03] border border-white/[0.04]"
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
                className={`relative flex aspect-[4/3] sm:aspect-square items-center justify-center rounded-lg font-extrabold text-sm sm:text-base transition-all ${
                  isMarked
                    ? "bg-gradient-to-br from-emerald-400 to-teal-600 text-slate-950 shadow-md shadow-emerald-500/30 ring-1 ring-emerald-200"
                    : isLatest
                    ? "bg-amber-400/25 text-amber-200 border-2 border-amber-400 animate-pulse cursor-pointer"
                    : isCalled
                    ? "bg-violet-500/25 text-violet-100 border border-violet-400/50 hover:bg-violet-500/40 cursor-pointer"
                    : "bg-slate-800/80 text-slate-200 border border-white/10 cursor-default"
                }`}
              >
                <span>{num}</span>
                {isMarked && (
                  <Check className="absolute top-0.5 right-0.5 h-3 w-3 text-slate-950 stroke-[3]" />
                )}
              </button>
            );
          })
        )}
      </div>
    </div>
  );
}
