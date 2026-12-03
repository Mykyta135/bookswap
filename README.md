# BookSwap

A web app for swapping books. List the books you're ready to give away, find one you want, and
send its owner an exchange request. The owner gets an email with your name, email and the books
you can offer in return.

**Stack:** Next.js 16 · NestJS 12 · Prisma 7 · PostgreSQL 17 · Redis (BullMQ) · S3-compatible
storage · TypeScript strict throughout · pnpm + Turborepo.

| Browse                                       | Book details                                        |
| -------------------------------------------- | --------------------------------------------------- |
| ![Browse books](docs/screenshots/books.webp) | ![Book details](docs/screenshots/book-details.webp) |

## Run it

You need Docker. Then:

```bash
cp .env.example .env
docker compose --profile app up --build
```

| What                              | Where                 |
| --------------------------------- | --------------------- |
| App                               | http://localhost:3000 |
| Outgoing email (exchange letters) | http://localhost:8025 |

Migrations and demo data run automatically. Every demo account uses the password `bookswap123`:

| Account              | Role                    |
| -------------------- | ----------------------- |
| `admin@bookswap.dev` | Admin: `/admin`         |
| `olena@bookswap.dev` | User with books to swap |
| `taras@bookswap.dev` | User with books to swap |
| `iryna@bookswap.dev` | User with books to swap |

**A two-minute tour:** log in as Olena → open one of Taras's books → _Request exchange_ → open
Mailpit at :8025 to see the email Taras received → log in as Taras → `/profile` shows the request.

## Develop

Requires Node 22 (`.nvmrc`) and pnpm (`corepack enable`).

```bash
docker compose up -d                                  # postgres, redis, mailpit, s3
cp apps/api/.env.example apps/api/.env                # then set JWT_SECRET: openssl rand -base64 32
pnpm install
pnpm --filter api exec prisma migrate deploy && pnpm db:seed
pnpm dev                                              # api :4000 (Swagger at /docs), web :3000
```

| Command                        | Does                                                             |
| ------------------------------ | ---------------------------------------------------------------- |
| `pnpm lint` · `pnpm typecheck` | oxlint/ESLint and `tsc` across both apps                         |
| `pnpm test`                    | API unit + e2e tests (real Postgres and Redis, isolated test DB) |
| `pnpm gen:api`                 | Regenerates the web client's types from the API's OpenAPI spec   |
| `pnpm db:migrate`              | Creates a migration after a schema change                        |

## What's inside

| Page                  | Feature                                                                                 |
| --------------------- | --------------------------------------------------------------------------------------- |
| `/register`, `/login` | JWT auth: short-lived access token, rotating refresh token kept in httpOnly cookies     |
| `/forgot-password`    | Password reset by an emailed one-time link; the answer never reveals if an email exists |
| `/books`              | Search by name or author, A–Z / Z–A sort, server-side pagination, state in the URL      |
| `/books/:id`          | Details and the exchange request (not for your own book, not twice)                     |
| `/me/books`           | Your books: add, edit, delete; cover as a link or an uploaded image                     |
| `/profile`            | Edit name, email, avatar; book count; incoming requests with an unread badge            |
| `/admin`              | Admin only: create, edit and delete users                                               |

Admins can also delete any book.

```
apps/
  api/   NestJS: one module per feature (auth, books, exchange-requests, users, admin, uploads, mail)
  web/   Next.js App Router: app/ for routes, features/<name>/ for each feature's API hooks,
         schemas and components, lib/ for the API client and the session cookies
docs/    ARCHITECTURE.md (design, decisions, testing strategy) · DESIGN.md (UI tokens)
```

## Decisions worth knowing

- **The browser never holds a token.** Next.js route handlers act as a backend-for-frontend: they
  set httpOnly cookies and forward calls to the API with a Bearer header. The API itself stays a
  plain Bearer-JWT API, ready for a mobile client. Refresh tokens rotate, and reusing one revokes the
  whole family.
- **The request never waits for SMTP, and its email is never lost.** Exchange emails go through a
  BullMQ queue with retries, so a slow mail server can't fail or slow down `POST /exchange-requests`.
  The email is first saved through a transactional outbox in the same transaction as the request, so
  a Redis outage at that moment only delays it.
- **One contract.** The API's zod schemas validate input, type the handlers and generate the
  OpenAPI spec; the web client is generated from that spec, so the frontend and backend can't drift.
- **Rules are enforced in the database too.** A unique index stops duplicate exchange requests even
  under a race, and search uses `pg_trgm` indexes rather than a separate search service.
- **Uploads are checked by content.** The file type comes from its magic bytes, not its name, with
  a 5 MB cap. Files go to S3-compatible storage: SeaweedFS locally, and the same code works with S3
  or R2. A BullMQ job scheduler deletes images that are over a day old and that no book or profile
  links to. It runs every 6 hours, once across all instances.

More in [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md).

## Not done yet

- **Shared refresh deduplication.** It is in-memory per web instance; running several instances
  needs Redis for it.
