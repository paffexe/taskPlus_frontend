# Translations Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Move every piece of interface text into `messages/uz.json`, served by next-intl. The
language comes from a per-browser cookie, and pages stay prebuilt.

**Architecture:** All routes move into a hidden `app/[locale]/` folder. `proxy.ts` rewrites
`/orders` to `/uz/orders` internally based on the `NEXT_LOCALE` cookie (next-intl,
`localePrefix: "never"`). Server code gets the language from `next/root-params`. Components use
typed keys through `useTranslations` / `getTranslations`. The text is moved one FSD layer at a
time, and a checker script proves each layer has no hardcoded Uzbek text left.

**Tech Stack:** Next.js 16.4 (Cache Components on), React 19, next-intl 4.17, TypeScript,
Vitest (new, unit tests only), the TypeScript compiler API (for the checker).

**Spec:** `docs/superpowers/specs/2026-12-10-translations-design.md`

## Global Constraints

- **Uzbek text:** today's Uzbek text must come out character-for-character the same: same
  words, same `ʻ`/`ʼ` letters, same “ ” quotes, same no-break spaces.
- **Sentences:** each sentence is one message, with `{placeholders}` for values. Never glue a
  sentence together from pieces (`${name}ning …`, `${n} ta …`).
- **Language codes:** `uz` (default), later `uz-Cyrl` and `ru`. Only `uz` gets a messages file
  in this plan.
- **Cookie:** `NEXT_LOCALE`, `path=/`, `max-age=31536000`, `samesite=lax`.
- **URLs:** never contain the language (`localePrefix: "never"`).
- **Toasts:** show the message only, with no description line (standing rule).
- **FSD:** the i18n setup lives in `src/shared/i18n`, the picker in
  `src/features/switch-language`, and imports go only through each slice's `index.ts`.
  `npm run lint:fsd` and `npm run lint` must pass.
- **Commits:** do not commit, push or bump the version. The user commits. Never add a
  Co-Authored-By line.
- **Dev server:** do not stop or restart the user's dev server on :3000. Use `npm run build`
  to check. It builds into `.next`, separate from the dev server's `.next/dev`.
- **Next.js docs:** read the relevant guide in `node_modules/next/dist/docs/` before using a
  Next.js API (AGENTS.md).

## Review Focus

1. **ICU special characters in messages.** An ASCII `'`, `{` or `}` inside a `uz.json` value is
   ICU syntax and would quietly change the text. Pinned by the `uz.json` hygiene test in Task 2.
2. **Signed-out visitors and the login page after the proxy change.** `/orders` with no
   session cookie must still redirect to `/login?…`, `/login` must load, and `/` must still
   redirect to the dashboard. Pinned by the curl checks in Task 2.
3. **A cookie naming a language that doesn't exist** (`NEXT_LOCALE=en`, or a language removed
   later) must give Uzbek, not a 404 or a crash. Pinned by the curl checks in Task 2.
4. **Pages quietly becoming per-request renders.** Any server-side cookie or header read would
   undo approach B. Pinned by the build-output check in Task 2, repeated in Task 9.
5. **Text with values in it**, such as counts and names (`{count} ta loyiha oʻtkazildi`), must
   become one placeholder message. Uzbek output stays the same, and Russian plurals stay
   possible. Pinned by the checker's Uzbek-word rule (Task 1) and the baseline comparison
   (Task 9).

---

## Migration procedure (used by Tasks 3–8)

For a task covering paths `P`:

1. Run `npm run lint:i18n -- P`. Expect: FAIL, listing the findings.
2. For every finding, add the text to `messages/uz.json` and replace it in code:
   - **Keys:** nest under the slice name, then by meaning, in camelCase:
     `orders.list.empty`, `orders.status.NEW`, `shared.errors.network`. Enum values keep their
     backend spelling as the key.
   - **Client components:** `const t = useTranslations("orders")`, then `t("list.empty")`.
   - **Server components and metadata:** `const t = await getTranslations("orders")`. Replace a
     static `export const metadata` with
     `export async function generateMetadata(): Promise<Metadata>` that returns
     `{ title: t("title") }`.
   - **Values in a sentence:** `"movedProjects": "{count} ta loyiha oʻtkazildi"` →
     `t("movedProjects", { count })`. For a name plus suffix:
     `"{name}ning barcha ochiq soʻrovlari ({count} ta) yangi menejerga oʻtadi. …"`.
   - **Sentences with markup inside** (a bold name mid-sentence): use
     `t.rich("key", { b: (c) => <span className="font-medium">{c}</span> })` with
     `<b>…</b>` in the message.
   - **Label maps** like `orderStatusLabels: Record<OrderStatus, string>`: delete the map.
     Callers use `t(\`status.${status}\`)` with `useTranslations("orders")`. The key union
     must type-check.
   - **Error helpers** (`getXxxError(error: unknown): string`): change the return type to
     `MessageKey` (Task 2). Keep the English backend message as the map's property name and
     put a key as the value. The caller does `const t = useTranslations(); t(getXxxError(e))`.
   - **Shared constants** like `NETWORK_ERROR_TEXT`: replace them with keys under
     `shared.errors.*` and delete the constants once nothing imports them.
   - A string the user never sees (a log message, or a comparison against a backend message
     such as `"Origin not allowed"`): leave it in code and mark the line above with
     `// i18n-ignore`.
3. Run `npm run lint:i18n -- P`. Expect: PASS (no findings).
4. Run `npm run typecheck && npm run lint && npm run lint:fsd && npm test`. Expect: all exit 0.
5. Run `npm run build`. Expect: success.
6. Browser check: open the pages listed in the task on the user's :3000 dev server. Do not
   restart it. If it doesn't pick up the changes, start `next start -p 3000` from the build only
   with the user's OK. Confirm with `get_page_text` that the text matches the previous version.
   Look for no raw keys like `orders.list.empty`, and no console errors such as
   `MISSING_MESSAGE` or `FORMATTING_ERROR`.

---

### Task 1: Untranslated-text checker and test runner

**Files:**
- Create: `vitest.config.ts`, `scripts/check-i18n.mjs`, `scripts/check-i18n.test.mjs`
- Modify: `package.json` (devDependency `vitest`; scripts `"test": "vitest run"` and
  `"lint:i18n": "node scripts/check-i18n.mjs"`)
- Create (temporary, deleted in Task 9): `scripts/.i18n-baseline.json`

**Interfaces:**
- Produces: `findUntranslated(source: string, fileName: string): { line: number; text: string }[]`.
  CLI: `node scripts/check-i18n.mjs [--dump] [--baseline <file>] <paths...>`. It exits 1 when
  it finds anything. `--dump` prints every finding's text as a JSON array. `--baseline <file>`
  checks that each baseline text exists among the `messages/uz.json` values. Before comparing,
  it rewrites every `${…}` and `{…}` in both to `{}`. It prints the texts that are missing and
  exits 1 if there are any.

- [ ] **Step 1: Write the failing tests** in `scripts/check-i18n.test.mjs`. Each one calls
  `findUntranslated(src, "x.tsx")`:
  - `<p>Yangi buyurtma</p>` → 1 finding, text `Yangi buyurtma`
  - `toast.success("Saqlandi")` → 1 (a capitalized word)
  - `` `${n} ta loyiha` `` → 1 (Uzbek word `ta`)
  - `"Oʻchirish"` → 1 (contains `ʻ`)
  - `import x from "Abc"`, `<div className="Flex">`, `cn("Abc")`,
    `{ "Order is closed": k }` (a property name), `type T = "Yangi"`, `"use client"`,
    `e.key === "Enter"`, `"NEW"`, `"Asia/Tashkent"` → 0
  - `// i18n-ignore` on the line above `"Origin not allowed"` → 0
- [ ] **Step 2:** Run `npm test`. Expect: FAIL (module not found).
- [ ] **Step 3:** Implement `findUntranslated` with `typescript`'s `createSourceFile`. Flag:
  - `JsxText` that contains `\p{L}`.
  - String or template text that matches any of:
    - `/[ʻʼ]/`
    - the Uzbek word list
      `/(^|[^\p{L}])(va|yoki|ta|uchun|bilan|emas|yoʻq|kiriting|tanlang|boʻlmaydi|qilindi|topilmadi)(?=[^\p{L}]|$)/iu`
    - `/^\p{Lu}\p{Ll}/u` (a capitalized word)

  Skip:
  - import/export specifiers
  - property-name positions
  - literal types
  - directive prologues
  - `className` attribute values
  - arguments to `cn` and `cva`
  - the key names `Enter`, `Escape`, `Tab`, `Backspace`, `Delete` and `Arrow*`
  - lines whose previous line is `// i18n-ignore`

  The CLI walks `.ts` and `.tsx` files under the given paths, skipping `*.test.*`.
- [ ] **Step 4:** Run `npm test`. Expect: PASS.
- [ ] **Step 5:** Run `npm run lint:i18n -- src app`. Expect: FAIL with several hundred
  findings. Review them for false positives: either fix the skip rules or note expected
  `// i18n-ignore` lines.
- [ ] **Step 6:** Run `node scripts/check-i18n.mjs --dump src app > scripts/.i18n-baseline.json`.
  Expect: a JSON array of today's Uzbek text.

### Task 2: next-intl setup and the hidden language folder

**Files:**
- Create:
  - `src/shared/i18n/routing.ts`
  - `src/shared/i18n/load-messages.ts`
  - `src/shared/i18n/load-messages.test.ts`
  - `src/shared/i18n/request.ts`
  - `src/shared/i18n/index.ts`
  - `global.d.ts`
  - `messages/uz.json`
- Move (`git mv`, contents unchanged except the layout):
  - `app/layout.tsx` → `app/[locale]/layout.tsx`
  - `app/page.tsx` → `app/[locale]/page.tsx`
  - `app/login` → `app/[locale]/login`
  - `app/(panel)` → `app/[locale]/(panel)`
- Keep: `app/favicon.ico`
- Modify: `next.config.ts`, `proxy.ts`, `package.json` (dependency `next-intl@^4.17`)

**Interfaces:**
- Produces:
  - `routing.ts`:
    - `routing` = `defineRouting({ locales: ["uz"], defaultLocale: "uz", localePrefix: "never", localeCookie: { name: "NEXT_LOCALE", maxAge: 31536000 } })`
    - `type Locale = (typeof routing.locales)[number]`
    - `LOCALE_COOKIE = "NEXT_LOCALE"`
    - `localeNames: Record<Locale, string>` = `{ uz: "Oʻzbekcha" }`. Each language's name is
      written in that language and is never translated.
  - `load-messages.ts`:
    - `mergeMessages<T>(base: T, override: unknown): T` does a deep merge. A key the override
      leaves out keeps the base value.
    - `loadMessages(locale: Locale): Promise<Messages>` imports `messages/<locale>.json` and
      merges it over `uz.json`.
  - `index.ts` exports `routing`, `Locale`, `LOCALE_COOKIE`, `localeNames` and
    `type MessageKey = MessageKeys<Messages, NestedKeyOf<Messages>>` (from `next-intl`).
  - `global.d.ts` augments `next-intl`'s `AppConfig` with `Locale` and
    `Messages: typeof import("./messages/uz.json")`.

- [ ] **Step 1: Write the failing tests** in `load-messages.test.ts`:
  - `mergeMessages({a:{b:"x",c:"y"}}, {a:{b:"z"}})` equals `{a:{b:"z",c:"y"}}`.
  - Hygiene: every string value in `messages/uz.json` matches none of `/'/`, `/\{(?![a-zA-Z]+[},])/`, or an unmatched `}`.
  - `uz.json` parses and is an object.
- [ ] **Step 2:** Run `npm test`. Expect: FAIL.
- [ ] **Step 3:** Implement the files above. Then wire up the rest:
  - **`request.ts`** is `getRequestConfig`. It reads `locale` from `next/root-params`. If
    `hasLocale(routing.locales, value)` is false it uses `routing.defaultLocale`. It returns
    `{ locale, messages: await loadMessages(locale) }`.
  - **`app/[locale]/layout.tsx`** awaits `locale()` from `next/root-params` for `<html lang>`.
    It wraps `<Providers>` in `<NextIntlClientProvider>` and exports
    `generateStaticParams = () => routing.locales.map((locale) => ({ locale }))`.
  - **`next.config.ts`** wraps the exported config with
    `createNextIntlPlugin("./src/shared/i18n/request.ts")`.
  - **`proxy.ts`** keeps the existing sign-in redirect first. Otherwise it returns
    `createMiddleware(routing)(request)`. The matcher becomes
    `["/((?!api/|_next/|.*\\.[^/]+$).*)"]`: `/login` is now matched, and the code still lets
    it through without a session.
  - **`messages/uz.json`** starts as `{ "shared": {} }`.
- [ ] **Step 4:** Run `npm test && npm run typecheck && npm run lint && npm run lint:fsd`.
  Expect: all exit 0.
- [ ] **Step 5:** Run `npm run build`. In the route list, expect the `/[locale]/…` pages marked
  as prerendered or partially prerendered, not `ƒ (Dynamic)`. The routes must be the same as
  before, each now under `/[locale]`.
- [ ] **Step 6:** With the build running on a free port (`npx next start -p 3100`, stopped
  afterwards), run curl and expect:
  - `/orders` with no cookies → 307 to `/login?…`
  - `/login` → 200 and `<html lang="uz"`
  - `/favicon.ico` → 200
  - `/` with the session-hint cookie → redirects to `/dashboard`
  - `/orders` with `NEXT_LOCALE=en` and the session-hint cookie → 200 and `lang="uz"`

  The backend rejects this port, so check only routing and status codes, not data.

### Task 3: Move `src/shared` text, and date picker month names per language

**Files:**
- Modify: everything under `src/shared` that the checker lists. That includes
  `src/shared/api/error-text.ts`, `src/shared/ui/date-picker.tsx` and `src/shared/ui/calendar.tsx`.
- Modify: `messages/uz.json` (namespace `shared`).

**Interfaces:**
- Consumes: `MessageKey`, `Locale` (Task 2).
- Produces: `shared.errors.{network,server,tooManyRequests,forbidden,grantRule,unknownPermission}`
  replace the `*_TEXT` constants. Later tasks import the keys instead of the constants.
  `getDateFnsLocale(locale: Locale): DayPickerProps["locale"]` lives in
  `src/shared/ui/date-picker.tsx` and maps `uz` to `react-day-picker/locale`'s `uz`. It is
  written as a lookup table, so `uz-Cyrl` and `ru` become one line each later.

- [ ] Follow the **Migration procedure** with `P = src/shared`. The date picker reads
  `useLocale()` and passes `getDateFnsLocale(locale)`. Keep the existing month-name formatter
  for Uzbek.
- [ ] Browser check: a page with a date picker (Orders → the new-order form). Month names and
  day names must be unchanged. Also check a list page's pagination and empty-state text.

### Task 4: Move `src/entities` text

**Files:** `src/entities/**` (status labels and badges for orders, scheduled payments,
transactions, managers), plus `messages/uz.json`.

**Interfaces:** Produces the namespaces `orders.status.*`, `scheduledPayments.status.*` and
`transactions.*` labels, keyed by the enum values. Each `*Labels` map is deleted, and the
pages that used it switch to `t()` in this same task, so the build stays green.

- [ ] Follow the **Migration procedure** with `P = src/entities`. Also fix every caller of a
  deleted label map, which the typecheck will list.
- [ ] Browser check: Orders list (status badges, deadline text), Transactions list (amounts,
  payment split).

### Task 5: Move `src/features` text

**Files:** `src/features/manage-scheduled-payment/**`, `src/features/manage-transaction/**`,
`src/features/pin-project/**`, plus `messages/uz.json`.

- [ ] Follow the **Migration procedure** with `P = src/features`. `getTransactionError`,
  `getScheduleError` and `getDueError` now return `MessageKey`. `getDueError` returns
  `MessageKey | null`.
- [ ] Browser check: open the transaction form and the scheduled-payment form. Submit an
  invalid amount to see a validation message. Pin and unpin a project.

### Task 6: Move the app shell, login, account and the smaller pages

**Files:**
- `src/_app/**`, including the sidebar labels in `navigation.ts`: each `title` becomes a key.
  `AppShell` translates it.
- `src/_pages/{login,account,audit-log,balances,dashboard,reports,tasks,transactions}/**`
- `messages/uz.json`

- [ ] Follow the **Migration procedure** with `P` set to those paths. Their `config/metadata.ts`
  files become `generateMetadata`.
- [ ] Browser check: the sidebar (every group, item and tooltip when collapsed), the browser
  tab title on 3 pages, `/login` (signed out, in a private window or with the cookie cleared),
  `/account`, `/transactions`, `/balances`.

### Task 7: Move orders, clients and projects

**Files:** `src/_pages/{orders,clients,projects}/**`, including the error helpers
(`order-error.ts`, `client-error.ts`), plus `messages/uz.json`.

- [ ] Follow the **Migration procedure** with `P` set to those paths.
- [ ] Browser check:
  - an order's detail page and its sub-tabs (team, schedule, payments, history)
  - the "move back" dialog
  - a client's detail page
  - the project manager dialog. Check that its "{count} ta loyiha oʻtkazildi" toast and the
    "Barcha loyihalar (yana {hidden} ta)" link read exactly as before.
  - one backend error: change an order's currency when it has payments → the same Uzbek message.

### Task 8: Move change requests, scheduled payments, services, employees and settings

**Files:**
`src/_pages/{change-requests,scheduled-payments,services,employees,settings}/**`, plus
`messages/uz.json`.

- [ ] Follow the **Migration procedure** with `P` set to those paths.
- [ ] Browser check:
  - the change request detail page and its manager dialog (the `{name}ning …` sentence)
  - the schedule list
  - the services list
  - an employee's detail page
  - every page under Settings (roles and permissions, logins, shares, order parts, project
    statuses, service categories)

### Task 9: Language picker and final checks

**Files:**
- Create:
  - `src/features/switch-language/ui/LanguageSwitcher.tsx`
  - `src/features/switch-language/model/set-locale-cookie.ts`
  - `src/features/switch-language/model/set-locale-cookie.test.ts`
  - `src/features/switch-language/index.ts`
- Modify: the sidebar user menu in `src/_app/layouts/AppShell.tsx`, and the login page in
  `src/_pages/login/ui/*`.
- Delete: `scripts/.i18n-baseline.json`

**Interfaces:**
- Consumes: `routing`, `Locale`, `LOCALE_COOKIE`, `localeNames` (Task 2).
- Produces:
  - `localeCookieString(locale: Locale): string` returns
    `"NEXT_LOCALE=<locale>; path=/; max-age=31536000; samesite=lax"`.
  - `<LanguageSwitcher />` renders nothing when `routing.locales.length < 2`. Otherwise it is
    a menu listing `localeNames`. Choosing a language sets `document.cookie` to
    `localeCookieString(l)` and calls `window.location.reload()`.

- [ ] **Step 1:** Write the failing test: `localeCookieString("uz")` equals
  `"NEXT_LOCALE=uz; path=/; max-age=31536000; samesite=lax"`. Run `npm test` and expect FAIL.
- [ ] **Step 2:** Implement it. Run `npm test` and expect PASS. Add `<LanguageSwitcher />`
  next to the user menu in `AppShell` and under the login form.
- [ ] **Step 3:** Run `npm run lint:i18n -- src app`. Expect: PASS for the whole tree.
- [ ] **Step 4:** Run `node scripts/check-i18n.mjs --baseline scripts/.i18n-baseline.json`.
  Expect: no missing texts. Any missing text means some wording changed. Fix it in
  `uz.json`, then delete the baseline file.
- [ ] **Step 5:** Run `npm test && npm run typecheck && npm run lint && npm run lint:fsd && npm run build`.
  Expect: all pass, and the `[locale]` pages are still not `ƒ (Dynamic)`.
- [ ] **Step 6: Temporary fallback check, not kept.**
  1. Add `"ru"` to `routing.locales` and `localeNames` (`"Русский"`), and create
     `messages/ru.json` with two keys, one sidebar title and one order status.
  2. Build and start a production server on a free port, after asking the user if :3000 is
     needed.
  3. Check that the picker appears and that choosing Русский reloads the page. Those two keys
     should show in Russian and everything else in Uzbek, with no raw keys. The address bar
     URL must not change.
  4. Remove the temporary changes, and confirm with `git status` that they're gone.
- [ ] **Step 7:** Report to the user what changed, the results of each check, and anything
  left to `// i18n-ignore`.
