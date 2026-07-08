import { redirect } from "next/navigation";

import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { Nav } from "@/components/nav";
import { ResourcePortal } from "@/components/resource-portal";

export default async function ResourcesPage() {
  const session = await auth();
  if (!session?.user?.id) redirect("/login");

  const subjects = await prisma.subject.findMany({
    select: { id: true, name: true, slug: true, color: true },
    orderBy: { name: "asc" },
  });

  return (
    <div className="min-h-screen">
      <Nav />
      <main className="mx-auto max-w-4xl px-4 py-10">
        <header className="mb-8 animate-fade-up">
          <p className="eyebrow">Resource Portal</p>
          <h1 className="mt-1 text-3xl font-bold sm:text-4xl">Shared study resources</h1>
          <p className="mt-2 text-chalk/60">Search everything and upvote what actually helped you.</p>
        </header>
        <ResourcePortal subjects={subjects} />
      </main>
    </div>
  );
}
