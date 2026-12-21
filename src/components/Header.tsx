import { Sparkles, Wifi, WifiOff } from "lucide-react";
import { Link } from "react-router-dom";
import type { WSConnectionState } from "../lib/ws";

interface HeaderProps {
  roomCode?: string;
  roomName?: string;
  wsStatus?: WSConnectionState;
  rightSlot?: React.ReactNode;
}

export function Header({ roomCode, roomName, wsStatus, rightSlot }: HeaderProps) {
  return (
    <header className="sticky top-0 z-30 border-b border-amber-700/40 bg-[#1b1008]/90 backdrop-blur-xl">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 py-3">
        <Link to="/" className="flex items-center gap-2.5 group">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-emerald-500 via-teal-600 to-amber-500 shadow-lg shadow-emerald-600/25 ring-1 ring-amber-300/35">
            <Sparkles className="h-5 w-5 text-white" />
          </div>
          <div>
            <span className="text-base font-extrabold tracking-tight bg-gradient-to-r from-white via-emerald-200 to-amber-200 bg-clip-text text-transparent">
              Tambola Royale
            </span>
            {roomName && (
              <p className="text-xs text-slate-400 leading-none mt-0.5 truncate max-w-[160px] sm:max-w-xs">
                {roomName} {roomCode ? `• ${roomCode}` : ""}
              </p>
            )}
          </div>
        </Link>

        <div className="flex items-center gap-2.5">
          {wsStatus && (
            <span
              className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium border ${
                wsStatus === "connected"
                  ? "border-emerald-500/30 bg-emerald-500/15 text-emerald-300"
                  : wsStatus === "reconnecting" || wsStatus === "connecting"
                  ? "border-amber-500/30 bg-amber-500/15 text-amber-300"
                  : "border-rose-500/30 bg-rose-500/15 text-rose-300"
              }`}
            >
              {wsStatus === "connected" ? (
                <Wifi className="h-3.5 w-3.5" />
              ) : (
                <WifiOff className="h-3.5 w-3.5" />
              )}
              <span className="hidden sm:inline capitalize">{wsStatus}</span>
            </span>
          )}
          {rightSlot}
        </div>
      </div>
    </header>
  );
}
