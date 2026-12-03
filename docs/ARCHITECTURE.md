# BookSwap — Architecture

Web app where users list their own books, browse other people's books and send exchange requests
(the owner gets an email with the requester's name, email and their books).

## 1. System overview

```mermaid
flowchart LR
  B[Browser] -->|HTTPS| W[web · Next.js 16<br/>App Router]
  W -->|/api/* rewrite<br/>same-origin cookie| A[api · NestJS<br/>REST + Swagger]
  A --> P[(PostgreSQL 17<br/>Prisma 7)]
  A -->|enqueue| R[(Redis 7)]
  R -->|BullMQ worker| M[mail processor]
  M -->|SMTP| MP[Mailpit<br/>dev inbox :8025]
  A -->|S3 API| S3[(SeaweedFS<br/>book covers, avatars)]
  B -->|GET cover| S3
```

| Service    | Why it exists                                                                 | Port (dev)  |
| ---------- | ----------------------------------------------------------------------------- | ----------- |
| `web`      | Next.js UI. Proxies `/api/*` to `api` → same-origin httpOnly cookie, no CORS  | 3000        |
| `api`      | NestJS REST API, OpenAPI at `/api/docs`                                       | 4000        |
| `postgres` | Primary store. `pg_trgm` GIN indexes for search                               | 5432        |
| `redis`    | BullMQ queue: email sending is async, retried, does not block the request     | 6379        |
| `mailpit`  | Catches all outgoing email in dev; UI to show the exchange email in the demo  | 8025 / 1025 |
| `s3`       | S3-compatible storage for uploaded covers/avatars (same code works on AWS S3) | 8333        |

`docker compose up -d` starts infra only; `docker compose --profile app up --build` starts the whole
stack (one-shot `migrate` service runs `prisma migrate deploy` + seed before `api` starts).

### 1.1 NestJS 12 first-party building blocks

Nest 12 ships official packages for most of what this app needs. They are used instead of hand-rolled code or
community libraries:

| Need                 | Package                                           | What it gives us                                                                                                                                                                                                   |
| -------------------- | ------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Validation + OpenAPI | `StandardSchemaValidationPipe` + **zod 4**        | one schema validates the request, types the handler and generates Swagger, so there are no DTO classes to keep in sync                                                                                             |
| Auth                 | `@nestjs/authentication`                          | scrypt `PasswordHasher` (timing-safe for unknown emails), HS256 JWT access tokens (15 min), refresh tokens that rotate and revoke the whole family on reuse, a global guard with `@Public()`, and `@CurrentUser()` |
| Authorisation        | `@nestjs/authorization` (or a small `RolesGuard`) | `ADMIN` / `USER`                                                                                                                                                                                                   |
| Email                | `@nestjs/mail`                                    | mail classes with an `html` template tag that escapes every value, plus SMTP transport                                                                                                                             |
| Queue                | `@nestjs/bullmq`                                  | emails sent in the background with retries and backoff                                                                                                                                                             |
| Outbox               | `@nestjs/outbox`                                  | the email message commits in the same transaction as the exchange request, then a relay hands it to the queue, retrying while Redis is down                                                                        |
| Files                | `@nestjs/storage`                                 | `S3Disk` (SeaweedFS locally, R2/S3 in prod). `uploadToDisk()` detects the type from magic bytes, enforces the size limit and generates the key                                                                     |
| Security headers     | `app.useSecurityHeaders()`                        | Helmet defaults without the helmet package                                                                                                                                                                         |
| Logs                 | `ConsoleLogger({ json, redact })`                 | JSON in prod; passwords and tokens masked at any depth; trace id on every request line (Observe SDK)                                                                                                               |
| Rate limits          | `@nestjs/throttler`                               | per IP, plus per email+IP on sign-in                                                                                                                                                                               |
| Health               | `@nestjs/terminus`                                | live / ready                                                                                                                                                                                                       |

## 2. Repository layout (pnpm workspaces + Turborepo)

```
.
├── apps/
│   ├── api/                 NestJS
│   └── web/                 Next.js
├── docs/                    ARCHITECTURE.md, DESIGN.md
├── docker-compose.yml
├── .github/workflows/ci.yml lint · typecheck · test (postgres service) · build
├── turbo.json
└── pnpm-workspace.yaml
```

No `packages/` shared library: the contract is OpenAPI. `pnpm gen:api` generates
`apps/web/src/lib/api/schema.d.ts` from the running API's Swagger JSON, and the web uses `openapi-fetch`
→ end-to-end types without hand-written duplicates.

### 2.1 API (`apps/api/src`)

```
main.ts                 bootstrap: useSecurityHeaders(), JSON ConsoleLogger with redact, Swagger, shutdown hooks
app.module.ts
config/                 env.schema.ts (zod, validated at boot — fail fast), config.module.ts
prisma/                 PrismaModule, PrismaService (adapter-pg)
common/
  decorators/           @Public(), @Roles(), @CurrentUser()
  guards/               JwtAuthGuard (global), RolesGuard (global)
  filters/              AllExceptionsFilter → one error envelope
  dto/                  PaginationQueryDto, PaginatedResponseDto<T>
modules/
  auth/                 register, login, logout, me, forgot/reset password
  users/                admin CRUD (/admin/users), profile (/me)
  books/                public catalogue (/books), my books (/me/books), delete policy
  exchange-requests/    create request, list incoming, mark read
  mail/                 MailService (enqueue), MailProcessor (BullMQ), templates/
  storage/              StorageService (S3 client), /uploads endpoint
  health/               /health/live, /health/ready (Terminus: db + redis)
```

Layering: **controller** (HTTP, DTO validation, Swagger) → **service** (business rules, Prisma calls) → Prisma.
No extra repository layer — Prisma already is one; adding wrappers would be ceremony.

### 2.2 Web (`apps/web/src`)

```
app/
  (auth)/login, register, forgot-password, reset-password
  (main)/layout.tsx       header + nav
    books/page.tsx        server component: reads searchParams, SSR list
    books/[id]/page.tsx   server component + <RequestExchangeButton/> (client)
    me/books/page.tsx     client: TanStack Query CRUD
    profile/page.tsx
    admin/page.tsx
  layout.tsx, providers.tsx, error.tsx, not-found.tsx
proxy.ts                  route protection (Next 16 "proxy", ex-middleware): redirects guests from /me, /profile, /admin
features/<feature>/       api.ts (query/mutation hooks), components/, schemas.ts (zod)
components/ui/            shadcn/ui primitives
lib/api/                  openapi-fetch client (browser + server variants), schema.d.ts (generated)
```

Rule: server components for public reads (fast first paint, shareable URLs); client components only for
interactivity. Search/sort/page live in the URL (`nuqs`) — back button and links just work.

## 3. Data model (Prisma)

```prisma
enum Role { USER ADMIN }

model User {
  id           String   @id @default(uuid())
  email        String   @unique            // stored lower-cased
  name         String
  passwordHash String
  role         Role     @default(USER)
  avatarUrl    String?
  createdAt    DateTime @default(now())
  updatedAt    DateTime @updatedAt

  books            Book[]
  sentRequests     ExchangeRequest[] @relation("requester")
  receivedRequests ExchangeRequest[] @relation("owner")
}

model Book {
  id        String   @id @default(uuid())
  name      String                          // field names follow the brief: name, author, photo
  author    String
  photoUrl  String?
  ownerId   String
  owner     User     @relation(fields: [ownerId], references: [id], onDelete: Cascade)
  createdAt DateTime @default(now())
  updatedAt DateTime @updatedAt

  exchangeRequests ExchangeRequest[]
  @@index([ownerId])
  @@index([name])                           // + raw-SQL GIN gin_trgm_ops on name, author
}

model ExchangeRequest {
  id          String    @id @default(uuid())
  bookId      String
  book        Book      @relation(fields: [bookId], references: [id], onDelete: Cascade)
  requesterId String
  requester   User      @relation("requester", fields: [requesterId], references: [id], onDelete: Cascade)
  ownerId     String    // denormalised: cheap "incoming requests" query for /profile
  owner       User      @relation("owner", fields: [ownerId], references: [id], onDelete: Cascade)
  readAt      DateTime?
  createdAt   DateTime  @default(now())

  @@unique([requesterId, bookId])           // one request per book per user → 409 on repeat
  @@index([ownerId, createdAt])
}

model RefreshToken {                        // shape required by @nestjs/authentication's RefreshTokenStore
  id              String    @id             // SHA-256 of the token
  familyId        String
  userId          String
  createdAt       DateTime
  expiresAt       DateTime
  familyExpiresAt DateTime
  usedAt          DateTime?
  revoked         Boolean   @default(false)
  claims          Json?
  @@index([familyId])
  @@index([userId])
  @@index([familyExpiresAt])
}

model EmailToken {                          // shape required by EmailTokenStore: password reset links
  id          String   @id                  // hash of the emailed token; raw token never stored
  purpose     EmailTokenPurpose
  userId      String
  email       String
  fingerprint String?                       // binds the link to the address and password hash it was sent for
  createdAt   DateTime
  expiresAt   DateTime                      // 30 min, single use
}
// + Session (SessionStore): stays empty, the package needs it to end every sign-in on a reset
```

Invariants live in the DB (unique email, unique request, FKs with cascade). Schema changes only via
`prisma migrate` — never `db push` outside a throwaway local DB.

## 4. API contract

All responses JSON. Lists: `?page=1&limit=12&q=&sort=name&order=asc` → `{ items, meta: { page, limit, total, totalPages } }`, `limit` capped at 50 server-side.
Errors: `{ statusCode, error, message, details?, requestId }` — no stack traces, no SQL.

| Method | Path                             | Access         | Notes                                                                |
| ------ | -------------------------------- | -------------- | -------------------------------------------------------------------- |
| POST   | `/auth/register`                 | public         | role is always USER (not accepted from body)                         |
| POST   | `/auth/login`                    | public         | sets `access_token` httpOnly cookie, returns user                    |
| POST   | `/auth/logout`                   | auth           | clears cookie                                                        |
| GET    | `/auth/me`                       | auth           | current user                                                         |
| POST   | `/auth/forgot-password`          | public         | always 204 (no account enumeration), emails reset link               |
| POST   | `/auth/reset-password`           | public         | token + new password; token single-use                               |
| GET    | `/books`                         | public         | search (`q` over name + author, ILIKE + trigram), sort, pagination   |
| GET    | `/books/:id`                     | public         | includes owner `{ id, name }` (no email)                             |
| DELETE | `/books/:id`                     | owner or ADMIN | one endpoint, policy in service                                      |
| GET    | `/me/books`                      | auth           | paginated                                                            |
| POST   | `/me/books`                      | auth           | `{ name, author, photoUrl? }`                                        |
| PATCH  | `/me/books/:id`                  | owner          | edit (CRUD of own books)                                             |
| POST   | `/uploads/images`                | auth           | multipart ≤ 5 MB; type from magic bytes; resized to WebP → `{ url }` |
| POST   | `/books/:id/exchange-requests`   | auth           | rules in §5                                                          |
| GET    | `/me/exchange-requests/incoming` | auth           | for /profile notifications                                           |
| PATCH  | `/me/exchange-requests/:id/read` | owner          |                                                                      |
| GET    | `/me` · PATCH `/me`              | auth           | profile: name, email, avatarUrl, booksCount                          |
| GET    | `/admin/users`                   | ADMIN          | paginated + search                                                   |
| POST   | `/admin/users`                   | ADMIN          | create with role                                                     |
| PATCH  | `/admin/users/:id`               | ADMIN          | cannot demote the last admin                                         |
| DELETE | `/admin/users/:id`               | ADMIN          | cannot delete self                                                   |
| GET    | `/health/live` · `/health/ready` | public         | liveness vs readiness (db + redis)                                   |

Responses are mapped through explicit `select` objects (`publicUserSelect`, `bookListSelect`) — a Prisma
entity with `passwordHash` can never reach the wire.

## 5. Key flows

### Auth (JWT, Backend-for-Frontend)

- **API** is a pure bearer-JWT API (`@nestjs/authentication`). It hashes passwords with scrypt and issues
  access tokens (HS256, 15 min) and rotating refresh tokens (30 days, stored hashed in the `RefreshToken`
  table). Every route is private unless marked `@Public()`; roles are checked server-side.
- **Web** is the BFF. Next route handlers under `/api/auth/*` call the API and put both tokens into
  **httpOnly, Secure, SameSite=Lax cookies**, so browser JavaScript never sees a token and XSS can't steal it.
  `/api/[...path]` forwards the remaining calls and adds `Authorization: Bearer <access cookie>`.
  Server components read the cookie the same way.
- **Refresh**: `proxy.ts` (Next 16 middleware) runs before every page and API call. If the access cookie
  has expired but a refresh cookie exists, it rotates the tokens once and sets new cookies. Everything
  downstream can assume a valid token or none. A reused refresh token revokes the family, so the user
  has to log in again.
- The same API serves a future mobile app unchanged. This is why bearer tokens are used rather than a
  session cookie set by the API.
- Throttling: sign-in 5 / 15 min per email+IP; sign-up 10/h per IP; exchange requests 10/h per user.

### Exchange request

```mermaid
sequenceDiagram
  participant U as Requester
  participant API
  participant DB
  participant Q as BullMQ
  participant Mail as Mailpit/SMTP
  U->>API: POST /books/:id/exchange-requests
  API->>DB: load book (404 if missing)
  API-->>U: 403 if book.ownerId == me
  API->>DB: count my books (422 "add a book first" if 0)
  API->>DB: one transaction: insert ExchangeRequest (409 if unique violated) + outbox message
  API-->>U: 201
  API->>Q: outbox relay adds job {requestId} (retried while Redis is down)
  Q->>DB: load requester, owner, requester's books
  Q->>Mail: email to owner (Reply-To: requester)
```

Email: requester's name + email, the requested book, the requester's books (name — author, with link).
Job: 5 attempts, exponential backoff; failed jobs stay in the failed set (inspectable).
`Reply-To` is the requester, so the owner just hits "Reply" to agree on the swap.

### Images

`photo` = URL **or** file. A file goes to `/uploads/images`. There `@nestjs/storage` `uploadToDisk()` checks
the type from magic bytes (JPEG/PNG/WebP only, else 415) and the limit (5 MiB, else 413), and streams the
file to the S3 bucket `images` under a UUID key. The public URL is saved as `photoUrl`. User-supplied URLs are
stored and rendered by the browser only — the server never fetches them (no SSRF).
Trade-off: the bucket is public-read because covers are public catalogue content; avatars too.

## 6. Cross-cutting

| Concern    | Choice                                                                                                          |
| ---------- | --------------------------------------------------------------------------------------------------------------- |
| Config     | zod schema over `process.env` at boot; `.env.example` committed, `.env` never                                   |
| Validation | global `StandardSchemaValidationPipe` + zod: strict objects, trimmed strings with `max()`, coerced query params |
| Logging    | Nest `ConsoleLogger` (JSON in prod, `redact` for password/token fields) + trace id per request                  |
| Security   | `useSecurityHeaders()`, throttler, httpOnly cookies in the BFF, scrypt, owner/role checks in services           |
| Docs       | Swagger at `/api/docs` (not in prod), generated from the zod schemas                                            |
| Tests      | Vitest unit tests for service rules; supertest e2e for auth, 401/403 and exchange rules                         |
| CI         | GitHub Actions: install → prisma generate → lint → typecheck → test (pg service) → build                        |
| Seed       | 1 admin, 3 users, ~30 books with real covers — the app looks alive on first run                                 |

### 6.1 Observability & operations

| Layer            | Choice                                                                                                                                                                                                     |
| ---------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Logs             | Nest `ConsoleLogger`: JSON in prod, readable in dev. `redact` masks password, token and authorization fields at any depth. The Observe SDK adds a `traceId` to every line written during a request or job  |
| Errors / APM     | NestJS Observe (`@nestjs/observe`, scaffolded by `nest new`): traces, errors and job monitoring. It only sends data once `OBSERVE_APP_KEY` is set, so the reviewer runs the app without an account         |
| Health           | `/health/live` (process up) and `/health/ready` (db + redis). Compose and Docker `HEALTHCHECK` use them                                                                                                    |
| Queue visibility | Bull Board at `/admin/queues`, ADMIN-only: failed email jobs can be seen and retried                                                                                                                       |
| Lifecycle        | `enableShutdownHooks()`: on SIGTERM the HTTP server stops, the BullMQ worker finishes its current job, and Prisma disconnects                                                                              |
| Images           | multi-stage Dockerfiles, `node:22-alpine`, non-root user, `pnpm deploy --prod` for a slim runtime                                                                                                          |
| CI               | GitHub Actions: lint → typecheck → test (Postgres service) → build → `docker build` for both apps (no push)                                                                                                |
| Repo hygiene     | husky + lint-staged (eslint/prettier on staged files), commitlint (conventional commits), Dependabot (npm + actions, weekly)                                                                               |
| Cloud mapping    | Postgres → Neon, Redis → Upstash, SeaweedFS → Cloudflare R2, Mailpit → Resend SMTP, api → Railway, web → Vercel. Only env vars change, because the code talks to the S3 and SMTP protocols, not to vendors |

Rejected for this size: Grafana/Loki/Prometheus stack, OpenTelemetry tracing, Kubernetes. JSON logs to stdout can be collected by any of them later without code changes.

## 7. Decisions (ADR-lite)

1. **Prisma 7.x, not 8** — 8 is still a release candidate (Dec 2026). Stable over shiny.
2. **Bearer-JWT API + Next BFF with httpOnly cookies** rather than tokens in localStorage. This is XSS-safe,
   the API stays mobile-ready, and same-origin calls through the BFF need no CORS.
3. **Refresh rotation from day one**: `@nestjs/authentication` provides it, and we only implement the
   Prisma store (one class).
4. **BullMQ for email** — SMTP latency/outages must not fail or slow `POST /exchange-requests`; retries for free.
5. **Local S3 (SeaweedFS), not MinIO** — MinIO stopped publishing public images (quay.io answers 401), and a
   dependency that can't be pulled breaks `docker compose up` for the reviewer. Real object storage instead of `uploads/` on the container disk (lost on redeploy, can't scale).
6. **OpenAPI → generated client** — one source of truth for the contract; no hand-synced types.
7. **No microservices / Kafka / k8s** — the brief grades "no excess"; one API + a worker queue is the right size.
8. **Own JWT auth, not Clerk/Auth0/Supabase Auth** — the brief explicitly asks for `/register`, `/login`, JWT,
   roles, admin CRUD of users and password reset. That is the part being graded. A hosted provider would hide
   it, move users out of our Postgres (FKs from `Book` and `ExchangeRequest` break or need webhook sync),
   and the reviewer couldn't run the repo without our provider keys.
9. **Postgres `pg_trgm`, not Meilisearch/Elasticsearch** — searching two short fields over a few thousand
   rows doesn't need another service to sync.

## 7.1 Testing strategy

Tests go where a bug would cost the most and where a reviewer looks first: business rules and access control.

| Layer                         | Tool                                                                                          | What                                                                                                                                                                                                                                                                                                     | Why                                                                                                             |
| ----------------------------- | --------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------- |
| **API e2e** (main suite)      | Vitest + supertest, against real Postgres + Redis (compose locally, service containers in CI) | auth (register, login, refresh reuse → 401), **401** without a token, **403** for USER on `/admin/*`, **403** on own-book exchange, **409** on duplicate request, **422** with zero books, **404** on a missing book, ownership (someone else's book → 404 on PATCH), pagination cap, validation **400** | Tests the real stack (guards, pipes, DB constraints). No Prisma mocks, which test the mock rather than the code |
| **Email**                     | `InMemoryMailTransport` from `@nestjs/mail` in the e2e app                                    | the exchange email reaches the owner and contains the requester's name, email, book list and `Reply-To`. A book titled `<script>` arrives escaped                                                                                                                                                        | The core feature of the brief, checked end to end through the queue                                             |
| **Unit**                      | Vitest                                                                                        | pure logic only: pagination meta, email render                                                                                                                                                                                                                                                           | Fast; nothing to mock                                                                                           |
| **Contract**                  | OpenAPI as the single source of truth                                                         | CI regenerates `apps/web/src/lib/api/schema.d.ts` from the API and fails on `git diff`; then `tsc` on the web                                                                                                                                                                                            | An API change that breaks the frontend fails CI, not the demo                                                   |
| **Web E2E** (Tier 3, if time) | Playwright, one smoke flow                                                                    | register → add book → second user requests exchange → mail visible via the Mailpit API                                                                                                                                                                                                                   | The demo scenario, automated                                                                                    |

Not done on purpose: component snapshot tests, coverage targets, Prisma mocks.

## 8. Scope tiers & timeline (Dec 3, 11:30 → 19:00)

| Tier                 | Content                                                                                        | Target |
| -------------------- | ---------------------------------------------------------------------------------------------- | ------ |
| **0 — skeleton**     | monorepo, compose (pg, redis, mailpit, s3), Nest + Next scaffold, CI, env schema               | 12:15  |
| **1 — MVP**          | auth, books list/search/sort/pagination, details, my books CRUD, exchange + email, admin users | 16:30  |
| **2 — brief extras** | /profile (edit, book count, incoming requests), /forgot-password, uploads to S3, seed          | 17:45  |
| **3 — polish**       | e2e tests for rules, README with screenshots, design pass at 375/1440, dark mode               | 18:30  |
| —                    | push, record demo (register → add book → search → request → Mailpit → admin)                   | 19:00  |

## 9. Baseline checklist (ticked in the tier-0 commit, re-checked before submitting)

**Tooling**

- [ ] `.nvmrc` (22), `packageManager` field (pnpm), `engines`
- [ ] TS `strict` + `noUncheckedIndexedAccess` in both apps
- [ ] ESLint flat config with `typescript-eslint` type-checked rules, `import/order`, Prettier, `eslint-config-next`
- [ ] husky `pre-commit` → lint-staged; `commit-msg` → commitlint
- [ ] `.editorconfig`, `.gitignore` (incl. `.env*` except `.env.example`), `.dockerignore`

**Input / output sanitising**

- [ ] Global `StandardSchemaValidationPipe`; zod `z.strictObject`, `.trim()` and `.max()` on every string
- [ ] `photoUrl` / `avatarUrl`: `z.url({ protocol: /^https?$/ })`, which blocks `javascript:` URLs
- [ ] Email HTML only via the `@nestjs/mail` `html` tag, which escapes names and book titles (XSS/phishing via email)
- [ ] Web: no `dangerouslySetInnerHTML`; React escapes the rest
- [ ] Uploads: `uploadToDisk({ contentTypes })`, which takes the type from magic bytes, plus `limits.fileSize`
- [ ] Error filter: no stack/SQL/Prisma codes in responses; Prisma `P2002` → 409, `P2025` → 404

**Security**

- [ ] `useSecurityHeaders()`, throttler, BFF cookie flags, `@Public()` allow-list, roles guard, zod env schema (JWT secret ≥ 32)

**CI/CD**

- [ ] CI on PR + push to `main`: install (frozen lockfile, cached) → prisma generate → lint → typecheck → test (Postgres service) → build → `docker build` both apps
- [ ] Dependabot (npm + GitHub Actions); branch `main` protected: CI must pass

**Pre-submit**

- [ ] Fresh clone → `cp .env.example .env` → `docker compose --profile app up --build` works with no manual steps
- [ ] README: what & why, run in 2 commands, demo accounts, architecture link, what's not done
- [ ] `pnpm audit` has no high/critical issues; no `console.log`, TODOs or unused deps

Out of scope (stated in README as "next steps"): refresh-token rotation, accept/decline workflow,
Playwright E2E, deploy to cloud, i18n.
