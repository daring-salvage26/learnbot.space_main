// Thin wrapper around a local Ollama instance.
// Docs: https://github.com/ollama/ollama/blob/main/docs/api.md

const OLLAMA_URL = process.env.OLLAMA_URL ?? "http://localhost:11434";
const OLLAMA_MODEL = process.env.OLLAMA_MODEL ?? "llama3";

export type Flashcard = { question: string; answer: string };

const SYSTEM_PROMPT = `You are a study assistant that writes flashcards.
Read the user's study material and produce concise question/answer flashcards that
test the key facts and concepts.

Rules:
- Output ONLY valid JSON. No prose, no markdown, no code fences.
- The JSON must be an object of the exact shape: {"cards":[{"question":"...","answer":"..."}]}
- Each question is self-contained. Each answer is short and factual.
- Produce between 3 and 12 cards depending on how much material there is.`;

type OllamaGenerateResponse = {
  response?: string;
  error?: string;
};

/**
 * Sends study text to the local model and returns parsed flashcards.
 * Uses Ollama's `format: "json"` mode plus a strict system prompt so the
 * output is reliably parseable. `stream: false` returns one complete object.
 */
export async function generateFlashcards(material: string): Promise<Flashcard[]> {
  const res = await fetch(`${OLLAMA_URL}/api/generate`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      model: OLLAMA_MODEL,
      system: SYSTEM_PROMPT,
      prompt: `Study material:\n"""\n${material}\n"""\n\nReturn the flashcards JSON now.`,
      format: "json",
      stream: false,
      options: { temperature: 0.3 },
    }),
    // A slow CPU-only box can take a while on the first token.
    signal: AbortSignal.timeout(120_000),
  });

  if (!res.ok) {
    const text = await res.text().catch(() => "");
    throw new Error(`Ollama request failed (${res.status}): ${text || res.statusText}`);
  }

  const data = (await res.json()) as OllamaGenerateResponse;
  if (data.error) throw new Error(`Ollama error: ${data.error}`);
  if (!data.response) throw new Error("Ollama returned an empty response.");

  return parseCards(data.response);
}

/**
 * Defensive parsing: even with format:"json", small models occasionally wrap
 * output or return a bare array. Extract and validate the card list.
 */
export function parseCards(raw: string): Flashcard[] {
  const cleaned = raw.trim().replace(/^```(?:json)?/i, "").replace(/```$/i, "").trim();

  let parsed: unknown;
  try {
    parsed = JSON.parse(cleaned);
  } catch {
    // Last resort: grab the first {...} or [...] block.
    const match = cleaned.match(/(\{[\s\S]*\}|\[[\s\S]*\])/);
    if (!match) throw new Error("Model did not return valid JSON.");
    parsed = JSON.parse(match[0]);
  }

  const list: unknown = Array.isArray(parsed)
    ? parsed
    : (parsed as { cards?: unknown }).cards;

  if (!Array.isArray(list)) throw new Error("JSON did not contain a cards array.");

  const cards = list
    .map((c) => {
      const card = c as Record<string, unknown>;
      const question = typeof card.question === "string" ? card.question.trim() : "";
      const answer = typeof card.answer === "string" ? card.answer.trim() : "";
      return { question, answer };
    })
    .filter((c) => c.question && c.answer);

  if (cards.length === 0) throw new Error("No usable flashcards were produced.");
  return cards;
}
