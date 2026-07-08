import { redirect } from "next/navigation";

import { auth } from "@/auth";
import { Nav } from "@/components/nav";
import { ClubQuiz } from "@/components/club-quiz";

export default async function ClubsPage() {
  const session = await auth();
  if (!session?.user?.id) redirect("/login");

  return (
    <div className="min-h-screen">
      <Nav />
      <main className="mx-auto max-w-3xl px-4 py-10">
        <header className="mb-8 animate-fade-up">
          <p className="eyebrow">Club Matcher</p>
          <h1 className="mt-1 text-3xl font-bold sm:text-4xl">Find your people</h1>
          <p className="mt-2 text-chalk/60">Pick your interests and we&apos;ll rank the best-fit clubs.</p>
        </header>
        <ClubQuiz />
      </main>
    </div>
  );
}
