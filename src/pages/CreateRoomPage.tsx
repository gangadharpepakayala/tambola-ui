import { useState } from "react";
import { ArrowLeft, Loader2, Sparkles } from "lucide-react";
import { Link, useNavigate } from "react-router-dom";
import { Header } from "../components/Header";
import { api } from "../lib/api";
import { saveRoomSession } from "../lib/storage";
import type { PrizeCode } from "../types/game";

const DEFAULT_PRIZES: { prizeCode: PrizeCode; name: string; isEnabled: boolean }[] = [
  { prizeCode: "EARLY_FIVE", name: "Early Five", isEnabled: true },
  { prizeCode: "TOP_LINE", name: "Top Line", isEnabled: true },
  { prizeCode: "MIDDLE_LINE", name: "Middle Line", isEnabled: true },
  { prizeCode: "BOTTOM_LINE", name: "Bottom Line", isEnabled: true },
  { prizeCode: "FOUR_CORNERS", name: "Four Corners", isEnabled: true },
  { prizeCode: "FULL_HOUSE", name: "Full House", isEnabled: true },
  { prizeCode: "SECOND_FULL_HOUSE", name: "Second Full House", isEnabled: true },
  { prizeCode: "THIRD_FULL_HOUSE", name: "Third Full House", isEnabled: false },
];

export function CreateRoomPage() {
  const navigate = useNavigate();
  const [hostName, setHostName] = useState("");
  const [roomName, setRoomName] = useState("");
  const [maxPlayers, setMaxPlayers] = useState(50);
  const [ticketsPerPlayer, setTicketsPerPlayer] = useState(1);
  const [autoCallEnabled, setAutoCallEnabled] = useState(false);
  const [callIntervalSeconds, setCallIntervalSeconds] = useState(5);
  const [claimValidationMode, setClaimValidationMode] = useState<"auto" | "manual">("auto");
  const [prizes, setPrizes] = useState(DEFAULT_PRIZES);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const togglePrize = (code: PrizeCode) => {
    setPrizes((prev) =>
      prev.map((p) => (p.prizeCode === code ? { ...p, isEnabled: !p.isEnabled } : p))
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);

    try {
      const res = await api.createRoom({
        hostName: hostName.trim(),
        roomName: roomName.trim(),
        maxPlayers,
        ticketsPerPlayer,
        settings: {
          autoCallEnabled,
          callIntervalSeconds,
          claimValidationMode,
          autoMarkAllowed: false,
        },
        enabledPrizes: prizes.map((p) => ({
          prizeCode: p.prizeCode,
          isEnabled: p.isEnabled,
        })),
      });

      saveRoomSession({
        roomCode: res.room.roomCode,
        roomName: res.room.roomName,
        token: res.token,
        playerId: res.playerId,
        role: "admin",
        displayName: hostName.trim(),
        savedAt: new Date().toISOString(),
      });

      navigate(`/admin/${res.room.roomCode}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to create room");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col">
      <Header />
      <main className="mx-auto w-full max-w-2xl flex-1 px-4 py-8">
        <Link
          to="/"
          className="inline-flex items-center gap-1.5 text-xs font-bold text-[#166534] hover:underline mb-4"
        >
          <ArrowLeft className="h-3.5 w-3.5" /> Back to Home
        </Link>

        <form
          onSubmit={handleSubmit}
          className="rounded-3xl border border-emerald-200 bg-white p-6 sm:p-8 shadow-xl space-y-6 text-[#163820]"
        >
          <div>
            <h1 className="text-2xl font-black text-[#163820]">Create Game Room</h1>
            <p className="text-xs text-emerald-800/70 mt-1">
              Configure your Tambola room rules, calling pace, and prizes.
            </p>
          </div>

          {error && (
            <div className="rounded-xl border border-rose-300 bg-rose-50 px-4 py-3 text-sm text-rose-700">
              {error}
            </div>
          )}

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-bold text-[#163820] mb-1.5">
                Host Name
              </label>
              <input
                type="text"
                required
                minLength={2}
                maxLength={32}
                value={hostName}
                onChange={(e) => setHostName(e.target.value)}
                placeholder="e.g. Alex"
                className="w-full rounded-xl border border-emerald-200 bg-[#f7fbf8] px-3.5 py-2.5 text-sm text-[#163820] placeholder:text-emerald-800/40 focus:border-[#1f7436] focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-[#163820] mb-1.5">
                Room Name
              </label>
              <input
                type="text"
                required
                minLength={2}
                maxLength={50}
                value={roomName}
                onChange={(e) => setRoomName(e.target.value)}
                placeholder="e.g. Friday Night Housie"
                className="w-full rounded-xl border border-emerald-200 bg-[#f7fbf8] px-3.5 py-2.5 text-sm text-[#163820] placeholder:text-emerald-800/40 focus:border-[#1f7436] focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-[#163820] mb-1.5">
                Max Players (2–500)
              </label>
              <input
                type="number"
                min={2}
                max={500}
                value={maxPlayers}
                onChange={(e) => setMaxPlayers(Number(e.target.value))}
                className="w-full rounded-xl border border-emerald-200 bg-[#f7fbf8] px-3.5 py-2.5 text-sm text-[#163820] focus:border-[#1f7436] focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-[#163820] mb-1.5">
                Tickets Per Player (1–6)
              </label>
              <select
                value={ticketsPerPlayer}
                onChange={(e) => setTicketsPerPlayer(Number(e.target.value))}
                className="w-full rounded-xl border border-emerald-200 bg-[#f7fbf8] px-3.5 py-2.5 text-sm text-[#163820] focus:border-[#1f7436] focus:outline-none"
              >
                {[1, 2, 3, 4, 5, 6].map((n) => (
                  <option key={n} value={n}>
                    {n} {n === 1 ? "Ticket" : "Tickets"}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 pt-2 border-t border-emerald-100">
            <div>
              <label className="block text-xs font-bold text-[#163820] mb-1.5">
                Number Calling Mode
              </label>
              <select
                value={autoCallEnabled ? "auto" : "manual"}
                onChange={(e) => setAutoCallEnabled(e.target.value === "auto")}
                className="w-full rounded-xl border border-emerald-200 bg-[#f7fbf8] px-3.5 py-2.5 text-sm text-[#163820] focus:border-[#1f7436] focus:outline-none"
              >
                <option value="manual">Manual (Host clicks Call)</option>
                <option value="auto">Automatic (Timer)</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-[#163820] mb-1.5">
                Auto-Call Interval (seconds)
              </label>
              <input
                type="number"
                min={2}
                max={60}
                disabled={!autoCallEnabled}
                value={callIntervalSeconds}
                onChange={(e) => setCallIntervalSeconds(Number(e.target.value))}
                className="w-full rounded-xl border border-emerald-200 bg-[#f7fbf8] px-3.5 py-2.5 text-sm text-[#163820] disabled:opacity-40 focus:border-[#1f7436] focus:outline-none"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-bold text-[#163820] mb-1.5">
                Claim Validation Mode
              </label>
              <div className="grid grid-cols-2 gap-3">
                {(["auto", "manual"] as const).map((mode) => (
                  <button
                    key={mode}
                    type="button"
                    onClick={() => setClaimValidationMode(mode)}
                    className={`rounded-xl border px-3.5 py-2.5 text-left text-xs transition-all cursor-pointer ${
                      claimValidationMode === mode
                        ? "border-[#1f7436] bg-emerald-50 text-[#163820]"
                        : "border-emerald-200 bg-white text-emerald-800/70 hover:bg-emerald-50/50"
                    }`}
                  >
                    <p className="font-bold capitalize">{mode} Verification</p>
                    <p className="text-[11px] opacity-80 mt-0.5">
                      {mode === "auto"
                        ? "Instant winner declaration on valid claim"
                        : "Host approves or rejects valid claims"}
                    </p>
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="pt-2 border-t border-emerald-100">
            <label className="block text-xs font-bold text-[#163820] mb-2">
              Enabled Prizes
            </label>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {prizes.map((p) => (
                <button
                  key={p.prizeCode}
                  type="button"
                  onClick={() => togglePrize(p.prizeCode)}
                  className={`rounded-xl border px-3 py-2 text-xs font-semibold transition-all cursor-pointer ${
                    p.isEnabled
                      ? "border-[#22a047] bg-emerald-50 text-[#166534]"
                      : "border-emerald-100 bg-white text-emerald-800/40"
                  }`}
                >
                  {p.name}
                </button>
              ))}
            </div>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#23a349] to-[#157531] px-6 py-3.5 text-sm font-bold text-white shadow-md hover:brightness-110 disabled:opacity-50 transition-all cursor-pointer"
          >
            {submitting ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Creating Room...
              </>
            ) : (
              <>
                <Sparkles className="h-4 w-4" />
                Create Room & Open Host Console
              </>
            )}
          </button>
        </form>
      </main>
    </div>
  );
}
