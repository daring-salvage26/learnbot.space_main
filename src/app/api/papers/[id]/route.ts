import { NextResponse } from "next/server";

import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { paperStatusSchema } from "@/lib/validation";

type Ctx = { params: { id: string } };

// PATCH /api/papers/:id
// - { status }      → dropdown status change, persisted immediately
// - { addSeconds }  → the study timer appends focused time to time_spent
export async function PATCH(req: Request, { params }: Ctx) {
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

  const parsed = paperStatusSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid update." }, { status: 400 });
  }

  // Ownership check — a user can only mutate their own papers.
  const existing = await prisma.pastPaper.findUnique({ where: { id: params.id } });
  if (!existing || existing.userId !== session.user.id) {
    return NextResponse.json({ error: "Paper not found." }, { status: 404 });
  }

  const { status, addSeconds } = parsed.data;
  const paper = await prisma.pastPaper.update({
    where: { id: params.id },
    data: {
      ...(status ? { status } : {}),
      ...(addSeconds ? { timeSpent: { increment: addSeconds } } : {}),
    },
  });

  return NextResponse.json({ paper });
}

// DELETE /api/papers/:id
export async function DELETE(_req: Request, { params }: Ctx) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const existing = await prisma.pastPaper.findUnique({ where: { id: params.id } });
  if (!existing || existing.userId !== session.user.id) {
    return NextResponse.json({ error: "Paper not found." }, { status: 404 });
  }

  await prisma.pastPaper.delete({ where: { id: params.id } });
  return NextResponse.json({ ok: true });
}
