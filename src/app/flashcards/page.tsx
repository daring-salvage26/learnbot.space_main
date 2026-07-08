import { redirect } from "next/navigation";

import { auth } from "@/auth";
import { Nav } from "@/components/nav";
import { FlashcardArena } from "@/components/flashcard-arena";

export default async function FlashcardsPage() {
  const session = await auth();
  if (!session?.user?.id) redirect("/login");

  return (
    <div className="min-h-screen">
      <Nav />
      <main className="mx-auto max-w-5xl px-4 py-10">
        <header className="mb-8 animate-fade-up">
          <p className="eyebrow">Flashcard Arena</p>
          <h1 className="mt-1 text-3xl font-bold sm:text-4xl">Turn notes into a deck</h1>
          <p className="mt-2 text-chalk/60">
            Runs entirely on your local Ollama model — nothing is sent to the cloud.
          </p>
        </header>
        <FlashcardArena />
      </main>
    </div>
  );
}
