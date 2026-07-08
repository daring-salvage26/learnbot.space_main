import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { readStoredFile } from "@/lib/storage";

export const runtime = "nodejs";

type Ctx = { params: { id: string } };

// GET /api/files/:id — serve a stored file to logged-in users.
export async function GET(_req: Request, { params }: Ctx) {
  const session = await auth();
  if (!session?.user?.id) {
    return new Response("Unauthorized", { status: 401 });
  }

  const asset = await prisma.fileAsset.findUnique({ where: { id: params.id } });
  if (!asset) return new Response("Not found", { status: 404 });

  let bytes: Buffer;
  try {
    bytes = await readStoredFile(asset.storedName);
  } catch {
    // Metadata exists but the file is missing from disk (e.g. drive unmounted).
    return new Response("File unavailable", { status: 410 });
  }

  return new Response(new Uint8Array(bytes), {
    headers: {
      "Content-Type": asset.mimeType,
      "Content-Length": String(asset.size),
      // inline so browsers can preview PDFs/images; filename for downloads.
      "Content-Disposition": `inline; filename="${encodeURIComponent(asset.fileName)}"`,
      "Cache-Control": "private, max-age=3600",
    },
  });
}
