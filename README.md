# COEP Internship & Placement Portal

Unified **Next.js** full-stack application (UI + API Route Handlers) backed by **PostgreSQL**, **Nodemailer SMTP**, and private local file storage.

## Project Layout
- `app/` — App Router pages (Student & Admin portals) and API routes (`app/api/...`)
- `components/` — Shared UI and Admin Dashboard components
- `lib/` — Client utilities and server modules (`lib/server/`)
- `scripts/` — CLI utilities (`deploy-linux.sh`, `db:migrate`, `seed`, `hash-password`, `set-password`)
- `storage/` — Private document storage (CVs, marksheets, photos, company notices)

---

## One-Command Linux Deployment (Ubuntu / Debian)

Copy the repo to your Linux server (e.g. `/opt/coep-portal`) and run:

```bash
sudo bash scripts/deploy-linux.sh
```

The script automatically:
- Installs Docker, Docker Compose, and Caddy (with automatic HTTPS if you enter a domain)
- Prompts for domain/IP, admin credentials, and Gmail SMTP, and generates strong `POSTGRES_PASSWORD` & `JWT_SECRET` into `.env` (`chmod 600`)
- Locks down the firewall (`ufw` allowing only `22`, `80`, `443`)
- Builds & starts PostgreSQL + the Next.js portal (`docker compose up -d --build`), runs DB migrations, verifies `/api/health`, and optionally seeds sample companies

---

## Local Development

```bash
cp .env.example .env
# Fill in DATABASE_URL, SMTP_*, ADMIN_PASSWORD_HASH (escaped \$), and JWT_SECRET

npm install
npm run db:migrate
npm run seed          # optional: seeds 3 sample companies and 5 roles
npm run dev           # http://localhost:3000
```
