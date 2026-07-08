import { NextResponse } from "next/server";

import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { saveFile, MAX_UPLOAD_BYTES, ALLOWED_MIME } from "@/lib/storage";
import { rateLimit, clientIp } from "@/lib/rate-limit";

export const runtime = "nodejs";
export const maxDuration = 60;

// POST /api/resources/upload  (multipart/form-data)
// fields: title, description, subjectId, type, and EITHER file OR url.
export async function POST(req: Request) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  // Cap how often one client can upload.
  const rl = rateLimit(`upload:${clientIp(req)}`, 20, 60 * 60 * 1000);
  if (!rl.ok) {
    return NextResponse.json(
      { error: `Too many uploads. Try again in ${rl.retryAfter}s.` },
      { status: 429 },
    );
  }

  let form: FormData;
  try {
    form = await req.formData();
  } catch {
    return NextResponse.json({ error: "Expected multipart form data." }, { status: 400 });
  }

  const title = String(form.get("title") ?? "").trim();
  const description = String(form.get("description") ?? "").trim();
  const subjectId = String(form.get("subjectId") ?? "").trim();
  const url = String(form.get("url") ?? "").trim();
  const file = form.get("file");

  if (!title) return NextResponse.json({ error: "Title is required." }, { status: 400 });
  if (!subjectId) return NextResponse.json({ error: "Subject is required." }, { status: 400 });

  const subject = await prisma.subject.findUnique({ where: { id: subjectId } });
  if (!subject) return NextResponse.json({ error: "Unknown subject." }, { status: 400 });

  const hasFile = file instanceof File && file.size > 0;
  if (!hasFile && !url) {
    return NextResponse.json({ error: "Provide a file or a URL." }, { status: 400 });
  }

  // URL-only resource.
  if (!hasFile) {
    const resource = await prisma.resource.create({
      data: {
        title,
        description,
        url,
        type: "LINK",
        subjectId,
        uploaderId: session.user.id,
      },
    });
    return NextResponse.json({ resource }, { status: 201 });
  }

  // File-backed resource.
  const uploaded = file as File;
  if (uploaded.size > MAX_UPLOAD_BYTES) {
    return NextResponse.json(
      { error: `File too large. Max ${Math.round(MAX_UPLOAD_BYTES / 1024 / 1024)} MB.` },
      { status: 413 },
    );
  }
  if (!ALLOWED_MIME.has(uploaded.type)) {
    return NextResponse.json({ error: `Unsupported file type: ${uploaded.type || "unknown"}.` }, { status: 415 });
  }

  const bytes = new Uint8Array(await uploaded.arrayBuffer());
  const storedName = await saveFile(bytes, uploaded.type);

  // Persist metadata + create the resource in one transaction.
  const resource = await prisma.$transaction(async (tx) => {
    const asset = await tx.fileAsset.create({
      data: {
        fileName: uploaded.name.slice(0, 200),
        storedName,
        mimeType: uploaded.type,
        size: uploaded.size,
        uploaderId: session.user.id,
      },
    });
    return tx.resource.create({
      data: {
        title,
        description,
        type: uploaded.type === "application/pdf" ? "PDF" : "NOTES",
        subjectId,
        uploaderId: session.user.id,
        fileId: asset.id,
      },
    });
  });

  return NextResponse.json({ resource }, { status: 201 });
}
