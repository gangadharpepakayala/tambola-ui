import { beforeEach, describe, expect, it } from "vitest";
import { useGameStore } from "../store/gameStore";
import type { GameStateSnapshot } from "../types/game";

const baseSnapshot: GameStateSnapshot = {
  room: {
    id: "rm_1",
    roomCode: "ABC123",
    roomName: "Test Room",
    hostName: "Host",
    status: "active",
    maxPlayers: 10,
    ticketsPerPlayer: 1,
    settings: {
      autoCallEnabled: false,
      callIntervalSeconds: 5,
      claimValidationMode: "auto",
      autoMarkAllowed: true,
      tieBreakerRule: "first_claim",
    },
    playerCount: 1,
    createdAt: "2026-01-01T00:00:00Z",
    startedAt: "2026-01-01T00:01:00Z",
    endedAt: null,
  },
  players: [],
  calledNumbers: [],
  latestNumber: null,
  remainingCount: 90,
  prizes: [
    {
      prizeCategoryId: "prize_early_five",
      prizeCode: "EARLY_FIVE",
      name: "Early Five",
      description: "First 5",
      isEnabled: true,
      maxWinners: 1,
      sortOrder: 1,
      winnersCount: 0,
    },
  ],
  claims: [],
  winners: [],
  myPlayerId: "ply_1",
  myRole: "player",
  myTickets: [
    {
      id: "tkt_1",
      roomId: "rm_1",
      playerId: "ply_1",
      ticketNumber: 1,
      grid: [
        [1, null, 22, null, 41, null, 63, null, 81],
        [null, 12, null, 34, null, 55, 67, 74, null],
        [7, 19, null, 38, 49, null, null, null, 90],
      ],
      markedNumbers: [],
      createdAt: "2026-01-01T00:00:00Z",
    },
  ],
};

describe("useGameStore", () => {
  beforeEach(() => {
    useGameStore.getState().reset();
  });

  it("does not auto-mark matching numbers when NUMBER_CALLED arrives (manual marking only)", () => {
    useGameStore.getState().setSnapshot(baseSnapshot);
    useGameStore.getState().applyServerMessage({
      type: "NUMBER_CALLED",
      calledNumber: { number: 22, sequenceNumber: 1, calledAt: "2026-01-01T00:02:00Z" },
      remainingCount: 89,
    });

    const state = useGameStore.getState();
    expect(state.latestNumber?.number).toBe(22);
    expect(state.remainingCount).toBe(89);
    expect(state.myTickets[0].markedNumbers).toEqual([]);

    // Manual toggle marks the number and cannot unmark it once marked
    useGameStore.getState().toggleLocalTicketMark("tkt_1", 22);
    expect(useGameStore.getState().myTickets[0].markedNumbers).toEqual([22]);
    useGameStore.getState().toggleLocalTicketMark("tkt_1", 22);
    expect(useGameStore.getState().myTickets[0].markedNumbers).toEqual([22]);
  });

  it("updates winners and prize counts on WINNER_DECLARED", () => {
    useGameStore.getState().setSnapshot(baseSnapshot);
    useGameStore.getState().applyServerMessage({
      type: "WINNER_DECLARED",
      winner: {
        id: "win_1",
        roomId: "rm_1",
        playerId: "ply_1",
        playerName: "Alice",
        ticketId: "tkt_1",
        ticketNumber: 1,
        prizeCategoryId: "prize_early_five",
        prizeCode: "EARLY_FIVE",
        prizeName: "Early Five",
        winningSequence: 10,
        declaredAt: "2026-01-01T00:03:00Z",
      },
    });

    const state = useGameStore.getState();
    expect(state.winners).toHaveLength(1);
    expect(state.prizes[0].winnersCount).toBe(1);
  });
});
