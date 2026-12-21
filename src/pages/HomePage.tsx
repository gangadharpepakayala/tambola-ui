import { ArrowRight, BookOpen, Crown, Plus, ShieldCheck, Sparkles, Users } from "lucide-react";
import { Link } from "react-router-dom";
import { Header } from "../components/Header";
import { getRecentSession } from "../lib/storage";

export function HomePage() {
  const recent = getRecentSession();

  return (
    <div className="min-h-screen flex flex-col">
      <Header />

      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 sm:py-12 space-y-12">
        {/* Hero */}
        <section className="relative overflow-hidden rounded-3xl border border-amber-700/45 bg-gradient-to-br from-[#0e3a2c]/95 via-[#09241b]/95 to-[#1c1109]/95 p-6 sm:p-10 shadow-2xl">
          <div className="max-w-2xl space-y-5">
            <div className="inline-flex items-center gap-2 rounded-full border border-amber-400/35 bg-amber-400/10 px-3 py-1 text-xs font-semibold text-amber-200">
              <Sparkles className="h-3.5 w-3.5" />
              Real-Time Multiplayer Housie
            </div>

            <h1 className="text-3xl sm:text-5xl font-black tracking-tight text-white leading-tight">
              Host & Play Live{" "}
              <span className="bg-gradient-to-r from-emerald-300 via-teal-200 to-amber-300 bg-clip-text text-transparent">
                Tambola
              </span>{" "}
              Anywhere
            </h1>

            <p className="text-sm sm:text-base text-slate-300 leading-relaxed">
              Create private game rooms in seconds, share a 6-character code, and play with
              instant server-validated tickets, live 1–90 number calling, and automated prize
              verification.
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-2">
              <Link
                to="/create"
                className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-emerald-500 via-teal-600 to-amber-500 px-6 py-3.5 text-sm font-bold text-white shadow-lg shadow-emerald-600/30 hover:brightness-110 transition-all"
              >
                <Plus className="h-4 w-4" />
                Create Game
              </Link>
              <Link
                to="/join"
                className="inline-flex items-center gap-2 rounded-xl border border-amber-600/40 bg-[#24160c]/80 px-6 py-3.5 text-sm font-bold text-amber-100 hover:bg-[#311e10] transition-all"
              >
                <Users className="h-4 w-4" />
                Join Game
              </Link>
            </div>

            {recent && (
              <div className="mt-4 inline-flex flex-wrap items-center gap-3 rounded-2xl border border-emerald-400/25 bg-emerald-950/30 px-4 py-2.5 text-xs">
                <span className="text-emerald-200">
                  Recent room: <strong>{recent.roomName}</strong> ({recent.roomCode}) as{" "}
                  <strong>{recent.displayName}</strong>
                </span>
                <Link
                  to={
                    recent.role === "admin"
                      ? `/admin/${recent.roomCode}`
                      : `/play/${recent.roomCode}`
                  }
                  className="inline-flex items-center gap-1 font-bold text-emerald-300 hover:underline"
                >
                  Rejoin <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            )}
          </div>
        </section>

        {/* How to Play & Rules */}
        <section className="grid gap-6 md:grid-cols-2">
          <div className="rounded-2xl border border-amber-700/40 bg-[#0d281f]/80 p-6 space-y-4">
            <div className="flex items-center gap-2.5">
              <BookOpen className="h-5 w-5 text-emerald-400" />
              <h2 className="text-lg font-bold text-white">How to Play</h2>
            </div>
            <ol className="space-y-3 text-sm text-slate-300 list-decimal list-inside">
              <li>
                <strong className="text-white">Create or Join:</strong> Host creates a room and
                shares the 6-character code. Players join before the game starts.
              </li>
              <li>
                <strong className="text-white">Receive Tickets:</strong> Every player gets 1 to 6
                authentic 3×9 Tambola tickets with 15 unique numbers (5 per row).
              </li>
              <li>
                <strong className="text-white">Mark Numbers:</strong> As the host calls numbers
                from 1 to 90, tap matching numbers on your ticket to mark them manually.
              </li>
              <li>
                <strong className="text-white">Claim Prizes:</strong> Tap Claim as soon as you
                complete Early Five, Lines, Four Corners, or Full House!
              </li>
            </ol>
          </div>

          <div className="rounded-2xl border border-amber-700/40 bg-[#0d281f]/80 p-6 space-y-4">
            <div className="flex items-center gap-2.5">
              <Crown className="h-5 w-5 text-amber-400" />
              <h2 className="text-lg font-bold text-white">Winning Combinations</h2>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
              {[
                ["Early Five", "First ticket with any 5 called numbers"],
                ["Top / Middle / Bottom Line", "All 5 numbers in that specific row"],
                ["Four Corners", "First & last numbers of top and bottom rows"],
                ["Full House (1st, 2nd, 3rd)", "All 15 numbers on a ticket"],
              ].map(([title, desc]) => (
                <div
                  key={title}
                  className="rounded-xl border border-white/10 bg-white/[0.03] p-3"
                >
                  <p className="font-bold text-amber-200">{title}</p>
                  <p className="text-slate-400 mt-0.5">{desc}</p>
                </div>
              ))}
            </div>
            <div className="flex items-center gap-2 text-xs text-slate-400 pt-1">
              <ShieldCheck className="h-4 w-4 text-emerald-400 shrink-0" />
              Every claim is verified server-side against the official called number history.
            </div>
          </div>
        </section>
      </main>
    </div>
  );
}
