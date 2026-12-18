import type { StoredRoomSession } from "../types/game";

const PREFIX = "tambola_session_";
const RECENT_KEY = "tambola_recent_session";

export function saveRoomSession(session: StoredRoomSession): void {
  const code = session.roomCode.toUpperCase();
  try {
    localStorage.setItem(`${PREFIX}${code}`, JSON.stringify(session));
    localStorage.setItem(RECENT_KEY, JSON.stringify(session));
  } catch {
    // Ignore storage quota errors
  }
}

export function getRoomSession(roomCode: string): StoredRoomSession | null {
  try {
    const raw = localStorage.getItem(`${PREFIX}${roomCode.toUpperCase()}`);
    return raw ? (JSON.parse(raw) as StoredRoomSession) : null;
  } catch {
    return null;
  }
}

export function getRecentSession(): StoredRoomSession | null {
  try {
    const raw = localStorage.getItem(RECENT_KEY);
    return raw ? (JSON.parse(raw) as StoredRoomSession) : null;
  } catch {
    return null;
  }
}

export function clearRoomSession(roomCode: string): void {
  try {
    localStorage.removeItem(`${PREFIX}${roomCode.toUpperCase()}`);
  } catch {
    // Ignore
  }
}
