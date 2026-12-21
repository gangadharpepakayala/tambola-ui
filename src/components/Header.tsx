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
    <header className="sticky top-0 z-30 border-b border-[#164b24] bg-gradient-to-r from-[#1c5e2d] via-[#267339] to-[#1a5629] text-white shadow-md">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 py-3">
        <Link to="/" className="flex items-center gap-2.5 group">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-white text-[#1b5a2b] shadow-sm">
            <Sparkles className="h-5 w-5" />
          </div>
          <div>
            <span className="text-base font-extrabold tracking-tight text-white">
              Tambola <span className="text-amber-300">Royale</span>
            </span>
            {roomName && (
              <p className="text-xs text-emerald-100 leading-none mt-0.5 truncate max-w-[160px] sm:max-w-xs">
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
