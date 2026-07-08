"use client";

import { useState } from "react";

export function VoteButtons({
  resourceId,
  initialScore,
  initialVote,
}: {
  resourceId: string;
  initialScore: number;
  initialVote: number;
}) {
  const [score, setScore] = useState(initialScore);
  const [myVote, setMyVote] = useState(initialVote);
  const [pending, setPending] = useState(false);

  async function cast(next: 1 | -1) {
    if (pending) return;
    // Toggle off if clicking the same direction again.
    const value = myVote === next ? 0 : next;

    // Optimistic update.
    const prevScore = score;
    const prevVote = myVote;
    setScore(score - myVote + value);
    setMyVote(value);
    setPending(true);

    try {
      const res = await fetch("/api/resources/vote", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ resourceId, value }),
      });
      if (!res.ok) throw new Error();
      const data = await res.json();
      setScore(data.score);
    } catch {
      // Roll back on failure.
      setScore(prevScore);
      setMyVote(prevVote);
    } finally {
      setPending(false);
    }
  }

  return (
    <div className="flex flex-col items-center gap-1">
      <button
        aria-label="Upvote"
        onClick={() => cast(1)}
        className={`grid h-8 w-8 place-items-center rounded-lg border transition-colors ${
          myVote === 1
            ? "border-mint/50 bg-mint/15 text-mint"
            : "border-white/10 text-chalk/60 hover:text-mint"
        }`}
      >
        ▲
      </button>
      <span className={`text-sm font-semibold ${score > 0 ? "text-mint" : score < 0 ? "text-coral" : "text-chalk/70"}`}>
        {score}
      </span>
      <button
        aria-label="Downvote"
        onClick={() => cast(-1)}
        className={`grid h-8 w-8 place-items-center rounded-lg border transition-colors ${
          myVote === -1
            ? "border-coral/50 bg-coral/15 text-coral"
            : "border-white/10 text-chalk/60 hover:text-coral"
        }`}
      >
        ▼
      </button>
    </div>
  );
}
