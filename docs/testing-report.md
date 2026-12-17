# LinkVault — Testing Report

**Date:** 2026-12-16
**Application:** LinkVault bookmark manager (MERN)
**Tester:** automated run against the live local stack (real browser + scripted HTTP tests)

## 1. Test environment

| Component | Version / detail |
| --- | --- |
| OS | Linux x86_64 (Debian-family, glibc 2.41) |
| Node.js | v24.23.0 |
| npm | 11.21.3 |
| MongoDB | **7.0.14** (official community server binary, `dbpath = server/data`) |
| Express | 4.x |
| Mongoose | 8.x |
| React / Vite | 18.3.1 / 5.4.21 (dev server + production build both verified) |
| Browser used for UI tests | Chrome 158 (headless, driven via `agent-browser`) |

The stack under test: `mongod :27017` → Express API `:5000` → Vite dev server `:5173`.
No mocks are involved — every UI action goes through the real API into real MongoDB collections.

## 2. How to reproduce these tests

```bash
# 1) Start MongoDB (any local MongoDB 7+ works)
mongod --dbpath server/data --port 27017

# 2) Start the API
cd server && npm install && npm run dev

# 3) Start the client
cd client && npm install && npm run dev

# 4) Run the scripted API suite (48 checks since the Phase 2 refactor;
#    covers all 12 scenarios below — the suite is re-runnable)
bash <repo>/scripts/linkvault-api-tests.sh   # raw output also saved in docs/api-test-results.txt
```

## 3. Result summary — the 12 required scenarios

| # | Scenario | Method(s) | Result |
| --- | --- | --- | --- |
| 1 | Add bookmark | API 201 + UI form submission | **PASS** |
| 2 | Retrieve bookmarks | API 200 (list + single) + UI render | **PASS** |
| 3 | Edit bookmark | API 200 (fields + `updatedAt` bump verified) + UI edit modal | **PASS** |
| 4 | Delete bookmark | API 200 → follow-up GET 404 + UI confirm dialog flow | **PASS** |
| 5 | Add / remove favorites | API PATCH toggle (on→true, off→false) + UI star toggle | **PASS** |
| 6 | Create categories | API 201 + case-insensitive duplicate 409 + UI form | **PASS** |
| 7 | Search bookmarks | API `?search=` (title **and** URL) + UI search bar (debounced) | **PASS** |
| 8 | Filter by category | API `?category=` + combined `?category&favorite` + UI chips | **PASS** |
| 9 | Open saved URLs | Runtime check: `target="_blank" rel="noopener noreferrer"` verified in live DOM | **PASS** |
| 10 | MongoDB persistence | Full restart of **mongod AND API server**, all data + edits intact | **PASS** |
| 11 | Invalid URL validation | API 400 (`not-a-url`, empty title, `ftp://`) + UI field error | **PASS** |
| 12 | Invalid MongoDB IDs | API 400 for malformed IDs, 404 for valid-but-missing IDs | **PASS** |

**Scripted API suite result: 36 passed, 0 failed** (full raw output in [`api-test-results.txt`](api-test-results.txt)).

## 4. Scripted API test results (actual output)

```
LinkVault API test suite — 2026-12-16 04:33:25
Target: http://localhost:5000/api

=== 1. Add bookmark (POST /api/bookmarks) ===
PASS  POST valid bookmark returns 201                      (HTTP 201)
      created id: 6b221495c0470d50db88f71a  title: MDN Web Docs  createdAt: 2026-12-16T04:33:25.982Z

=== 2. Retrieve bookmarks (GET /api/bookmarks) ===
PASS  GET list returns 200                                 (HTTP 200)
      count field: 3  titles: ['MDN Web Docs', 'React Documentation', 'GitHub']
PASS  GET single bookmark by id                            (HTTP 200)
PASS  GET single returns correct title                     (HTTP MDN Web Docs)

=== 3. Edit bookmark (PUT /api/bookmarks/:id) ===
PASS  PUT update returns 200                               (HTTP 200)
PASS  description updated                                  (HTTP Web technology reference (edited via PUT))
      updatedAt bumped: 2026-12-16T04:33:26.116Z

=== 4. Delete bookmark (DELETE /api/bookmarks/:id) ===
PASS  DELETE returns 200                                   (HTTP 200)
PASS  GET deleted bookmark returns 404                     (HTTP 404)

=== 5. Favorites (PATCH /api/bookmarks/:id/favorite) ===
PASS  toggle ON returns 200                                (HTTP 200)
PASS  isFavorite is now true                               (HTTP True)
      message: Added to favorites
PASS  toggle OFF returns 200                               (HTTP 200)
PASS  isFavorite is now false                              (HTTP False)
      favorites filter count: 2  titles: ['MDN Web Docs', 'GitHub']

=== 6. Create categories (POST /api/categories) ===
PASS  POST category returns 201                            (HTTP 201)
      created: Testing
PASS  duplicate (case-insensitive) returns 409             (HTTP 409)
      message: Category "Testing" already exists
PASS  GET categories returns 200                           (HTTP 200)
      categories: ['Design:0', 'Development:2', 'Learning:1', 'Testing:0']

=== 7. Search bookmarks (?search=) ===
PASS  search returns 200                                   (HTTP 200)
      results: ['GitHub']
PASS  search 'github' finds only GitHub                    (HTTP 1)
PASS  search also matches URL                              (HTTP 1)
PASS  no match returns empty list                          (HTTP 0)

=== 8. Filter by category (?category=) ===
PASS  filter Learning returns 200                          (HTTP 200)
      results: ['MDN Web Docs']
PASS  filter Learning finds only MDN                       (HTTP 1)
PASS  combined filter category+favorite                    (HTTP 1)

=== 9. Open saved URLs safely (static check of client source) ===
PASS  Visit links use target=_blank + rel=noopener noreferrer (HTTP ok)
      (runtime verification: browser showed href=https://github.com, target=_blank, rel=noopener noreferrer)

=== 10. MongoDB persistence (restart mongod AND the API server) ===
      bookmarks before restart: 3
      API server stopped
      mongod stopped
      mongod restarted (dbpath: server/data)
      API server restarted
PASS  data survives full restart (not mock/localStorage)   (HTTP 3)
PASS  edited bookmark still readable after restart         (HTTP 200)
PASS  edits persisted too                                  (HTTP Web technology reference (edited via PUT))

=== 11. Invalid URL + missing title validation ===
PASS  invalid URL returns 400                              (HTTP 400)
      errors: {'url': 'Enter a valid URL, for example https://example.com'}
PASS  empty title returns 400                              (HTTP 400)
PASS  non-http(s) scheme returns 400                       (HTTP 400)
PASS  duplicate URL returns 409                            (HTTP 409)
      message: A bookmark with this URL already exists

=== 12. Invalid MongoDB IDs and missing records ===
PASS  GET malformed id returns 400                         (HTTP 400)
      message: '12345' is not a valid MongoDB ID
PASS  DELETE malformed id returns 400                      (HTTP 400)
PASS  valid-but-missing id returns 404                     (HTTP 404)
      message: Bookmark not found

=== Bonus: stats endpoint + unknown route ===
PASS  GET /stats returns 200                               (HTTP 200)
      stats: {'totalBookmarks': 3, 'totalFavorites': 2, 'totalCategories': 4}  recent: 3 recent items
PASS  unknown route returns 404                            (HTTP 404)

================ RESULT: 36 passed, 0 failed ================
```

## 5. Browser (UI) test log — actual observations

All steps were executed in a real headless Chrome against `http://localhost:5173`; screenshots referenced below are in [`../screenshots/`](../screenshots/).

| Step | Action | Observed result | Screenshot |
| --- | --- | --- | --- |
| 1 | Open `/` | Sidebar nav + live stat cards (1 bookmark at the time) + "Recently added" list; zero console errors | `01-dashboard.png` (retaken later with 3 bookmarks / 2 favorites / 4 categories) |
| 2 | Create categories "Development", "Design", "Learning" via the form | Each appears instantly with a live bookmark count; "Development" correctly showed **1 bookmark** (aggregate count works) | `02-categories.png` |
| 3 | Open All Bookmarks | GitHub card with category chip, tags, favorite star, Visit/Edit/Delete; filter chips All/Design/Development/Learning | `03-all-bookmarks.png` |
| 4 | Inspect "Visit" link | `href=https://github.com`, `target=_blank`, `rel=noopener noreferrer` (verified via DOM attributes) | — |
| 5 | Add form with URL `not-a-valid-url` → submit | Form blocked, inline error **"Enter a valid URL…"** shown under the URL field | `04-invalid-url-error.png` |
| 6 | Fix URL to `https://react.dev`, add tags, submit | Toast **"Bookmark added"**, card count 1 → 2, card appears with chips/tags | `05-add-bookmark-modal.png` |
| 7 | Click favorite star on GitHub | Toast **"Added to favorites"**, star fills amber | `06-favorites.png` (Favorites page shows exactly the starred card) |
| 8 | Search `react` in the search bar | List filtered to 1 card (React Documentation) after the 300 ms debounce | `07-search-filter.png` |
| 9 | Clear search (app's own clear button), filter chip "Development" | List shows GitHub only; the empty-state "No bookmarks match" was also verified for a search+filter combination with no intersection | — |
| 10 | Edit React Documentation → change category Design → Development | Toast **"Bookmark updated"**, card chip updates, DB cross-check confirmed `category: Development` and a bumped `updatedAt` | `08-edit-bookmark.png` |
| 11 | Delete a bookmark through the UI | Confirmation dialog shows title + URL warning; confirming shows toast **"Bookmark deleted"**, card disappears, direct API GET of the deleted id returns **404** | `09-delete-confirm.png` |
| 12 | Submit an existing URL (`https://github.com`) again | Toast **"A bookmark with this URL already exists"** (409 handled gracefully) | `10-duplicate-url.png` |
| 13 | Viewport 375×812 (mobile) | Hamburger topbar appears, sidebar becomes a slide-in drawer (`sidebar open` class verified), **no horizontal overflow** (`scrollWidth 375px == viewport`) | `11-mobile-view.png`, `12-mobile-sidebar.png` |

Notes on test tooling (recorded for accuracy):

- One test run created a category click while the button was still in its disabled "Creating…" state (automation fired faster than a human could); re-clicking after the request completed worked as designed. This is correct disabled-button behavior, not an app bug.
- A `fill ""` from the automation tool cleared the search input visually but did not fire React's `onChange`, which momentarily produced `?search=react&category=Development` (0 results — the correct intersection). Clearing via the app's own clear button produced the expected full-list request. This was a tool artifact, not an app bug; it is documented here for transparency.

## 6. Bug found and fixed during testing (Phase 8)

| Bug | Symptom | Root cause | Fix | Re-verification |
| --- | --- | --- | --- | --- |
| Add-bookmark form defaulted the category dropdown to the first alphabetical category (`Design`) instead of `General` | New bookmarks silently landed in an unexpected category | The form seeded `category` from `categories[0]` when no "General" category document existed, even though "General" is always present in the dropdown options | `client/src/components/BookmarkForm.jsx` now always seeds `category: 'General'` (the option list always contains it) | Reopened the modal in the browser after the fix — combobox default value reads **"General"** |

The API suite additionally confirmed after the fix: stats aggregation, category counts, and the combined `category+favorite` filter all behave correctly.

## 7. Security-relevant checks performed

- Malformed MongoDB IDs (`12345`, `not-an-objectid`) → **400** with a clear message (route-level `validateObjectId` middleware).
- Valid-but-nonexistent IDs → **404** ("Bookmark not found" / "Category not found").
- Invalid URLs (`not-a-url`, `ftp://…`), empty titles → **400** with per-field messages; schema-level validators run again on `save()`.
- Duplicate bookmark URL → **409**; duplicate category name (case-insensitive) → **409**.
- External links verified in the live DOM: `target="_blank" rel="noopener noreferrer"`.
- Helmet security headers enabled; CORS restricted to the configured client origins; JSON body size limited to 10 kB.

## 8. What was *not* tested (known gaps)

- No automated unit-test framework (Jest/Vitest) is wired in — testing is a scripted HTTP suite plus manual browser verification, as specified for this assessment.
- No load/performance testing (single-user local app).
- No cross-browser testing beyond Chromium-based headless Chrome.
- Multi-user concurrency was not tested (the app is intentionally single-user — no auth, per the spec).

## 9. Phase 2 — refactor re-verification (2026-12-17)

After the Phase 1 submission, the whole codebase was audited again (a "fixing identified
problems" pass) and improved. The complete change list with rationale is in
[`refactor-report.md`](refactor-report.md); this section records the re-verification evidence.

**What changed functionally:** new `PUT /api/categories/:id` (rename, bookmarks follow), shared
regex helper, `validateCategory` middleware, case-insensitive duplicate-URL detection, rate
limiting (`express-rate-limit`), graceful shutdown, error/retry states and a category-rename UI
in the client, and a re-runnable test suite. No existing feature was removed; no mock or
hard-coded data was introduced.

### 9.1 Scripted API suite — extended and re-run: 48 passed, 0 failed

New checks added to the suite (now re-runnable thanks to a new pre-clean scenario):

- **Scenario 6b — rename category (9 checks):** rename with bookmarks (200; bookmarks follow —
  `?category=Learning%20Renamed` finds the moved bookmark), rename onto an existing name (409),
  rename back (200 ×2), malformed id (400), missing id (404).
- **Scenario 11 — case-insensitive duplicates (3 checks):** posting `https://CASE-TEST.example/case`
  after `https://case-test.example/CASE` returns **409**; editing one's *own* bookmark to a
  case-variant URL returns **200**; cleanup delete works.
- **Scenario 0 — pre-clean:** removes leftovers from earlier runs, making the whole suite
  re-runnable (the previous version failed on a second run because scenario 1 re-posted an
  existing URL).

Raw output of the 2026-12-17 run: [`api-test-results.txt`](api-test-results.txt)
(`RESULT: 48 passed, 0 failed`). Scenario 10 again restarted **both** `mongod` and the API
server — and this time also exercised the new graceful-shutdown path on SIGTERM.

### 9.2 Rate limiting — verified live

- Every API response carries the standard `RateLimit-*` headers (observed:
  `RateLimit: limit=300, remaining=…, reset=…`).
- Burst test: **61 rapid DELETE** requests against a valid-but-missing category id →
  requests 1–60 returned `404`, request 61 returned **429** with the friendly JSON body
  `{"success":false,"message":"Too many write requests — please wait a moment before trying again."}`.

### 9.3 Browser (UI) re-verification — headless Chrome

| Check | Observed result |
| --- | --- |
| Dashboard render | 3 stat cards + recent list; **zero console errors** |
| Category rename end-to-end | Pencil icon → inline input pre-filled → Save → toast `Category renamed to "Learning Zone". 1 bookmark(s) updated.`; heading updates live; API cross-check confirmed `Learning Zone` reports `bookmarkCount: 1` and the MDN bookmark now carries the new category string; renamed back via the UI |
| Error states | With the API stopped, Bookmarks/Favorites and Categories show clear empty-states ("Could not load …") with a **Try again** button; after restarting the API, clicking "Try again" reloads the data successfully |
| Silent-failure fix | A failed category-filter load now shows a toast instead of silently empty chips |
| Mobile 375×667 | `scrollWidth == 375` (no horizontal overflow) on `/bookmarks`, `/favorites`, `/categories` — including the new inline rename row |
| Console | React Router future-flag warnings eliminated (`v7_startTransition`, `v7_relativeSplatPath`); page errors: none |
| Production build | `npm run build` clean: 113 modules, JS 248.87 kB (gzip 82.89 kB), CSS 12.42 kB |

### 9.4 Result

All Phase 1 functionality still passes (nothing regressed), and the new capabilities —
rename, case-insensitive duplicate handling, rate limiting, retry flows — are verified at both
the API and the UI level.

## 10. Phase 3 — backend corrections (2026-12-17)

A dedicated backend review pass ("make the existing app reliable, robust against invalid
inputs and maintainable — without changing architecture, functionality or API compatibility")
found and fixed the defects below. No feature was removed; no new dependency, middleware or
endpoint was added; the frontend needed **no changes** (it never sends `null` payloads, and its
full-payload PUT behaves identically under the new rules).

### 10.1 Bugs found and fixed (root causes)

| # | Defect | Root cause | Fix | Verified by |
| --- | --- | --- | --- | --- |
| 1 | `PUT {"description": null}` / `{"category": null}` crashed with **500** | `validateBookmark` let explicit `null` through; `updateBookmark` then called `.trim()` on it | documented null rule + validator now normalizes `req.body` (`null` → omitted), so controllers never see a raw null | suite §14: 200 + stored value preserved; §13: POST `null` → 201 + default |
| 2 | `PUT {"tags": null}` silently **wiped** the tags | `Array.isArray(null)` → `false` → assigned `[]` | `null` = omitted → tags preserved | suite §14 |
| 3 | **Partial updates impossible** — `PUT {"isFavorite": true}` returned 400 "Title is required" | validator demanded `title`+`url` on every PUT | PUT: title/url optional but fully validated when sent; POST keeps them required | suite §14: favorite-only PUT keeps every other field |
| 4 | Schema **didn't enforce** the documented 40-char category cap (a 41-char category passed `validateSync()`) | `maxlength` missing from the schema | `maxlength: [40, …]` added; message text identical to the API's | suite §13/§15 + a `validateSync()` probe script |
| 5 | Unexpected errors (driver failures, internal bugs) leaked raw `err.message` to clients | errorHandler trusted `err.message` for every error | only operational errors (<500 carrying `statusCode`) send their message; anything else → generic 500, details logged server-side only | suite §15 + server-log inspection |
| 6 | Duplicate tags stored (`["react","React","react","  ",""]`) | no dedupe/normalize step | shared `normalizeTags()` helper: trim → drop empties → case-insensitive dedupe (first spelling kept, order preserved) | suite §13 |
| 7 | Description length checked on the raw value while the schema validates **after** trimming → padded >500-char values disagreed between layers | raw `.length` check | API now checks the trimmed length, matching schema behavior | suite §15 (501 chars → 400) |
| 8 | Malformed JSON body → raw parser message; literal `null` body → controller TypeError (500) | body-parser errors unmapped; controller destructured `req.body` unsafely | `entity.parse.failed` → friendly 400 "Request body must be valid JSON"; `req.body \|\| {}` guards in both controllers | suite §15: both cases return 400, not 500 |
| 9 | Update's duplicate-URL guard compared case-sensitively while the duplicate check itself is case-insensitive | inconsistent comparison | guard now compares lowercased trimmed values (also skips needless queries for unchanged URLs) | suite §11 case-variant edit still 200 |
| 10 | Suite counter bug: §9's static check incremented the pass counter **twice** ("48 passed" = 47 printed checks + 1 phantom) | manual `PASS=$((PASS+1))` next to `check()`, which already counts | manual increments removed; reported totals now equal printed PASS lines | Phase 3 run: 87 printed = 87 reported |

### 10.2 New/changed validation rules (documented in README §7)

- Explicit `null` on any **optional** field (description, category, tags, isFavorite) means
  "not provided": defaults on create, stored value preserved on update. Required fields
  (title, url) still reject `null` with 400.
- Wrong types (number, object, non-array tags, non-boolean isFavorite) → 400 with the existing
  per-field messages (messages unchanged for API compatibility).
- Tags: must be an array of strings, ≤ 10 items, trimmed, empty entries dropped, duplicates
  removed case-insensitively.
- Category ≤ 40 chars now enforced by the schema too (same message as the API layer).
- PUT supports partial updates; a 2049-char URL → 400 proves the Mongoose schema
  ValidationError mapping end-to-end (URL length is intentionally single-sourced in the schema).

### 10.3 Test suite — extended and re-run: 87 passed, 0 failed

New suite sections §13–16 add **40 checks** (suite grew 47 → 87):

- **§13 null/empty/whitespace on POST (18 checks)** — `null` description/category/tags get
  defaults; whitespace-only title/url → 400; padded values trimmed; empty/duplicate tags
  cleaned; numeric description, string tags, numeric tag element, non-boolean isFavorite → 400.
- **§14 partial updates (15 checks)** — PUT one field keeps all others; `null` description/
  category/tags preserve stored values (no 500); `""` clears explicitly; whitespace category →
  "General"; empty object is a no-op; duplicate URL on update → 409; missing id → 404; >120-char
  title → 400.
- **§15 length limits + malformed payloads (6 checks)** — 41-char category, 501-char
  description, 2049-char URL (schema layer), `javascript:` URL, broken JSON, `null` JSON body —
  all 400 with friendly messages.
- **§16 fixture cleanup (1 check)** — the suite leaves the DB with the 3 demo bookmarks again.

Raw output: [`api-test-results.txt`](api-test-results.txt), "PHASE 3 RUN" block
(`RESULT: 87 passed, 0 failed`; printed PASS lines = reported total).

### 10.4 Re-verification

- `node --check` on all five modified server files: clean. API restarted with the new code;
  suite §10 again stopped and restarted **both** mongod and the API — persistence re-proved.
- Headless Chrome: dashboard renders live stats (3 bookmarks / 2 favorites / 4 categories) and
  the recent list through the real API — **zero console errors**. No frontend code changed.
- Server log: **no `[errorHandler]` entries during the green run** (the only entries are from
  earlier failing runs of the buggy code while iterating — those 500s no longer occur and,
  with the new handler, would be logged server-side with a generic client message anyway).

### 10.5 Remaining limitations (deliberately unchanged)

- No per-tag length cap (bounded in practice by the 10 kB body limit); URL ≤ 2048 chars is
  intentionally enforced only at the schema level (single source of truth, same 400 shape).
- Trailing-slash URL variants remain distinct bookmarks; URL reachability is not checked;
  `bookmark.category` stays a free string per the spec (deleting a category moves its
  bookmarks to "General").
- The test suite is a bash/curl HTTP suite by design (no JS test framework in the repo);
  porting to Vitest/Supertest remains a future improvement (README §16).
