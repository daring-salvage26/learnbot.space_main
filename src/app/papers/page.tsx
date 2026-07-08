import { redirect } from "next/navigation";

import { auth } from "@/auth";
import { Nav } from "@/components/nav";
import { PaperTracker } from "@/components/paper-tracker";

export default async function PapersPage() {
  const session = await auth();
  if (!session?.user?.id) redirect("/login");

  return (
    <div className="min-h-screen">
      <Nav />
      <main className="mx-auto max-w-5xl px-4 py-10">
        <header className="mb-8 animate-fade-up">
          <p className="eyebrow">Past Paper Tracker</p>
          <h1 className="mt-1 text-3xl font-bold sm:text-4xl">Track your practice</h1>
          <p className="mt-2 text-chalk/60">
            Change a status to save it instantly. Use the timer to log focused study.
          </p>
        </header>
        <PaperTracker />
      </main>
    </div>
  );
}
