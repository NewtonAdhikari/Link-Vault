# LinkVault — Refactor & Improvement Report (Phase 2)

**Date:** 2026-12-17
**Scope:** full audit of the completed Phase 1 application, then fixes and improvements per the
"Fixing Identified Problems in the MERN Stack Application" brief.
**Verification:** 48/48 scripted API checks, headless-browser end-to-end re-run, production
build, mobile overflow checks (details in [`testing-report.md`](testing-report.md) §9).

## 1. Method

Inspect → identify → fix → verify. Every source file (`client/src`, `server/`, `scripts/`,
`docs/`) was read and reviewed against the running stack before anything was changed. Three
rules were enforced throughout: **preserve working functionality** (nothing was removed),
**no fake functionality** (every new behavior is backed by a real API endpoint and real MongoDB
operations), and **verify each fix** (API suite, browser checks, or both).

## 2. Backend problems found and fixed

| # | Problem (location) | Impact | Fix | Verification |
| --- | --- | --- | --- | --- |
| 1 | `escapeRegex` duplicated identically in `bookmarkController.js` and `categoryController.js` | Duplicate code, drift risk | Extracted to **`server/utils/helpers.js`**; both controllers import the shared helper | Both controllers compile; all regex-based search/filter/duplicate tests pass |
| 2 | Categories had **no UPDATE operation** — REST API was not complete CRUD | Could create/delete categories but never fix a typo | New **`PUT /api/categories/:id`** + `updateCategory` controller. Rename cascades to bookmarks (case-insensitive `updateMany` on the old name), returns how many bookmarks moved, and rejects renames onto an existing category name with 409 | 9 new suite checks (6b) + browser end-to-end rename; API cross-check confirmed the bookmark followed the rename |
| 3 | Category payloads were validated inline inside the controller, unlike bookmarks which use the `validate.js` middleware pattern | Inconsistent architecture, harder to maintain | New **`validateCategory`** middleware in `server/middleware/validate.js`, wired into `POST /api/categories` and `PUT /api/categories/:id`; controller slimmed down | 400s verified for missing/oversized names via middleware path |
| 4 | Duplicate-URL detection was **case-sensitive** (`https://GitHub.com` ≠ `https://github.com`) | Same site could be saved twice with different casing (listed as a known limitation) | New `findUrlDuplicate()` helper using a case-insensitive anchored regex, used for both create and update; editing a bookmark to a case-variant of *its own* URL is still allowed | Suite: duplicate case variant → 409, own case change → 200 |
| 5 | No graceful shutdown and no `listen` error handling | SIGTERM killed the process mid-request; `EADDRINUSE` printed a raw stack | `server.js` now handles SIGINT/SIGTERM (stop accepting requests → close Express → close Mongoose → exit, with a 10 s failsafe) and reports port-in-use with a friendly message | Graceful path exercised by the suite's restart scenario; clean shutdown logged |
| 6 | No rate limiting | A runaway client or script could flood the API | **`express-rate-limit@7.5.1`** added: global `apiLimiter` (300 req / 15 min / IP) on `/api`, tighter `writeLimiter` (60 writes / min / IP) on all POST/PUT/PATCH/DELETE routes; standard `RateLimit-*` headers; 429 bodies follow the `{ success, message }` convention | Live burst test: 61 rapid DELETEs → 60×404 then **429** with friendly JSON |
| 7 | MongoDB disconnects were silent; default 30 s server-selection timeout | Connection drops were invisible in logs | `db.js` logs `disconnected`/`reconnected` events and uses a 10 s `serverSelectionTimeoutMS` for faster, clearer startup failures | Code review + startup log check |

## 3. Frontend problems found and fixed

| # | Problem (location) | Impact | Fix | Verification |
| --- | --- | --- | --- | --- |
| 8 | A failed category-filter load was **swallowed silently** in `Bookmarks.jsx` (`catch {}`) | Chips vanish with no explanation | Failure now shows an error toast; the bookmark list itself still loads | Browser: error state observed when API stopped |
| 9 | Error states had **no recovery path** — the user had to manually reload | Dead end on any API hiccup | **"Try again"** buttons on the load-error empty states of Dashboard, Bookmarks/Favorites and Categories (reuses existing `EmptyState`/`btn` styles) | Browser: stopped the API → error state shown → restarted → "Try again" reloads data |
| 10 | `BookmarkForm` inputs had no length caps, so over-limit text only failed at the server | Worse UX on validation | `maxLength` caps matching the server limits (title 120, URL 2048, description 500, inline new-category 40) | Form review; server limits unchanged and still tested |
| 11 | No rename UI for the new rename API | Category typos were permanent from the UI | **Inline rename on category cards**: pencil icon → input (pre-filled, `maxLength` 40, autoFocus) + Save/Cancel, busy states, duplicate-name 409 surfaced via toast; new `category-rename` / `category-actions` styles consistent with the design system | Browser end-to-end rename + rename-back; toast reports moved bookmark count |
| 12 | React Router v7 future-flag warnings on every page load | Noisy console | `future={{ v7_startTransition: true, v7_relativeSplatPath: true }}` on `BrowserRouter` | Console after reload: warnings gone, zero page errors |
| 13 | `index.css` hard-coded the background/text colors instead of using the design tokens | Two sources of truth | `body` now uses `var(--bg, #f6f8fb)` / `var(--text, #0f172a)` with fallbacks | Visual check unchanged |

## 4. Test-suite improvements (`scripts/linkvault-api-tests.sh`)

| # | Problem | Fix |
| --- | --- | --- |
| 14 | The suite was **not re-runnable**: on a second run scenario 1 re-posted the MDN URL and got 409, scenario 6 re-created the "Testing" category and got 409 | New **scenario 0 pre-clean** removes leftovers (bookmarks matching the suite's test URLs, and the "Testing" category) before the assertions start |
| 15 | No coverage for the new endpoints/behavior | **9 rename checks** (scenario 6b) and **3 case-insensitive duplicate checks** (scenario 11); totals grew from 36 to **48 checks, all passing** |

## 5. Repository hygiene

| # | Item | Action |
| --- | --- | --- |
| 16 | All 60 tracked files had flipped from mode 644 to 755 (sandbox recycle artifact; `git diff` showed 0 insertions/0 deletions) | Restored committed modes via `git restore`; working tree clean |
| 17 | `docs/api-test-results.txt` held the Phase 1 run | Regenerated from the Phase 2 run (48/48, dated 2026-12-17) |

## 6. Files touched

**New:** `server/utils/helpers.js`, `server/middleware/rateLimiter.js`, `docs/refactor-report.md`
**Server (modified):** `server.js`, `config/db.js`, `middleware/validate.js`,
`controllers/bookmarkController.js`, `controllers/categoryController.js`,
`routes/bookmarkRoutes.js`, `routes/categoryRoutes.js`, `package.json` + lockfile
(`express-rate-limit`)
**Client (modified):** `src/main.jsx`, `src/pages/Categories.jsx`, `src/pages/Bookmarks.jsx`,
`src/pages/Dashboard.jsx`, `src/components/BookmarkForm.jsx`, `src/services/categoryService.js`,
`src/App.css`, `src/index.css`
**Docs/tooling (modified):** `README.md`, `docs/testing-report.md`, `docs/api-test-results.txt`,
`scripts/linkvault-api-tests.sh`, `screenshots/02-categories.png` (refreshed after the rename UI
was added)

## 7. Verification summary

- **Scripted API suite: 48 passed, 0 failed** — all 12 required scenarios plus rename,
  case-insensitive duplicates, stats, unknown-route handling, and the full-restart persistence
  proof (mongod **and** API server stopped and restarted).
- **Rate limiting:** `RateLimit-*` headers on every response; 61-request burst → 60×404, then
  429 with the friendly JSON message.
- **Browser (headless Chrome):** rename flow end-to-end with API cross-check; error →
  "Try again" recovery on three pages; no horizontal overflow at 375 px on
  `/bookmarks`, `/favorites`, `/categories`; zero page errors and a clean console.
- **Production build:** `vite build` clean (113 modules, 248.87 kB JS / gzip 82.89 kB).
- **Graceful shutdown:** exercised by the suite's stop/restart step (SIGTERM → clean exit logs).

## 8. Remaining limitations (unchanged, by design or out of scope)

- Single-user, no authentication/authorization (explicitly out of scope in the assessment spec).
- Bookmarks store the category **name** as a string (per the spec's schema); the rename and
  delete endpoints keep those strings in sync, but data modified outside the API could diverge.
- Duplicate-URL detection is case-insensitive but otherwise literal — trailing-slash variants
  (`/` vs none) are still distinct URLs.
- URL reachability is not checked; a bookmark can point to an offline site.
- Rate-limit budgets are per-IP and held in memory; they reset when the API restarts, and a
  reverse-proxy deployment would need matching `trust proxy` settings.
- No pagination (personal-scale collections), statistics fetched once per page load, and no
  automated unit-test framework (the scripted HTTP suite + browser verification cover the
  assessment's requirements).
