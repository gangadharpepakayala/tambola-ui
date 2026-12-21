import { useMemo, useState, type CSSProperties } from "react";
import {
  Award,
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Copy,
  Crown,
  LayoutGrid,
  LogOut,
  Pause,
  Play,
  Settings,
  Sparkles,
  Square,
  Ticket,
  Trophy,
  Users,
  Volume2,
  X,
} from "lucide-react";
import { Link } from "react-router-dom";
import type {
  CalledNumberDTO,
  PlayerDTO,
  PlayerRole,
  PrizeClaimDTO,
  PrizeCode,
  RoomPrizeConfig,
  RoomSummaryDTO,
  TambolaTicketDTO,
  WinnerDTO,
} from "../types/game";
import type { WSConnectionState } from "../lib/ws";
import { NumberBoard } from "./NumberBoard";
import { PrizePanel } from "./PrizePanel";
import { TambolaTicket } from "./TambolaTicket";

interface GameArenaProps {
  role: PlayerRole;
  room: RoomSummaryDTO;
  players: PlayerDTO[];
  calledNumbers: CalledNumberDTO[];
  latestNumber: number | null;
  remainingCount: number;
  prizes: RoomPrizeConfig[];
  claims: PrizeClaimDTO[];
  winners: WinnerDTO[];
  myTickets: TambolaTicketDTO[];
  wsStatus: WSConnectionState;
  busyAction: string | null;
  claimingPrize: PrizeCode | null;
  onToggleNumber: (ticketId: string, num: number, nextMarked: boolean) => void;
  onClaimPrize: (ticketId: string, prizeCode: PrizeCode) => void;
  onCopyInvite: () => void;
  onStartGame?: () => void;
  onPauseGame?: () => void;
  onResumeGame?: () => void;
  onCallNumber?: () => void;
  onEndGame?: () => void;
  onApproveClaim?: (claimId: string) => void;
  onRejectClaim?: (claimId: string) => void;
}

const BALL_GRADIENTS = [
  "from-emerald-400 to-teal-700 shadow-emerald-600/40",
  "from-amber-400 to-orange-600 shadow-amber-500/40",
  "from-teal-400 to-emerald-700 shadow-teal-600/40",
  "from-yellow-500 to-amber-700 shadow-amber-600/40",
];

const AVATAR_COLORS = [
  "from-emerald-500 to-teal-700",
  "from-amber-500 to-orange-600",
  "from-teal-500 to-emerald-700",
  "from-yellow-500 to-amber-700",
  "from-lime-500 to-emerald-700",
  "from-orange-500 to-amber-800",
];

function formatRelativeTime(iso: string): string {
  const diffSec = Math.max(0, Math.floor((Date.now() - new Date(iso).getTime()) / 1000));
  if (diffSec < 60) return "just now";
  const mins = Math.floor(diffSec / 60);
  if (mins < 60) return `${mins} min ago`;
  return `${Math.floor(mins / 60)}h ago`;
}

export function GameArena({
  role,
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
  busyAction,
  claimingPrize,
  onToggleNumber,
  onClaimPrize,
  onCopyInvite,
  onStartGame,
  onPauseGame,
  onResumeGame,
  onCallNumber,
  onEndGame,
  onApproveClaim,
  onRejectClaim,
}: GameArenaProps) {
  const [activeTicketIndex, setActiveTicketIndex] = useState(0);
  const [showAllNumbers, setShowAllNumbers] = useState(false);
  const [showPrizesModal, setShowPrizesModal] = useState(false);
  const [showPlayersModal, setShowPlayersModal] = useState(false);
  const [showSettingsModal, setShowSettingsModal] = useState(false);

  const isHost = role === "admin";
  const calledSet = useMemo(() => new Set(calledNumbers.map((c) => c.number)), [calledNumbers]);
  // Stack order: most recently called previous number appears immediately to the right of the Calling Number
  const previousNumbers = useMemo(() => {
    return [...calledNumbers].slice(0, -1).slice(-10).reverse();
  }, [calledNumbers]);

  const countdownRingStyle = useMemo(
    () =>
      ({
        "--countdown-duration": `${room.settings.callIntervalSeconds}s`,
        "--ring-circumference": "175.93",
      }) as CSSProperties,
    [room.settings.callIntervalSeconds]
  );

  const safeIndex = Math.min(activeTicketIndex, Math.max(0, myTickets.length - 1));
  const selectedTicket = myTickets[safeIndex];

  // Combine pending/rejected claims and approved winners into a unified feed matching the image
  const claimFeed = useMemo(() => {
    const pendingAndRejected = claims.filter((c) => c.status === "pending" || c.status === "rejected");
    const items: Array<{
      id: string;
      status: "approved" | "pending" | "rejected";
      playerName: string;
      prizeName: string;
      subText: string;
      timeText: string;
      claimId?: string;
    }> = [];

    winners.forEach((w) => {
      items.push({
        id: `w-${w.id}`,
        status: "approved",
        playerName: w.playerName,
        prizeName: w.prizeName,
        subText: `#${w.winningSequence} (${w.prizeName})`,
        timeText: formatRelativeTime(w.declaredAt),
      });
    });

    pendingAndRejected.forEach((c) => {
      const prizeLabel = prizes.find((p) => p.prizeCode === c.prizeCode)?.name ?? c.prizeCode;
      items.push({
        id: `c-${c.id}`,
        status: c.status === "pending" ? "pending" : "rejected",
        playerName: c.playerName,
        prizeName: prizeLabel,
        subText: prizeLabel,
        timeText: c.status === "pending" ? "Waiting..." : "Rejected",
        claimId: c.id,
      });
    });

    return items;
  }, [winners, claims, prizes]);

  const pendingCount = claims.filter((c) => c.status === "pending").length;
  const visibleAvatars = players.slice(0, 6);
  const extraPlayersCount = Math.max(0, players.length - visibleAvatars.length);

  return (
    <div className="min-h-[100dvh] sm:h-[100dvh] flex flex-col bg-gradient-to-br from-[#062118] via-[#0b3325] to-[#1a1008] text-white overflow-x-hidden sm:overflow-hidden">
      {/* 1. Top Header Bar */}
      <header className="shrink-0 flex flex-wrap items-center justify-between gap-2 border-b border-amber-700/45 bg-[#1e1209]/92 px-2.5 py-1.5 sm:px-4 sm:py-2 backdrop-blur-md shadow-lg shadow-black/30">
        <div className="flex items-center gap-2 sm:gap-3">
          <Link to="/" className="flex items-center gap-2">
            <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-gradient-to-br from-emerald-500 to-teal-700 shadow-md shadow-emerald-600/35 ring-1 ring-amber-400/40">
              <Sparkles className="h-4 w-4 text-amber-200" />
            </span>
            <span className="text-sm sm:text-base font-black tracking-tight">
              Tambola <span className="text-amber-400">Royale</span>
            </span>
          </Link>

          <button
            type="button"
            onClick={() => setShowPlayersModal(true)}
            className="inline-flex items-center gap-1.5 rounded-full border border-amber-700/45 bg-[#2b1a0e]/90 px-2.5 py-1 text-[11px] font-semibold text-amber-100 hover:border-emerald-400/50 cursor-pointer"
          >
            <Users className="h-3.5 w-3.5 text-emerald-400" />
            <span>Players: {players.length}</span>
            <span
              className={`h-2 w-2 rounded-full ${
                wsStatus === "connected" ? "bg-emerald-400" : "bg-amber-400 animate-pulse"
              }`}
            />
          </button>

          <button
            type="button"
            onClick={onCopyInvite}
            title="Copy invite link"
            className="hidden md:inline-flex items-center gap-1 rounded-full border border-amber-600/35 bg-emerald-950/50 px-2.5 py-1 text-[11px] font-mono font-bold text-amber-300 hover:bg-emerald-900/50 cursor-pointer"
          >
            <span>{room.roomCode}</span>
            <Copy className="h-3 w-3" />
          </button>
        </div>

        {/* Right Action Controls */}
        <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
          <button
            type="button"
            onClick={() => setShowPrizesModal(true)}
            className="inline-flex items-center gap-1 rounded-full border border-amber-400/45 bg-amber-500/15 px-2.5 py-1 text-[11px] font-bold text-amber-200 hover:bg-amber-500/25 cursor-pointer"
          >
            <Award className="h-3.5 w-3.5 text-amber-400" />
            <span>Claim Prize</span>
          </button>

          {isHost ? (
            <>
              <button
                type="button"
                onClick={() => setShowSettingsModal(true)}
                className="inline-flex items-center gap-1 rounded-full border border-amber-700/45 bg-[#2b1a0e]/90 px-2.5 py-1 text-[11px] font-semibold text-amber-100 hover:bg-emerald-900/40 cursor-pointer"
              >
                <Settings className="h-3.5 w-3.5 text-emerald-400" />
                <span className="hidden sm:inline">Settings</span>
              </button>

              {room.status === "waiting" && onStartGame && (
                <button
                  type="button"
                  disabled={busyAction !== null}
                  onClick={onStartGame}
                  className="inline-flex items-center gap-1 rounded-full bg-gradient-to-r from-emerald-400 to-teal-500 px-3 py-1 text-[11px] font-bold text-slate-950 shadow hover:brightness-110 disabled:opacity-50 cursor-pointer"
                >
                  <Play className="h-3.5 w-3.5" />
                  <span>Start Game</span>
                </button>
              )}

              {room.status === "active" && (
                <>
                  {onCallNumber && (
                    <button
                      type="button"
                      disabled={busyAction !== null}
                      onClick={onCallNumber}
                      className="inline-flex items-center gap-1 rounded-full bg-gradient-to-r from-emerald-500 to-teal-600 px-3 py-1 text-[11px] font-bold text-white shadow shadow-emerald-600/30 hover:brightness-110 disabled:opacity-50 cursor-pointer"
                    >
                      <Volume2 className="h-3.5 w-3.5" />
                      <span>Call Next</span>
                    </button>
                  )}
                  {onPauseGame && (
                    <button
                      type="button"
                      disabled={busyAction !== null}
                      onClick={onPauseGame}
                      className="inline-flex items-center gap-1 rounded-full border border-amber-400/40 bg-amber-500/20 px-2.5 py-1 text-[11px] font-bold text-amber-200 hover:bg-amber-500/30 disabled:opacity-50 cursor-pointer"
                    >
                      <Pause className="h-3.5 w-3.5" />
                      <span className="hidden sm:inline">Pause Game</span>
                    </button>
                  )}
                </>
              )}

              {room.status === "paused" && onResumeGame && (
                <button
                  type="button"
                  disabled={busyAction !== null}
                  onClick={onResumeGame}
                  className="inline-flex items-center gap-1 rounded-full bg-emerald-500 px-3 py-1 text-[11px] font-bold text-slate-950 hover:bg-emerald-400 disabled:opacity-50 cursor-pointer"
                >
                  <Play className="h-3.5 w-3.5" />
                  <span>Resume</span>
                </button>
              )}

              {room.status !== "ended" && onEndGame && (
                <button
                  type="button"
                  disabled={busyAction !== null}
                  onClick={onEndGame}
                  className="inline-flex items-center gap-1 rounded-full border border-rose-500/50 bg-gradient-to-r from-rose-600 to-pink-600 px-2.5 py-1 text-[11px] font-bold text-white shadow hover:brightness-110 disabled:opacity-50 cursor-pointer"
                >
                  <Square className="h-3 w-3 fill-current" />
                  <span className="hidden sm:inline">End Game</span>
                </button>
              )}
            </>
          ) : (
            <Link
              to="/"
              className="inline-flex items-center gap-1 rounded-full border border-white/15 bg-white/5 px-2.5 py-1 text-[11px] font-semibold text-slate-200 hover:bg-white/10"
            >
              <LogOut className="h-3.5 w-3.5" />
              <span>Leave</span>
            </Link>
          )}
        </div>
      </header>

      {/* 2. Called Number & Previous Numbers Strip */}
      <section className="shrink-0 mx-2.5 mt-1.5 sm:mx-4 sm:mt-2 flex items-center justify-between gap-2 sm:gap-4 rounded-2xl border border-amber-700/45 bg-gradient-to-r from-[#1c1109]/92 via-[#0b2b20]/88 to-[#1c1109]/92 px-3 py-2 sm:px-4 sm:py-2.5 backdrop-blur-md shadow-lg shadow-black/30">
        {/* Current Called Ball with Countdown Progress Ring */}
        <div className="flex items-center gap-2.5 sm:gap-3 shrink-0">
          <div className="flex flex-col items-center">
            <span className="text-[10px] font-semibold text-amber-200/90 mb-1">Called Number</span>
            <div className="countdown-ring-wrapper" style={countdownRingStyle}>
              <svg viewBox="0 0 64 64" className="countdown-ring-svg" aria-hidden="true">
                <circle cx="32" cy="32" r="28" className="countdown-ring-track" />
                {room.settings.autoCallEnabled &&
                (room.status === "active" || room.status === "paused") ? (
                  <circle
                    key={`ring-${calledNumbers.length}-${latestNumber ?? "init"}`}
                    cx="32"
                    cy="32"
                    r="28"
                    className={`countdown-ring-progress ${
                      room.status === "paused" ? "countdown-ring-paused" : ""
                    }`}
                  />
                ) : (
                  <circle cx="32" cy="32" r="28" className="countdown-ring-progress--static" />
                )}
              </svg>
              <button
                type="button"
                disabled={!isHost || room.status !== "active" || busyAction !== null}
                onClick={() => isHost && room.status === "active" && onCallNumber?.()}
                title={isHost && room.status === "active" ? "Click to call next number" : undefined}
                className={`relative flex h-12 w-12 sm:h-14 sm:w-14 items-center justify-center rounded-full bg-gradient-to-br from-emerald-400 via-emerald-600 to-teal-800 p-1 shadow-[0_0_20px_rgba(16,185,129,0.5)] ring-1 ring-amber-300/60 ${
                  isHost && room.status === "active"
                    ? "cursor-pointer hover:scale-105 transition-transform"
                    : "cursor-default"
                }`}
              >
                <span
                  key={latestNumber ?? "empty"}
                  className="animate-ball-pop flex h-full w-full items-center justify-center rounded-full bg-[#fffaf0] text-xl sm:text-2xl font-black text-emerald-950 shadow-inner"
                >
                  {latestNumber ?? "--"}
                </span>
              </button>
            </div>
          </div>
          <div className="hidden sm:block h-10 w-px bg-amber-600/35" />
        </div>

        {/* Recent Called Numbers Stack (starts from right of Calling Number) */}
        <div className="flex-1 min-w-0">
          <div className="text-[10px] font-semibold text-amber-200/80 mb-1">
            Recent Called ({calledNumbers.length})
          </div>
          <div className="flex items-center gap-1.5 sm:gap-2 overflow-x-auto pb-0.5">
            {previousNumbers.length === 0 ? (
              <span className="text-xs text-emerald-200/70 italic">
                {latestNumber ? "First number called!" : "Waiting for first number..."}
              </span>
            ) : (
              previousNumbers.map((item, idx) => {
                const grad = BALL_GRADIENTS[idx % BALL_GRADIENTS.length];
                return (
                  <span
                    key={item.number}
                    className={`${
                      idx === 0 ? "animate-ball-pop ring-2 ring-amber-300/80" : "ring-1 ring-white/25"
                    } shrink-0 flex h-8 w-8 sm:h-9 sm:w-9 items-center justify-center rounded-full bg-gradient-to-br ${grad} text-xs sm:text-sm font-black text-white shadow-md`}
                  >
                    {item.number}
                  </span>
                );
              })
            )}
          </div>
        </div>

        {/* All Numbers Button */}
        <button
          type="button"
          onClick={() => setShowAllNumbers(true)}
          className="shrink-0 flex flex-col items-center justify-center gap-0.5 rounded-xl border border-amber-600/45 bg-[#2a190d]/90 px-2.5 py-1.5 sm:px-3.5 sm:py-2 text-[10px] sm:text-[11px] font-semibold text-amber-100 hover:bg-emerald-900/45 cursor-pointer"
        >
          <LayoutGrid className="h-4 w-4 text-emerald-400" />
          <span>All Numbers</span>
        </button>
      </section>

      {/* 3. Main Split: Your Ticket (Left) + Winning Claims (Right) */}
      <main className="flex-1 min-h-0 mx-2.5 my-1.5 sm:mx-4 sm:my-2 grid grid-cols-1 sm:grid-cols-12 gap-2.5 sm:gap-3">
        {/* Left: Your Ticket */}
        <section className="sm:col-span-7 flex flex-col min-h-0 rounded-2xl border border-amber-700/45 bg-gradient-to-b from-[#0b2b20]/90 to-[#14170f]/92 p-2.5 sm:p-3 backdrop-blur-md shadow-xl shadow-black/25">
          <div className="shrink-0 flex items-center justify-between gap-2 mb-1.5">
            <div className="flex items-center gap-2">
              <Ticket className="h-4 w-4 text-amber-400" />
              <h2 className="text-xs sm:text-sm font-bold text-amber-50">Your Ticket</h2>
              {isHost && (
                <span className="rounded-full bg-amber-400/15 border border-amber-400/35 px-2 py-0.5 text-[10px] font-bold text-amber-300">
                  Host Playing
                </span>
              )}
            </div>

            <div className="flex items-center gap-2">
              <span className="rounded-lg border border-emerald-500/30 bg-emerald-950/60 px-2 py-0.5 text-[10px] font-semibold text-emerald-200">
                Manual Marking
              </span>

              {myTickets.length > 1 && (
                <div className="inline-flex items-center gap-1 rounded-lg border border-amber-600/35 bg-[#24160c]/80 px-1.5 py-0.5 text-[11px] font-bold text-amber-100">
                  <button
                    type="button"
                    disabled={safeIndex === 0}
                    onClick={() => setActiveTicketIndex((i) => Math.max(0, i - 1))}
                    className="disabled:opacity-30 cursor-pointer"
                    aria-label="Previous ticket"
                  >
                    <ChevronLeft className="h-3.5 w-3.5" />
                  </button>
                  <span>
                    {safeIndex + 1} / {myTickets.length}
                  </span>
                  <button
                    type="button"
                    disabled={safeIndex >= myTickets.length - 1}
                    onClick={() => setActiveTicketIndex((i) => Math.min(myTickets.length - 1, i + 1))}
                    className="disabled:opacity-30 cursor-pointer"
                    aria-label="Next ticket"
                  >
                    <ChevronRight className="h-3.5 w-3.5" />
                  </button>
                </div>
              )}
              {myTickets.length === 1 && (
                <span className="text-[11px] font-semibold text-amber-200/80">1 / 1</span>
              )}
            </div>
          </div>

          <div className="flex-1 min-h-0 flex flex-col justify-center">
            {selectedTicket ? (
              <TambolaTicket
                ticket={selectedTicket}
                calledNumbers={calledSet}
                latestNumber={latestNumber}
                compact
                onToggleNumber={onToggleNumber}
              />
            ) : (
              <div className="rounded-xl border border-dashed border-amber-600/35 p-6 text-center text-xs text-emerald-100/75">
                No ticket assigned.
              </div>
            )}
          </div>
        </section>

        {/* Right: Winning Claims */}
        <section className="sm:col-span-5 flex flex-col min-h-0 rounded-2xl border border-amber-700/45 bg-gradient-to-b from-[#0b2b20]/90 to-[#14170f]/92 p-2.5 sm:p-3 backdrop-blur-md shadow-xl shadow-black/25">
          <div className="shrink-0 flex items-center justify-between gap-2 mb-1.5">
            <div className="flex items-center gap-1.5">
              <Trophy className="h-4 w-4 text-amber-400" />
              <h2 className="text-xs sm:text-sm font-bold text-amber-50">
                Winning Claims ({claimFeed.length})
              </h2>
            </div>
            {isHost && pendingCount > 0 && (
              <span className="rounded-full bg-amber-500/20 border border-amber-400/40 px-2 py-0.5 text-[10px] font-bold text-amber-300">
                {pendingCount} pending
              </span>
            )}
          </div>

          <div className="flex-1 min-h-0 overflow-y-auto space-y-1.5 pr-1">
            {claimFeed.length === 0 ? (
              <div className="h-full min-h-[110px] flex flex-col items-center justify-center rounded-xl border border-dashed border-amber-700/35 px-4 py-4 text-center">
                <Trophy className="h-6 w-6 text-amber-400/50 mb-1.5" />
                <p className="text-xs text-emerald-100/85">No winning claims yet.</p>
                <p className="text-[11px] text-emerald-200/65 mt-0.5">
                  Tap <strong>Claim Prize</strong> when your ticket completes a pattern!
                </p>
              </div>
            ) : (
              claimFeed.map((item, idx) => {
                const isApproved = item.status === "approved";
                const isPending = item.status === "pending";

                return (
                  <div
                    key={item.id}
                    className={`flex items-center justify-between gap-2 rounded-xl border px-2.5 py-2 ${
                      isApproved
                        ? "border-emerald-400/45 bg-gradient-to-r from-emerald-950/70 to-emerald-900/35"
                        : isPending
                        ? "border-amber-400/45 bg-gradient-to-r from-amber-950/70 to-orange-950/35"
                        : "border-rose-400/35 bg-rose-950/40"
                    }`}
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <span
                        className={`shrink-0 flex h-7 w-7 items-center justify-center rounded-full text-xs font-black shadow ${
                          idx === 0
                            ? "bg-gradient-to-br from-amber-300 to-yellow-500 text-slate-950"
                            : idx === 1
                            ? "bg-gradient-to-br from-slate-200 to-slate-400 text-slate-950"
                            : "bg-gradient-to-br from-amber-600 to-orange-700 text-white"
                        }`}
                      >
                        {idx + 1}
                      </span>
                      <div className="min-w-0">
                        <p className="truncate text-xs font-bold text-white">{item.playerName}</p>
                        <p className="truncate text-[11px] text-amber-200/90">{item.subText}</p>
                      </div>
                    </div>

                    <div className="shrink-0 flex flex-col items-end gap-0.5">
                      {isApproved && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/25 border border-emerald-400/50 px-2 py-0.5 text-[10px] font-bold text-emerald-200">
                          <CheckCircle2 className="h-3 w-3" />
                          Claimed
                        </span>
                      )}
                      {isPending && (
                        <div className="flex items-center gap-1">
                          {isHost && item.claimId && onApproveClaim && onRejectClaim ? (
                            <>
                              <button
                                type="button"
                                onClick={() => onApproveClaim(item.claimId!)}
                                className="inline-flex items-center gap-0.5 rounded-md bg-emerald-500 px-2 py-0.5 text-[10px] font-bold text-slate-950 hover:bg-emerald-400 cursor-pointer"
                              >
                                <Check className="h-3 w-3" />
                                Approve
                              </button>
                              <button
                                type="button"
                                onClick={() => onRejectClaim(item.claimId!)}
                                className="inline-flex items-center gap-0.5 rounded-md bg-rose-500/80 px-1.5 py-0.5 text-[10px] font-bold text-white hover:bg-rose-500 cursor-pointer"
                              >
                                <X className="h-3 w-3" />
                              </button>
                            </>
                          ) : (
                            <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/25 border border-amber-400/50 px-2 py-0.5 text-[10px] font-bold text-amber-200">
                              <Clock className="h-3 w-3" />
                              Pending
                            </span>
                          )}
                        </div>
                      )}
                      {item.status === "rejected" && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-rose-500/25 border border-rose-400/50 px-2 py-0.5 text-[10px] font-bold text-rose-200">
                          Rejected
                        </span>
                      )}
                      <span className="text-[10px] text-slate-400">{item.timeText}</span>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </section>
      </main>

      {/* 4. Bottom Footer Bar */}
      <footer className="shrink-0 mx-2.5 mb-1.5 sm:mx-4 sm:mb-2 flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={() => setShowPlayersModal(true)}
          className="flex-1 min-w-0 flex items-center gap-2.5 rounded-2xl border border-amber-700/45 bg-[#1c1109]/90 px-3 py-1.5 text-left hover:border-emerald-400/50 cursor-pointer"
        >
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-amber-100 shrink-0">
            <Users className="h-4 w-4 text-emerald-400" />
            <span>Playing Players</span>
            <ChevronRight className="h-3.5 w-3.5 text-amber-400/70" />
          </span>

          <div className="flex items-center -space-x-1.5 overflow-hidden">
            {visibleAvatars.map((p, idx) => (
              <span
                key={p.id}
                title={`${p.displayName}${p.role === "admin" ? " (Host)" : ""}`}
                className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-gradient-to-br ${
                  AVATAR_COLORS[idx % AVATAR_COLORS.length]
                } text-[11px] font-extrabold text-white ring-2 ring-[#1c1109]`}
              >
                {p.displayName.slice(0, 1).toUpperCase()}
              </span>
            ))}
            {extraPlayersCount > 0 && (
              <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-emerald-800 text-[10px] font-bold text-amber-100 ring-2 ring-[#1c1109]">
                +{extraPlayersCount}
              </span>
            )}
          </div>
        </button>

        <div className="shrink-0 flex flex-col items-end justify-center rounded-2xl border border-amber-700/45 bg-[#1c1109]/90 px-3.5 py-1.5">
          <div className="flex items-center gap-1.5 text-xs font-bold">
            <span
              className={`h-2 w-2 rounded-full ${
                room.status === "active"
                  ? "bg-emerald-400 animate-pulse"
                  : room.status === "paused"
                  ? "bg-amber-400"
                  : room.status === "ended"
                  ? "bg-rose-400"
                  : "bg-sky-400"
              }`}
            />
            <span
              className={
                room.status === "active"
                  ? "text-emerald-300"
                  : room.status === "paused"
                  ? "text-amber-300"
                  : room.status === "ended"
                  ? "text-rose-300"
                  : "text-sky-300"
              }
            >
              {room.status === "active"
                ? "Game is Live"
                : room.status === "paused"
                ? "Game Paused"
                : room.status === "ended"
                ? "Game Ended"
                : "Waiting to Start"}
            </span>
          </div>
          <span className="text-[10px] text-slate-300">
            Remaining: <strong>{remainingCount}</strong> / 90
          </span>
        </div>
      </footer>

      {/* Modal: All Numbers 1-90 */}
      {showAllNumbers && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-3 backdrop-blur-sm">
          <div className="w-full max-w-2xl max-h-[90dvh] overflow-y-auto rounded-2xl border border-amber-700/50 bg-[#0d261d] p-4 shadow-2xl space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-white">All Numbers (1–90)</h3>
              <button
                type="button"
                onClick={() => setShowAllNumbers(false)}
                className="rounded-lg p-1 text-slate-300 hover:bg-white/10 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <NumberBoard calledNumbers={calledNumbers} latestNumber={latestNumber} />
          </div>
        </div>
      )}

      {/* Modal: Claim Prize */}
      {showPrizesModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-3 backdrop-blur-sm">
          <div className="w-full max-w-lg max-h-[90dvh] overflow-y-auto rounded-2xl border border-amber-700/50 bg-[#0d261d] p-4 shadow-2xl space-y-3">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-sm font-bold text-white">Claim a Prize</h3>
                {selectedTicket && (
                  <p className="text-[11px] text-slate-400">
                    Claiming with Ticket #{selectedTicket.ticketNumber}
                  </p>
                )}
              </div>
              <button
                type="button"
                onClick={() => setShowPrizesModal(false)}
                className="rounded-lg p-1 text-slate-300 hover:bg-white/10 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <PrizePanel
              prizes={prizes}
              claims={claims}
              winners={winners}
              canClaim={
                Boolean(selectedTicket) &&
                (room.status === "active" || room.status === "paused")
              }
              claimingPrize={claimingPrize}
              onClaim={(prizeCode) => {
                if (selectedTicket) {
                  onClaimPrize(selectedTicket.id, prizeCode);
                }
              }}
            />
          </div>
        </div>
      )}

      {/* Modal: Players */}
      {showPlayersModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-3 backdrop-blur-sm">
          <div className="w-full max-w-lg max-h-[90dvh] overflow-y-auto rounded-2xl border border-amber-700/50 bg-[#0d261d] p-4 shadow-2xl space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-white">
                Playing Players ({players.length} / {room.maxPlayers})
              </h3>
              <button
                type="button"
                onClick={() => setShowPlayersModal(false)}
                className="rounded-lg p-1 text-slate-300 hover:bg-white/10 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="space-y-1.5">
              {players.map((p) => (
                <div
                  key={p.id}
                  className="flex items-center justify-between rounded-xl border border-white/10 bg-white/[0.04] px-3 py-2"
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <span
                      className={`h-2 w-2 rounded-full ${
                        p.connectionStatus === "connected" ? "bg-emerald-400" : "bg-slate-500"
                      }`}
                    />
                    <span className="truncate text-xs font-semibold text-white">
                      {p.displayName}
                    </span>
                    {p.role === "admin" && (
                      <span className="inline-flex items-center gap-0.5 rounded-full bg-amber-400/20 px-1.5 py-0.5 text-[10px] font-bold text-amber-300">
                        <Crown className="h-2.5 w-2.5" />
                        Host
                      </span>
                    )}
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <span className="text-[11px] text-slate-400">{p.ticketCount} tickets</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Modal: Host Settings & Room Info */}
      {showSettingsModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-3 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-2xl border border-amber-700/50 bg-[#0d261d] p-4 shadow-2xl space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-white">Room Settings & Invite</h3>
              <button
                type="button"
                onClick={() => setShowSettingsModal(false)}
                className="rounded-lg p-1 text-slate-300 hover:bg-white/10 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="rounded-xl border border-white/10 bg-white/[0.04] p-3 flex items-center justify-between">
              <div>
                <p className="text-[11px] text-slate-400">Room Code</p>
                <p className="font-mono text-lg font-black tracking-widest text-amber-300">
                  {room.roomCode}
                </p>
              </div>
              <button
                type="button"
                onClick={onCopyInvite}
                className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600/25 border border-emerald-400/40 px-3 py-1.5 text-xs font-bold text-emerald-100 hover:bg-emerald-600/40 cursor-pointer"
              >
                <Copy className="h-3.5 w-3.5" />
                Copy Invite
              </button>
            </div>

            <div className="grid grid-cols-2 gap-2 text-xs">
              <div className="rounded-xl border border-white/10 bg-white/[0.03] p-2.5">
                <p className="text-slate-400 text-[10px]">Calling Mode</p>
                <p className="font-semibold text-white">
                  {room.settings.autoCallEnabled
                    ? `Auto (${room.settings.callIntervalSeconds}s)`
                    : "Manual"}
                </p>
              </div>
              <div className="rounded-xl border border-white/10 bg-white/[0.03] p-2.5">
                <p className="text-slate-400 text-[10px]">Claim Validation</p>
                <p className="font-semibold text-white capitalize">
                  {room.settings.claimValidationMode}
                </p>
              </div>
              <div className="rounded-xl border border-white/10 bg-white/[0.03] p-2.5">
                <p className="text-slate-400 text-[10px]">Ticket Marking</p>
                <p className="font-semibold text-white">Manual Only</p>
              </div>
              <div className="rounded-xl border border-white/10 bg-white/[0.03] p-2.5">
                <p className="text-slate-400 text-[10px]">Tickets / Player</p>
                <p className="font-semibold text-white">{room.ticketsPerPlayer}</p>
              </div>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
