# LinkVault — Code0 Usage Report

**Extension:** CodeZero (Code0) AI IDE by Frigga Labs — `frigga.code0`
<https://marketplace.visualstudio.com/items?itemName=frigga.code0>

## 1. Honest disclosure first (read this)

The assessment asks for 3–5 **genuine** Code0-assisted development activities and explicitly
forbids fabricated usage evidence. This project's code, tests and screenshots were produced in
an automated Linux sandbox that has **no VS Code, no GUI, and no Frigga account**, so **no
genuine Code0 session took place during automated development, and none is claimed.**
Everything else in this repository (source code, 36/36 API test results, screenshots, reports)
is real and reproducible — see [`testing-report.md`](testing-report.md).

Rather than invent fake "activities", this report contains:

1. An accurate description of what Code0 is and where it fits this exact project;
2. Four concrete planned activities (the 3–5 requested) with task, expected assistance,
   independent verification steps and outcome placeholders;
3. A ready-to-fill activity log plus an evidence checklist so the developer can complete
   genuine sessions and record them honestly.

If your submission requires pre-filled activities, run the four sessions in §4 (≈30–45 minutes
total) and fill in the log from what actually happens — do not submit the placeholders as-is.

## 2. What Code0 is (verified from the official marketplace page)

Code0 is a free VS Code extension (VS Code ≥ 1.90) that provides an "AI engineering workspace
inside VS Code" built around organization-wide context: it indexes repositories into a shared
graph and drives coding agents with that context. Key capabilities relevant to LinkVault:

- **Codebase-aware chat** — answers questions against the indexed codebase; can search text,
  find symbols, read files, and pull dependency graphs.
- **Plans & Tasks** — larger requests become phased plans that you approve before execution,
  with per-task commits.
- **Agent team** — a lead agent delegates to specialists: PR Reviewer, Security Reviewer,
  Git Helper, **Bug Hunter**, and **Test Writer** (up to three run concurrently).
- **Git Tree** — visual Git client (history, diffs, blame, branches).
- **Memory & Skills** — agents keep fact sheets and read `SKILL.md` playbooks.
- **Modes** — Normal, Auto, Planned, Coffee (unattended execution of approved plans).

Requirements: VS Code 1.90+, a Frigga account in an organization, and a free OpenRouter
account or one of the supported agent CLIs. All indexing and agent turns run locally.

## 3. Where Code0 was planned to be used in LinkVault

| Development phase (spec §12) | Planned Code0 assistance | Why it fits |
| --- | --- | --- |
| Phase 1 — Architecture planning | Draft the two-tier architecture (Vite SPA ↔ Express API ↔ MongoDB) as a **Plan**, then approve tasks per phase | Plans & Tasks matches the spec's phased build |
| Phase 4 — Express API + validation | Ask chat to review `middleware/validate.js` and `errorHandler.js` for missed error classes (CastError, 11000, ValidationError); run **Security Reviewer** over CORS/Helmet config | Specialist agents target exactly this |
| Phase 5 — React components | Use codebase-aware chat to scaffold `BookmarkForm` state handling and check hook ordering (rules-of-hooks) before running the app | Chat sees the whole component tree |
| Phase 7/8 — Debugging | Point **Bug Hunter** at the favorites-toggle + list-refetch flow and the form default-category bug found during testing | The bug in §8.1 of the testing report is a real example to hand it |
| Phase 9 — Repository prep | Use **Git Tree** for the commit history and **PR Reviewer** over the final diff before pushing to GitHub | Matches the "GitHub repository" deliverable |

## 4. Planned activities to complete (with genuine evidence)

Run these four sessions in VS Code with the LinkVault folder open, then fill the table in §5.
Each activity lists what to ask, and — importantly — how to **independently verify** the
result so you are never trusting the agent blindly.

### Activity 1 — Architecture plan approval

- **Task:** Ask Code0 (Planned mode) to produce a phased build plan for a MERN bookmark
  manager with the exact API list in the spec (10 endpoints) and the two models.
- **Assistance received:** _fill in: what the plan proposed, what you changed_
- **Independent verification:** compare every route/model in the approved plan against
  `server/routes/*.js` and `server/models/*.js`; all 10 endpoints must exist.
- **Outcome:** _fill in_

### Activity 2 — React component development

- **Task:** Ask chat to review `client/src/components/BookmarkForm.jsx` for controlled-input
  and rules-of-hooks issues, then apply the suggested cleanup yourself.
- **Independent verification:** `npm run build` in `client/` must pass and the modal must
  still open/edit/save correctly in the browser.
- **Outcome:** _fill in_

### Activity 3 — Express API hardening

- **Task:** Run the **Security Reviewer** agent over `server/middleware/` and
  `server/server.js` (CORS whitelist, Helmet, body-size limit, regex escaping).
- **Independent verification:** re-run the API suite (`bash scripts/linkvault-api-tests.sh`)
  — all 36 checks must still pass, including malformed-ID (400) and duplicate (409) cases.
- **Outcome:** _fill in_

### Activity 4 — Debugging with Bug Hunter

- **Task:** Describe the bug found during testing (form defaulted category to the first
  alphabetical category instead of "General") and let Bug Hunter locate the faulty state
  seeding in `BookmarkForm.jsx` before showing it the fix.
- **Independent verification:** open the Add-bookmark modal — the dropdown must default to
  "General"; add a bookmark and confirm its category in MongoDB.
- **Outcome:** _fill in_

## 5. Activity log (fill in after running the sessions above)

| # | Activity (phase) | Code0 assistance actually received | Independent verification performed | Outcome |
| --- | --- | --- | --- | --- |
| 1 | Architecture planning (Plans & Tasks) | | | |
| 2 | React component development (chat review) | | | |
| 3 | Express API hardening (Security Reviewer) | | | |
| 4 | Debugging the category-default bug (Bug Hunter) | | | |

## 6. Evidence checklist for genuine usage

Collect at least two of the following per activity — they are impossible to fake by accident
and easy to produce honestly:

- A screenshot of the Code0 panel showing your prompt **and** the response (VS Code window,
  not a cropped text dump);
- The approved Plan/Tasks view for Activity 1;
- A commit made through Code0's Git Tree with the per-task commit message it generated
  (`git log --show-signature` or the commit screenshot);
- A short screen recording of one session.

## 7. Notes

- The Code0 feature descriptions above come from the official marketplace listing
  (retrieved 2026-12-16); verify current behavior against the extension itself when you run it.
- This report intentionally contains no screenshots or logs of "Code0 sessions" because none
  occurred — adding fabricated ones would violate the assessment's own rule.
