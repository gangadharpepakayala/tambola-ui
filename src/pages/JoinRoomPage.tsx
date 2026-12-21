import { useState } from "react";
import { ArrowLeft, Loader2, LogIn } from "lucide-react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { Header } from "../components/Header";
import { api } from "../lib/api";
import { getRoomSession, saveRoomSession } from "../lib/storage";
import type { RoomSummaryDTO } from "../types/game";

export function JoinRoomPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [roomCode, setRoomCode] = useState((searchParams.get("code") || "").toUpperCase());
  const [playerName, setPlayerName] = useState("");
  const [roomPreview, setRoomPreview] = useState<RoomSummaryDTO | null>(null);
  const [checking, setChecking] = useState(false);
  const [joining, setJoining] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleCheckRoom = async () => {
    const clean = roomCode.trim().toUpperCase();
    if (clean.length < 4) return;
    setError(null);
    setChecking(true);
    try {
      const res = await api.getRoom(clean);
      setRoomPreview(res.room);
    } catch (err) {
      setRoomPreview(null);
      setError(err instanceof Error ? err.message : "Room not found");
    } finally {
      setChecking(false);
    }
  };

  const handleJoin = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanCode = roomCode.trim().toUpperCase();
    setError(null);

    // If user already has a valid local session for this room, offer direct rejoin
    const existing = getRoomSession(cleanCode);
    if (existing && existing.displayName.toLowerCase() === playerName.trim().toLowerCase()) {
      navigate(existing.role === "admin" ? `/admin/${cleanCode}` : `/play/${cleanCode}`);
      return;
    }

    setJoining(true);
    try {
      const res = await api.joinRoom(cleanCode, playerName.trim());
      saveRoomSession({
        roomCode: res.room.roomCode,
        roomName: res.room.roomName,
        token: res.token,
        playerId: res.playerId,
        role: "player",
        displayName: playerName.trim(),
        savedAt: new Date().toISOString(),
      });
      navigate(`/play/${res.room.roomCode}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to join room");
    } finally {
      setJoining(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col">
      <Header />
      <main className="mx-auto w-full max-w-md flex-1 px-4 py-10">
        <Link
          to="/"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-400 hover:text-white mb-4"
        >
          <ArrowLeft className="h-3.5 w-3.5" /> Back to Home
        </Link>

        <form
          onSubmit={handleJoin}
          className="rounded-3xl border border-amber-700/45 bg-[#0c261d]/90 p-6 sm:p-8 shadow-2xl space-y-5 backdrop-blur-md"
        >
          <div>
            <h1 className="text-2xl font-black text-white">Join a Game</h1>
            <p className="text-xs text-slate-400 mt-1">
              Enter the 6-character room code shared by your host.
            </p>
          </div>

          {error && (
            <div className="rounded-xl border border-rose-500/40 bg-rose-500/15 px-4 py-3 text-sm text-rose-200">
              {error}
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1.5">
              Room Code
            </label>
            <div className="flex gap-2">
              <input
                type="text"
                required
                maxLength={10}
                value={roomCode}
                onChange={(e) => {
                  setRoomCode(e.target.value.toUpperCase());
                  setRoomPreview(null);
                }}
                placeholder="e.g. X7K9M2"
                className="flex-1 rounded-xl border border-white/15 bg-black/30 px-3.5 py-2.5 text-sm font-mono uppercase tracking-widest text-white placeholder:text-slate-500 focus:border-violet-400 focus:outline-none"
              />
              <button
                type="button"
                onClick={handleCheckRoom}
                disabled={checking || roomCode.trim().length < 4}
                className="rounded-xl border border-white/15 bg-white/5 px-3.5 py-2 text-xs font-bold text-slate-200 hover:bg-white/10 disabled:opacity-40 cursor-pointer"
              >
                {checking ? "..." : "Verify"}
              </button>
            </div>
          </div>

          {roomPreview && (
            <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-3 text-xs space-y-1">
              <p className="font-bold text-emerald-200">{roomPreview.roomName}</p>
              <p className="text-emerald-300/80">
                Host: {roomPreview.hostName} • {roomPreview.playerCount}/{roomPreview.maxPlayers}{" "}
                players • {roomPreview.ticketsPerPlayer} ticket(s) each
              </p>
              <p className="text-emerald-300/80 capitalize">Status: {roomPreview.status}</p>
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1.5">
              Your Display Name
            </label>
            <input
              type="text"
              required
              minLength={2}
              maxLength={32}
              value={playerName}
              onChange={(e) => setPlayerName(e.target.value)}
              placeholder="e.g. Priya"
              className="w-full rounded-xl border border-white/15 bg-black/30 px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500 focus:border-violet-400 focus:outline-none"
            />
          </div>

          <button
            type="submit"
            disabled={joining}
            className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-emerald-500 via-teal-600 to-amber-500 px-6 py-3.5 text-sm font-bold text-white shadow-lg shadow-emerald-600/25 hover:brightness-110 disabled:opacity-50 transition-all cursor-pointer"
          >
            {joining ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Joining Room...
              </>
            ) : (
              <>
                <LogIn className="h-4 w-4" />
                Join Room & Get Tickets
              </>
            )}
          </button>
        </form>
      </main>
    </div>
  );
}
