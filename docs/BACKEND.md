# Learnbot backend — what it does and how to run it

This explains the moving parts of the rebuilt backend so you know what each
piece is doing and can set it up confidently.

## The stack, in one picture

```
Internet ──HTTPS──▶ Cloudflare ──tunnel──▶ cloudflared (on your server)
                                                │  http://localhost:3000
                                                ▼
                                        ┌───────────────┐
                                        │  Next.js app  │  (UI + API routes)
                                        └──────┬────────┘
                                     ┌─────────┼───────────┐
                                     ▼         ▼           ▼
                                 Postgres   Ollama    Hard drive
                                 (data)    (local AI) (uploaded files)
```

Everything runs on your machine. The only outside party is Cloudflare, which
just forwards encrypted traffic to the tunnel — it never sees your database or
files at rest.

## The three backend services

**Next.js** is both the website and the API. Pages under `src/app/*` render the
UI; folders under `src/app/api/*` are the backend endpoints. Server components
(dashboard, resource list) talk to Postgres directly; the browser calls the API
routes for actions (voting, uploads, AI generation).

**PostgreSQL** stores all structured data: users, resources, votes, past-paper
progress, clubs, and file *metadata*. Managed through Prisma ORM — the schema
lives in `prisma/schema.prisma` and migrations in `prisma/migrations/`.

**Ollama** runs the language model locally for flashcard generation. The app
POSTs study text to it and gets back JSON cards. No AI data leaves the server.

## Data model (Prisma)

- `User` — account + bcrypt password (nullable for Google-only users) + study
  streak fields. `Account`/`Session`/`VerificationToken` are the Auth.js
  adapter tables.
- `Subject` → `Resource` → `Vote` — the resource portal. A `Resource` is either
  an external `url` **or** an uploaded `FileAsset`.
- `FileAsset` — metadata for a file on disk (`storedName`, `mimeType`, `size`).
  The bytes are **not** in Postgres; they live under `STORAGE_DIR`.
- `PastPaper` — per-user tracker rows with status + `timeSpent`.
- `Club` — clubs with a `tags` array for the matcher quiz.

## How file storage works (your hard drive)

1. A logged-in user uploads via `POST /api/resources/upload` (multipart).
2. The route validates type + size (25 MB cap, allow-list of MIME types).
3. Bytes are written to `STORAGE_DIR` under a **random** filename — user input
   never controls the path, and `resolveStoredPath` blocks directory traversal.
4. A `FileAsset` row records the metadata and links to the new `Resource`.
5. Downloads go through `GET /api/files/:id`, which checks the session, then
   streams the file from disk. If the drive is unmounted, it returns `410`
   instead of crashing.

Point `STORAGE_DIR` at your mounted drive (bare-metal) or set `HOST_STORAGE_DIR`
to the drive path (Docker maps it to `/data/uploads` inside the container).

## Auth

Auth.js (NextAuth v5) with two providers: Credentials (email/password, bcrypt)
and Google (OAuth). Sessions are JWTs — required by the Credentials provider —
so `Account`/`Session` tables exist for adapter compatibility but sessions
aren't read from the DB. The study streak is updated in the `jwt` callback on
every fresh login, so it works for both providers. `middleware.ts` protects
every route except the auth pages and `/api/auth/*`.

## Hardening for public use

- **Rate limiting** (`src/lib/rate-limit.ts`) on registration (5/hr/IP),
  AI generation (15/10min), and uploads (20/hr). In-memory; swap for Redis if
  you run multiple instances.
- **Env validation** (`src/lib/env.ts`) throws in production if `DATABASE_URL`
  or `AUTH_SECRET` is missing.
- **Security headers** set in `next.config.mjs`.
- **Health check** at `/api/health` (used by the Docker healthcheck).

## Running it

### Option A — Docker (recommended for the server)

```bash
cp .env.example .env         # set AUTH_SECRET, HOST_STORAGE_DIR, etc.
docker compose up -d --build
```

On first boot, set `SEED_ON_START=true` in `.env` to load demo data, then set it
back to `false`. Migrations run automatically on every start via
`docker-entrypoint.sh`. The app binds to `127.0.0.1:3000` only.

### Option B — bare metal (good for development)

```bash
npm install
cp .env.example .env         # set AUTH_SECRET, STORAGE_DIR
docker compose up -d db      # just Postgres
npx prisma migrate deploy && npx prisma db seed
ollama pull llama3
npm run dev -- -H 0.0.0.0
```

## Environment variables

| Variable            | Purpose                                                   |
| ------------------- | --------------------------------------------------------- |
| `DATABASE_URL`      | Postgres connection string                                |
| `AUTH_SECRET`       | Auth.js signing secret (`openssl rand -base64 32`)        |
| `AUTH_URL`          | Public app URL (e.g. `https://learnbot.space`)            |
| `AUTH_TRUST_HOST`   | `true` when behind the tunnel / a non-localhost host      |
| `AUTH_GOOGLE_ID`    | Google OAuth client ID (blank hides the Google button)    |
| `AUTH_GOOGLE_SECRET`| Google OAuth client secret                                |
| `OLLAMA_URL`        | Ollama endpoint (`http://ollama:11434` in Docker)         |
| `OLLAMA_MODEL`      | Model name (`llama3`, `mistral`, …)                       |
| `STORAGE_DIR`       | Where files are written (container: `/data/uploads`)      |
| `HOST_STORAGE_DIR`  | (Docker) drive path mapped into the container             |
| `SEED_ON_START`     | (Docker) `true` once to seed demo data                    |

See `docs/DEPLOY.md` for the domain, Cloudflare Tunnel, and go-live steps.
