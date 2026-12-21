import { create } from "zustand";
import type { WSConnectionState } from "../lib/ws";
import type {
  CalledNumberDTO,
  GameStateSnapshot,
  PlayerDTO,
  PlayerRole,
  PrizeClaimDTO,
  RoomPrizeConfig,
  RoomSummaryDTO,
  ServerWSMessage,
  TambolaTicketDTO,
  WinnerDTO,
} from "../types/game";

export interface ToastItem {
  id: string;
  kind: "info" | "success" | "warning" | "error";
  title: string;
  message?: string;
}

interface GameStoreState {
  room: RoomSummaryDTO | null;
  players: PlayerDTO[];
  calledNumbers: CalledNumberDTO[];
  latestNumber: CalledNumberDTO | null;
  remainingCount: number;
  prizes: RoomPrizeConfig[];
  claims: PrizeClaimDTO[];
  winners: WinnerDTO[];
  myPlayerId: string | null;
  myRole: PlayerRole | null;
  myTickets: TambolaTicketDTO[];
  wsStatus: WSConnectionState;
  toasts: ToastItem[];

  setSnapshot: (snapshot: GameStateSnapshot) => void;
  setWsStatus: (status: WSConnectionState) => void;
  toggleLocalTicketMark: (ticketId: string, num: number) => void;
  applyServerMessage: (msg: ServerWSMessage) => void;
  addToast: (toast: Omit<ToastItem, "id">) => void;
  dismissToast: (id: string) => void;
  reset: () => void;
}

export const useGameStore = create<GameStoreState>((set, get) => ({
  room: null,
  players: [],
  calledNumbers: [],
  latestNumber: null,
  remainingCount: 90,
  prizes: [],
  claims: [],
  winners: [],
  myPlayerId: null,
  myRole: null,
  myTickets: [],
  wsStatus: "disconnected",
  toasts: [],

  setSnapshot: (snapshot) =>
    set({
      room: snapshot.room,
      players: snapshot.players,
      calledNumbers: snapshot.calledNumbers,
      latestNumber: snapshot.latestNumber,
      remainingCount: snapshot.remainingCount,
      prizes: snapshot.prizes,
      claims: snapshot.claims,
      winners: snapshot.winners,
      myPlayerId: snapshot.myPlayerId ?? null,
      myRole: snapshot.myRole ?? null,
      myTickets: snapshot.myTickets ?? [],
    }),

  setWsStatus: (wsStatus) => set({ wsStatus }),

  toggleLocalTicketMark: (ticketId, num) =>
    set((state) => ({
      myTickets: state.myTickets.map((t) => {
        if (t.id !== ticketId) return t;
        const exists = t.markedNumbers.includes(num);
        const markedNumbers = exists
          ? t.markedNumbers.filter((n) => n !== num)
          : [...t.markedNumbers, num].sort((a, b) => a - b);
        return { ...t, markedNumbers };
      }),
    })),

  addToast: (toast) => {
    const id = `${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
    set((state) => ({
      toasts: [...state.toasts.slice(-4), { ...toast, id }],
    }));
    if (typeof window !== "undefined") {
      window.setTimeout(() => {
        get().dismissToast(id);
      }, 4500);
    }
  },

  dismissToast: (id) =>
    set((state) => ({
      toasts: state.toasts.filter((t) => t.id !== id),
    })),

  applyServerMessage: (msg) => {
    switch (msg.type) {
      case "GAME_STATE":
        get().setSnapshot(msg.state);
        break;

      case "ROOM_UPDATED":
        set((state) => ({
          room: msg.room,
          prizes: msg.prizes ?? state.prizes,
        }));
        break;

      case "PLAYER_JOINED":
        set((state) => {
          const exists = state.players.some((p) => p.id === msg.player.id);
          const players = exists
            ? state.players.map((p) => (p.id === msg.player.id ? msg.player : p))
            : [...state.players, msg.player];
          return {
            players,
            room: state.room ? { ...state.room, playerCount: msg.totalPlayers } : state.room,
          };
        });
        break;

      case "PLAYER_LEFT":
        set((state) => ({
          players: state.players.map((p) =>
            p.id === msg.playerId ? { ...p, connectionStatus: msg.connectionStatus } : p
          ),
          room: state.room ? { ...state.room, playerCount: msg.totalPlayers } : state.room,
        }));
        break;

      case "GAME_STARTED":
        set((state) => ({
          room: state.room
            ? { ...state.room, status: msg.status, startedAt: msg.startedAt }
            : state.room,
        }));
        get().addToast({ kind: "success", title: "Game Started!", message: "Numbers are about to be called." });
        break;

      case "GAME_PAUSED":
        set((state) => ({
          room: state.room ? { ...state.room, status: "paused" } : state.room,
        }));
        get().addToast({ kind: "warning", title: "Game Paused", message: "Host paused the game." });
        break;

      case "GAME_RESUMED":
        set((state) => ({
          room: state.room ? { ...state.room, status: "active" } : state.room,
        }));
        get().addToast({ kind: "info", title: "Game Resumed" });
        break;

      case "NUMBER_CALLED":
        set((state) => {
          const alreadyCalled = state.calledNumbers.some(
            (c) => c.number === msg.calledNumber.number
          );
          const calledNumbers = alreadyCalled
            ? state.calledNumbers
            : [...state.calledNumbers, msg.calledNumber];

          return {
            calledNumbers,
            latestNumber: msg.calledNumber,
            remainingCount: msg.remainingCount,
          };
        });
        break;

      case "TICKET_UPDATED":
        set((state) => ({
          myTickets: state.myTickets.map((t) =>
            t.id === msg.ticketId ? { ...t, markedNumbers: msg.markedNumbers } : t
          ),
        }));
        break;

      case "PRIZE_CLAIMED":
        set((state) => ({
          claims: [msg.claim, ...state.claims.filter((c) => c.id !== msg.claim.id)],
        }));
        get().addToast({
          kind: "info",
          title: `Claim: ${msg.claim.prizeName}`,
          message: `${msg.claim.playerName} (Ticket #${msg.claim.ticketNumber})`,
        });
        break;

      case "CLAIM_APPROVED":
        set((state) => ({
          claims: state.claims.some((c) => c.id === msg.claim.id)
            ? state.claims.map((c) => (c.id === msg.claim.id ? msg.claim : c))
            : [msg.claim, ...state.claims],
        }));
        break;

      case "CLAIM_REJECTED":
        set((state) => ({
          claims: state.claims.some((c) => c.id === msg.claim.id)
            ? state.claims.map((c) => (c.id === msg.claim.id ? msg.claim : c))
            : [msg.claim, ...state.claims],
        }));
        if (msg.claim.playerId === get().myPlayerId) {
          get().addToast({
            kind: "error",
            title: `Claim Rejected: ${msg.claim.prizeName}`,
            message: msg.claim.rejectionReason ?? "Claim did not match called numbers",
          });
        }
        break;

      case "WINNER_DECLARED":
        set((state) => {
          const exists = state.winners.some((w) => w.id === msg.winner.id);
          const winners = exists ? state.winners : [...state.winners, msg.winner];
          const prizes = state.prizes.map((p) =>
            p.prizeCategoryId === msg.winner.prizeCategoryId
              ? { ...p, winnersCount: p.winnersCount + (exists ? 0 : 1) }
              : p
          );
          return { winners, prizes };
        });
        get().addToast({
          kind: "success",
          title: `Winner! ${msg.winner.prizeName}`,
          message: `${msg.winner.playerName} won on Ticket #${msg.winner.ticketNumber}`,
        });
        break;

      case "GAME_ENDED":
        set((state) => ({
          room: state.room
            ? { ...state.room, status: "ended", endedAt: msg.endedAt }
            : state.room,
        }));
        get().addToast({ kind: "info", title: "Game Ended", message: msg.reason });
        break;

      case "ERROR":
        get().addToast({ kind: "error", title: msg.code, message: msg.message });
        break;
    }
  },

  reset: () =>
    set({
      room: null,
      players: [],
      calledNumbers: [],
      latestNumber: null,
      remainingCount: 90,
      prizes: [],
      claims: [],
      winners: [],
      myPlayerId: null,
      myRole: null,
      myTickets: [],
      wsStatus: "disconnected",
    }),
}));
