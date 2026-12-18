import { Check, ShieldAlert, X } from "lucide-react";
import type { PrizeClaimDTO } from "../types/game";

interface ClaimsQueueProps {
  claims: PrizeClaimDTO[];
  onApprove: (claimId: string) => void;
  onReject: (claimId: string) => void;
}

export function ClaimsQueue({ claims, onApprove, onReject }: ClaimsQueueProps) {
  const pending = claims.filter((c) => c.status === "pending");

  return (
    <div className="rounded-2xl border border-white/10 bg-slate-900/60 p-4 backdrop-blur-md">
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-2">
          <ShieldAlert className="h-4 w-4 text-amber-400" />
          <h3 className="text-sm font-bold uppercase tracking-wider text-slate-200">
            Pending Claims ({pending.length})
          </h3>
        </div>
      </div>

      {pending.length === 0 ? (
        <p className="text-xs text-slate-400 py-2">No pending claims awaiting verification.</p>
      ) : (
        <div className="space-y-2.5">
          {pending.map((claim) => (
            <div
              key={claim.id}
              className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-amber-400/25 bg-amber-500/10 px-3 py-2.5"
            >
              <div>
                <p className="text-sm font-bold text-white">
                  {claim.playerName} — {claim.prizeName}
                </p>
                <p className="text-xs text-amber-200/80">Ticket #{claim.ticketNumber}</p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => onApprove(claim.id)}
                  className="inline-flex items-center gap-1 rounded-lg bg-emerald-500 px-3 py-1.5 text-xs font-bold text-slate-950 hover:bg-emerald-400 cursor-pointer"
                >
                  <Check className="h-3.5 w-3.5" />
                  Approve
                </button>
                <button
                  type="button"
                  onClick={() => onReject(claim.id)}
                  className="inline-flex items-center gap-1 rounded-lg bg-rose-500/20 border border-rose-500/40 px-3 py-1.5 text-xs font-bold text-rose-200 hover:bg-rose-500/30 cursor-pointer"
                >
                  <X className="h-3.5 w-3.5" />
                  Reject
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
