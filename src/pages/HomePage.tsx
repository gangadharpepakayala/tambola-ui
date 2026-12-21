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
        <section className="relative overflow-hidden rounded-3xl border border-emerald-200 bg-white p-6 sm:p-10 shadow-xl">
          <div className="max-w-2xl space-y-5">
            <div className="inline-flex items-center gap-2 rounded-full border border-emerald-300 bg-emerald-50 px-3 py-1 text-xs font-bold text-[#166534]">
              <Sparkles className="h-3.5 w-3.5" />
              Real-Time Multiplayer Housie
            </div>

            <h1 className="text-3xl sm:text-5xl font-black tracking-tight text-[#163820] leading-tight">
              Host & Play Live{" "}
              <span className="text-[#1f7436]">Tambola</span>{" "}
              Anywhere
            </h1>

            <p className="text-sm sm:text-base text-emerald-900/75 leading-relaxed">
              Create private game rooms in seconds, share a 6-character code, and play with
              instant server-validated tickets, live 1–90 number calling, and automated prize
              verification.
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-2">
              <Link
                to="/create"
                className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-[#23a349] to-[#157531] px-6 py-3.5 text-sm font-bold text-white shadow-md hover:brightness-110 transition-all"
              >
                <Plus className="h-4 w-4" />
                Create Game
              </Link>
              <Link
                to="/join"
                className="inline-flex items-center gap-2 rounded-xl border border-[#c79e6b] bg-[#f7ebd7] px-6 py-3.5 text-sm font-bold text-[#4a2e12] hover:bg-[#efdcb9] transition-all"
              >
                <Users className="h-4 w-4" />
                Join Game
              </Link>
            </div>

            {recent && (
              <div className="mt-4 inline-flex flex-wrap items-center gap-3 rounded-2xl border border-emerald-300 bg-emerald-50 px-4 py-2.5 text-xs">
                <span className="text-[#166534]">
                  Recent room: <strong>{recent.roomName}</strong> ({recent.roomCode}) as{" "}
                  <strong>{recent.displayName}</strong>
                </span>
                <Link
                  to={
                    recent.role === "admin"
                      ? `/admin/${recent.roomCode}`
                      : `/play/${recent.roomCode}`
                  }
                  className="inline-flex items-center gap-1 font-bold text-[#157531] hover:underline"
                >
                  Rejoin <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            )}
          </div>
        </section>

        {/* How to Play & Rules */}
        <section className="grid gap-6 md:grid-cols-2">
          <div className="rounded-2xl border border-emerald-200 bg-white p-6 space-y-4 shadow-sm">
            <div className="flex items-center gap-2.5">
              <BookOpen className="h-5 w-5 text-[#1f7436]" />
              <h2 className="text-lg font-extrabold text-[#163820]">How to Play</h2>
            </div>
            <ol className="space-y-3 text-sm text-emerald-900/80 list-decimal list-inside">
              <li>
                <strong className="text-[#163820]">Create or Join:</strong> Host creates a room and
                shares the 6-character code. Players join before the game starts.
              </li>
              <li>
                <strong className="text-[#163820]">Receive Tickets:</strong> Every player gets 1 to 6
                authentic 3×9 Tambola tickets with 15 unique numbers (5 per row).
              </li>
              <li>
                <strong className="text-[#163820]">Mark Numbers:</strong> As the host calls numbers
                from 1 to 90, tap matching numbers on your ticket to mark them manually.
              </li>
              <li>
                <strong className="text-[#163820]">Claim Prizes:</strong> Tap Claim as soon as you
                complete Early Five, Lines, Four Corners, or Full House!
              </li>
            </ol>
          </div>

          <div className="rounded-2xl border border-emerald-200 bg-white p-6 space-y-4 shadow-sm">
            <div className="flex items-center gap-2.5">
              <Crown className="h-5 w-5 text-amber-500" />
              <h2 className="text-lg font-extrabold text-[#163820]">Winning Combinations</h2>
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
                  className="rounded-xl border border-emerald-100 bg-[#f6fbf7] p-3"
                >
                  <p className="font-bold text-[#166534]">{title}</p>
                  <p className="text-emerald-900/70 mt-0.5">{desc}</p>
                </div>
              ))}
            </div>
            <div className="flex items-center gap-2 text-xs text-emerald-900/70 pt-1">
              <ShieldCheck className="h-4 w-4 text-[#22a047] shrink-0" />
              Every claim is verified server-side against the official called number history.
            </div>
          </div>
        </section>
      </main>
    </div>
  );
}
