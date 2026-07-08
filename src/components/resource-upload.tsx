"use client";

import { useState } from "react";

type Subject = { id: string; name: string; slug: string; color: string };

export function ResourceUpload({
  subjects,
  onCreated,
}: {
  subjects: Subject[];
  onCreated: () => void;
}) {
  const [open, setOpen] = useState(false);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [subjectId, setSubjectId] = useState(subjects[0]?.id ?? "");
  const [mode, setMode] = useState<"file" | "url">("file");
  const [url, setUrl] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  function reset() {
    setTitle("");
    setDescription("");
    setUrl("");
    setFile(null);
    setError("");
  }

  async function submit() {
    setError("");
    if (!title.trim()) return setError("Give it a title.");
    if (mode === "file" && !file) return setError("Choose a file to upload.");
    if (mode === "url" && !url.trim()) return setError("Paste a link.");

    const fd = new FormData();
    fd.set("title", title);
    fd.set("description", description);
    fd.set("subjectId", subjectId);
    if (mode === "url") fd.set("url", url);
    if (mode === "file" && file) fd.set("file", file);

    setBusy(true);
    try {
      const res = await fetch("/api/resources/upload", { method: "POST", body: fd });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.error ?? "Upload failed.");
        return;
      }
      reset();
      setOpen(false);
      onCreated();
    } catch {
      setError("Network error during upload.");
    } finally {
      setBusy(false);
    }
  }

  if (!open) {
    return (
      <button className="btn-primary" onClick={() => setOpen(true)}>
        + Add resource
      </button>
    );
  }

  return (
    <div className="card space-y-4 p-5">
      <div className="flex items-center justify-between">
        <h3 className="font-semibold">Add a resource</h3>
        <button className="text-sm text-chalk/50 hover:text-white" onClick={() => setOpen(false)}>
          Cancel
        </button>
      </div>

      <input className="input" placeholder="Title" value={title} onChange={(e) => setTitle(e.target.value)} />
      <input
        className="input"
        placeholder="Short description (optional)"
        value={description}
        onChange={(e) => setDescription(e.target.value)}
      />
      <select className="input" value={subjectId} onChange={(e) => setSubjectId(e.target.value)}>
        {subjects.map((s) => (
          <option key={s.id} value={s.id}>
            {s.name}
          </option>
        ))}
      </select>

      <div className="flex gap-2">
        <button
          type="button"
          onClick={() => setMode("file")}
          className={`flex-1 rounded-lg border px-3 py-2 text-sm ${
            mode === "file" ? "border-grape/50 bg-grape/15 text-grape-soft" : "border-white/10 text-chalk/60"
          }`}
        >
          Upload file
        </button>
        <button
          type="button"
          onClick={() => setMode("url")}
          className={`flex-1 rounded-lg border px-3 py-2 text-sm ${
            mode === "url" ? "border-grape/50 bg-grape/15 text-grape-soft" : "border-white/10 text-chalk/60"
          }`}
        >
          Link a URL
        </button>
      </div>

      {mode === "file" ? (
        <input
          type="file"
          onChange={(e) => setFile(e.target.files?.[0] ?? null)}
          className="block w-full text-sm text-chalk/70 file:mr-3 file:rounded-lg file:border-0 file:bg-grape file:px-3 file:py-2 file:text-sm file:font-semibold file:text-white hover:file:bg-grape-deep"
        />
      ) : (
        <input className="input" placeholder="https://…" value={url} onChange={(e) => setUrl(e.target.value)} />
      )}

      {error && <p className="text-sm text-coral">{error}</p>}

      <button className="btn-primary w-full" onClick={submit} disabled={busy}>
        {busy ? "Uploading…" : "Save resource"}
      </button>
      <p className="text-center text-xs text-chalk/40">
        Files are stored on the server&apos;s disk. Max 25 MB.
      </p>
    </div>
  );
}
