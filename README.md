# TaskPlus — Frontend (admin panel)

Website / admin panel for TaskPlus: daily work log, clients, orders, payments and share
distribution for the company's internal staff.

**Stack:** Next.js 16 (App Router), React 19, TypeScript (strict), TanStack Query,
Tailwind CSS v4, shadcn/ui (Radix, Nova preset), react-hook-form + Joi.

## Requirements

| Tool    | Version  | Check with |
| ------- | -------- | ---------- |
| Node.js | 26.5.0   | `node -v`  |
| npm     | 12.2.2   | `npm -v`   |

```bash
node -v   # v26.5.0
npm -v    # 12.2.2
```

The Node version is pinned in `.nvmrc` — run `nvm use` to switch to it.

## Getting started

```bash
cp .env.example .env.local   # set BACKEND_URL, e.g. http://192.168.0.104:3000
npm install
npm run dev                  # http://localhost:3000
```

### Backend connection

The browser never calls the backend directly. `next.config.ts` proxies `/api/*` to
`BACKEND_URL`, so the `SameSite=Strict` refresh cookie stays first-party. Restart
`npm run dev` after changing `BACKEND_URL`.

The backend has a CORS allowlist and rejects unknown origins with `403 Origin not allowed`
(the browser sends `Origin` even through the proxy). Ask the backend owner to allow the
exact address you open the frontend with, for example `http://localhost:3000` and, when
opening it from another device, `http://<this machine's LAN IP>:3000`.

Auth follows the backend handoff: access token in memory only, refresh on app start and
on any 401 (one shared request, serialized across tabs), `X-Client-Source: web` on every
request, and UI visibility driven by `user.permissions` (never by role names).

| Script              | What it does                          |
| ------------------- | ------------------------------------- |
| `npm run dev`       | Dev server                            |
| `npm run build`     | Production build                      |
| `npm run lint`      | ESLint                                |
| `npm run lint:fsd`  | Steiger — checks FSD layer/import rules |
| `npm run typecheck` | TypeScript, no emit                   |

## Versioning

The app version is the `"version"` field in `package.json` (currently **0.1.0**, semver).
It is inlined at build time and shown at the bottom of the sidebar (`v0.1.0`).

| Script                  | What it does                                  |
| ----------------------- | --------------------------------------------- |
| `npm run version:show`  | Print the current app version                 |
| `npm run release:patch` | Bug fixes: `0.1.0 → 0.1.1`                    |
| `npm run release:minor` | New features: `0.1.0 → 0.2.0`                 |
| `npm run release:major` | Breaking changes: `0.1.0 → 1.0.0`             |

The `release:*` scripts run `npm version`, which updates `package.json` and
`package-lock.json`, commits them and creates a git tag (`v0.1.1`). The working tree must be
clean. Push the tag with `git push --follow-tags`.

## Project structure — Feature-Sliced Design (v2.1)

Next.js routing lives in the root `app/` folder and contains **no logic**: every route file
only re-exports from an FSD layer in `src/`. The FSD `app` and `pages` layers are prefixed with
`_` so they do not collide with the Next.js folder names.

```text
app/                      Next.js App Router — routing only
  layout.tsx              root html + providers + global styles
  login/page.tsx          → @/_pages/login
  (panel)/layout.tsx      → @/_app/layouts (sidebar shell)
  (panel)/<screen>/page.tsx → @/_pages/<screen>
src/
  _app/                   FSD app layer: app-wide setup
    providers/            QueryClient, theme, tooltip, toaster
    layouts/              AppShell (sidebar + top bar), navigation
    styles/globals.css    Tailwind + theme tokens
  _pages/                 FSD pages layer: one slice per screen (TZ §4.1)
    <screen>/
      ui/                 page components
      model/ api/ lib/    added when the page needs them
      index.ts            public API — the only file others may import
  shared/                 FSD shared layer: no business logic
    ui/                   shadcn/ui kit (one file = one module) + small generic UI
    lib/                  generic helpers (cn, hooks)
    api/                  API client, transport types (DTOs)
    config/               env, route constants
```

### Rules

- **Import only downward:** `_app → _pages → features → entities → shared`. No imports between
  slices of the same layer.
- **Public API:** import a slice only through its `index.ts` (`@/_pages/orders`, never
  `@/_pages/orders/ui/OrdersPage`). Each `shared/ui/*` and `shared/lib/*` file is its own
  module (`@/shared/ui/button`, `@/shared/lib/format-date`), matching how shadcn/ui generates
  components. `shared/api`, `shared/auth` and `shared/config` are imported through their
  `index.ts`.
- **Pages first:** new code goes into the page that uses it. Move it down to `features/` or
  `entities/` only when it is reused right now, changes for its own reasons, and has one focused
  job. Those layers are created when the first such case appears, not in advance.
- **No business logic in `shared/`.** Share calculation and permissions live on the backend
  (TZ §7.3); the frontend only displays results.
- Name files by domain (`model/order.ts`), not by role (`types.ts`, `utils.ts`).

`npm run lint:fsd` enforces most of this.
