import { useEffect, useMemo, useRef, useState } from "react";
import {
  Copy,
  Pause,
  Play,
  Radio,
  Square,
  Ticket,
  Users,
  Volume2,
  X,
} from "lucide-react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { BallDisplay } from "../components/BallDisplay";
import { ClaimsQueue } from "../components/ClaimsQueue";
import { Header } from "../components/Header";
import { NumberBoard } from "../components/NumberBoard";
import { PlayersPanel } from "../components/PlayersPanel";
import { PrizePanel } from "../components/PrizePanel";
import { TambolaTicket } from "../components/TambolaTicket";
import { api } from "../lib/api";
import { getRoomSession } from "../lib/storage";
import { TambolaWSClient } from "../lib/ws";
import { useGameStore } from "../store/gameStore";
import type { PlayerDTO } from "../types/game";

export function AdminGamePage() {
  const { roomCode = "" } = useParams();
  const navigate = useNavigate();
  const code = roomCode.toUpperCase();
  const session = useMemo(() => getRoomSession(code), [code]);

  const {
    room,
    players,
    calledNumbers,
    latestNumber,
    remainingCount,
    prizes,
    claims,
    winners,
    myTickets,
    wsStatus,
    setSnapshot,
    setWsStatus,
    applyServerMessage,
    addToast,
    reset,
  } = useGameStore();

  const wsRef = useRef<TambolaWSClient | null>(null);
  const [busyAction, setBusyAction] = useState<string | null>(null);
  const [inspectedPlayer, setInspectedPlayer] = useState<PlayerDTO | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);

  useEffect(() => {
    if (!session || session.role !== "admin") {
      navigate("/create");
      return;
    }

    let cancelled = false;
    api
      .getState(code, session.token)
      .then((snap) => {
        if (!cancelled) setSnapshot(snap);
      })
      .catch((err) => {
        if (!cancelled) setLoadError(err instanceof Error ? err.message : "Failed to load room");
      });

    const client = new TambolaWSClient(
      code,
      session.token,
      (msg) => applyServerMessage(msg),
      (st) => setWsStatus(st)
    );
    wsRef.current = client;
    client.connect();

    return () => {
      cancelled = true;
      client.disconnect();
      wsRef.current = null;
      reset();
    };
  }, [code, session, navigate, setSnapshot, applyServerMessage, setWsStatus, reset]);

  const runAction = async (name: string, fn: () => Promise<unknown>) => {
    setBusyAction(name);
    try {
      await fn();
    } catch (err) {
      addToast({
        kind: "error",
        title: "Action Failed",
        message: err instanceof Error ? err.message : "Error",
      });
    } finally {
      setBusyAction(null);
    }
  };

  const copyInvite = async () => {
    const url = `${window.location.origin}/join?code=${code}`;
    try {
      await navigator.clipboard.writeText(url);
      addToast({ kind: "success", title: "Invite Link Copied", message: `Room Code: ${code}` });
    } catch {
      addToast({ kind: "info", title: `Room Code: ${code}`, message: url });
    }
  };

  if (loadError) {
    return (
      <div className="min-h-screen flex flex-col">
        <Header />
        <div className="mx-auto max-w-md px-4 py-16 text-center space-y-4">
          <p className="text-rose-300 font-semibold">{loadError}</p>
          <Link to="/" className="inline-block text-sm text-violet-300 underline">
            Return Home
          </Link>
        </div>
      </div>
    );
  }

  if (!room || !session) {
    return (
      <div className="min-h-screen flex flex-col">
        <Header />
        <div className="flex-1 flex items-center justify-center text-sm text-slate-400">
          Loading Host Console...
        </div>
      </div>
    );
  }

  const nonAdminPlayers = players.filter((p) => p.role === "player");
  const totalTickets = nonAdminPlayers.reduce((sum, p) => sum + p.ticketCount, 0);
  const calledSet = new Set(calledNumbers.map((c) => c.number));
  const inspectedTickets = inspectedPlayer
    ? myTickets.filter((t) => t.playerId === inspectedPlayer.id)
    : [];

  return (
    <div className="min-h-screen flex flex-col">
      <Header
        roomCode={room.roomCode}
        roomName={room.roomName}
        wsStatus={wsStatus}
        rightSlot={
          <button
            type="button"
            onClick={copyInvite}
            className="inline-flex items-center gap-1.5 rounded-xl border border-violet-400/35 bg-violet-500/15 px-3 py-1.5 text-xs font-bold text-violet-200 hover:bg-violet-500/25 cursor-pointer"
          >
            <Copy className="h-3.5 w-3.5" />
            <span>{room.roomCode}</span>
          </button>
        }
      />

      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-5 space-y-5">
        {/* Top Control Bar */}
        <section className="rounded-2xl border border-white/10 bg-slate-900/70 p-4 backdrop-blur-md flex flex-wrap items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-4">
            <div>
              <span className="text-[11px] uppercase tracking-wider text-slate-400 block">
                Status
              </span>
              <span
                className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-bold uppercase ${
                  room.status === "active"
                    ? "bg-emerald-500/20 text-emerald-300"
                    : room.status === "paused"
                    ? "bg-amber-500/20 text-amber-300"
                    : room.status === "ended"
                    ? "bg-rose-500/20 text-rose-300"
                    : "bg-violet-500/20 text-violet-300"
                }`}
              >
                <Radio className="h-3 w-3" />
                {room.status}
              </span>
            </div>

            <div className="flex items-center gap-1.5 text-xs text-slate-300">
              <Users className="h-4 w-4 text-violet-400" />
              <strong>{nonAdminPlayers.length}</strong> / {room.maxPlayers} players
            </div>

            <div className="flex items-center gap-1.5 text-xs text-slate-300">
              <Ticket className="h-4 w-4 text-amber-400" />
              <strong>{totalTickets}</strong> tickets
            </div>

            {room.settings.autoCallEnabled && (
              <span className="rounded-full bg-sky-500/15 border border-sky-400/30 px-2.5 py-0.5 text-[11px] font-semibold text-sky-300">
                Auto-call: {room.settings.callIntervalSeconds}s
              </span>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {room.status === "waiting" && (
              <button
                type="button"
                disabled={busyAction !== null}
                onClick={() => runAction("start", () => api.startGame(code, session.token))}
                className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-emerald-400 to-teal-500 px-4 py-2 text-xs font-bold text-slate-950 shadow hover:brightness-110 disabled:opacity-50 cursor-pointer"
              >
                <Play className="h-4 w-4" />
                Start Game
              </button>
            )}

            {room.status === "active" && (
              <>
                <button
                  type="button"
                  disabled={busyAction !== null}
                  onClick={() => runAction("call", () => api.callNumber(code, session.token))}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-violet-500 via-fuchsia-500 to-amber-500 px-4 py-2 text-xs font-bold text-white shadow-lg shadow-violet-500/25 hover:brightness-110 disabled:opacity-50 cursor-pointer"
                >
                  <Volume2 className="h-4 w-4" />
                  Call Next Number
                </button>

                <button
                  type="button"
                  disabled={busyAction !== null}
                  onClick={() => runAction("pause", () => api.pauseGame(code, session.token))}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-amber-400/40 bg-amber-500/15 px-3.5 py-2 text-xs font-bold text-amber-200 hover:bg-amber-500/25 cursor-pointer"
                >
                  <Pause className="h-4 w-4" />
                  Pause
                </button>
              </>
            )}

            {room.status === "paused" && (
              <button
                type="button"
                disabled={busyAction !== null}
                onClick={() => runAction("resume", () => api.resumeGame(code, session.token))}
                className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-500 px-4 py-2 text-xs font-bold text-slate-950 hover:bg-emerald-400 cursor-pointer"
              >
                <Play className="h-4 w-4" />
                Resume
              </button>
            )}

            {room.status !== "ended" && (
              <button
                type="button"
                disabled={busyAction !== null}
                onClick={() => runAction("end", () => api.endGame(code, session.token))}
                className="inline-flex items-center gap-1.5 rounded-xl border border-rose-500/40 bg-rose-500/15 px-3.5 py-2 text-xs font-bold text-rose-200 hover:bg-rose-500/25 cursor-pointer"
              >
                <Square className="h-3.5 w-3.5" />
                End Game
              </button>
            )}
          </div>
        </section>

        {/* Main Grid */}
        <div className="grid gap-5 lg:grid-cols-12">
          <div className="lg:col-span-7 space-y-5">
            <BallDisplay
              latestNumber={latestNumber}
              calledNumbers={calledNumbers}
              remainingCount={remainingCount}
            />
            <NumberBoard
              calledNumbers={calledNumbers}
              latestNumber={latestNumber?.number ?? null}
            />
          </div>

          <div className="lg:col-span-5 space-y-5">
            {room.settings.claimValidationMode === "manual" && (
              <ClaimsQueue
                claims={claims}
                onApprove={(id) =>
                  runAction(`approve-${id}`, () => api.approveClaim(code, session.token, id))
                }
                onReject={(id) =>
                  runAction(`reject-${id}`, () => api.rejectClaim(code, session.token, id))
                }
              />
            )}

            <PrizePanel prizes={prizes} winners={winners} claims={claims} />

            <PlayersPanel
              players={players}
              onInspectTickets={(p) => setInspectedPlayer(p)}
            />
          </div>
        </div>
      </main>

      {/* Ticket Inspector Modal */}
      {inspectedPlayer && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm">
          <div className="max-h-[85vh] w-full max-w-2xl overflow-y-auto rounded-3xl border border-white/15 bg-[#120e2c] p-5 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-lg font-bold text-white">
                  {inspectedPlayer.displayName}&apos;s Tickets
                </h3>
                <p className="text-xs text-slate-400">
                  {inspectedTickets.length} ticket(s) assigned
                </p>
              </div>
              <button
                type="button"
                onClick={() => setInspectedPlayer(null)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-white/10 hover:text-white cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="space-y-4">
              {inspectedTickets.map((t) => (
                <TambolaTicket
                  key={t.id}
                  ticket={t}
                  calledNumbers={calledSet}
                  latestNumber={latestNumber?.number ?? null}
                  interactive={false}
                />
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
