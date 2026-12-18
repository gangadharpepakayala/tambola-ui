import { useEffect, useMemo, useRef, useState } from "react";
import { CheckSquare, Sparkles, Square } from "lucide-react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { BallDisplay } from "../components/BallDisplay";
import { Header } from "../components/Header";
import { NumberBoard } from "../components/NumberBoard";
import { PrizePanel } from "../components/PrizePanel";
import { TambolaTicket } from "../components/TambolaTicket";
import { api } from "../lib/api";
import { getRoomSession } from "../lib/storage";
import { TambolaWSClient } from "../lib/ws";
import { useGameStore } from "../store/gameStore";
import type { PrizeCode } from "../types/game";

export function PlayerGamePage() {
  const { roomCode = "" } = useParams();
  const navigate = useNavigate();
  const code = roomCode.toUpperCase();
  const session = useMemo(() => getRoomSession(code), [code]);

  const {
    room,
    calledNumbers,
    latestNumber,
    remainingCount,
    prizes,
    claims,
    winners,
    myTickets,
    autoMarkEnabled,
    wsStatus,
    setSnapshot,
    setWsStatus,
    setAutoMarkEnabled,
    toggleLocalTicketMark,
    applyServerMessage,
    addToast,
    reset,
  } = useGameStore();

  const wsRef = useRef<TambolaWSClient | null>(null);
  const [activeTicketIndex, setActiveTicketIndex] = useState(0);
  const [claimingPrize, setClaimingPrize] = useState<PrizeCode | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);

  useEffect(() => {
    if (!session) {
      navigate(`/join?code=${code}`);
      return;
    }

    let cancelled = false;
    api
      .getState(code, session.token)
      .then((snap) => {
        if (!cancelled) setSnapshot(snap);
      })
      .catch((err) => {
        if (!cancelled) setLoadError(err instanceof Error ? err.message : "Failed to load game");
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

  const handleToggleNumber = (ticketId: string, num: number, nextMarked: boolean) => {
    toggleLocalTicketMark(ticketId, num);
    wsRef.current?.send({
      type: "MARK_TICKET_NUMBER",
      ticketId,
      number: num,
      marked: nextMarked,
    });
  };

  const handleClaimPrize = async (prizeCode: PrizeCode) => {
    if (!session || myTickets.length === 0) return;
    const selectedTicket = myTickets[activeTicketIndex] ?? myTickets[0];
    setClaimingPrize(prizeCode);
    try {
      const res = await api.submitClaim(code, session.token, selectedTicket.id, prizeCode);
      if (res.claim.status === "pending") {
        addToast({
          kind: "info",
          title: "Claim Submitted",
          message: "Waiting for host approval.",
        });
      }
    } catch (err) {
      addToast({
        kind: "error",
        title: "Claim Rejected",
        message: err instanceof Error ? err.message : "Invalid claim",
      });
    } finally {
      setClaimingPrize(null);
    }
  };

  if (loadError) {
    return (
      <div className="min-h-screen flex flex-col">
        <Header />
        <div className="mx-auto max-w-md px-4 py-16 text-center space-y-4">
          <p className="text-rose-300 font-semibold">{loadError}</p>
          <Link to="/join" className="inline-block text-sm text-violet-300 underline">
            Join Another Room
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
          Connecting to Room {code}...
        </div>
      </div>
    );
  }

  const calledSet = new Set(calledNumbers.map((c) => c.number));
  const currentTicket = myTickets[activeTicketIndex] ?? myTickets[0];

  return (
    <div className="min-h-screen flex flex-col">
      <Header
        roomCode={room.roomCode}
        roomName={room.roomName}
        wsStatus={wsStatus}
        rightSlot={
          <span className="rounded-xl border border-white/10 bg-white/5 px-3 py-1.5 text-xs font-semibold text-slate-200">
            {session.displayName}
          </span>
        }
      />

      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-4 space-y-4">
        {/* Status Banner */}
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-white/10 bg-slate-900/60 px-4 py-3">
          <div className="flex items-center gap-3 text-xs">
            <span
              className={`rounded-full px-2.5 py-0.5 font-bold uppercase ${
                room.status === "active"
                  ? "bg-emerald-500/20 text-emerald-300"
                  : room.status === "paused"
                  ? "bg-amber-500/20 text-amber-300"
                  : room.status === "ended"
                  ? "bg-rose-500/20 text-rose-300"
                  : "bg-violet-500/20 text-violet-300"
              }`}
            >
              {room.status === "waiting" ? "Waiting for Host to Start" : room.status}
            </span>
            <span className="text-slate-400">
              Room: <strong className="text-white font-mono">{room.roomCode}</strong>
            </span>
          </div>

          {room.settings.autoMarkAllowed && (
            <button
              type="button"
              onClick={() => setAutoMarkEnabled(!autoMarkEnabled)}
              className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-semibold transition-all cursor-pointer ${
                autoMarkEnabled
                  ? "border-emerald-400/40 bg-emerald-500/15 text-emerald-200"
                  : "border-white/15 bg-white/5 text-slate-300"
              }`}
            >
              {autoMarkEnabled ? (
                <CheckSquare className="h-3.5 w-3.5" />
              ) : (
                <Square className="h-3.5 w-3.5" />
              )}
              Auto-Mark {autoMarkEnabled ? "ON" : "OFF"}
            </button>
          )}
        </div>

        {/* Landscape-friendly 2-column layout */}
        <div className="grid gap-4 lg:grid-cols-12">
          {/* Left / Top: Ball + Tickets */}
          <div className="lg:col-span-7 space-y-4">
            <BallDisplay
              latestNumber={latestNumber}
              calledNumbers={calledNumbers}
              remainingCount={remainingCount}
            />

            {myTickets.length > 1 && (
              <div className="flex items-center gap-2 overflow-x-auto pb-1">
                {myTickets.map((t, idx) => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setActiveTicketIndex(idx)}
                    className={`shrink-0 rounded-xl px-3.5 py-2 text-xs font-bold transition-all cursor-pointer ${
                      idx === activeTicketIndex
                        ? "bg-gradient-to-r from-violet-500 to-fuchsia-500 text-white shadow"
                        : "border border-white/10 bg-white/5 text-slate-300 hover:bg-white/10"
                    }`}
                  >
                    Ticket #{t.ticketNumber}
                  </button>
                ))}
              </div>
            )}

            {currentTicket ? (
              <TambolaTicket
                ticket={currentTicket}
                calledNumbers={calledSet}
                latestNumber={latestNumber?.number ?? null}
                interactive={room.status === "active" || room.status === "paused"}
                onToggleNumber={handleToggleNumber}
              />
            ) : (
              <div className="rounded-2xl border border-white/10 bg-slate-900/50 p-6 text-center text-sm text-slate-400">
                <Sparkles className="h-5 w-5 mx-auto mb-2 text-violet-400" />
                No tickets assigned.
              </div>
            )}

            <NumberBoard
              calledNumbers={calledNumbers}
              latestNumber={latestNumber?.number ?? null}
            />
          </div>

          {/* Right: Prizes & Winners */}
          <div className="lg:col-span-5 space-y-4">
            <PrizePanel
              prizes={prizes}
              winners={winners}
              claims={claims}
              canClaim={room.status === "active" || room.status === "paused"}
              onClaim={handleClaimPrize}
              claimingPrize={claimingPrize}
            />
          </div>
        </div>
      </main>
    </div>
  );
}
