import { NextResponse } from "next/server";

import { auth } from "@/auth";
import { generateCardsSchema } from "@/lib/validation";
import { generateFlashcards } from "@/lib/ollama";
import { rateLimit, clientIp } from "@/lib/rate-limit";

// POST /api/generate-cards  { text }
// Forwards study text to the local Ollama model and returns
// an array of { question, answer } flashcards.
export const maxDuration = 120; // allow slow CPU-only inference

export async function POST(req: Request) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  // The local model is a shared, expensive resource — cap requests per user/IP.
  const rl = rateLimit(`gen:${session.user.id}:${clientIp(req)}`, 15, 10 * 60 * 1000);
  if (!rl.ok) {
    return NextResponse.json(
      { error: `Slow down — try again in ${rl.retryAfter}s.` },
      { status: 429 },
    );
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid request body." }, { status: 400 });
  }

  const parsed = generateCardsSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid input." },
      { status: 400 },
    );
  }

  try {
    const cards = await generateFlashcards(parsed.data.text);
    return NextResponse.json({ cards });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Generation failed.";
    // A connection refused here almost always means Ollama isn't running.
    const hint = /fetch failed|ECONNREFUSED|refused/i.test(message)
      ? "Could not reach Ollama. Is it running on " +
        (process.env.OLLAMA_URL ?? "http://localhost:11434") +
        "?"
      : message;
    return NextResponse.json({ error: hint }, { status: 502 });
  }
}
