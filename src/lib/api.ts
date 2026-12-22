import type {
  GameStateSnapshot,
  PlayerDTO,
  PrizeClaimDTO,
  PrizeCode,
  RoomPrizeConfig,
  RoomSettings,
  RoomSummaryDTO,
  TambolaTicketDTO,
  WinnerDTO,
} from "../types/game";

export class ApiError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}

async function request<T>(
  path: string,
  options: RequestInit = {},
  token?: string
): Promise<T> {
  const headers = new Headers(options.headers);
  if (!headers.has("Content-Type") && options.body) {
    headers.set("Content-Type", "application/json");
  }
  if (token) {
    headers.set("Authorization", `Bearer ${token}`);
  }

  const res = await fetch(path, { ...options, headers });
  const data = (await res.json().catch(() => ({}))) as { error?: string } & T;
  if (!res.ok) {
    throw new ApiError(data.error || `Request failed (${res.status})`, res.status);
  }
  return data;
}

export const api = {
  createRoom(payload: {
    hostName: string;
    roomName: string;
    maxPlayers: number;
    ticketsPerPlayer: number;
    settings: Partial<RoomSettings>;
    enabledPrizes?: { prizeCode: PrizeCode; isEnabled: boolean; maxWinners?: number }[];
  }) {
    return request<{
      room: RoomSummaryDTO;
      prizes: RoomPrizeConfig[];
      token: string;
      playerId: string;
      role: "admin";
    }>("/api/rooms", { method: "POST", body: JSON.stringify(payload) });
  },

  getRoom(roomCode: string) {
    return request<{ room: RoomSummaryDTO; prizes: RoomPrizeConfig[] }>(
      `/api/rooms/${encodeURIComponent(roomCode.toUpperCase())}`
    );
  },

  joinRoom(roomCode: string, playerName: string) {
    return request<{
      room: RoomSummaryDTO;
      player: PlayerDTO;
      tickets: TambolaTicketDTO[];
      token: string;
      playerId: string;
      role: "player";
    }>(`/api/rooms/${encodeURIComponent(roomCode.toUpperCase())}/join`, {
      method: "POST",
      body: JSON.stringify({ playerName }),
    });
  },

  leaveRoom(roomCode: string, token: string) {
    return request<{ ok: boolean }>(
      `/api/rooms/${encodeURIComponent(roomCode)}/leave`,
      { method: "POST" },
      token
    );
  },

  getState(roomCode: string, token: string) {
    return request<GameStateSnapshot>(
      `/api/rooms/${encodeURIComponent(roomCode)}/state`,
      { method: "GET" },
      token
    );
  },

  getRoomTickets(roomCode: string, token: string) {
    return request<{ tickets: TambolaTicketDTO[]; total: number }>(
      `/api/rooms/${encodeURIComponent(roomCode)}/tickets?limit=100`,
      { method: "GET" },
      token
    );
  },

  startGame(roomCode: string, token: string) {
    return request<{ status: string; startedAt: string }>(
      `/api/rooms/${encodeURIComponent(roomCode)}/start`,
      { method: "POST" },
      token
    );
  },

  pauseGame(roomCode: string, token: string) {
    return request<{ status: string }>(
      `/api/rooms/${encodeURIComponent(roomCode)}/pause`,
      { method: "POST" },
      token
    );
  },

  resumeGame(roomCode: string, token: string) {
    return request<{ status: string }>(
      `/api/rooms/${encodeURIComponent(roomCode)}/resume`,
      { method: "POST" },
      token
    );
  },

  callNumber(roomCode: string, token: string) {
    return request<{
      calledNumber: { number: number; sequenceNumber: number; calledAt: string };
      remainingCount: number;
    }>(`/api/rooms/${encodeURIComponent(roomCode)}/call-number`, { method: "POST" }, token);
  },

  endGame(roomCode: string, token: string, reason?: string) {
    return request<{ status: string; endedAt: string; reason: string }>(
      `/api/rooms/${encodeURIComponent(roomCode)}/end`,
      { method: "POST", body: JSON.stringify({ reason }) },
      token
    );
  },

  newGame(roomCode: string, token: string) {
    return request<{ status: string }>(
      `/api/rooms/${encodeURIComponent(roomCode)}/new-game`,
      { method: "POST" },
      token
    );
  },

  submitClaim(roomCode: string, token: string, ticketId: string, prizeCode: PrizeCode) {
    return request<{ claim: PrizeClaimDTO; winner?: WinnerDTO }>(
      `/api/rooms/${encodeURIComponent(roomCode)}/claims`,
      { method: "POST", body: JSON.stringify({ ticketId, prizeCode }) },
      token
    );
  },

  approveClaim(roomCode: string, token: string, claimId: string) {
    return request<{ claim: PrizeClaimDTO; winner: WinnerDTO }>(
      `/api/rooms/${encodeURIComponent(roomCode)}/claims/${encodeURIComponent(claimId)}/approve`,
      { method: "POST" },
      token
    );
  },

  rejectClaim(roomCode: string, token: string, claimId: string, reason?: string) {
    return request<{ claim: PrizeClaimDTO }>(
      `/api/rooms/${encodeURIComponent(roomCode)}/claims/${encodeURIComponent(claimId)}/reject`,
      { method: "POST", body: JSON.stringify({ reason }) },
      token
    );
  },
};
