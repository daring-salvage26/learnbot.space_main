"use client";

import { useState, useEffect } from "react";

export function Flashcard({
  question,
  answer,
  index,
  total,
}: {
  question: string;
  answer: string;
  index: number;
  total: number;
}) {
  const [flipped, setFlipped] = useState(false);

  // Reset to the question side whenever we move to a new card.
  useEffect(() => setFlipped(false), [question, answer]);

  return (
    <div className="perspective w-full">
      <button
        onClick={() => setFlipped((f) => !f)}
        className="preserve-3d relative block h-72 w-full rounded-2xl transition-transform duration-500 focus:outline-none focus-visible:ring-2 focus-visible:ring-grape/70"
        style={{ transform: flipped ? "rotateY(180deg)" : "rotateY(0deg)" }}
        aria-label={flipped ? "Show question" : "Show answer"}
      >
        {/* Front — question */}
        <Face className="border-white/10 bg-slate-850">
          <span className="eyebrow">Question · {index + 1}/{total}</span>
          <p className="mt-4 font-display text-xl font-semibold leading-snug">{question}</p>
          <span className="absolute bottom-5 text-xs text-chalk/40">Tap to flip</span>
        </Face>

        {/* Back — answer */}
        <Face className="rotate-y-180 border-grape/40 bg-grape/10">
          <span className="eyebrow text-grape-soft">Answer</span>
          <p className="mt-4 text-lg leading-relaxed text-chalk">{answer}</p>
          <span className="absolute bottom-5 text-xs text-chalk/40">Tap to flip back</span>
        </Face>
      </button>
    </div>
  );
}

function Face({ className, children }: { className: string; children: React.ReactNode }) {
  return (
    <div
      className={`backface-hidden absolute inset-0 flex flex-col items-center justify-center rounded-2xl border px-8 text-center shadow-card ${className}`}
    >
      {children}
    </div>
  );
}
