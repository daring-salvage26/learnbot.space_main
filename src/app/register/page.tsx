"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { signIn } from "next-auth/react";

import { AuthShell } from "../login/page";
import { GoogleButton } from "@/components/google-button";

export default function RegisterPage() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit() {
    setError("");
    setLoading(true);
    try {
      const res = await fetch("/api/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, email, password }),
      });

      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        setError(data.error ?? "Could not create account.");
        return;
      }

      // Registration succeeded — sign in and go to the dashboard.
      await signIn("credentials", { email, password, redirect: false });
      router.push("/");
      router.refresh();
    } finally {
      setLoading(false);
    }
  }

  return (
    <AuthShell title="Create your account" subtitle="Sign up with Google or an email and password.">
      <GoogleButton />
      {error && (
        <p className="rounded-lg border border-coral/40 bg-coral/10 px-3 py-2 text-sm text-coral">
          {error}
        </p>
      )}
      <label className="block text-sm">
        <span className="mb-1 block text-chalk/70">Name</span>
        <input className="input" value={name} onChange={(e) => setName(e.target.value)} placeholder="Ada Lovelace" />
      </label>
      <label className="block text-sm">
        <span className="mb-1 block text-chalk/70">Email</span>
        <input
          className="input"
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="you@example.com"
        />
      </label>
      <label className="block text-sm">
        <span className="mb-1 block text-chalk/70">Password</span>
        <input
          className="input"
          type="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          placeholder="At least 8 characters"
          onKeyDown={(e) => e.key === "Enter" && handleSubmit()}
        />
      </label>
      <button className="btn-primary w-full" onClick={handleSubmit} disabled={loading}>
        {loading ? "Creating…" : "Create account"}
      </button>
      <p className="text-center text-sm text-chalk/60">
        Already registered?{" "}
        <Link href="/login" className="font-semibold text-grape-soft hover:underline">
          Sign in
        </Link>
      </p>
    </AuthShell>
  );
}
