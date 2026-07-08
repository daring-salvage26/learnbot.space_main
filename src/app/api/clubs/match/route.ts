import { NextResponse } from "next/server";

import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { clubMatchSchema } from "@/lib/validation";

// POST /api/clubs/match  { tags: string[] }
// Scores every club by tag intersection and returns a ranked list.
export async function POST(req: Request) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid request body." }, { status: 400 });
  }

  const parsed = clubMatchSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid input." },
      { status: 400 },
    );
  }

  const selected = new Set(parsed.data.tags.map((t) => t.toLowerCase()));
  const clubs = await prisma.club.findMany();

  const scored = clubs
    .map((club) => {
      const clubTags = club.tags.map((t) => t.toLowerCase());
      const overlap = clubTags.filter((t) => selected.has(t));
      const matchCount = overlap.length;
      // Jaccard-style score: shared / (union), 0..1, so broadly-tagged clubs
      // don't dominate purely by having more tags.
      const unionSize = new Set([...clubTags, ...selected]).size;
      const score = unionSize === 0 ? 0 : matchCount / unionSize;
      return {
        id: club.id,
        name: club.name,
        description: club.description,
        meetingInfo: club.meetingInfo,
        tags: club.tags,
        matchCount,
        matchedTags: overlap,
        // 0..100 for display
        score: Math.round(score * 100),
      };
    })
    .filter((c) => c.matchCount > 0)
    .sort((a, b) => b.matchCount - a.matchCount || b.score - a.score);

  return NextResponse.json({ matches: scored });
}
