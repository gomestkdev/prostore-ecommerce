<div align="center">

**🇺🇸 English** · [🇧🇷 Português (Brasil)](./README.pt-BR.md) · [🇪🇸 Español](./README.es.md)

</div>

# Prostore

E-commerce store built with Next.js 16 (App Router), React 19, Prisma 7 on PostgreSQL (Neon) and Auth.js v5.

## Contents

- [Stack](#stack)
- [Prerequisites](#prerequisites)
- [Installation](#installation)
- [Scripts](#scripts)
- [Environment variables](#environment-variables)
- [Architecture](#architecture)
- [Reusable modules](#reusable-modules)
- [Main flows](#main-flows)
- [Testing](#testing)
- [Logging](#logging)
- [Local artifacts (`artefatos/`)](#local-artifacts-artefatos)
- [Conventions](#conventions)
- [Database](#database)

## Stack

| Layer | Technology |
|---|---|
| Framework | Next.js 16 (App Router, Turbopack, Cache Components, Partial Prefetching) |
| UI | React 19, Tailwind CSS 4, shadcn components on Base UI, lucide-react, next-themes |
| Authentication | Auth.js v5 (`next-auth`), JWT sessions, Credentials provider, `@auth/prisma-adapter` |
| Persistence | PostgreSQL (Neon) via Prisma ORM 7 with the `@prisma/adapter-neon` driver adapter |
| Validation | Zod 4 |
| Logging | Pino 10 + pino-pretty |
| Quality | TypeScript 5 (`strict`), ESLint 9 (`eslint-config-next`), Vitest 5 + React Testing Library |

## Prerequisites

- Node.js 22 LTS or later (declared in `engines` in `package.json`; Next.js 16 requires at least 20.9 and Vercel no longer runs Node.js 20)
- npm 10 or later
- A reachable PostgreSQL database (recommended: Neon)

## Installation

```bash
git clone <repository-url> prostore
cd prostore
npm install            # runs `prisma generate` on postinstall
cp .env.example .env   # fill in the variables (see below)
npx prisma migrate deploy
npm run seed-prisma    # optional: inserts sample products and users
npm run dev
```

The app is served at <http://localhost:3000>.

Users created by the seed (development only):

| E-mail | Password | Role |
|---|---|---|
| `admin@example.com` | `123456` | admin |
| `user@example.com` | `123456` | user |

> The seed **deletes** every user, session and product before inserting the sample data. With `NODE_ENV=production` it refuses to run unless `ALLOW_PRODUCTION_SEED=true`.

## Scripts

| Command | Description |
|---|---|
| `npm run dev` | Development server (Turbopack) |
| `npm run build` | Production build (includes type checking) |
| `npm run start` | Production server from the build output |
| `npm run lint` | ESLint over the whole project |
| `npm run typecheck` | Standalone type check (`tsc --noEmit`) |
| `npm test` | Test suite (Vitest, single run) |
| `npm run test:watch` | Tests in watch mode |
| `npm run test:coverage` | Tests with a coverage report in `coverage/` |
| `npm run seed-prisma` | Recreates the sample data (`db/seed.ts`) |
| `npx prisma migrate dev` | Creates/applies migrations in development |

## Environment variables

The full template is [`.env.example`](.env.example). Never commit the `.env` file.

Variables are validated with Zod in `lib/env/` when the modules load and again at server startup (`instrumentation.ts`). If a required variable is missing or invalid (e.g. `DATABASE_URL`), the app does not start and the log lists the offending variables without printing their values. Settings that only degrade features (e.g. a missing `AUTH_SECRET`) produce a startup **warning** (`getEnvWarnings`) instead of aborting the server; the warning is suppressed during `next build`.

- `lib/env/schema.ts`: schemas and pure functions (`parseServerEnv`, `parseLogEnv`, `parsePublicEnv`, `resolveServerUrl`), testable in isolation.
- `lib/env/server.ts`: typed `env` and `SERVER_URL`. Server-only (`server-only`).
- `lib/env/public.ts`: `publicEnv` with the `NEXT_PUBLIC_*` variables, also safe on the client.

| Variable | Required | Description |
|---|---|---|
| `DATABASE_URL` | yes | PostgreSQL connection string used by the app, the Prisma CLI and the seed |
| `AUTH_SECRET` | in production | Key that signs/encrypts Auth.js JWTs (`npx auth secret`). `NEXTAUTH_SECRET` is accepted as a legacy alternative. When missing in production a startup warning is logged (the catalog stays up, sign-in fails) |
| `AUTH_URL` | no | Absolute public URL (`http`/`https`) used by Auth.js. With `trustHost: true` it is inferred from the headers on Vercel and behind reverse proxies |
| `NEXT_PUBLIC_APP_NAME` | no | Name shown in the UI (default `Prostore`) |
| `NEXT_PUBLIC_APP_DESCRIPTION` | no | Description used in the metadata |
| `NEXT_PUBLIC_SERVER_URL` | in production outside Vercel | Base URL for metadata. On Vercel, `VERCEL_PROJECT_PRODUCTION_URL`/`VERCEL_URL` are used when it is missing. `http://localhost:3000` is only used outside production |
| `LATEST_PRODUCTS_LIMIT` | no | Number of products on the home page: integer from 1 to 50 (default `4`) |
| `LOG_LEVEL` | no | `fatal`, `error`, `warn`, `info`, `debug` or `trace` |
| `LOG_TO_FILE` | no | `true`/`false`: writes `artefatos/logs/app.log` **in local development only** (default `true` in dev, `false` in tests). Ignored in production and on Vercel |
| `LOG_DIR` | no | Log file directory in development (default `./artefatos/logs`, created automatically) |
| `LOG_PRETTY` | no | `true` forces pretty console output in production |
| `ALLOW_PRODUCTION_SEED` | no | `true` allows the seed to run with `NODE_ENV=production` |

## Architecture

The app is organized in layers with one-way dependencies: each layer only knows the layer right below it and the shared contracts.

```
 Browser
    │  HTTP (page, server action, API route)
    ▼
┌──────────────────────────────────────────────────────────────────────┐
│ proxy.ts           request log + x-request-id                        │
└──────────────────────────────────────────────────────────────────────┘
    │
    ▼
┌──────────────────────────────────────────────────────────────────────┐
│ PRESENTATION       app/ (routes, layouts, metadata, error/not-found) │
│                    components/shared/ (RSC + "use client" islands)   │
└──────────────────────────────────────────────────────────────────────┘
    │ reads (RSC)                           │ form submission
    │                                       ▼
    │                ┌─────────────────────────────────────────────────┐
    │                │ ORCHESTRATION  lib/actions/*.actions.ts         │
    │                │                ("use server" + lib/server/)     │
    │                │ validate FormData → call service → ActionState  │
    │                └─────────────────────────────────────────────────┘
    │                                       │
    │                                       ▼
    │                ┌─────────────────────────────────────────────────┐
    │                │ BUSINESS RULES  lib/services/*.service.ts       │
    │                │ password hash/compare, naming policy,           │
    │                │ domain errors (ConflictError)                   │◄── auth.ts
    │                └─────────────────────────────────────────────────┘   (Auth.js)
    ▼                                       │
┌──────────────────────────────────────────────────────────────────────┐
│ DATA ACCESS        lib/data/*.queries.ts                             │
│                    runQuery (duration/errors), explicit select,      │
│                    "use cache", Decimal/Date → string serialization  │
└──────────────────────────────────────────────────────────────────────┘
    │
    ▼
 db/prisma.ts  →  PostgreSQL (Neon)

 CONTRACTS (every layer): lib/validator.ts (Zod + z.infer), types/
 CROSS-CUTTING: lib/env/ (environment validation), lib/logger.ts, lib/errors.ts
```

| Folder | Layer | Responsibility |
|---|---|---|
| `app/` | Presentation | Routes, layouts, metadata, `loading`/`error`/`not-found`. Server Components; fetch data through `lib/data/` only |
| `components/shared/` | Presentation | Reusable components grouped by domain (`brand`, `form`, `feedback`, `auth`, `product`, `header`, `footer`, `navigation`) |
| `components/ui/` | Presentation | shadcn/Base UI primitives (generated; avoid manual edits) |
| `hooks/` | Presentation | Client hooks (`useCallbackUrl`, `useMounted`) |
| `lib/actions/` | Orchestration | Server actions: validate input, call services/Auth.js and return an `ActionState` |
| `lib/server/` | Orchestration | Generic action helpers (`parseFormData`, `toActionFailure`) |
| `lib/services/` | Business | Domain rules, no direct Prisma access |
| `lib/data/` | Data | Prisma reads/writes, caching, pagination and serialization |
| `lib/validator.ts`, `types/` | Contracts | Zod schemas, derived types (`z.infer`) and shared types (`Product`, `AuthUser`, `ActionState`, `FormFieldConfig`) |
| `lib/env/` | Cross-cutting | Environment variable validation |
| `lib/observability/`, `proxy.ts`, `instrumentation.ts` | Cross-cutting | Request, startup and unhandled error logging |
| `lib/constants/` | Cross-cutting | Constants, routes (`ROUTES`, `productPath`) and declarative form configuration |
| `db/` | Data | Prisma client (singleton, Neon adapter) and seed |
| `assets/` | Presentation | Static files imported by code (`assets/images/logo.svg`, `loader.gif`); the bundler emits hashed URLs |
| `public/` | Presentation | Files served by direct URL only (`/images/sample-products/*`, `/images/banner-*.jpg`, referenced by the seed data) |
| `tests/` | — | Vitest suite mirroring the source tree |
| `artefatos/` | — | Locally generated reports, logs and analyses (git-ignored) |

```
.
├── app/
│   ├── (auth)/sign-in, sign-up      # AuthPage + AuthForm + declarative fields
│   ├── (root)/page.tsx              # Home: newest products (streaming + skeleton)
│   ├── (root)/product/[slug]/       # Details, dynamic metadata and its own not-found
│   ├── api/auth/[...nextauth]/      # Auth.js HTTP handlers
│   └── layout, error, global-error, loading, not-found
├── components/shared/
│   ├── brand/                       # AppLogo
│   ├── form/                        # ActionForm, FormField, SubmitButton, FormMessage
│   ├── feedback/                    # EmptyState, LoadingState, ErrorState, Skeleton
│   ├── navigation/                  # ButtonLink
│   ├── auth/                        # AuthPage, AuthCard, AuthForm, AuthFooterLink, RedirectIfAuthenticated
│   ├── product/                     # ProductCard, ProductGrid, ProductList, ProductImages, ProductPrice, StockBadge, skeletons
│   └── header/, footer/
├── lib/
│   ├── actions/user.actions.ts      # signInWithCredentials, signUpUser, signOutUser
│   ├── services/user.service.ts     # registerUser, verifyCredentials, replaceDefaultUserName
│   ├── data/                        # product.queries, user.queries, query (runQuery/toPagination)
│   ├── server/action.ts             # parseFormData, toActionFailure
│   ├── env/                         # schema (pure functions), server, public
│   ├── constants/                   # index, routes, auth-forms
│   ├── observability/               # env validation, server start, errors
│   └── action-state.ts, errors.ts, format.ts, serialize.ts, logger.ts, utils.ts, validator.ts
├── types/                           # shared types and Auth.js augmentation
├── auth.ts, proxy.ts, instrumentation.ts
├── assets/images/                   # imported by code: logo.svg, loader.gif
├── public/images/                   # served by URL: sample products and banners
├── db/, prisma/, tests/
└── artefatos/                       # local only: relatorios/, logs/, analise_do_codigo/
```

### Server/client boundary

Pages, layouts and containers are Server Components. `"use client"` is limited to interactive modules: `ActionForm`, `SubmitButton`, `AuthForm`, `ProductImages`, `ModeToggle`, `ErrorState`, the `error.tsx` files and the hooks. Server-only modules (`auth.ts`, `db/prisma.ts`, `lib/env/server.ts`, `lib/errors.ts`, `lib/data/*`, `lib/services/*`, `lib/server/*`) import `server-only`, which turns an accidental import from a client component into a build error. `lib/logger.ts` is the exception: it is also loaded by `proxy.ts` (Node.js runtime in Next.js 16) and by the seed (`tsx`), outside the React Server environment. It does not import `node:fs`; Pino creates the log directory itself (`mkdir: true`).

## Reusable modules

**Forms (`components/shared/form/`).**

| Module | Responsibility |
|---|---|
| `ActionForm` | Binds a server action to `useActionState`; renders fields from configuration (`FormFieldConfig[]`), hidden fields, button, message and footer; re-applies per-field errors and values returned by the action |
| `FormField` | `Label + Input` with linked `aria-invalid`, `aria-describedby`, description and error |
| `SubmitButton` | Submit button with pending state (`useFormStatus`), `aria-busy` and an alternative label |
| `FormMessage` | General action message (`role="alert"` for errors, `role="status"` for success) |

Adding a form:

1. Declare the Zod schema in `lib/validator.ts` and derive the field names (`schema.keyof().options`) and type (`keyof z.infer<...>`).
2. Declare the visual field configuration (`FormFieldConfig<Field>[]`, as in `lib/constants/auth-forms.ts`).
3. Write the business rule in `lib/services/` and the data access in `lib/data/`.
4. Write the server action returning `ActionState<Field>` with `parseFormData` + `toActionFailure`.
5. Render `<ActionForm action={...} fields={...} submitLabel="..." />`.

**Server actions (`lib/server/action.ts`).** `parseFormData(schema, formData, fields)` reads and validates the `FormData` with Zod and, on failure, returns an `ActionState` with `fieldErrors` and the non-sensitive values (passwords and tokens are never echoed to the client). `toActionFailure(error, { log, logMessage })` rethrows Next.js control-flow errors (`redirect`, `notFound`), logs the error with its stack trace and returns a safe message through `formatError`.

**Services (`lib/services/`).** Hold the business rules and throw domain errors (`ConflictError`, with the offending field and a safe message), which actions translate into `fieldErrors`. They never access Prisma directly.

**Queries (`lib/data/`).** `runQuery(name, fn, context, { isExpectedError })` logs the duration (`durationMs`) and failures of each operation (expected failures, such as a duplicated e-mail, become `warn` without a stack trace); `toPagination({ page, pageSize })` normalizes pagination into `skip`/`take`. Product queries use an explicit `select`, `"use cache"`, `cacheLife("minutes")` and the `products` tag (for `revalidateTag` invalidation), and return a `Product` serialized by `serialize()`.

**UI.**

| Module | Responsibility |
|---|---|
| `AppLogo` | App logo with a descriptive `alt` and configurable loading priority (header, auth card and 404 page) |
| `ButtonLink` | Link styled as a button that keeps link semantics (use it instead of `<Button render={<Link />}>`, which adds `role="button"`) |
| `EmptyState`, `LoadingState`, `ErrorState`, `Skeleton` | Empty, loading (`role="status"`) and error states (generic message + `digest` + `retry`), plus skeleton blocks |
| `ProductGrid` | Responsive 1-to-4 column grid shared by the product list and its skeleton |
| `ProductCard`, `ProductList`, `ProductImages` | Card, list with empty state and gallery with accessible thumbnails (`aria-pressed`) |
| `ProductPrice`, `StockBadge` | Price with the full amount announced to screen readers, and stock status |
| `ProductListSkeleton`, `ProductDetailsSkeleton` | `Suspense` fallbacks for the catalog pages |

## Main flows

**Catalog.** The home and product pages render their data inside `<Suspense>` with skeletons, compatible with Cache Components/PPR. The product page builds `title`, `description` and Open Graph data with `generateMetadata`, reusing the same cached query. Unknown products fall into the segment's `not-found.tsx`.

**Authentication.**

1. `AuthPage` (Server Component) redirects already authenticated users and renders the `AuthForm`, which injects the validated `callbackUrl` from the URL.
2. The server action (`signInWithCredentials` or `signUpUser`) validates the input with `parseFormData`; the e-mail is normalized (lower-cased, trimmed).
3. On sign-up, `registerUser` (service) hashes the password with bcrypt and stores it through `createUser` (data); a duplicated e-mail becomes a `ConflictError` shown on the field itself.
4. `signIn("credentials")` runs `authorizeCredentials` in `auth.ts`, which validates the payload again and delegates the user lookup and password comparison to `verifyCredentials` (service). On the first sign-in, `replaceDefaultUserName` replaces the default `NO_NAME` with the e-mail prefix.
5. The `jwt`/`session` callbacks propagate `id` and `role` to the session (typed in `types/next-auth.d.ts`).
6. Redirects accept internal paths only (`getSafeCallbackUrl`), preventing open redirects.
7. `trustHost: true` makes Auth.js accept the host forwarded by the Vercel proxy (or a reverse proxy) without requiring `AUTH_URL`.

**Header.** `UserButton` reads the session on the server inside `<Suspense>`, keeping the rest of the layout prerenderable.

## Testing

The suite uses Vitest 5, React Testing Library and `@testing-library/jest-dom` with the `jsdom` environment (server files declare `// @vitest-environment node`).

```bash
npm test                 # single run
npm run test:watch       # watch mode
npm run test:coverage    # coverage (report in coverage/, git-ignored)
```

| Folder | Coverage |
|---|---|
| `tests/lib/` | utilities, formatting, serialization, domain errors, env, schemas, logger (targets per environment), action helpers |
| `tests/lib/data/` | pagination, `runQuery` and product/user queries (Prisma and `next/cache` mocked) |
| `tests/lib/services/` | user rules (queries and bcrypt mocked) |
| `tests/lib/actions/` | authentication server actions (service and Auth.js mocked) |
| `tests/lib/observability/` | startup env validation and error logging without sensitive headers |
| `tests/auth.test.ts`, `tests/proxy.test.ts` | Auth.js configuration (`trustHost`, `authorize`, callbacks) and `x-request-id` propagation |
| `tests/lib/env-modules.test.ts` | `lib/env/public.ts` and `lib/env/server.ts` loaded against stubbed environments (`vi.stubEnv` + `vi.resetModules`) |
| `tests/app/` | every App Router file: layouts, home page, product page (`generateMetadata`, stock states, `notFound()`), auth pages, Auth.js route handler, `loading`, `error`, `global-error` and `not-found` |
| `tests/hooks/` | `useCallbackUrl`, `useMounted` |
| `tests/components/` | forms, authentication, brand, product, feedback, navigation, header/menu and async Server Components (called as functions with `auth`/`connection` mocked) |

Setup: `vitest.config.mts` resolves the `@/` alias natively (`resolve.tsconfigPaths`), replaces `server-only` with an empty module and processes `next-auth` through Vite. `tests/setup.ts` registers the jest-dom matchers and sets minimal variables (fake `DATABASE_URL`, `fatal`-only logs and no file). `tests/factories.ts` provides `buildProduct()` and `buildFormData()`.

Async Server Components cannot be rendered directly by React Testing Library; tests call them as functions (`render(await UserButton())`) with the request APIs mocked.

## Logging

The logger lives in `lib/logger.ts` (Pino) and is used on the server only. Each module gets a child logger with `getLogger("module")`, which adds the `module` field (`auth`, `user.actions`, `user.service`, `data`, `prisma`, `http`, `server`, `seed`). The `measure(log, operation, fn)` helper logs the duration (`durationMs`, `debug` level) and, on failure, the error with its stack trace. The `LOG_*` variables are validated by `parseLogEnv`.

### Targets

| Target | Format | When |
|---|---|---|
| Console | Colorized, human-readable (pino-pretty) | Development, or production with `LOG_PRETTY=true` |
| `stdout` | JSON (one line per event) | Production (Vercel, `next start`, containers) |
| `artefatos/logs/app.log` | JSON (one line per event) | **Local development only**: `NODE_ENV !== "production"` and `!process.env.VERCEL` (disable with `LOG_TO_FILE=false`; off in tests) |

In production the app never writes to the file system, which avoids `EROFS` on read-only deployments; log collection is left to the platform (Vercel Logs, Docker, systemd). The decision is isolated in the pure `resolveLogTargets` function (`lib/logger.ts`), covered by tests. The `artefatos/logs/` directory is created recursively on the first write in development and is listed in `.gitignore`.

### What is logged

- **Requests** (`proxy.ts`): method, path, whether it is a prefetch or a server action, and a `requestId`. The id is also returned in the `x-request-id` header so logs can be correlated with responses.
- **Server start** (`instrumentation.ts`): environment validation (failures logged as `fatal`), Node.js version, PID, log level and file path (`null` when disabled).
- **Unhandled errors** (`instrumentation.ts`, `onRequestError`): render, route, server action and proxy errors, with stack trace, `digest`, route and render type.
- **Authentication** (`auth`, `user.actions`, `user.service`): sign-in attempts (success and failure), fields that failed validation (without values), sign-up, duplicated e-mail and sign-out.
- **Database** (`data`, `prisma`): name, non-sensitive parameters and duration of each operation (`debug`); expected failures as `warn`; unexpected failures with stack trace (`error`); warnings and errors emitted by Prisma.

### Data protection

- `password`, `confirmPassword`, tokens and the `cookie`/`authorization` headers are replaced with `[REDACTED]`.
- E-mails are logged masked (`jo***@example.com`) through `maskEmail()`.
- Error messages shown to users go through `formatError()` (`lib/errors.ts`), which never exposes internal details.

### Reading the file

```bash
tail -f artefatos/logs/app.log | npx pino-pretty            # follow, formatted
grep '"level":50' artefatos/logs/app.log | npx pino-pretty  # errors only
grep '"requestId":"<id>"' artefatos/logs/app.log            # events of one request
```

## Local artifacts (`artefatos/`)

Everything generated locally during development lives in a single folder that is listed in `.gitignore` (like `coverage/` and `.vercel/`) and never pushed to the remote repository:

| Folder | Content |
|---|---|
| `artefatos/relatorios/` | Field journals and audit/execution reports, numbered chronologically (`NN-description-YYYY-MM-DD.md`) |
| `artefatos/logs/` | Pino `app.log` in local development |
| `artefatos/analise_do_codigo/` | Technical dossier of the source code |

File names use lower-case ASCII, hyphens or underscores only. ESLint ignores the folder. Local tooling folders (`.agents/`, `.claude/`, `.windsurf/`) and `skills-lock.json` are git-ignored as well.

## Conventions

- Imports use the `@/` alias (project root): external packages first, then internal modules.
- Server actions live in `lib/actions/*.actions.ts` with `"use server"`, only orchestrate (validation, service, error translation) and return an `ActionState` instead of throwing to the UI.
- Business rules live in `lib/services/*.service.ts`; Prisma access lives in `lib/data/*.queries.ts`, always through `runQuery`, returning serialized objects. Pages and components never import `db/prisma`.
- Form types are derived from the Zod schemas (`z.infer`, `keyof`), never redeclared by hand.
- Navigation links styled as buttons use `ButtonLink`; the logo uses `AppLogo`; product grids use `ProductGrid`.
- Files imported by code go in `assets/`; `public/` only holds files that must be reachable by a fixed URL.
- Code comments (JSDoc and inline) are written in English.
- Links and redirects use `ROUTES`/`productPath()` (`lib/constants/routes.ts`), never loose strings.
- Environment variables are read through `lib/env/*`, never directly from `process.env` in app modules.
- Code that depends on Node.js or Prisma must not be imported by `"use client"` components (guarded by `server-only`).
- Tests live in `tests/`, mirroring the source tree.
- Components in `components/ui/` are generated by shadcn; customizations go in `components/shared/`.
- Components that read cookies, headers or the session must sit inside `<Suspense>` and call `await connection()` before using non-deterministic APIs (a Cache Components requirement).

## Database

```bash
npx prisma migrate dev --name <description>   # new migration in development
npx prisma migrate deploy                     # apply migrations in production
npx prisma studio                             # inspect data
```

The client is generated into `lib/generated/prisma` (git-ignored) on every `npm install`.
