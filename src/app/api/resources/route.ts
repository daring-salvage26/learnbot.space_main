import { NextResponse } from "next/server";

import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";

// GET /api/resources?q=<search>&subject=<slug>
// Text-filters title + description in the database and returns each resource
// with its aggregate score and the current user's vote.
export async function GET(req: Request) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { searchParams } = new URL(req.url);
  const q = searchParams.get("q")?.trim() ?? "";
  const subjectSlug = searchParams.get("subject")?.trim() ?? "";

  const resources = await prisma.resource.findMany({
    where: {
      ...(q
        ? {
            OR: [
              { title: { contains: q, mode: "insensitive" } },
              { description: { contains: q, mode: "insensitive" } },
            ],
          }
        : {}),
      ...(subjectSlug ? { subject: { slug: subjectSlug } } : {}),
    },
    include: {
      subject: { select: { name: true, slug: true, color: true } },
      votes: { select: { value: true, userId: true } },
      file: { select: { id: true, fileName: true, mimeType: true, size: true } },
    },
    orderBy: { createdAt: "desc" },
  });

  const shaped = resources.map((r) => {
    const score = r.votes.reduce((sum, v) => sum + v.value, 0);
    const myVote = r.votes.find((v) => v.userId === session.user.id)?.value ?? 0;
    return {
      id: r.id,
      title: r.title,
      description: r.description,
      url: r.url,
      type: r.type,
      subject: r.subject,
      file: r.file, // null for link-only resources
      score,
      myVote,
    };
  });

  return NextResponse.json({ resources: shaped });
}
