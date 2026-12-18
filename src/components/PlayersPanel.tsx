import { Eye, Users } from "lucide-react";
import type { PlayerDTO } from "../types/game";

interface PlayersPanelProps {
  players: PlayerDTO[];
  onInspectTickets?: (player: PlayerDTO) => void;
}

export function PlayersPanel({ players, onInspectTickets }: PlayersPanelProps) {
  const nonAdminPlayers = players.filter((p) => p.role === "player");

  return (
    <div className="rounded-2xl border border-white/10 bg-slate-900/60 p-4 backdrop-blur-md">
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-2">
          <Users className="h-4 w-4 text-violet-400" />
          <h3 className="text-sm font-bold uppercase tracking-wider text-slate-200">
            Players ({nonAdminPlayers.length})
          </h3>
        </div>
      </div>

      {nonAdminPlayers.length === 0 ? (
        <p className="text-xs text-slate-400 py-3 text-center">
          No players have joined yet. Share the room code!
        </p>
      ) : (
        <div className="space-y-2 max-h-64 overflow-y-auto pr-1">
          {nonAdminPlayers.map((p) => (
            <div
              key={p.id}
              className="flex items-center justify-between rounded-xl border border-white/10 bg-white/[0.03] px-3 py-2"
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <span
                  className={`h-2.5 w-2.5 rounded-full shrink-0 ${
                    p.connectionStatus === "connected" ? "bg-emerald-400" : "bg-slate-500"
                  }`}
                />
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-white truncate">{p.displayName}</p>
                  <p className="text-[11px] text-slate-400">
                    {p.ticketCount} {p.ticketCount === 1 ? "ticket" : "tickets"} •{" "}
                    {p.connectionStatus}
                  </p>
                </div>
              </div>

              {onInspectTickets && (
                <button
                  type="button"
                  onClick={() => onInspectTickets(p)}
                  className="inline-flex items-center gap-1 rounded-lg border border-white/10 bg-white/5 px-2.5 py-1 text-xs font-medium text-slate-300 hover:bg-white/10 cursor-pointer"
                >
                  <Eye className="h-3.5 w-3.5" />
                  Tickets
                </button>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
