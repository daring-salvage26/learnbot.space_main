import { NextResponse } from "next/server";

import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { voteSchema } from "@/lib/validation";

// POST /api/resources/vote  { resourceId, value: 1 | -1 | 0 }
// value 0 clears the existing vote (toggle-off). Persists immediately.
export async function POST(req: Request) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const userId = session.user.id;

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid request body." }, { status: 400 });
  }

  const parsed = voteSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid vote." }, { status: 400 });
  }
  const { resourceId, value } = parsed.data;

  const resource = await prisma.resource.findUnique({ where: { id: resourceId } });
  if (!resource) {
    return NextResponse.json({ error: "Resource not found." }, { status: 404 });
  }

  if (value === 0) {
    // Clear any existing vote.
    await prisma.vote.deleteMany({ where: { userId, resourceId } });
  } else {
    await prisma.vote.upsert({
      where: { userId_resourceId: { userId, resourceId } },
      update: { value },
      create: { userId, resourceId, value },
    });
  }

  // Return the recomputed score so the client can reconcile optimistic state.
  const agg = await prisma.vote.aggregate({
    where: { resourceId },
    _sum: { value: true },
  });

  return NextResponse.json({ score: agg._sum.value ?? 0, myVote: value });
}
