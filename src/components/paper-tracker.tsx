"use client";

import { useCallback, useEffect, useMemo, useState } from "react";

import { StudyTimer } from "./study-timer";

type Status = "NOT_STARTED" | "IN_PROGRESS" | "COMPLETED";

type Paper = {
  id: string;
  subject: string;
  year: number;
  title: string;
  status: Status;
  timeSpent: number;
};

const STATUS_META: Record<Status, { label: string; className: string }> = {
  NOT_STARTED: { label: "Not started", className: "text-chalk/60 border-white/10" },
  IN_PROGRESS: { label: "In progress", className: "text-signal border-signal/40 bg-signal/10" },
  COMPLETED: { label: "Completed", className: "text-mint border-mint/40 bg-mint/10" },
};

function fmtTime(seconds: number): string {
  if (seconds === 0) return "—";
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  if (h > 0) return `${h}h ${m}m`;
  return `${m}m`;
}

export function PaperTracker() {
  const [papers, setPapers] = useState<Paper[]>([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    const res = await fetch("/api/papers");
    const data = await res.json();
    setPapers(data.papers ?? []);
    setLoading(false);
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  async function changeStatus(id: string, status: Status) {
    // Optimistic — reflect immediately, reconcile on response.
    setPapers((prev) => prev.map((p) => (p.id === id ? { ...p, status } : p)));
    await fetch(`/api/papers/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status }),
    });
  }

  const timerOptions = useMemo(
    () => papers.map((p) => ({ id: p.id, label: `${p.subject} ${p.year} — ${p.title}` })),
    [papers],
  );

  const completed = papers.filter((p) => p.status === "COMPLETED").length;

  return (
    <div className="grid gap-8 lg:grid-cols-[1fr_20rem]">
      <div>
        <div className="mb-4 flex items-center justify-between">
          <p className="text-sm text-chalk/60">
            {completed} of {papers.length} completed
          </p>
        </div>

        {loading ? (
          <p className="text-sm text-chalk/50">Loading papers…</p>
        ) : papers.length === 0 ? (
          <div className="card p-8 text-center text-sm text-chalk/60">
            No papers yet. Seed the database or add some via the API.
          </div>
        ) : (
          <ul className="space-y-3">
            {papers.map((p) => (
              <li key={p.id} className="card flex flex-wrap items-center gap-4 p-4">
                <div className="min-w-0 flex-1">
                  <p className="font-semibold">
                    {p.title}
                  </p>
                  <p className="text-sm text-chalk/60">
                    {p.subject} · {p.year} · <span className="text-chalk/40">{fmtTime(p.timeSpent)} logged</span>
                  </p>
                </div>
                <span
                  className={`hidden rounded-full border px-2.5 py-0.5 text-xs font-semibold sm:inline ${STATUS_META[p.status].className}`}
                >
                  {STATUS_META[p.status].label}
                </span>
                <select
                  className="input w-40"
                  value={p.status}
                  onChange={(e) => changeStatus(p.id, e.target.value as Status)}
                >
                  <option value="NOT_STARTED">Not started</option>
                  <option value="IN_PROGRESS">In progress</option>
                  <option value="COMPLETED">Completed</option>
                </select>
              </li>
            ))}
          </ul>
        )}
      </div>

      <div className="lg:sticky lg:top-20 lg:self-start">
        <StudyTimer papers={timerOptions} onLogged={load} />
      </div>
    </div>
  );
}
