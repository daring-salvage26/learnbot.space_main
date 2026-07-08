"use client";

import { useCallback, useEffect, useMemo, useState } from "react";

import { VoteButtons } from "./vote-buttons";
import { ResourceUpload } from "./resource-upload";

type FileInfo = { id: string; fileName: string; mimeType: string; size: number };

type Resource = {
  id: string;
  title: string;
  description: string;
  url: string | null;
  type: string;
  subject: { name: string; slug: string; color: string };
  file: FileInfo | null;
  score: number;
  myVote: number;
};

type Subject = { id: string; name: string; slug: string; color: string };

function fmtSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
}

export function ResourcePortal({ subjects }: { subjects: Subject[] }) {
  const [q, setQ] = useState("");
  const [subject, setSubject] = useState("");
  const [resources, setResources] = useState<Resource[]>([]);
  const [loading, setLoading] = useState(true);

  // Debounce the search input so typing doesn't hammer the DB.
  const [debouncedQ, setDebouncedQ] = useState("");
  useEffect(() => {
    const t = setTimeout(() => setDebouncedQ(q), 250);
    return () => clearTimeout(t);
  }, [q]);

  const load = useCallback(
    (signal?: AbortSignal) => {
      setLoading(true);
      const params = new URLSearchParams();
      if (debouncedQ) params.set("q", debouncedQ);
      if (subject) params.set("subject", subject);
      return fetch(`/api/resources?${params.toString()}`, { signal })
        .then((r) => r.json())
        .then((data) => setResources(data.resources ?? []))
        .catch(() => {})
        .finally(() => setLoading(false));
    },
    [debouncedQ, subject],
  );

  useEffect(() => {
    const controller = new AbortController();
    load(controller.signal);
    return () => controller.abort();
  }, [load]);

  const sortedBest = useMemo(
    () => [...resources].sort((a, b) => b.score - a.score),
    [resources],
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row">
        <input
          className="input"
          placeholder="Search notes, videos, datasets…"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          autoFocus
        />
        <select className="input sm:w-56" value={subject} onChange={(e) => setSubject(e.target.value)}>
          <option value="">All subjects</option>
          {subjects.map((s) => (
            <option key={s.slug} value={s.slug}>
              {s.name}
            </option>
          ))}
        </select>
      </div>

      <ResourceUpload subjects={subjects} onCreated={() => load()} />

      {loading ? (
        <p className="text-sm text-chalk/50">Loading resources…</p>
      ) : sortedBest.length === 0 ? (
        <div className="card p-8 text-center">
          <p className="font-medium">No resources match your search.</p>
          <p className="mt-1 text-sm text-chalk/60">Try a different term or add the first one.</p>
        </div>
      ) : (
        <ul className="space-y-3">
          {sortedBest.map((r) => {
            const href = r.file ? `/api/files/${r.file.id}` : r.url ?? "#";
            return (
              <li key={r.id} className="card flex gap-4 p-4">
                <VoteButtons resourceId={r.id} initialScore={r.score} initialVote={r.myVote} />
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className="rounded-full px-2 py-0.5 text-xs font-semibold"
                      style={{ backgroundColor: `${r.subject.color}22`, color: r.subject.color }}
                    >
                      {r.subject.name}
                    </span>
                    <span className="font-mono text-xs uppercase tracking-wide text-chalk/40">{r.type}</span>
                    {r.file && (
                      <span className="rounded-full bg-mint/10 px-2 py-0.5 text-xs font-medium text-mint">
                        file · {fmtSize(r.file.size)}
                      </span>
                    )}
                  </div>
                  <a
                    href={href}
                    target="_blank"
                    rel="noreferrer"
                    className="mt-1 block truncate font-semibold text-chalk hover:text-grape-soft"
                  >
                    {r.title}
                  </a>
                  <p className="mt-0.5 text-sm text-chalk/60">{r.description}</p>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
