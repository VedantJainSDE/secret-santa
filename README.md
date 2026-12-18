# Secret Santa

A festive, mobile-first Secret Santa web app. Players sign in with a 6-digit email code, join a group with a link, write a wishlist, get a fair draw that respects who they'd rather not match with, unwrap their match, ask one anonymous question, and see the whole gift chain at the party.

**Stack:** Next.js 16 (App Router, Server Actions, Cache Components) · TypeScript · Tailwind CSS 4 · Motion · canvas-confetti · Prisma 7 + PostgreSQL · zod · Vitest

## Getting started

Requirements: Node 22+ and PostgreSQL 14+.

```bash
npm install                 # also generates the Prisma client
cp .env.example .env        # then fill in DATABASE_URL and AUTH_SECRET
npm run db:migrate          # create tables
npm run dev                 # http://localhost:3000
```

With `MAIL_PROVIDER="console"` (the default), emails, including sign-in codes, are printed in the terminal running `npm run dev`.

| Script | What it does |
| --- | --- |
| `npm run dev` | Development server |
| `npm run build` / `npm start` | Production build and server |
| `npm test` | Unit tests (the draw algorithm) |
| `npm run lint` / `npm run typecheck` | ESLint and TypeScript |
| `npm run db:migrate` | Create and apply a migration in development |
| `npm run db:deploy` | Apply migrations in production |
| `npm run db:studio` | Browse the database |

## Share with friends (ngrok)

ngrok gives your machine a public HTTPS address, so friends anywhere can play while it runs on your computer.

1. Sign up at [ngrok.com](https://ngrok.com) (free), then connect the CLI once: `ngrok config add-authtoken <your token>`.
2. Claim your free static domain at *Domains* in the ngrok dashboard, e.g. `jolly-elf.ngrok-free.app`.
3. In `.env`, set `NGROK_DOMAIN="jolly-elf.ngrok-free.app"` and `APP_URL="https://jolly-elf.ngrok-free.app"`, and set up email (below) so friends receive their codes.
4. Run `npm run share` and send friends the link. Keep the computer awake and Postgres running while you play.

On the free plan, ngrok shows a one-time "You are about to visit" page; friends click **Visit Site**.

## Email

Delivery goes through a small provider interface (`src/server/mail`), chosen by `MAIL_PROVIDER`:

- **`brevo` (recommended free option).** 300 emails/day free, and you only verify a sender address, so no domain is needed. Create an API key under *SMTP & API → API keys*, add and verify your sender under *Senders*, then set `BREVO_API_KEY` and `MAIL_FROM_EMAIL`.
- **`resend`.** 3,000 emails/month free with the best developer experience, but sending to other people requires a domain you own and verify. Set `RESEND_API_KEY`.
- **`console`.** Development only; prints to the terminal.

Sign-in codes are sent immediately. Game notifications (wishlists open, match ready, question asked or answered, Santas revealed, 24-hour reminder) are sent after the response with `after()`, so actions stay fast and one failed email never blocks the others.

## Scheduled job

`GET /api/cron/tick` draws every group whose deadline has passed and sends the 24-hour reminders. Call it every 5–15 minutes with `Authorization: Bearer $CRON_SECRET`, from Vercel Cron, a GitHub Action or cron-job.org. Without it the game still works: opening a group page after its deadline triggers the draw. Only the reminder emails depend on the job.

## How it works

One route, `/group/[code]`, renders one of four stages:

1. **LOBBY.** Players join with the code or link. Anyone who hasn't verified their email shows as *Pending*. The organizer picks when wishlists close and releases them once at least 3 players are verified. Pending players are dropped at that point, and the group stops accepting joins.
2. **FORMS.** Each player writes a riddle, a three-emoji clue and "please no" items, and can block up to 3 people (blocks are mutual and private). A block that would make a fair draw impossible is greyed out before it can be saved. The organizer can end early.
3. **MATCHED.** Tap the gift to unwrap your match. Santa can ask one anonymous question, and the recipient can answer anonymously. Players mark their gift ready.
4. **REVEALED.** The organizer reveals the gift chain and can start a new round with the same players.

### The draw (`src/lib/matching.ts`)

- **Feasibility.** Checking whether a draw exists is a bipartite perfect-matching problem (givers × receivers), solved exactly with augmenting paths in O(V·E). If it fails, the alternating tree gives a Hall's-theorem witness: the exact people whose blocks leave too few options. That list powers the organizer's conflict report.
- **One loop preferred.** The draw tries to form a single loop (A → B → C → … → A) using randomised depth-first search with a step budget. Groups are dense (at most 3 blocks each), so this succeeds almost immediately, and on an unconstrained group it is a uniformly random loop. If no single loop exists, it falls back to a random valid matching, which may form several smaller loops.
- **Relax conflicts.** "Relax conflicts & auto-draw" removes the fewest blocks needed, starting with whoever blocked the most people. Automatic draws at the deadline always relax.
- **Randomness.** It comes from `crypto.getRandomValues`. Tests inject a seeded generator.
- **Atomic and idempotent.** Inside one transaction, moving the stage from FORMS to MATCHED claims the group, so concurrent clicks or cron runs can't draw twice.

### Data and security

- **Secrets are only stored hashed.** OTP codes are stored as HMAC-SHA256 hashes, keyed with `AUTH_SECRET`. Session cookies hold a random token and the database keeps only its SHA-256.
- **OTP limits.** Codes expire after 10 minutes and allow 5 tries. Requests are limited to 1 per minute and 5 per hour per email.
- **Session cookie.** HttpOnly, SameSite=Lax, Secure in production, and kept for 10 years ("this device remembers you").
- **Every mutation is a Server Action.** Each one re-checks the session and membership; organizer-only actions check the organizer.
- **Each page is built for one viewer.** It never includes another player's blocks, and matches stay hidden until the reveal.
- **Indexes cover every lookup.** Session token, group code, membership (group, user), exclusions by group, matches by giver or receiver, and pending deadlines (stage, formsCloseAt).

## Project structure

```
prisma/                 schema and migrations
src/
  app/                  routes: / and /group/[code], server actions, cron route
  components/
    ui/                 buttons, fields, cards, modal, toasts, icons
    festive/            snow, snow caps, reindeer, sleigh, unwrapping gift
    home/  group/       screen components
  hooks/                client hooks (server action runner, shared clock)
  lib/                  shared and pure: draw algorithm, validation, types, constants
  server/               server only: env, db, auth, mail, group commands and queries
design/                 design canvas files, generators and exported PNGs
```
