import { Award, CheckCircle2, Clock, Trophy } from "lucide-react";
import type { PrizeClaimDTO, PrizeCode, RoomPrizeConfig, WinnerDTO } from "../types/game";

interface PrizePanelProps {
  prizes: RoomPrizeConfig[];
  winners: WinnerDTO[];
  claims: PrizeClaimDTO[];
  canClaim?: boolean;
  onClaim?: (prizeCode: PrizeCode) => void;
  claimingPrize?: PrizeCode | null;
}

export function PrizePanel({
  prizes,
  winners,
  claims,
  canClaim = false,
  onClaim,
  claimingPrize,
}: PrizePanelProps) {
  const enabledPrizes = prizes.filter((p) => p.isEnabled);

  return (
    <div className="space-y-4">
      <div className="rounded-2xl border border-emerald-200 bg-[#f6fbf7] p-4">
        <div className="flex items-center gap-2 mb-3">
          <Trophy className="h-4 w-4 text-amber-500" />
          <h3 className="text-sm font-bold uppercase tracking-wider text-emerald-950">
            Prizes & Claims
          </h3>
        </div>

        <div className="space-y-2">
          {enabledPrizes.map((prize) => {
            const isFull = prize.winnersCount >= prize.maxWinners;
            const pendingCount = claims.filter(
              (c) => c.prizeCode === prize.prizeCode && c.status === "pending"
            ).length;

            return (
              <div
                key={prize.prizeCategoryId}
                className="flex items-center justify-between gap-3 rounded-xl border border-emerald-200/80 bg-white px-3 py-2.5 shadow-sm"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <p className="text-sm font-semibold text-emerald-950 truncate">{prize.name}</p>
                    <span className="text-[11px] font-medium text-emerald-700/70">
                      {prize.winnersCount}/{prize.maxWinners}
                    </span>
                  </div>
                  <p className="text-xs text-emerald-800/70 truncate">{prize.description}</p>
                </div>

                {isFull ? (
                  <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-emerald-100 px-2.5 py-1 text-xs font-semibold text-emerald-800 border border-emerald-300">
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    Won
                  </span>
                ) : canClaim && onClaim ? (
                  <button
                    type="button"
                    disabled={claimingPrize === prize.prizeCode}
                    onClick={() => onClaim(prize.prizeCode)}
                    className="shrink-0 rounded-lg bg-gradient-to-r from-[#229644] to-[#166d30] px-3 py-1.5 text-xs font-bold text-white shadow hover:brightness-110 disabled:opacity-50 transition-all cursor-pointer"
                  >
                    {claimingPrize === prize.prizeCode ? "Claiming..." : "Claim"}
                  </button>
                ) : pendingCount > 0 ? (
                  <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-amber-100 px-2.5 py-1 text-xs font-semibold text-amber-800 border border-amber-300">
                    <Clock className="h-3.5 w-3.5" />
                    {pendingCount} Pending
                  </span>
                ) : (
                  <span className="shrink-0 text-xs font-medium text-emerald-700/50">Open</span>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {winners.length > 0 && (
        <div className="rounded-2xl border border-amber-300 bg-amber-50/70 p-4">
          <div className="flex items-center gap-2 mb-3">
            <Award className="h-4 w-4 text-amber-600" />
            <h3 className="text-sm font-bold uppercase tracking-wider text-amber-900">
              Winners ({winners.length})
            </h3>
          </div>
          <div className="space-y-2">
            {winners.map((w) => (
              <div
                key={w.id}
                className="flex items-center justify-between rounded-xl border border-amber-200 bg-white px-3 py-2"
              >
                <div>
                  <p className="text-sm font-bold text-emerald-950">{w.playerName}</p>
                  <p className="text-xs text-amber-700">
                    {w.prizeName} • Ticket #{w.ticketNumber}
                  </p>
                </div>
                <span className="text-[11px] text-emerald-700/70">
                  Call #{w.winningSequence}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
