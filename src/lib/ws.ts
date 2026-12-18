import type { ClientWSMessage, ServerWSMessage } from "../types/game";

export type WSConnectionState = "connecting" | "connected" | "reconnecting" | "disconnected";

export class TambolaWSClient {
  private ws: WebSocket | null = null;
  private roomCode: string;
  private token: string;
  private onMessage: (msg: ServerWSMessage) => void;
  private onStatusChange: (status: WSConnectionState) => void;
  private intentionallyClosed = false;
  private reconnectAttempts = 0;
  private reconnectTimer: number | null = null;
  private heartbeatTimer: number | null = null;

  constructor(
    roomCode: string,
    token: string,
    onMessage: (msg: ServerWSMessage) => void,
    onStatusChange: (status: WSConnectionState) => void
  ) {
    this.roomCode = roomCode.toUpperCase();
    this.token = token;
    this.onMessage = onMessage;
    this.onStatusChange = onStatusChange;
  }

  connect(): void {
    this.intentionallyClosed = false;
    this.onStatusChange(this.reconnectAttempts > 0 ? "reconnecting" : "connecting");

    const protocol = window.location.protocol === "https:" ? "wss:" : "ws:";
    const wsUrl = `${protocol}//${window.location.host}/ws/${encodeURIComponent(
      this.roomCode
    )}?token=${encodeURIComponent(this.token)}`;

    const ws = new WebSocket(wsUrl);
    this.ws = ws;

    ws.onopen = () => {
      this.reconnectAttempts = 0;
      this.onStatusChange("connected");
      this.startHeartbeat();
      this.send({ type: "PLAYER_RECONNECT" });
    };

    ws.onmessage = (event) => {
      try {
        const parsed = JSON.parse(String(event.data)) as ServerWSMessage;
        this.onMessage(parsed);
      } catch {
        // Ignore malformed server frame
      }
    };

    ws.onclose = () => {
      this.stopHeartbeat();
      this.ws = null;
      if (this.intentionallyClosed) {
        this.onStatusChange("disconnected");
        return;
      }
      this.scheduleReconnect();
    };

    ws.onerror = () => {
      // onclose will handle reconnect
    };
  }

  send(msg: ClientWSMessage): boolean {
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      this.ws.send(JSON.stringify(msg));
      return true;
    }
    return false;
  }

  disconnect(): void {
    this.intentionallyClosed = true;
    this.stopHeartbeat();
    if (this.reconnectTimer !== null) {
      window.clearTimeout(this.reconnectTimer);
      this.reconnectTimer = null;
    }
    if (this.ws) {
      this.ws.close(1000, "Client disconnected");
      this.ws = null;
    }
    this.onStatusChange("disconnected");
  }

  private startHeartbeat(): void {
    this.stopHeartbeat();
    this.heartbeatTimer = window.setInterval(() => {
      this.send({ type: "PING" });
    }, 25_000);
  }

  private stopHeartbeat(): void {
    if (this.heartbeatTimer !== null) {
      window.clearInterval(this.heartbeatTimer);
      this.heartbeatTimer = null;
    }
  }

  private scheduleReconnect(): void {
    this.reconnectAttempts++;
    const delayMs = Math.min(10_000, 1000 * Math.pow(1.5, Math.min(this.reconnectAttempts, 6)));
    this.onStatusChange("reconnecting");
    this.reconnectTimer = window.setTimeout(() => {
      if (!this.intentionallyClosed) {
        this.connect();
      }
    }, delayMs);
  }
}
