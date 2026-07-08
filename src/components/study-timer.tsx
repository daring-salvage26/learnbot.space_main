"use client";

import { useCallback, useEffect, useRef, useState } from "react";

type PaperOption = { id: string; label: string };

const PRESETS = [15, 25, 45, 60]; // minutes

export function StudyTimer({
  papers,
  onLogged,
}: {
  papers: PaperOption[];
  onLogged: () => void;
}) {
  const [durationMin, setDurationMin] = useState(25);
  const [remaining, setRemaining] = useState(25 * 60); // seconds
  const [running, setRunning] = useState(false);
  const [paperId, setPaperId] = useState(papers[0]?.id ?? "");
  const [notifPermission, setNotifPermission] = useState<NotificationPermission>("default");

  // Track focused seconds actually elapsed so we log real study time.
  const elapsedRef = useRef(0);
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    if (typeof Notification !== "undefined") setNotifPermission(Notification.permission);
  }, []);

  // Keep remaining in sync when the user changes the duration while stopped.
  useEffect(() => {
    if (!running) setRemaining(durationMin * 60);
  }, [durationMin, running]);

  const logTime = useCallback(
    async (seconds: number) => {
      if (!paperId || seconds < 1) return;
      try {
        await fetch(`/api/papers/${paperId}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ addSeconds: Math.round(seconds) }),
        });
        onLogged();
      } catch {
        // Non-fatal — the timer still worked, we just couldn't persist.
      }
    },
    [paperId, onLogged],
  );

  const stopInterval = () => {
    if (intervalRef.current) {
      clearInterval(intervalRef.current);
      intervalRef.current = null;
    }
  };

  const notifyDone = useCallback(() => {
    if (typeof Notification === "undefined") return;
    if (Notification.permission === "granted") {
      new Notification("Time's up! 🎉", {
        body: `You focused for ${durationMin} minutes. Log another session or take a break.`,
      });
    }
  }, [durationMin]);

  // The countdown loop.
  useEffect(() => {
    if (!running) return;
    intervalRef.current = setInterval(() => {
      setRemaining((r) => {
        if (r <= 1) {
          stopInterval();
          setRunning(false);
          elapsedRef.current += 1;
          const focused = elapsedRef.current;
          elapsedRef.current = 0;
          logTime(focused);
          notifyDone();
          return 0;
        }
        elapsedRef.current += 1;
        return r - 1;
      });
    }, 1000);
    return stopInterval;
  }, [running, logTime, notifyDone]);

  async function start() {
    // Ask for notification permission the first time we start.
    if (typeof Notification !== "undefined" && Notification.permission === "default") {
      const p = await Notification.requestPermission();
      setNotifPermission(p);
    }
    if (remaining === 0) setRemaining(durationMin * 60);
    setRunning(true);
  }

  function pause() {
    setRunning(false);
    stopInterval();
    const focused = elapsedRef.current;
    elapsedRef.current = 0;
    logTime(focused); // banked so time isn't lost on pause
  }

  function reset() {
    setRunning(false);
    stopInterval();
    elapsedRef.current = 0;
    setRemaining(durationMin * 60);
  }

  const mm = String(Math.floor(remaining / 60)).padStart(2, "0");
  const ss = String(remaining % 60).padStart(2, "0");
  const progress = durationMin > 0 ? 1 - remaining / (durationMin * 60) : 0;

  return (
    <div className="card p-6">
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-semibold">Study timer</h2>
        {notifPermission === "denied" && (
          <span className="text-xs text-chalk/40">Notifications blocked</span>
        )}
      </div>

      {/* Ring + time */}
      <div className="mt-4 grid place-items-center">
        <div className="relative grid h-44 w-44 place-items-center">
          <svg className="absolute inset-0 -rotate-90" viewBox="0 0 100 100">
            <circle cx="50" cy="50" r="45" fill="none" stroke="rgba(255,255,255,0.08)" strokeWidth="6" />
            <circle
              cx="50"
              cy="50"
              r="45"
              fill="none"
              stroke="#7c5cff"
              strokeWidth="6"
              strokeLinecap="round"
              strokeDasharray={2 * Math.PI * 45}
              strokeDashoffset={2 * Math.PI * 45 * (1 - progress)}
              style={{ transition: "stroke-dashoffset 1s linear" }}
            />
          </svg>
          <span className="font-mono text-4xl font-bold tabular-nums">
            {mm}:{ss}
          </span>
        </div>
      </div>

      {/* Presets */}
      <div className="mt-5 flex flex-wrap justify-center gap-2">
        {PRESETS.map((m) => (
          <button
            key={m}
            onClick={() => setDurationMin(m)}
            disabled={running}
            className={`rounded-lg border px-3 py-1.5 text-sm transition-colors ${
              durationMin === m
                ? "border-grape/50 bg-grape/15 text-grape-soft"
                : "border-white/10 text-chalk/60 hover:text-white"
            }`}
          >
            {m}m
          </button>
        ))}
      </div>

      {/* Attribution */}
      {papers.length > 0 && (
        <label className="mt-4 block text-sm">
          <span className="mb-1 block text-chalk/60">Log this session to</span>
          <select className="input" value={paperId} onChange={(e) => setPaperId(e.target.value)}>
            {papers.map((p) => (
              <option key={p.id} value={p.id}>
                {p.label}
              </option>
            ))}
          </select>
        </label>
      )}

      {/* Controls */}
      <div className="mt-5 flex gap-2">
        {!running ? (
          <button className="btn-primary flex-1" onClick={start}>
            {remaining === durationMin * 60 ? "Start" : "Resume"}
          </button>
        ) : (
          <button className="btn-ghost flex-1" onClick={pause}>
            Pause & log
          </button>
        )}
        <button className="btn-ghost" onClick={reset}>
          Reset
        </button>
      </div>
    </div>
  );
}
