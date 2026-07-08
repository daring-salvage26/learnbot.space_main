"use client";

import { useState } from "react";

// The quiz surfaces a curated set of interest tags. These map onto the
// `tags` arrays stored on each Club row; the backend scores the overlap.
const INTEREST_TAGS = [
  "coding",
  "engineering",
  "hardware",
  "science",
  "physics",
  "stem",
  "problem-solving",
  "competition",
  "writing",
  "reading",
  "humanities",
  "public-speaking",
  "art",
  "design",
  "creative",
  "photography",
  "outdoors",
  "activism",
  "community",
  "leadership",
  "career",
  "politics",
];

type Match = {
  id: string;
  name: string;
  description: string;
  meetingInfo: string;
  tags: string[];
  matchCount: number;
  matchedTags: string[];
  score: number;
};

export function ClubQuiz() {
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [matches, setMatches] = useState<Match[] | null>(null);
  const [loading, setLoading] = useState(false);

  function toggle(tag: string) {
    setSelected((prev) => {
      const next = new Set(prev);
      next.has(tag) ? next.delete(tag) : next.add(tag);
      return next;
    });
  }

  async function findClubs() {
    setLoading(true);
    setMatches(null);
    const res = await fetch("/api/clubs/match", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ tags: Array.from(selected) }),
    });
    const data = await res.json();
    setMatches(data.matches ?? []);
    setLoading(false);
  }

  return (
    <div className="space-y-8">
      <div className="card p-6">
        <h2 className="text-lg font-semibold">What are you into?</h2>
        <p className="mt-1 text-sm text-chalk/60">
          Pick every interest that applies. We&apos;ll rank clubs by how well they overlap.
        </p>
        <div className="mt-5 flex flex-wrap gap-2">
          {INTEREST_TAGS.map((tag) => {
            const on = selected.has(tag);
            return (
              <button
                key={tag}
                onClick={() => toggle(tag)}
                aria-pressed={on}
                className={`rounded-full border px-3 py-1.5 text-sm capitalize transition-colors ${
                  on
                    ? "border-grape/50 bg-grape/20 text-grape-soft"
                    : "border-white/10 text-chalk/70 hover:border-white/25 hover:text-white"
                }`}
              >
                {tag.replace("-", " ")}
              </button>
            );
          })}
        </div>
        <div className="mt-6 flex items-center justify-between">
          <span className="text-sm text-chalk/50">{selected.size} selected</span>
          <button className="btn-primary" onClick={findClubs} disabled={selected.size === 0 || loading}>
            {loading ? "Matching…" : "Find my clubs"}
          </button>
        </div>
      </div>

      {matches && (
        <div className="space-y-3">
          <h3 className="font-display text-xl font-semibold">
            {matches.length > 0 ? "Your best matches" : "No matches yet"}
          </h3>
          {matches.length === 0 && (
            <p className="text-sm text-chalk/60">
              None of the clubs share those interests. Try selecting a few more tags.
            </p>
          )}
          {matches.map((club, i) => (
            <div key={club.id} className="card p-5">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <div className="flex items-center gap-2">
                    {i === 0 && (
                      <span className="rounded-full bg-signal/15 px-2 py-0.5 text-xs font-semibold text-signal">
                        Top pick
                      </span>
                    )}
                    <h4 className="text-lg font-semibold">{club.name}</h4>
                  </div>
                  <p className="mt-1 text-sm text-chalk/70">{club.description}</p>
                  <p className="mt-1 text-xs text-chalk/40">{club.meetingInfo}</p>
                </div>
                <div className="shrink-0 text-right">
                  <div className="font-display text-2xl font-bold text-grape-soft">{club.score}%</div>
                  <div className="text-xs text-chalk/40">
                    {club.matchCount} shared {club.matchCount === 1 ? "tag" : "tags"}
                  </div>
                </div>
              </div>
              <div className="mt-3 flex flex-wrap gap-1.5">
                {club.tags.map((t) => (
                  <span
                    key={t}
                    className={`rounded-full px-2 py-0.5 text-xs capitalize ${
                      club.matchedTags.includes(t)
                        ? "bg-grape/20 text-grape-soft"
                        : "bg-white/5 text-chalk/40"
                    }`}
                  >
                    {t.replace("-", " ")}
                  </span>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
