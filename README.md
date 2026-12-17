# 🔗 LinkVault — Bookmark Manager (MERN Stack)

A simple, clean and functional bookmark management web application built for the Software
Developer Intern technical assessment at **Frigga Cloud Labs**.

LinkVault lets you save website URLs, organize them into categories, search them by title or
URL, mark important ones as favorites, and see your library's stats on a dashboard — all
persisted in **real MongoDB** (no mock data, no localStorage).

---

## 1. Project overview

LinkVault is a two-tier MERN application:

- a **React SPA** (Vite) that renders a responsive dashboard and bookmark management UI;
- an **Express REST API** that owns all business logic, validation and error handling;
- **MongoDB** (via Mongoose) that persists every bookmark and category.

The frontend never stores bookmark data locally — every action (add, edit, delete, favorite,
search, filter, stats) hits the REST API, which reads and writes MongoDB. This makes the API
independently testable (it is verified with a scripted HTTP suite, see
[`docs/testing-report.md`](docs/testing-report.md)) and keeps the client stateless and simple.

## 2. Problem statement

Developers collect many useful links — documentation, tutorials, tools, articles — but the
browser's built-in bookmark bar scales poorly: no descriptions, no tags, no categories, weak
search, and no way to mark which links matter most. LinkVault solves this with a minimal,
purpose-built manager: structured categories, free-form tags, full-text search over titles and
URLs, a favorites view, and live statistics about the collection.

## 3. Features

1. **Add a bookmark** — title, URL, description, category, tags (modal form with inline validation).
2. **View all bookmarks** — responsive card grid, newest first.
3. **Edit bookmarks** — the same form pre-filled, changes saved with one click.
4. **Delete bookmarks** — with a confirmation dialog that shows exactly what will be removed.
5. **Mark bookmarks as favorites** — star toggle on every card, persisted in MongoDB.
6. **Remove bookmarks from favorites** — the same toggle, with live list updates.
7. **Create, rename and assign categories** — a dedicated Categories page with live bookmark
   counts; renaming a category also updates the bookmarks that use it; categories can also be
   created inline while adding a bookmark.
8. **Search bookmarks** — debounced search over title **and** URL.
9. **Filter by category** — clickable filter chips on the bookmarks list.
10. **Filter favorites** — a dedicated Favorites page (plus a combinable `favorite=true` API filter).
11. **Open saved URLs** — "Visit" opens the site in a new tab using `target="_blank" rel="noopener noreferrer"`.
12. **Display bookmark statistics** — dashboard with total bookmarks, total favorites, total
    categories and the recently added bookmarks.

## 4. Technology stack

| Layer | Technology | Why |
| --- | --- | --- |
| Frontend | React 18 + Vite 5 (JavaScript) | Fast dev server, standard modern React setup |
| Routing | React Router 6 | Client-side navigation between 4 pages |
| HTTP client | Axios | Clean service layer with interceptors |
| Styling | Plain CSS (custom properties) | No framework overhead; white & blue minimal design |
| Backend | Node.js + Express 4 | Simple, well-known REST framework |
| ODM | Mongoose 8 | Schema validation, timestamps, indexes |
| Database | MongoDB 7.0 | Document store, persistent `dbpath` on disk |
| Security | Helmet, CORS whitelist, rate limiting, env vars | Hardened headers, locked-down origins, per-IP request budgets, no secrets in code |

## 5. Architecture

```
┌─────────────────────────┐         ┌─────────────────────────────┐         ┌──────────────────┐
│  React SPA (Vite :5173) │  axios  │  Express API (:5000)        │ Mongoose│  MongoDB (:27017)│
│                         │ ──────▶ │  routes → validation        │ ──────▶ │  db: linkvault   │
│  pages/ components/     │  CORS   │  → controllers → models     │         │  bookmarks       │
│  services/ (axios)      │ ◀────── │  ← centralized errorHandler │ ◀────── │  categories      │
└─────────────────────────┘         └─────────────────────────────┘         └──────────────────┘
```

Request flow for `POST /api/bookmarks`:

`BookmarkForm (client)` → axios POST → `bookmarkRoutes` → `validateBookmark` middleware
(title/url/format checks, 400 on failure) → `createBookmark` controller (duplicate-URL check,
409) → Mongoose model (schema validators, timestamps) → MongoDB write → `201` with the saved
document → client refreshes the list and shows a toast.

Any thrown/rejected error lands in the centralized `errorHandler`, which maps known error
types (CastError → 400, duplicate key → 409, schema ValidationError → 400 with field messages)
and returns a consistent `{ success: false, message, errors? }` JSON body. Unexpected failures
(driver errors, bugs) return a **generic** 500 message — details are logged server-side only,
never sent to the client.

## 6. Folder structure

```
linkvault/
├── client/                      # React frontend (Vite)
│   ├── src/
│   │   ├── components/          # Layout, Sidebar, BookmarkCard, BookmarkForm,
│   │   │                        # ConfirmDialog, SearchBar, CategoryFilter, Toast, …
│   │   ├── pages/               # Dashboard.jsx, Bookmarks.jsx, Favorites.jsx, Categories.jsx
│   │   ├── services/            # api.js (axios instance), bookmarkService.js, categoryService.js
│   │   ├── App.jsx              # Router + ToastProvider
│   │   ├── App.css              # Full white & blue design system
│   │   ├── main.jsx             # createRoot + BrowserRouter
│   │   └── index.css            # Global reset
│   ├── index.html
│   ├── package.json
│   ├── .env.example
│   └── vite.config.js
├── server/                      # Express + MongoDB backend
│   ├── config/                  # db.js (Mongoose connection)
│   ├── controllers/             # bookmarkController.js, categoryController.js
│   ├── middleware/              # validate.js, errorHandler.js, asyncHandler.js, rateLimiter.js
│   ├── utils/                   # helpers.js (shared escapeRegex)
│   ├── models/                  # Bookmark.js, Category.js
│   ├── routes/                  # bookmarkRoutes.js, categoryRoutes.js
│   ├── server.js                # App entry point
│   ├── package.json
│   ├── .env.example
│   └── data/                    # mongod dbpath (local persistence, gitignored)
├── docs/
│   ├── testing-report.md        # Actual test results (36/36 API checks + UI log)
│   ├── code0-usage-report.md    # Code0 activity plan + honest disclosure + fill-in log
│   └── api-test-results.txt     # Raw recorded output of the API test suite
├── screenshots/                 # 12 real screenshots captured during testing
├── README.md
└── .gitignore
```

## 7. Database models

### Bookmark (`bookmarks` collection)

| Field | Type | Rules |
| --- | --- | --- |
| `title` | String | **required**, trimmed, max 120 chars |
| `url` | String | **required**, max 2048 chars, custom validator: must parse with `new URL()` and use `http://` or `https://` |
| `description` | String | optional, max 500 chars, default `""` |
| `category` | String | default `"General"`, trimmed, max 40 chars (enforced in the API validator **and** the schema) |
| `tags` | Array\<String\> | optional, max 10 items (validated in middleware), each trimmed, empty entries dropped, duplicates removed case-insensitively (first spelling kept) |
| `isFavorite` | Boolean | default `false` |
| `createdAt` / `updatedAt` | Date | managed automatically by Mongoose `timestamps: true` |

Indexes: `{ category: 1 }` and `{ isFavorite: 1 }` for the common filter queries.

**Field semantics on POST and PUT** (documented API rule):

| You send | POST (create) | PUT (update) |
| --- | --- | --- |
| field omitted | default (`""` / `General` / `[]` / `false`) | stored value kept (safe partial update) |
| field `null` | same as omitted (default) | same as omitted (stored value kept) |
| `""` / whitespace-only | trimmed (`""` → empty, category → `General`) | explicit clear (`""`, `General`, `[]`) |
| wrong type (number, object, non-array) | **400** validation error | **400** validation error |
| invalid URL / `javascript:` scheme | **400** | **400** |

PUT supports **partial updates**: `title` and `url` are required on POST but optional on PUT
(any that are sent are fully validated). Updating one field never erases the others.

### Category (`categories` collection)

| Field | Type | Rules |
| --- | --- | --- |
| `name` | String | **required**, trimmed, max 40 chars, **unique** (duplicate-checked case-insensitively at the controller level, enforced exactly at the DB level) |
| `createdAt` / `updatedAt` | Date | automatic |

Bookmarks store the category **name** as a string (per the spec). When a category is deleted,
its bookmarks are moved back to `"General"` and the deletion response reports how many were
moved.

## 8. API documentation

Base URL: `http://localhost:5000/api` — all responses use
`{ success: boolean, message?, count?, data?, errors? }`.

| Method | Endpoint | Description | Success |
| --- | --- | --- | --- |
| GET | `/api/bookmarks` | List bookmarks. Query: `search` (title/url), `category`, `favorite=true\|false` | 200 |
| POST | `/api/bookmarks` | Create a bookmark (validated; duplicate URL → 409) | 201 |
| GET | `/api/bookmarks/stats` | `{ totalBookmarks, totalFavorites, totalCategories, recentBookmarks[5] }` | 200 |
| GET | `/api/bookmarks/:id` | Single bookmark (invalid id → 400, missing → 404) | 200 |
| PUT | `/api/bookmarks/:id` | Update a bookmark — partial updates allowed: omitted fields keep their stored value, explicit `null` is treated as omitted, `""` clears (duplicate URL → 409) | 200 |
| DELETE | `/api/bookmarks/:id` | Delete a bookmark | 200 |
| PATCH | `/api/bookmarks/:id/favorite` | Toggle `isFavorite` on/off | 200 |
| GET | `/api/categories` | List categories, each with a live `bookmarkCount` | 200 |
| POST | `/api/categories` | Create a category `{ name }` (duplicate → 409) | 201 |
| PUT | `/api/categories/:id` | Rename a category; its bookmarks are updated to the new name | 200 |
| DELETE | `/api/categories/:id` | Delete a category; its bookmarks move to `General` | 200 |
| GET | `/api/health` | Health check | 200 |

> Note: `/api/bookmarks/stats` is registered **before** `/api/bookmarks/:id` so that
> `"stats"` is never mistaken for an ID.

**Example — create a bookmark**

```bash
curl -s -X POST http://localhost:5000/api/bookmarks \
  -H 'Content-Type: application/json' \
  -d '{"title":"MDN Web Docs","url":"https://developer.mozilla.org","description":"Web technology reference","category":"Learning","tags":["docs","web"]}'
```

```json
{
  "success": true,
  "data": {
    "_id": "6b221495c0470d50db88f71a",
    "title": "MDN Web Docs",
    "url": "https://developer.mozilla.org",
    "description": "Web technology reference",
    "category": "Learning",
    "tags": ["docs", "web"],
    "isFavorite": false,
    "createdAt": "2026-12-16T04:33:25.982Z",
    "updatedAt": "2026-12-16T04:33:25.982Z"
  }
}
```

**Example — validation error (invalid URL)**

```json
{
  "success": false,
  "message": "Validation failed",
  "errors": { "url": "Enter a valid URL, for example https://example.com" }
}
```

**Example — duplicate input**

```json
{ "success": false, "message": "A bookmark with this URL already exists" }
```

## 9. Installation instructions

**Prerequisites:** Node.js ≥ 18, npm ≥ 9, and a MongoDB instance (local MongoDB 7+ or a
MongoDB Atlas cluster).

```bash
# 1. Clone / copy the repository, then from its root:
cd server && npm install     # express, mongoose, cors, helmet, dotenv, nodemon
cd ../client && npm install  # react, react-router-dom, axios, vite
```

**MongoDB options**

- *Local MongoDB:* if you have `mongod` installed, just point it at a data directory (see §11).
  The bundled `server/data/` folder is a working data directory created during development.
- *MongoDB Atlas:* create a free cluster, get the connection string, and use it as
  `MONGODB_URI` in `server/.env` (no local installation needed).

## 10. Environment configuration

**`server/.env`** (copy from `server/.env.example`):

| Variable | Example | Purpose |
| --- | --- | --- |
| `PORT` | `5000` | Express API port |
| `MONGODB_URI` | `mongodb://127.0.0.1:27017/linkvault` | MongoDB connection string (Atlas URI works too) |
| `CLIENT_URL` | `http://localhost:5173,http://localhost:4173` | Comma-separated origins allowed by CORS |
| `NODE_ENV` | `development` | Runtime mode |

**`client/.env`** (copy from `client/.env.example`):

| Variable | Example | Purpose |
| --- | --- | --- |
| `VITE_API_URL` | `http://localhost:5000/api` | Base URL the axios instance uses |

`.env` files are gitignored; only `.env.example` files are committed.

## 11. Startup instructions

```bash
# Terminal 1 — MongoDB (local instance; skip if using Atlas)
mongod --dbpath server/data --port 27017

# Terminal 2 — API (http://localhost:5000)
cd server
npm run dev          # nodemon, auto-restart on changes

# Terminal 3 — Client (http://localhost:5173)
cd client
npm run dev          # Vite dev server

# Production build (optional)
cd client && npm run build && npm run preview   # serves the built SPA on :4173
```

Open **http://localhost:5173**, create a category on the Categories page, then add your first
bookmark from the All Bookmarks page (or the dashboard shortcut).

## 12. Screenshots

All screenshots were captured from the running application during testing.

| | |
| --- | --- |
| ![Dashboard](screenshots/01-dashboard.png) **Dashboard** — live stats + recent bookmarks | ![All bookmarks](screenshots/03-all-bookmarks.png) **All Bookmarks** — cards with category, tags, favorite star, actions |
| ![Add bookmark modal](screenshots/05-add-bookmark-modal.png) **Add bookmark form** | ![Invalid URL error](screenshots/04-invalid-url-error.png) **Inline validation** — invalid URL blocked |
| ![Categories](screenshots/02-categories.png) **Categories** — create/rename/delete with live counts | ![Favorites](screenshots/06-favorites.png) **Favorites** — starred links only |
| ![Search and filter](screenshots/07-search-filter.png) **Search** — filters as you type | ![Edit bookmark](screenshots/08-edit-bookmark.png) **Edit bookmark** — pre-filled form |
| ![Delete confirmation](screenshots/09-delete-confirm.png) **Delete confirmation** dialog | ![Duplicate URL](screenshots/10-duplicate-url.png) **Duplicate URL** rejected gracefully |
| ![Mobile view](screenshots/11-mobile-view.png) **Mobile (375px)** — single column, no overflow | ![Mobile sidebar](screenshots/12-mobile-sidebar.png) **Mobile drawer** navigation |

## 13. Testing results

All 12 required test scenarios **pass**, verified two ways: a scripted HTTP suite against the
API (**87 checks, 87 passed, 0 failed** after the Phase 3 backend-corrections pass — raw output
in [`docs/api-test-results.txt`](docs/api-test-results.txt)) and a full manual run in a real
headless Chrome (12 screenshots above). MongoDB persistence was proven by stopping **both**
`mongod` and the API server, restarting them, and confirming all data *and edits* survived. The
suite also covers the category-rename endpoint, case-insensitive duplicate URLs, and the
Phase 3 validation/error-handling cases (null handling, partial updates, length limits,
malformed payloads — §13–16 of the suite), and is fully re-runnable; rate limiting was
verified live (61-request burst → friendly 429). See
[`docs/testing-report.md`](docs/testing-report.md) §9–10 and
[`docs/refactor-report.md`](docs/refactor-report.md) for the full change list.

| Scenario | Result | Scenario | Result |
| --- | --- | --- | --- |
| 1. Add bookmark | ✅ PASS | 7. Search bookmarks | ✅ PASS |
| 2. Retrieve bookmarks | ✅ PASS | 8. Filter by category | ✅ PASS |
| 3. Edit bookmark | ✅ PASS | 9. Open saved URLs (safe attrs) | ✅ PASS |
| 4. Delete bookmark | ✅ PASS | 10. MongoDB persistence | ✅ PASS |
| 5. Add/remove favorites | ✅ PASS | 11. Invalid URL validation | ✅ PASS |
| 6. Create categories | ✅ PASS | 12. Invalid MongoDB IDs | ✅ PASS |

One bug was found during testing and fixed (form defaulted the category dropdown to the first
alphabetical category instead of "General") — details and re-verification in
[`docs/testing-report.md`](docs/testing-report.md).

## 14. Code0 usage report

Per the assessment requirements, Code0 (`frigga.code0`, the Frigga Labs VS Code extension) was
planned to assist with architecture planning, React component development, Express API
development, MongoDB integration and debugging. The full mapping of Code0's real features
(Plans & Tasks, codebase-aware chat, Security Reviewer, Bug Hunter) to this project — plus the
activity log to complete with genuine evidence — is in
[`docs/code0-usage-report.md`](docs/code0-usage-report.md).

**Honesty note:** the code was developed in an automated sandbox without VS Code, so no genuine
Code0 session occurred and none is claimed; the report deliberately ships as a fill-in template
rather than fabricated usage evidence, as the assessment requires.

## 15. Known limitations

- **Single-user by design** — no authentication/authorization (explicitly out of scope for the
  assessment), so there is one shared bookmark collection.
- **Category on bookmarks is a plain string** (per the spec's schema). Deleting a category
  moves its bookmarks to `"General"`; a bookmark's category string could technically differ
  from the Category collection if data were modified outside the UI/API.
- **Duplicate-URL detection is case-insensitive but otherwise literal** — `https://GitHub.com`
  and `https://github.com` now collide, but trailing-slash variants (`/` vs none) are still
  treated as different URLs.
- **URL reachability is not checked** — a bookmark can be saved for a URL that is offline.
- **Tag entries have no per-item length cap** — the 10 kB request-body limit bounds them in
  practice; duplicates are removed case-insensitively, and the first spelling seen is kept.
- The favorites list does not paginate; the list is intended for personal-scale collections.
- Rate limiting is per-IP and in-memory (`express-rate-limit`): budgets reset when the API
  restarts; behind a reverse proxy, `trust proxy` settings would need adjusting.
- Statistics are fetched once per page load (no live push/websocket updates).

## 16. Future improvements

1. **Import/export** — one-click import from browser-exported HTML bookmark files and export to JSON.
2. **Pagination / infinite scroll** and virtualized lists for very large collections.
3. **Richer search** — include descriptions and tags, fuzzy matching, search-highlighting.
4. **Bulk actions** — multi-select cards to favorite, move category or delete in one go.
5. **Drag-and-drop reordering** of bookmarks within a category.
6. **Dark mode** (the design tokens in `App.css` make this a small change).
7. **URL metadata preview** — fetch page titles/descriptions/favicons when a URL is pasted.
8. **Automated test framework** — port the API suite into Vitest/Supertest and add component tests.
9. **Keyboard shortcuts** — `n` for new bookmark, `/` to focus search.
10. **Optional multi-user mode** — add JWT auth and per-user collections if requirements evolve.
