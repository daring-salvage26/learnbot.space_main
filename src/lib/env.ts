// Fail fast (in production) if critical configuration is missing, and warn in
// development. Imported by the app so it runs once at startup.
const REQUIRED = ["DATABASE_URL", "AUTH_SECRET"] as const;

export function checkEnv() {
  const missing = REQUIRED.filter((k) => !process.env[k] || process.env[k] === "");
  if (missing.length === 0) return;

  const msg = `Missing required environment variables: ${missing.join(", ")}`;
  if (process.env.NODE_ENV === "production") {
    throw new Error(msg);
  }
  console.warn(`[env] ${msg}`);
}
