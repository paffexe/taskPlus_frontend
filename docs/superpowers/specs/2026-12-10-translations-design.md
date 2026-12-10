# Translations (Uzbek Latin, Uzbek Cyrillic, Russian) — design

## Intent

Today every piece of interface text is written in Uzbek (Latin) directly in the code: about
730 strings across roughly 190 files. TaskPlus may later add **Uzbek Cyrillic** and **Russian**.
This project moves all interface text into one translation file per language. Adding a language
then becomes "add a JSON file and translate it", with no code changes.

## Goals

- All interface text lives in `messages/uz.json` and the components use keys from it. That
  covers labels, buttons, toasts, dialogs, empty states, page titles and backend error
  translations.
- Each browser can pick its own language. The choice is saved in a cookie and is remembered
  only in that browser.
- A misspelled or missing key is a type error (`npm run typecheck` fails).
- After the move, the app looks and reads exactly as it does today in Uzbek Latin.
- Adding `uz-Cyrl.json` or `ru.json` later needs no code changes except listing the language.

## Non-goals

- Writing the Uzbek Cyrillic or Russian translations themselves. Only the Uzbek Latin file is
  filled in this project.
- Saving the language on the user's account. The user decided that per browser is enough.
- Language in the URL (`/ru/orders`). This is an admin panel behind a login, so there's no
  need for it.
- Changing how dates and money look. `DD.MM.YYYY` and `5 000 000 UZS` are the same in all
  three languages.
- Translating data from the backend, such as service names or project names.

## Anti-goals (a failure even if it works)

- Any visible change to today's Uzbek text: a word changed, a typo introduced, or a string
  falling back to a raw key like `orders.status.new`.
- Sentences glued together from pieces (`${name}ning …`, `${n} ta …`). These can't be
  translated into Russian. Each sentence must be one message with placeholders.
- Pages flashing in one language and then switching to another on load.

## Constraints

- Next.js 16.4 (App Router; `proxy.ts` replaces middleware) and React 19, with
  `cacheComponents`, `partialPrefetching` and instant-navigation checks on. Pages must stay
  prebuilt.
- The project uses Feature-Sliced Design (FSD) and is checked with `npm run lint:fsd`
  (steiger). The setup code belongs in `src/shared`.
- 170 files are client components; 11 pages export a static `metadata` title.
- The date picker passes date-fns's `uz` locale and its own month names.
- Standing rules: toasts show the message only. Don't commit unless asked.

## Approaches

| Approach | Trade-offs |
|---|---|
| **next-intl** (picked) | Built for the Next.js App Router. It works in both server and client components, has typed keys, and handles Russian plural forms (1 заказ / 2 заказа / 5 заказов) through ICU messages. It supports a cookie-only setup without URL prefixes. Version 4.17 declares Next 16 support. |
| react-i18next | Widely used, but built for client-side apps. Server components and metadata need extra wiring, and typed keys take more setup. |
| Our own typed TS dictionaries | No dependency. But we'd have to build plurals, placeholders and server/client loading ourselves, and translators would edit TypeScript instead of JSON. |

next-intl was my recommendation, and the user didn't object.

## Design

### Languages

| Code | Language | Status |
|---|---|---|
| `uz` | Uzbek (Latin) | Default. Filled in by this project. |
| `uz-Cyrl` | Uzbek (Cyrillic) | Added later. |
| `ru` | Russian | Added later. |

The list of available languages lives in one place: `src/shared/i18n/config.ts`. Only languages
that have a messages file are listed.

### Files

```
messages/
  uz.json                      ← every Uzbek Latin string, nested by area
app/
  favicon.ico                  ← stays at the top
  [locale]/                    ← hidden language folder (never shown in the URL)
    layout.tsx                 ← root layout (moved from app/layout.tsx)
    page.tsx, login/, (panel)/ ← every existing route, moved down one level unchanged
src/shared/i18n/
  routing.ts                   ← defineRouting: locales, default, localePrefix "never", cookie
  request.ts                   ← getRequestConfig: locale from next/root-params, loads messages
  load-messages.ts             ← merges a language's file over uz.json (fallback)
  index.ts                     ← public API of the slice
src/features/switch-language/  ← the language picker UI
```

`next.config.ts` is wrapped with `createNextIntlPlugin("./src/shared/i18n/request.ts")`.

### Where the language comes from

*(Approach B, chosen by the user on 2026-12-10 over reading the cookie in the layout, because
the project runs Next.js Cache Components with instant navigation, and a cookie read in the
root layout would turn every page into a per-request render.)*

1. The user opens `/orders`. `proxy.ts` first does its existing sign-in check, then hands the
   request to next-intl's middleware. With `localePrefix: "never"`, that middleware reads the
   `NEXT_LOCALE` cookie and **rewrites** the request internally to `/uz/orders` (or `/ru/orders`).
   The address bar still shows `/orders`.
2. With no cookie, the browser's language list (`Accept-Language`) picks among the available
   languages, and anything else falls back to `uz`. *(My call: with only `uz` available, this
   always gives `uz`. Once Russian exists, a browser set to Russian would see Russian on its first
   visit until the user picks a language.)*
3. `app/[locale]/layout.tsx` is the root layout. It lists every language in
   `generateStaticParams`, so each page is prebuilt once per language and stays instant. It sets
   `<html lang>` and wraps the app in `NextIntlClientProvider`.
4. `request.ts` reads the language from `next/root-params`, which is available by default in
   Next.js 16.3 and later. It then loads that language's messages. Every other language is merged
   on top of `uz.json`, so a missing key shows the Uzbek text, never a raw key.
5. Because the language is decided before the page renders, it never flashes in the wrong
   language.

### Changing the language

The language picker writes the `NEXT_LOCALE` cookie in the browser (`path=/`, one-year
`max-age`, `samesite=lax`). It then reloads the page, and the proxy rewrites to the new language.
A full reload is used instead of `router.refresh()` so that no page prebuilt in the old language
stays in the client cache. The picker appears on the login page and in the sidebar's user menu.
It is hidden while only one language exists.

The next-intl cookie setting uses the same name and a one-year `maxAge`. Its default is a cookie
that ends when the browser closes.

### Messages

- **Keys** are nested by FSD slice and then by meaning, for example `orders.status.NEW`,
  `orders.errors.orderClosed`, `shared.errors.network` and `employees.form.fullName`.
- **Components:** client components use `useTranslations("orders")`. Server code and metadata
  use `getTranslations`. The 11 static `metadata` exports become `generateMetadata` functions.
- **Placeholders and plurals:** text with numbers or names becomes one ICU message, for example
  `"movedProjects": "{count} ta loyiha oʻtkazildi"`. In Uzbek the plural form doesn't change,
  but Russian translators can later write
  `{count, plural, one {...} few {...} many {...}}` without any code change.
- **Lists of labels**, such as `orderStatusLabels` and the backend-error lookup tables (about
  16), keep their shape. The map now goes from the backend's English message to a message key
  instead of to Uzbek text, and the screen translates the key.
- **Error helpers** like `getTransactionError(error)` and `getManagerError(error)` are plain
  functions outside React. *(My call.)* They return a typed message key instead of a sentence,
  and the calling component passes the key to `t()`. That keeps the helpers free of hooks and
  makes them easy to test.
- **Typed keys:** a `global.d.ts` file declares `AppConfig.Messages = typeof uz.json`.
  `uz.json` is the source of truth.

### Dates

The date picker's date-fns locale and month names come from the active language: `uz`, `uzCyrl`
or `ru` from `date-fns/locale`. The `DD.MM.YYYY` date format doesn't change.

### How the move happens

The move goes one FSD slice at a time:

1. Set up the infrastructure and move `shared`.
2. Move `entities`.
3. Move `features`.
4. Move each page under `_pages`.

After each step, typecheck, lint, lint:fsd and the build all pass, and the app still runs. There
is no half-translated state that breaks.

### Verification

- `npm run typecheck`, `npm run lint`, `npm run lint:fsd` and `npm run build` all pass.
- The build output shows the `[locale]` pages as prebuilt, not rendered on every request.
- A signed-out visitor to `/orders` still lands on `/login`, and `/login` itself loads.
- A search for Uzbek-specific letters (`[ʻʼ]`) and common Uzbek words in `src/` finds nothing,
  except comments.
- A browser check of every main page shows the same text as before.
- Pages are checked with a test `ru.json` holding a few entries: those entries switch, and the
  rest fall back to Uzbek. The test file is not committed.

## Left to the builder

- Exact key names within each slice.
- Whether a string reused in several places becomes one shared key or stays separate per
  screen. Prefer separate keys unless the meaning is truly identical.
- How the language picker looks. It follows the existing sidebar menu and login page styles.

## Follow-ups (not this project)

- A script that turns `uz.json` into a first draft of `uz-Cyrl.json`. Latin→Cyrillic Uzbek
  mostly follows fixed rules, but е/э, ц and ё/ю/я need a person to check.
- A Russian translation, done by a translator.
