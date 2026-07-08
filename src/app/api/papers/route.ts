import { NextResponse } from "next/server";
import { z } from "zod";

import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";

// GET /api/papers — the current user's tracked papers.
export async function GET() {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const papers = await prisma.pastPaper.findMany({
    where: { userId: session.user.id },
    orderBy: [{ subject: "asc" }, { year: "desc" }],
  });

  return NextResponse.json({ papers });
}

const createSchema = z.object({
  subject: z.string().trim().min(1).max(80),
  year: z.number().int().min(1990).max(2100),
  title: z.string().trim().min(1).max(120),
});

// POST /api/papers — add a paper to the tracker.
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

  const parsed = createSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid input." },
      { status: 400 },
    );
  }

  const paper = await prisma.pastPaper.create({
    data: { ...parsed.data, userId: session.user.id },
  });

  return NextResponse.json({ paper }, { status: 201 });
}
