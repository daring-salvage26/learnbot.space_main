"use client";

import { useState } from "react";

import { Flashcard } from "./flashcard";

type Card = { question: string; answer: string };

export function FlashcardArena() {
  const [text, setText] = useState("");
  const [cards, setCards] = useState<Card[]>([]);
  const [current, setCurrent] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function generate() {
    setError("");
    setLoading(true);
    setCards([]);
    try {
      const res = await fetch("/api/generate-cards", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Generation failed.");
        return;
      }
      setCards(data.cards ?? []);
      setCurrent(0);
    } catch {
      setError("Something went wrong reaching the server.");
    } finally {
      setLoading(false);
    }
  }

  const hasDeck = cards.length > 0;

  return (
    <div className="grid gap-8 lg:grid-cols-2">
      {/* Input side */}
      <div className="card p-6">
        <h2 className="text-lg font-semibold">Study material</h2>
        <p className="mt-1 text-sm text-chalk/60">
          Paste notes, a definition list, or a paragraph. The local model turns it into a deck.
        </p>
        <textarea
          className="input mt-4 h-64 resize-none font-mono text-sm leading-relaxed"
          placeholder="e.g. The mitochondria is the powerhouse of the cell. It generates ATP through cellular respiration…"
          value={text}
          onChange={(e) => setText(e.target.value)}
        />
        <div className="mt-4 flex items-center justify-between gap-3">
          <span className="text-xs text-chalk/40">{text.trim().length} characters</span>
          <button className="btn-primary" onClick={generate} disabled={loading || text.trim().length < 20}>
            {loading ? "Generating locally…" : "Generate deck"}
          </button>
        </div>
        {error && (
          <p className="mt-3 rounded-lg border border-coral/40 bg-coral/10 px-3 py-2 text-sm text-coral">
            {error}
          </p>
        )}
      </div>

      {/* Deck side */}
      <div className="flex flex-col">
        {loading && (
          <div className="card grid h-72 place-items-center p-6 text-center text-sm text-chalk/60">
            <div>
              <div className="mx-auto mb-3 h-8 w-8 animate-spin rounded-full border-2 border-grape/30 border-t-grape" />
              Thinking on your machine — no data leaves this box.
            </div>
          </div>
        )}

        {!loading && !hasDeck && (
          <div className="card grid h-72 place-items-center p-6 text-center text-sm text-chalk/50">
            Your generated cards will appear here.
          </div>
        )}

        {!loading && hasDeck && (
          <>
            <Flashcard
              question={cards[current].question}
              answer={cards[current].answer}
              index={current}
              total={cards.length}
            />
            <div className="mt-4 flex items-center justify-between">
              <button
                className="btn-ghost"
                onClick={() => setCurrent((c) => Math.max(0, c - 1))}
                disabled={current === 0}
              >
                ← Prev
              </button>
              <span className="text-sm text-chalk/60">
                {current + 1} of {cards.length}
              </span>
              <button
                className="btn-ghost"
                onClick={() => setCurrent((c) => Math.min(cards.length - 1, c + 1))}
                disabled={current === cards.length - 1}
              >
                Next →
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
