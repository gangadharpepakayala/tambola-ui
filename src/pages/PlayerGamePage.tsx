import { useEffect, useMemo, useRef, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { GameArena } from "../components/GameArena";
import { Header } from "../components/Header";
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
    players,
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

  const handleClaimPrize = async (ticketId: string, prizeCode: PrizeCode) => {
    if (!session) return;
    setClaimingPrize(prizeCode);
    try {
      const res = await api.submitClaim(code, session.token, ticketId, prizeCode);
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
        <div className="flex-1 flex items-center justify-center text-slate-300 text-sm">
          Connecting to Room {code}...
        </div>
      </div>
    );
  }

  return (
    <GameArena
      role="player"
      room={room}
      players={players}
      calledNumbers={calledNumbers}
      latestNumber={latestNumber?.number ?? null}
      remainingCount={remainingCount}
      prizes={prizes}
      claims={claims}
      winners={winners}
      myTickets={myTickets}
      autoMarkEnabled={autoMarkEnabled}
      wsStatus={wsStatus}
      busyAction={null}
      claimingPrize={claimingPrize}
      onToggleAutoMark={setAutoMarkEnabled}
      onToggleNumber={handleToggleNumber}
      onClaimPrize={handleClaimPrize}
      onCopyInvite={copyInvite}
    />
  );
}
