import Link from "next/link";
import { redirect } from "next/navigation";

import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { Nav } from "@/components/nav";

const MODULES = [
  {
    href: "/resources",
    title: "Resource Portal",
    blurb: "Search shared notes, videos and datasets. Upvote what helps.",
    accent: "from-grape/20",
  },
  {
    href: "/flashcards",
    title: "Flashcard Arena",
    blurb: "Paste any notes and let the local AI turn them into a deck.",
    accent: "from-mint/20",
  },
  {
    href: "/papers",
    title: "Past Paper Tracker",
    blurb: "Track completion, time yourself and log focused study.",
    accent: "from-signal/20",
  },
  {
    href: "/clubs",
    title: "Club Matcher",
    blurb: "Answer a short quiz and find clubs that fit your interests.",
    accent: "from-coral/20",
  },
];

function fmtHours(seconds: number): string {
  const h = seconds / 3600;
  return h >= 1 ? `${h.toFixed(1)}h` : `${Math.round(seconds / 60)}m`;
}

export default async function DashboardPage() {
  const session = await auth();
  if (!session?.user?.id) redirect("/login");
  const userId = session.user.id;

  const [completed, inProgress, totalPapers, timeAgg] = await Promise.all([
    prisma.pastPaper.count({ where: { userId, status: "COMPLETED" } }),
    prisma.pastPaper.count({ where: { userId, status: "IN_PROGRESS" } }),
    prisma.pastPaper.count({ where: { userId } }),
    prisma.pastPaper.aggregate({ where: { userId }, _sum: { timeSpent: true } }),
  ]);

  const totalTime = timeAgg._sum.timeSpent ?? 0;
  const firstName = session.user.name?.split(" ")[0] ?? "there";

  return (
    <div className="min-h-screen">
      <Nav />
      <main className="mx-auto max-w-6xl px-4 py-10">
        <div className="animate-fade-up">
          <p className="eyebrow">Welcome back</p>
          <h1 className="mt-1 text-4xl font-bold sm:text-5xl">
            Hey {firstName}, ready to study?
          </h1>
        </div>

        <section className="mt-8 grid grid-cols-2 gap-4 sm:grid-cols-4">
          <Stat label="Day streak" value={`${session.user.streak} 🔥`} sub={`Best: ${session.user.longestStreak}`} />
          <Stat label="Papers done" value={`${completed}/${totalPapers}`} sub={`${inProgress} in progress`} />
          <Stat label="Focused time" value={fmtHours(totalTime)} sub="logged with the timer" />
          <Stat label="Longest streak" value={`${session.user.longestStreak}`} sub="days in a row" />
        </section>

        <section className="mt-10 grid gap-4 sm:grid-cols-2">
          {MODULES.map((m) => (
            <Link
              key={m.href}
              href={m.href}
              className={`card group relative overflow-hidden p-6 transition-transform hover:-translate-y-0.5`}
            >
              <div
                className={`pointer-events-none absolute inset-0 bg-gradient-to-br ${m.accent} to-transparent opacity-0 transition-opacity group-hover:opacity-100`}
              />
              <div className="relative">
                <h2 className="text-xl font-semibold">{m.title}</h2>
                <p className="mt-2 text-sm text-chalk/70">{m.blurb}</p>
                <span className="mt-4 inline-flex items-center gap-1 text-sm font-medium text-grape-soft">
                  Open <span aria-hidden>→</span>
                </span>
              </div>
            </Link>
          ))}
        </section>
      </main>
    </div>
  );
}

function Stat({ label, value, sub }: { label: string; value: string; sub: string }) {
  return (
    <div className="card p-4">
      <p className="text-xs uppercase tracking-wide text-chalk/50">{label}</p>
      <p className="mt-1 font-display text-2xl font-bold">{value}</p>
      <p className="mt-0.5 text-xs text-chalk/50">{sub}</p>
    </div>
  );
}
