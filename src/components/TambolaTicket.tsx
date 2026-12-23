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
  interactive = true,
  compact = false,
  onToggleNumber,
}: TambolaTicketProps) {
  const markedSet = new Set(ticket.markedNumbers);

  return (
    <div
      className={`rounded-2xl border-2 border-[#a87842] bg-gradient-to-br from-[#e7c79a] via-[#dcb27d] to-[#cca068] shadow-lg shadow-[#6b4823]/20 ${
        compact ? "p-2.5 sm:p-3" : "p-3 sm:p-4"
      }`}
    >
      <div className={`flex items-center justify-between ${compact ? "mb-1.5" : "mb-2.5"}`}>
        <span className="inline-flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-wider text-[#4a2e12]">
          Ticket #{ticket.ticketNumber}
        </span>
        <span className="text-[11px] font-bold text-[#4a2e12]">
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
                  } rounded-lg bg-[#edd5b3]/75 border border-[#c89e6a]/70 shadow-inner`}
                />
              );
            }

            const isCalled = calledNumbers.has(num);
            const isMarked = markedSet.has(num);

            return (
              <button
                key={`${rIdx}-${cIdx}`}
                type="button"
                disabled={!interactive || !isCalled || isMarked}
                onClick={() => {
                  if (interactive && isCalled && !isMarked && onToggleNumber) {
                    onToggleNumber(ticket.id, num, true);
                  }
                }}
                aria-label={`Ticket ${ticket.ticketNumber} number ${num}`}
                className={`relative flex ${
                  compact ? "h-8 sm:h-10 lg:h-12 text-xs sm:text-sm lg:text-base" : "aspect-[4/3] sm:aspect-square text-sm sm:text-base"
                } items-center justify-center rounded-lg font-extrabold transition-all ${
                  isMarked
                    ? "bg-gradient-to-br from-[#23a349] to-[#157531] text-white shadow-md shadow-emerald-900/25 ring-1 ring-white/80 cursor-default"
                    : `bg-[#fbf4e8] text-[#1f291e] border border-[#c9a16e] shadow-sm ${
                        interactive && isCalled ? "hover:bg-[#f5e7d0] cursor-pointer" : "cursor-default"
                      }`
                }`}
              >
                <span>{num}</span>
                {isMarked && (
                  <Check className="absolute top-0.5 right-0.5 h-2.5 w-2.5 text-white stroke-[3]" />
                )}
              </button>
            );
          })
        )}
      </div>
    </div>
  );
}
