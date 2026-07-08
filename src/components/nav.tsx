"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { signOut, useSession } from "next-auth/react";

const LINKS = [
  { href: "/", label: "Dashboard" },
  { href: "/resources", label: "Resources" },
  { href: "/flashcards", label: "Flashcards" },
  { href: "/papers", label: "Past Papers" },
  { href: "/clubs", label: "Clubs" },
];

export function Nav() {
  const pathname = usePathname();
  const { data: session } = useSession();
  const streak = session?.user?.streak ?? 0;

  return (
    <header className="sticky top-0 z-40 border-b border-white/8 bg-ink/80 backdrop-blur">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3">
        <Link href="/" className="flex items-center gap-2">
          <span className="grid h-8 w-8 place-items-center rounded-lg bg-grape font-display text-lg font-bold text-white shadow-glow">
            L
          </span>
          <span className="font-display text-lg font-semibold">Learnbot</span>
        </Link>

        <nav className="hidden items-center gap-1 md:flex">
          {LINKS.map((l) => {
            const active = l.href === "/" ? pathname === "/" : pathname.startsWith(l.href);
            return (
              <Link
                key={l.href}
                href={l.href}
                className={`rounded-lg px-3 py-1.5 text-sm font-medium transition-colors ${
                  active ? "bg-white/10 text-white" : "text-chalk/70 hover:text-white"
                }`}
              >
                {l.label}
              </Link>
            );
          })}
        </nav>

        <div className="flex items-center gap-3">
          <span
            title="Study streak"
            className="flex items-center gap-1.5 rounded-full border border-signal/30 bg-signal/10 px-3 py-1 text-sm font-semibold text-signal"
          >
            <span aria-hidden>🔥</span>
            {streak}
          </span>
          <button onClick={() => signOut({ callbackUrl: "/login" })} className="btn-ghost !py-1.5 !px-3 text-xs">
            Sign out
          </button>
        </div>
      </div>
    </header>
  );
}
