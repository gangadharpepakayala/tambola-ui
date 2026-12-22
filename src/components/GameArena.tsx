import { useEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Copy,
  Crown,
  Grid3x3,
  Home,
  LayoutGrid,
  LogOut,
  Pause,
  Play,
  RotateCcw,
  Scan,
  Settings,
  Square,
  Ticket,
  Trophy,
  Users,
  Volume2,
  X,
} from "lucide-react";
import { Link, useNavigate } from "react-router-dom";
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
  actionError?: string | null;
  claimingPrize: PrizeCode | null;
  onToggleNumber: (ticketId: string, num: number, nextMarked: boolean) => void;
  onClaimPrize: (ticketId: string, prizeCode: PrizeCode) => void;
  onCopyInvite: () => void;
  onStartGame?: () => void;
  onPauseGame?: () => void;
  onResumeGame?: () => void;
  onCallNumber?: () => void;
  onEndGame?: () => void;
  onNewGame?: () => void;
  onApproveClaim?: (claimId: string) => void;
  onRejectClaim?: (claimId: string) => void;
}

const BALL_GRADIENTS = [
  "from-[#25a54a] to-[#157531] shadow-emerald-700/30",
  "from-[#f59e0b] to-[#d97706] shadow-amber-600/30",
  "from-[#10b981] to-[#047857] shadow-emerald-700/30",
  "from-[#fb923c] to-[#c2410c] shadow-orange-700/30",
];

const AVATAR_COLORS = [
  "from-[#22a047] to-[#157531]",
  "from-[#f59e0b] to-[#d97706]",
  "from-[#10b981] to-[#047857]",
  "from-[#eab308] to-[#b45309]",
  "from-[#16a34a] to-[#14532d]",
  "from-[#ea580c] to-[#9a3412]",
];

function formatRelativeTime(iso: string): string {
  const diffSec = Math.max(0, Math.floor((Date.now() - new Date(iso).getTime()) / 1000));
  if (diffSec < 60) return "just now";
  const mins = Math.floor(diffSec / 60);
  if (mins < 60) return `${mins} min ago`;
  return `${Math.floor(mins / 60)}h ago`;
}

function renderPrizeIcon(prizeCode: PrizeCode) {
  switch (prizeCode) {
    case "FOUR_CORNERS":
      return <Scan className="h-5 w-5 text-[#196f30]" />;
    case "EARLY_FIVE":
      return (
        <div className="flex flex-col items-center justify-center text-[9px] font-black leading-[1.05] text-[#196f30]">
          <span>1 2</span>
          <span>3 4 5</span>
        </div>
      );
    case "TOP_LINE":
      return (
        <div className="flex flex-col gap-[3px] w-5">
          <span className="h-[3px] w-full rounded-full bg-[#196f30]" />
          <span className="h-[2px] w-full rounded-full bg-emerald-200" />
          <span className="h-[2px] w-full rounded-full bg-emerald-200" />
        </div>
      );
    case "MIDDLE_LINE":
      return (
        <div className="flex flex-col gap-[3px] w-5">
          <span className="h-[2px] w-full rounded-full bg-emerald-200" />
          <span className="h-[3px] w-full rounded-full bg-[#196f30]" />
          <span className="h-[2px] w-full rounded-full bg-emerald-200" />
        </div>
      );
    case "BOTTOM_LINE":
      return (
        <div className="flex flex-col gap-[3px] w-5">
          <span className="h-[2px] w-full rounded-full bg-emerald-200" />
          <span className="h-[2px] w-full rounded-full bg-emerald-200" />
          <span className="h-[3px] w-full rounded-full bg-[#196f30]" />
        </div>
      );
    default:
      return <Grid3x3 className="h-5 w-5 text-[#196f30]" />;
  }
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
  actionError,
  claimingPrize,
  onToggleNumber,
  onClaimPrize,
  onCopyInvite,
  onStartGame,
  onPauseGame,
  onResumeGame,
  onCallNumber,
  onEndGame,
  onNewGame,
  onApproveClaim,
  onRejectClaim,
}: GameArenaProps) {
  const navigate = useNavigate();
  const [activeTicketIndex, setActiveTicketIndex] = useState(0);
  const [showAllNumbers, setShowAllNumbers] = useState(false);
  const [showPrizesModal, setShowPrizesModal] = useState(false);
  const [showPlayersModal, setShowPlayersModal] = useState(false);
  const [showSettingsModal, setShowSettingsModal] = useState(false);
  const [showEndConfirmModal, setShowEndConfirmModal] = useState(false);
  const [startingCountdown, setStartingCountdown] = useState<number | null>(null);
  const [endedCountdown, setEndedCountdown] = useState<number | null>(null);
  const [copiedInvite, setCopiedInvite] = useState(false);
  const prevStatusRef = useRef(room.status);

  // Show 5s countdown modal when game transitions from waiting -> active
  useEffect(() => {
    if (prevStatusRef.current === "waiting" && room.status === "active") {
      setStartingCountdown(5);
    }
    prevStatusRef.current = room.status;
  }, [room.status]);

  useEffect(() => {
    if (startingCountdown === null) return;
    if (startingCountdown <= 0) {
      setStartingCountdown(null);
      return;
    }
    const timer = window.setTimeout(() => {
      setStartingCountdown((c) => (c !== null ? c - 1 : null));
    }, 1000);
    return () => window.clearTimeout(timer);
  }, [startingCountdown]);

  // Show 5s countdown modal when game ends, then exit room for all players (including host)
  useEffect(() => {
    if (room.status === "ended") {
      setEndedCountdown(5);
    }
  }, [room.status]);

  useEffect(() => {
    if (endedCountdown === null) return;
    if (endedCountdown <= 0) {
      navigate("/");
      return;
    }
    const timer = window.setTimeout(() => {
      setEndedCountdown((c) => (c !== null ? c - 1 : null));
    }, 1000);
    return () => window.clearTimeout(timer);
  }, [endedCountdown, navigate]);

  const handleCopyInviteClick = () => {
    onCopyInvite();
    setCopiedInvite(true);
    window.setTimeout(() => setCopiedInvite(false), 2000);
  };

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
  const enabledPrizes = useMemo(() => prizes.filter((p) => p.isEnabled), [prizes]);
  const latestWinner = winners.length > 0 ? winners[winners.length - 1] : null;
  const fullHousePrizes = useMemo(
    () =>
      prizes.filter(
        (p) =>
          p.isEnabled &&
          (p.prizeCode === "FULL_HOUSE" ||
            p.prizeCode === "SECOND_FULL_HOUSE" ||
            p.prizeCode === "THIRD_FULL_HOUSE")
      ),
    [prizes]
  );
  const allFullHouseClaimed =
    fullHousePrizes.length > 0 && fullHousePrizes.every((p) => p.winnersCount >= p.maxWinners);
  const canClaimNow =
    Boolean(selectedTicket) && (room.status === "active" || room.status === "paused");

  return (
    <div className="h-[100dvh] flex flex-col bg-gradient-to-b from-[#e9f4ec] via-[#f4f8f4] to-[#e6f1e8] text-[#163820] overflow-hidden">
      {/* 1. Top Header Bar (Forest Green Banner) */}
      <header className="shrink-0 flex flex-wrap items-center justify-between gap-2 border-b border-[#164b24] bg-gradient-to-r from-[#1c5e2d] via-[#267339] to-[#1a5629] px-2.5 py-2 sm:px-4 sm:py-2.5 text-white shadow-md">
        <div className="flex items-center gap-2 sm:gap-3">
          <Link
            to="/"
            title="Home"
            className="flex h-8 w-8 items-center justify-center rounded-full bg-white text-[#1b5a2b] shadow-sm hover:bg-emerald-50 transition-colors"
          >
            <Home className="h-4 w-4" />
          </Link>

          <Link to="/" className="flex items-center gap-1.5">
            <Crown className="h-4 w-4 text-amber-300" />
            <span className="text-sm sm:text-base font-black tracking-tight text-white">
              Tambola <span className="text-amber-300">Royale</span>
            </span>
          </Link>

          <button
            type="button"
            onClick={() => setShowPlayersModal(true)}
            className="inline-flex items-center gap-1.5 rounded-full bg-white px-2.5 py-1 text-[11px] font-bold text-[#163820] shadow-sm hover:bg-emerald-50 cursor-pointer"
          >
            <Users className="h-3.5 w-3.5 text-[#1f7436]" />
            <span>Players: {players.length}</span>
            <span
              className={`h-2 w-2 rounded-full ${
                wsStatus === "connected" ? "bg-[#22a047]" : "bg-amber-400 animate-pulse"
              }`}
            />
          </button>

          <button
            type="button"
            onClick={handleCopyInviteClick}
            title="Copy invite link"
            className="hidden md:inline-flex items-center gap-1 rounded-full bg-white/15 border border-white/25 px-2.5 py-1 text-[11px] font-mono font-bold text-amber-200 hover:bg-white/25 cursor-pointer"
          >
            <span>{copiedInvite ? "Copied!" : room.roomCode}</span>
            <Copy className="h-3 w-3" />
          </button>
        </div>

        {/* Right Action Controls */}
        <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
          {isHost ? (
            <>
              <button
                type="button"
                onClick={() => setShowSettingsModal(true)}
                className="inline-flex items-center gap-1 rounded-full bg-white px-2.5 py-1 text-[11px] font-bold text-[#163820] shadow-sm hover:bg-emerald-50 cursor-pointer"
              >
                <Settings className="h-3.5 w-3.5 text-[#1f7436]" />
                <span className="hidden sm:inline">Settings</span>
              </button>

              {room.status === "waiting" && onStartGame && (
                <button
                  type="button"
                  disabled={busyAction !== null}
                  onClick={onStartGame}
                  className="inline-flex items-center gap-1 rounded-full bg-gradient-to-r from-[#28a74c] to-[#197a35] border border-white/30 px-3 py-1 text-[11px] font-bold text-white shadow hover:brightness-110 disabled:opacity-50 cursor-pointer"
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
                      className="inline-flex items-center gap-1 rounded-full bg-gradient-to-r from-[#28a74c] to-[#187030] border border-white/30 px-3 py-1 text-[11px] font-bold text-white shadow hover:brightness-110 disabled:opacity-50 cursor-pointer"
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
                      className="inline-flex items-center gap-1 rounded-full bg-[#faf6ee] border border-[#d6c5a9] px-2.5 py-1 text-[11px] font-bold text-[#4a3419] shadow-sm hover:bg-[#f2e9d8] disabled:opacity-50 cursor-pointer"
                    >
                      <Pause className="h-3.5 w-3.5" />
                      <span className="hidden sm:inline">Pause</span>
                    </button>
                  )}
                </>
              )}

              {room.status === "paused" && onResumeGame && (
                <button
                  type="button"
                  disabled={busyAction !== null}
                  onClick={onResumeGame}
                  className="inline-flex items-center gap-1 rounded-full bg-white px-3 py-1 text-[11px] font-bold text-[#163820] shadow hover:bg-emerald-50 disabled:opacity-50 cursor-pointer"
                >
                  <Play className="h-3.5 w-3.5 text-[#1f7436]" />
                  <span>Resume</span>
                </button>
              )}

              {room.status !== "ended" && onEndGame && (
                <button
                  type="button"
                  disabled={busyAction !== null}
                  onClick={() => setShowEndConfirmModal(true)}
                  className="inline-flex items-center gap-1 rounded-full bg-[#e11d48] px-2.5 py-1 text-[11px] font-bold text-white shadow hover:bg-[#be123c] disabled:opacity-50 cursor-pointer"
                >
                  <Square className="h-3 w-3 fill-current" />
                  <span className="hidden sm:inline">End Game</span>
                </button>
              )}
            </>
          ) : (
            <Link
              to="/"
              className="inline-flex items-center gap-1 rounded-full bg-white px-2.5 py-1 text-[11px] font-bold text-[#163820] shadow-sm hover:bg-emerald-50"
            >
              <LogOut className="h-3.5 w-3.5 text-[#1f7436]" />
              <span>Leave</span>
            </Link>
          )}
        </div>
      </header>

      {/* 2. Called Number & Recent Called Strip (White Card with Green & Wood Accents) */}
      <section className="shrink-0 mx-2.5 mt-2 sm:mx-4 sm:mt-2.5 flex items-center justify-between gap-2 sm:gap-4 rounded-2xl border border-emerald-200/90 bg-white/95 px-3 py-2 sm:px-4 sm:py-2.5 shadow-sm">
        {/* Current Called Ball with Countdown Progress Ring */}
        <div className="flex items-center gap-2.5 sm:gap-3 shrink-0">
          <div className="flex flex-col items-center">
            <span className="text-[10px] font-bold text-[#163820] mb-1">Called Number</span>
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
                className={`relative flex h-12 w-12 sm:h-14 sm:w-14 items-center justify-center rounded-full bg-gradient-to-br from-[#23a349] to-[#156d2f] p-1 shadow-md ${
                  isHost && room.status === "active"
                    ? "cursor-pointer hover:scale-105 transition-transform"
                    : "cursor-default"
                }`}
              >
                <span
                  key={latestNumber ?? "empty"}
                  className="animate-ball-pop flex h-full w-full items-center justify-center rounded-full bg-white text-xl sm:text-2xl font-black text-[#163820] shadow-inner"
                >
                  {latestNumber ?? "--"}
                </span>
              </button>
            </div>
          </div>
          <div className="hidden sm:block h-10 w-px bg-emerald-200" />
        </div>

        {/* Recent Called Numbers Stack (scrollbar hidden) */}
        <div className="flex-1 min-w-0">
          <div className="text-[10px] font-bold text-[#163820]/80 mb-1">
            Recent Called ({calledNumbers.length})
          </div>
          <div className="no-scrollbar flex items-center gap-1.5 sm:gap-2 overflow-x-auto pb-0.5">
            {previousNumbers.length === 0 ? (
              <span className="text-xs text-emerald-800/60 italic">
                {latestNumber ? "First number called!" : "Waiting for first number..."}
              </span>
            ) : (
              previousNumbers.map((item, idx) => {
                const grad = BALL_GRADIENTS[idx % BALL_GRADIENTS.length];
                return (
                  <span
                    key={item.number}
                    className={`${
                      idx === 0 ? "animate-ball-pop ring-2 ring-amber-400" : "ring-1 ring-black/10"
                    } shrink-0 flex h-8 w-8 sm:h-9 sm:w-9 items-center justify-center rounded-full bg-gradient-to-br ${grad} text-xs sm:text-sm font-black text-white shadow-sm`}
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
          className="shrink-0 flex flex-col items-center justify-center gap-0.5 rounded-xl border border-emerald-200 bg-[#f6fbf7] px-2.5 py-1.5 sm:px-3.5 sm:py-2 text-[10px] sm:text-[11px] font-bold text-[#163820] hover:bg-emerald-50 cursor-pointer shadow-sm"
        >
          <LayoutGrid className="h-4 w-4 text-[#1f7436]" />
          <span>All Numbers</span>
        </button>
      </section>

      {/* 3. Main Split: Your Ticket (Left) + Claims (Right) */}
      <main className="flex-1 min-h-0 mx-2.5 my-2 sm:mx-4 sm:my-2.5 flex flex-col sm:grid sm:grid-cols-12 gap-2 sm:gap-3">
        {/* Left: Your Ticket */}
        <section className="shrink-0 sm:shrink sm:col-span-7 flex flex-col min-h-0 rounded-2xl border border-emerald-200/90 bg-white/95 p-2.5 sm:p-3.5 shadow-sm">
          <div className="shrink-0 flex items-center justify-between gap-2 mb-2">
            <div className="flex items-center gap-2">
              <Ticket className="h-4 w-4 text-[#1f7436]" />
              <h2 className="text-xs sm:text-sm font-extrabold text-[#163820]">Your Ticket</h2>
            </div>

            <div className="flex items-center gap-2">
              {myTickets.length > 1 && (
                <div className="inline-flex items-center gap-1 rounded-lg border border-emerald-200 bg-[#f6fbf7] px-1.5 py-0.5 text-[11px] font-bold text-[#163820]">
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
                <span className="text-[11px] font-bold text-[#163820]/80">1 / 1</span>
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
              <div className="rounded-xl border border-dashed border-emerald-300 p-6 text-center text-xs text-emerald-800/70">
                No ticket assigned.
              </div>
            )}
          </div>
        </section>

        {/* Right: Claims Grid + Latest Claim + Show Winners button */}
        <section className="flex-1 min-h-0 sm:col-span-5 flex flex-col rounded-2xl border border-emerald-200/90 bg-white/95 p-2.5 sm:p-3.5 shadow-sm">
          <div className="shrink-0 flex items-center justify-between gap-2 mb-2">
            <div className="flex items-center gap-1.5">
              <Trophy className="h-4 w-4 text-amber-500" />
              <h2 className="text-xs sm:text-sm font-extrabold text-[#163820]">Claims</h2>
              {isHost && pendingCount > 0 && (
                <button
                  type="button"
                  onClick={() => setShowPrizesModal(true)}
                  className="rounded-full bg-amber-100 border border-amber-300 px-2 py-0.5 text-[10px] font-bold text-amber-800 cursor-pointer"
                >
                  {pendingCount} pending
                </button>
              )}
            </div>

            {latestWinner ? (
              <div
                key={latestWinner.id}
                className="animate-claim-pop inline-flex items-center gap-1 rounded-full border border-emerald-200 bg-[#f2faf4] px-2.5 py-0.5 text-[10px] sm:text-[11px] font-semibold text-[#163820] max-w-[65%]"
              >
                <span className="truncate">
                  Latest Claim: <strong>{latestWinner.playerName}</strong>
                </span>
                <span className="text-[#196f30] font-bold shrink-0">• {latestWinner.prizeName}</span>
              </div>
            ) : (
              <span className="rounded-full border border-emerald-100 bg-[#f6fbf7] px-2.5 py-0.5 text-[10px] font-medium text-emerald-800/60">
                No claims yet
              </span>
            )}
          </div>

          <div className="flex-1 min-h-0 overflow-y-auto no-scrollbar">
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              {enabledPrizes.map((prize) => {
                const prizeWinners = winners.filter((w) => w.prizeCode === prize.prizeCode);
                const isClaimed = prize.winnersCount >= prize.maxWinners;
                const lastPrizeWinner =
                  prizeWinners.length > 0 ? prizeWinners[prizeWinners.length - 1] : null;
                const isClaimingThis = claimingPrize === prize.prizeCode;

                return (
                  <div
                    key={prize.prizeCategoryId}
                    className={`relative flex flex-col items-center justify-between rounded-xl border p-2 text-center transition-all ${
                      isClaimed
                        ? "border-[#76cc93] bg-[#dcf7e4]"
                        : "border-emerald-200/90 bg-white shadow-xs"
                    }`}
                  >
                    {isClaimed && (
                      <span className="absolute top-1.5 right-1.5 flex h-4 w-4 items-center justify-center rounded-full bg-[#22a047] text-white">
                        <Check className="h-2.5 w-2.5 stroke-[3]" />
                      </span>
                    )}

                    <div className="h-6 flex items-center justify-center mb-1">
                      {renderPrizeIcon(prize.prizeCode)}
                    </div>

                    <p className="text-[11px] font-extrabold text-[#163820] leading-tight line-clamp-1">
                      {prize.name}
                    </p>

                    <div className="mt-1.5 w-full flex items-center justify-center">
                      {isClaimed ? (
                        <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-[#166534] truncate max-w-full">
                          <CheckCircle2 className="h-3 w-3 shrink-0 text-[#22a047]" />
                          <span className="truncate">
                            Claimed by {lastPrizeWinner?.playerName ?? "Winner"}
                          </span>
                        </span>
                      ) : (
                        <button
                          type="button"
                          disabled={!canClaimNow || isClaimingThis}
                          onClick={() => {
                            if (selectedTicket && canClaimNow) {
                              onClaimPrize(selectedTicket.id, prize.prizeCode);
                            }
                          }}
                          className="w-full max-w-[96px] rounded-full border border-[#22a047] bg-white px-2.5 py-0.5 text-[11px] font-extrabold text-[#163820] hover:bg-emerald-50 disabled:opacity-45 disabled:cursor-not-allowed cursor-pointer transition-colors"
                        >
                          {isClaimingThis ? "..." : "Claim"}
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Show Winners Button in Claims bottom section */}
          <div className="shrink-0 pt-2 mt-2 border-t border-emerald-100">
            <button
              type="button"
              onClick={() => setShowPrizesModal(true)}
              className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#1c5e2d] via-[#267339] to-[#1a5629] px-4 py-2 text-xs font-extrabold text-white shadow-sm hover:brightness-110 transition-all cursor-pointer"
            >
              <Trophy className="h-4 w-4 text-amber-300" />
              <span>Show Winners ({winners.length})</span>
            </button>
          </div>
        </section>
      </main>

      {/* 4. Bottom Footer Bar */}
      <footer className="shrink-0 mx-2.5 mb-2 sm:mx-4 sm:mb-2.5 flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={() => setShowPlayersModal(true)}
          className="flex-1 min-w-0 flex items-center gap-2.5 rounded-2xl border border-emerald-200/90 bg-white/95 px-3 py-1.5 text-left shadow-sm hover:border-emerald-300 cursor-pointer"
        >
          <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#163820] shrink-0">
            <Users className="h-4 w-4 text-[#1f7436]" />
            <span>Playing Players</span>
            <ChevronRight className="h-3.5 w-3.5 text-emerald-700/60" />
          </span>

          <div className="flex items-center -space-x-1.5 overflow-hidden">
            {visibleAvatars.map((p, idx) => (
              <span
                key={p.id}
                title={`${p.displayName}${p.role === "admin" ? " (Host)" : ""}`}
                className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-gradient-to-br ${
                  AVATAR_COLORS[idx % AVATAR_COLORS.length]
                } text-[11px] font-extrabold text-white ring-2 ring-white`}
              >
                {p.displayName.slice(0, 1).toUpperCase()}
              </span>
            ))}
            {extraPlayersCount > 0 && (
              <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#196f30] text-[10px] font-bold text-white ring-2 ring-white">
                +{extraPlayersCount}
              </span>
            )}
          </div>
        </button>

        <div className="shrink-0 flex flex-col items-end justify-center rounded-2xl border border-emerald-200/90 bg-white/95 px-3.5 py-1.5 shadow-sm">
          <div className="flex items-center gap-1.5 text-xs font-extrabold">
            <span
              className={`h-2 w-2 rounded-full ${
                room.status === "active"
                  ? "bg-[#22a047] animate-pulse"
                  : room.status === "paused"
                  ? "bg-amber-500"
                  : room.status === "ended"
                  ? "bg-rose-500"
                  : "bg-sky-500"
              }`}
            />
            <span
              className={
                room.status === "active"
                  ? "text-[#166534]"
                  : room.status === "paused"
                  ? "text-amber-700"
                  : room.status === "ended"
                  ? "text-rose-700"
                  : "text-sky-700"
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
          <span className="text-[10px] font-medium text-[#163820]/75">
            Remaining: <strong>{remainingCount}</strong> / 90
          </span>
        </div>
      </footer>

      {/* Modal: All Numbers 1-90 */}
      {showAllNumbers && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-3 backdrop-blur-sm">
          <div className="w-full max-w-2xl max-h-[90dvh] overflow-y-auto rounded-2xl border border-emerald-200 bg-white p-4 shadow-2xl space-y-3 text-[#163820]">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-extrabold">All Numbers (1–90)</h3>
              <button
                type="button"
                onClick={() => setShowAllNumbers(false)}
                className="rounded-lg p-1 text-emerald-800/70 hover:bg-emerald-50 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <NumberBoard calledNumbers={calledNumbers} latestNumber={latestNumber} />
          </div>
        </div>
      )}

      {/* Modal: Show Winners & Pending Claims */}
      {showPrizesModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-3 backdrop-blur-sm">
          <div className="w-full max-w-lg max-h-[90dvh] overflow-y-auto rounded-2xl border border-emerald-200 bg-white p-4 shadow-2xl space-y-3 text-[#163820]">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Trophy className="h-4 w-4 text-amber-500" />
                <h3 className="text-sm font-extrabold">Winning Claims ({claimFeed.length})</h3>
              </div>
              <button
                type="button"
                onClick={() => setShowPrizesModal(false)}
                className="rounded-lg p-1 text-emerald-800/70 hover:bg-emerald-50 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {claimFeed.length === 0 ? (
              <div className="rounded-xl border border-dashed border-emerald-200 bg-[#f7fbf8] p-6 text-center text-xs text-emerald-800/75">
                No claims yet. Tap <strong>Claim</strong> on any prize card when your ticket completes a pattern!
              </div>
            ) : (
              <div className="space-y-1.5">
                {claimFeed.map((item, idx) => {
                  const isApproved = item.status === "approved";
                  const isPending = item.status === "pending";

                  return (
                    <div
                      key={item.id}
                      className={`flex items-center justify-between gap-2 rounded-xl border px-3 py-2 ${
                        isApproved
                          ? "border-emerald-200 bg-[#eaf7ed]"
                          : isPending
                          ? "border-amber-200 bg-amber-50/80"
                          : "border-rose-200 bg-rose-50/80"
                      }`}
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        <span
                          className={`shrink-0 flex h-7 w-7 items-center justify-center rounded-full text-xs font-black shadow-sm ${
                            idx === 0
                              ? "bg-gradient-to-br from-amber-300 to-amber-500 text-amber-950"
                              : idx === 1
                              ? "bg-gradient-to-br from-slate-200 to-slate-400 text-slate-900"
                              : "bg-gradient-to-br from-[#d9a468] to-[#a87842] text-white"
                          }`}
                        >
                          {idx + 1}
                        </span>
                        <div className="min-w-0">
                          <p className="truncate text-xs font-extrabold text-[#163820]">{item.playerName}</p>
                          <p className="truncate text-[11px] font-medium text-emerald-800/80">{item.subText}</p>
                        </div>
                      </div>

                      <div className="shrink-0 flex flex-col items-end gap-0.5">
                        {isApproved && (
                          <span className="inline-flex items-center gap-1 rounded-full bg-white border border-emerald-400 px-2 py-0.5 text-[10px] font-bold text-[#166534]">
                            <CheckCircle2 className="h-3 w-3 text-[#22a047]" />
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
                                  className="inline-flex items-center gap-0.5 rounded-md bg-[#22a047] px-2 py-0.5 text-[10px] font-bold text-white hover:bg-[#198037] cursor-pointer"
                                >
                                  <Check className="h-3 w-3" />
                                  Approve
                                </button>
                                <button
                                  type="button"
                                  onClick={() => onRejectClaim(item.claimId!)}
                                  className="inline-flex items-center gap-0.5 rounded-md bg-rose-500 px-1.5 py-0.5 text-[10px] font-bold text-white hover:bg-rose-600 cursor-pointer"
                                >
                                  <X className="h-3 w-3" />
                                </button>
                              </>
                            ) : (
                              <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 border border-amber-300 px-2 py-0.5 text-[10px] font-bold text-amber-800">
                                <Clock className="h-3 w-3" />
                                Pending
                              </span>
                            )}
                          </div>
                        )}
                        {item.status === "rejected" && (
                          <span className="inline-flex items-center gap-1 rounded-full bg-rose-100 border border-rose-300 px-2 py-0.5 text-[10px] font-bold text-rose-800">
                            Rejected
                          </span>
                        )}
                        <span className="text-[10px] text-emerald-800/60">{item.timeText}</span>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            <PrizePanel
              prizes={prizes}
              claims={claims}
              winners={winners}
              canClaim={false}
              claimingPrize={claimingPrize}
            />
          </div>
        </div>
      )}

      {/* Modal: Players */}
      {showPlayersModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-3 backdrop-blur-sm">
          <div className="w-full max-w-lg max-h-[90dvh] overflow-y-auto rounded-2xl border border-emerald-200 bg-white p-4 shadow-2xl space-y-3 text-[#163820]">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-extrabold">
                Playing Players ({players.length} / {room.maxPlayers})
              </h3>
              <button
                type="button"
                onClick={() => setShowPlayersModal(false)}
                className="rounded-lg p-1 text-emerald-800/70 hover:bg-emerald-50 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="space-y-1.5">
              {players.map((p) => (
                <div
                  key={p.id}
                  className="flex items-center justify-between rounded-xl border border-emerald-100 bg-[#f6fbf7] px-3 py-2"
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <span
                      className={`h-2 w-2 rounded-full ${
                        p.connectionStatus === "connected" ? "bg-[#22a047]" : "bg-slate-400"
                      }`}
                    />
                    <span className="truncate text-xs font-bold text-[#163820]">
                      {p.displayName}
                    </span>
                    {p.role === "admin" && (
                      <span className="inline-flex items-center gap-0.5 rounded-full bg-amber-100 border border-amber-300 px-1.5 py-0.5 text-[10px] font-bold text-amber-800">
                        <Crown className="h-2.5 w-2.5" />
                        Host
                      </span>
                    )}
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <span className="text-[11px] text-emerald-800/70">{p.ticketCount} tickets</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Modal: Host Settings & Room Info */}
      {showSettingsModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-3 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-2xl border border-emerald-200 bg-white p-4 shadow-2xl space-y-3 text-[#163820]">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-extrabold">Room Settings & Invite</h3>
              <button
                type="button"
                onClick={() => setShowSettingsModal(false)}
                className="rounded-lg p-1 text-emerald-800/70 hover:bg-emerald-50 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="rounded-xl border border-emerald-200 bg-[#f6fbf7] p-3 flex items-center justify-between">
              <div>
                <p className="text-[11px] text-emerald-800/70">Room Code</p>
                <p className="font-mono text-lg font-black tracking-widest text-[#166534]">
                  {room.roomCode}
                </p>
              </div>
              <button
                type="button"
                onClick={handleCopyInviteClick}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#196f30] px-3 py-1.5 text-xs font-bold text-white hover:bg-[#145826] cursor-pointer"
              >
                <Copy className="h-3.5 w-3.5" />
                {copiedInvite ? "Copied!" : "Copy Invite"}
              </button>
            </div>

            <div className="grid grid-cols-2 gap-2 text-xs">
              <div className="rounded-xl border border-emerald-100 bg-[#f6fbf7] p-2.5">
                <p className="text-emerald-800/70 text-[10px]">Calling Mode</p>
                <p className="font-bold text-[#163820]">
                  {room.settings.autoCallEnabled
                    ? `Auto (${room.settings.callIntervalSeconds}s)`
                    : "Manual"}
                </p>
              </div>
              <div className="rounded-xl border border-emerald-100 bg-[#f6fbf7] p-2.5">
                <p className="text-emerald-800/70 text-[10px]">Claim Validation</p>
                <p className="font-bold text-[#163820] capitalize">
                  {room.settings.claimValidationMode}
                </p>
              </div>
              <div className="rounded-xl border border-emerald-100 bg-[#f6fbf7] p-2.5">
                <p className="text-emerald-800/70 text-[10px]">Ticket Marking</p>
                <p className="font-bold text-[#163820]">Manual Only</p>
              </div>
              <div className="rounded-xl border border-emerald-100 bg-[#f6fbf7] p-2.5">
                <p className="text-emerald-800/70 text-[10px]">Tickets / Player</p>
                <p className="font-bold text-[#163820]">{room.ticketsPerPlayer}</p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Modal: Host Confirm End Game */}
      {showEndConfirmModal && onEndGame && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-3 backdrop-blur-sm">
          <div className="w-full max-w-sm rounded-2xl border border-rose-200 bg-white p-5 shadow-2xl space-y-4 text-center text-[#163820]">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-rose-100 text-rose-600">
              <AlertTriangle className="h-6 w-6" />
            </div>
            <div>
              <h3 className="text-base font-extrabold">End Game?</h3>
              <p className="text-xs text-slate-600 mt-1">
                Are you sure you want to end this game? All players will be notified and removed from the room.
              </p>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setShowEndConfirmModal(false)}
                className="flex-1 rounded-xl border border-slate-200 bg-slate-100 px-4 py-2 text-xs font-bold text-slate-700 hover:bg-slate-200 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={busyAction !== null}
                onClick={() => {
                  setShowEndConfirmModal(false);
                  onEndGame();
                }}
                className="flex-1 rounded-xl bg-rose-600 px-4 py-2 text-xs font-bold text-white hover:bg-rose-700 disabled:opacity-50 cursor-pointer"
              >
                Okay, End Game
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal: Game Starting (5s countdown) */}
      {startingCountdown !== null && startingCountdown > 0 && room.status === "active" && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-3 backdrop-blur-sm">
          <div className="w-full max-w-sm rounded-2xl border border-emerald-200 bg-white p-6 shadow-2xl text-center space-y-3 text-[#163820]">
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-gradient-to-br from-[#23a349] to-[#157531] text-2xl font-black text-white shadow-lg">
              {startingCountdown}
            </div>
            <h3 className="text-lg font-extrabold">Game Starting!</h3>
            <p className="text-xs text-emerald-800/80">
              Get your tickets ready. Starting in {startingCountdown} second{startingCountdown === 1 ? "" : "s"}...
            </p>
          </div>
        </div>
      )}

      {/* Modal: Game Complete (Final Full House Claimed) */}
      {allFullHouseClaimed && room.status !== "ended" && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-3 backdrop-blur-sm">
          <div className="w-full max-w-md max-h-[90dvh] overflow-y-auto rounded-2xl border-2 border-amber-300 bg-white p-5 shadow-2xl space-y-4 text-[#163820]">
            <div className="text-center space-y-2">
              <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-gradient-to-br from-amber-300 to-amber-500 text-amber-950 shadow-md">
                <Trophy className="h-7 w-7" />
              </div>
              <h3 className="text-lg font-extrabold">Final Full House Claimed!</h3>
              <p className="text-xs text-emerald-800/75">
                Number calling has stopped. Here are all the winners for this round:
              </p>
            </div>

            <div className="space-y-1.5 max-h-60 overflow-y-auto pr-1">
              {winners.map((w, idx) => (
                <div
                  key={w.id}
                  className="flex items-center justify-between rounded-xl border border-emerald-200 bg-[#eaf7ed] px-3 py-2"
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#22a047] text-[11px] font-black text-white">
                      {idx + 1}
                    </span>
                    <div className="min-w-0">
                      <p className="truncate text-xs font-extrabold text-[#163820]">{w.playerName}</p>
                      <p className="truncate text-[11px] text-[#166534]">
                        {w.prizeName} • Ticket #{w.ticketNumber}
                      </p>
                    </div>
                  </div>
                  <span className="text-[10px] font-semibold text-emerald-800/70 shrink-0">
                    Call #{w.winningSequence}
                  </span>
                </div>
              ))}
            </div>

            {isHost ? (
              <div className="space-y-2 pt-1">
                {actionError && (
                  <p className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-1.5 text-center text-xs font-semibold text-rose-700">
                    {actionError}
                  </p>
                )}
                <div className="flex items-center gap-2">
                  {onNewGame && (
                    <button
                      type="button"
                      disabled={busyAction !== null}
                      onClick={onNewGame}
                      className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl bg-gradient-to-r from-[#23a349] to-[#157531] px-4 py-2.5 text-xs font-bold text-white shadow hover:brightness-110 disabled:opacity-50 cursor-pointer"
                    >
                      <RotateCcw className="h-4 w-4" />
                      {busyAction === "newGame" ? "Starting..." : "New Game"}
                    </button>
                  )}
                  {onEndGame && (
                    <button
                      type="button"
                      disabled={busyAction !== null}
                      onClick={() => setShowEndConfirmModal(true)}
                      className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl bg-rose-600 px-4 py-2.5 text-xs font-bold text-white hover:bg-rose-700 disabled:opacity-50 cursor-pointer"
                    >
                      <Square className="h-3.5 w-3.5 fill-current" />
                      End Game
                    </button>
                  )}
                </div>
              </div>
            ) : (
              <p className="text-center text-xs font-semibold text-emerald-800/75 pt-1">
                Waiting for host to start a new game or end the room...
              </p>
            )}
          </div>
        </div>
      )}

      {/* Modal: Game Paused */}
      {room.status === "paused" && !allFullHouseClaimed && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-3 backdrop-blur-sm">
          <div className="w-full max-w-sm rounded-2xl border border-amber-300 bg-white p-6 shadow-2xl text-center space-y-4 text-[#163820]">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-amber-100 text-amber-700">
              <Pause className="h-7 w-7" />
            </div>
            <div>
              <h3 className="text-lg font-extrabold">Game Paused</h3>
              <p className="text-xs text-emerald-800/75 mt-1">
                {isHost
                  ? "You paused the game. Click Resume when ready to continue."
                  : "Host has paused the game. Please wait..."}
              </p>
            </div>
            {isHost && onResumeGame && (
              <button
                type="button"
                disabled={busyAction !== null}
                onClick={onResumeGame}
                className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#23a349] to-[#157531] px-4 py-2.5 text-xs font-bold text-white shadow hover:brightness-110 disabled:opacity-50 cursor-pointer"
              >
                <Play className="h-4 w-4" />
                Resume Game
              </button>
            )}
          </div>
        </div>
      )}

      {/* Modal: Game Ended (5s auto-exit for all players including host) */}
      {room.status === "ended" && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-3 backdrop-blur-sm">
          <div className="w-full max-w-sm rounded-2xl border border-rose-200 bg-white p-6 shadow-2xl text-center space-y-4 text-[#163820]">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-rose-100 text-rose-600">
              <LogOut className="h-7 w-7" />
            </div>
            <div>
              <h3 className="text-lg font-extrabold">Game Ended</h3>
              <p className="text-xs text-slate-600 mt-1">
                Host ended the game. Leaving room in{" "}
                <strong className="text-rose-600">{endedCountdown ?? 5}s</strong>...
              </p>
            </div>
            <button
              type="button"
              onClick={() => navigate("/")}
              className="w-full rounded-xl bg-[#196f30] px-4 py-2.5 text-xs font-bold text-white hover:bg-[#145826] cursor-pointer"
            >
              Leave Room Now
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
