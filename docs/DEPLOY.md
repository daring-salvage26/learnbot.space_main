# Deploying Learnbot at learnbot.space

Goal: your home server reachable at `https://learnbot.space` over HTTPS, with
**no ports opened on your router**, files stored on your hard drive.

## 1. Mount the hard drive

Find the disk and mount it at a stable path:

```bash
lsblk                                  # identify the disk, e.g. /dev/sdb1
sudo mkdir -p /mnt/hdd
sudo mount /dev/sdb1 /mnt/hdd
sudo mkdir -p /mnt/hdd/learnbot
sudo chown -R $USER:$USER /mnt/hdd/learnbot
```

Make it mount on boot by adding a line to `/etc/fstab` (use the disk's UUID from
`sudo blkid`):

```
UUID=xxxx-xxxx  /mnt/hdd  ext4  defaults,nofail  0  2
```

Then set `HOST_STORAGE_DIR=/mnt/hdd/learnbot` in `.env`.

## 2. Put the domain on Cloudflare

1. Cloudflare dashboard → **Add a site** → `learnbot.space` → Free plan.
2. Cloudflare gives you two nameservers — set them at your domain registrar.
3. Wait until the domain shows **Active**.

## 3. Install and create the tunnel

Install `cloudflared` (grab the current apt-repo commands from Cloudflare's
official *cloudflared* install docs — the repo path changes occasionally).
Then:

```bash
cloudflared tunnel login                       # pick learnbot.space in browser
cloudflared tunnel create learnbot             # writes ~/.cloudflared/<UUID>.json
cloudflared tunnel route dns learnbot learnbot.space
```

Create `~/.cloudflared/config.yml`:

```yaml
tunnel: learnbot
credentials-file: /home/YOUR_USER/.cloudflared/<UUID>.json

ingress:
  - hostname: learnbot.space
    service: http://localhost:3000
  - service: http_status:404
```

Test, then install as a service so it survives reboots:

```bash
cloudflared tunnel run learnbot                # test while the app is running
sudo cloudflared service install               # then run it as a systemd service
sudo systemctl enable --now cloudflared
```

## 4. Point the app at the public URL

In `.env`:

```
AUTH_URL="https://learnbot.space"
AUTH_TRUST_HOST="true"
```

## 5. Google sign-in (now that you have HTTPS + a domain)

This is what finally makes Google OAuth work — it rejected the bare LAN IP
before. In Google Cloud Console → **Credentials → your OAuth client → Authorized
redirect URIs**, add:

```
https://learnbot.space/api/auth/callback/google
```

Keep `http://localhost:3000/api/auth/callback/google` too if you still test
locally. Put the client ID/secret in `.env` as `AUTH_GOOGLE_ID` /
`AUTH_GOOGLE_SECRET`.

## 6. Start everything

```bash
docker compose up -d --build
docker compose exec ollama ollama pull llama3   # first time only
docker compose logs -f app                      # watch it come up
```

Visit `https://learnbot.space`.

## Go-live checklist

- [ ] `AUTH_SECRET` is a real random value (`openssl rand -base64 32`).
- [ ] `AUTH_URL=https://learnbot.space` and `AUTH_TRUST_HOST=true`.
- [ ] `HOST_STORAGE_DIR` points at the mounted drive and is writable.
- [ ] Google redirect URI added and credentials in `.env`.
- [ ] `SEED_ON_START=false` after the first successful seed.
- [ ] App port is `127.0.0.1:3000` only (default) — not exposed to the LAN.
- [ ] Postgres is **not** published to the internet (it isn't, by default).

## Notes on security

Because the tunnel makes the app public, treat it like any internet service:
keep the OS and images patched, use a strong `AUTH_SECRET`, and consider putting
Cloudflare Access in front if you ever want to restrict who can reach it. The AI
generation and upload endpoints are rate-limited, but for a heavily-used public
instance you may want stricter limits or a queue in front of Ollama.
