# Build status — first playable release

## Delivered in A and B

- Next.js, React, strict TypeScript, Tailwind, locally bundled typography, responsive navigation, web manifest and original orbital art. The landing experiment changes the orbital radius and period.
- Guest Gravity Lab, Business Tycoon and SQL Playground. Each includes controls, a reset, feedback and a scored challenge. SQL has four selectable lessons. Shared lab URLs contain no user data.
- FastAPI, Pydantic, SQLAlchemy and Alembic. SQLite works for local development. Compose provides PostgreSQL. Self-contained services run on CPU.
- Registration, login, onboarding, profile editing, hashed session storage, sign-out and account deletion. Progress survives reloads. The server awards 50 XP once per lab and derives level and mastery from saved rewards. Completing all three unlocks the Explorer badge.
- Curated topic matching, a recommendation based on favorite subject and incomplete labs, and a branch view of the skills. Current progress is capped at 150 XP.

## QA and fixes

Review against the original requirements covered the first three playable labs, navigation, account lifecycle, API, database models and migrations, setup, CI and documentation. A and B remain the working scope. The product is suitable for private testing. Public launch needs the controls in SECURITY.md and broader testing.

- Account deletion now verifies the current password. A wrong password leaves the account intact. Login rotates the browser session. SQLite now enforces the same cascading foreign keys as PostgreSQL. Health checks also check application tables.
- POST bodies require a known size up to 16 KiB. SQL execution limits now include statement size in virtual machine operations and disallow bound parameters. A second JOIN dataset checks that the answer generalizes beyond displayed totals.
- Business Tycoon accepts equivalent numeric profit entries. Gravity grading accepts the requested rounded tenth or an answer accurate within 0.005 seconds. Gravity Lab now shows distance remaining and distinct world colors. The vertical distance is normalized.
- Shared links include only the origin and lab route. Home separates mastery and level progress from Explore. SQL practice now has a next-mission control. No dead controls were observed on the tested paths.
- [Mobile dashboard](docs/dashboard.webp) · [Desktop Gravity Lab](docs/gravity.webp)

## Verification

| Check | Observed result |
| --- | --- |
| Before edits | 15 pytest cases and 5 Chromium tests passed |
| Final backend | 23 pytest cases passed. One Starlette warning about the httpx TestClient dependency |
| Native production web build with SQLite | 6 of 6 Playwright tests passed |
| Docker Compose with PostgreSQL 16 | Both images built. The same 6 Playwright tests passed on port 3100 |
| Schema | Alembic check found no pending operations on either database |
| Static and package checks | Ruff, Biome at error level, strict TypeScript, Next production build and pip check passed. npm audit reported zero known vulnerabilities |
| Mobile and desktop | Chromium screenshots captured at 360, 390, 768 and 1440 CSS pixels. Reviewed the landing page, labs, skills and account screens. Mobile bottom navigation stays fixed while content scrolls |

The browser journey exercised form validation, registration, onboarding, incorrect and correct answers, three first clears, 150 XP, level 2, persistence after refresh and login, skill progress, clipboard sharing to a separate guest session, logout, failed deletion and successful deletion. Guest SQL error recovery and reset passed. A separate 390px reduced-motion check blocked external browser requests, registered, saved a Business preference, checked its recommendation, searched for gravity and completed a drop. It made zero external browser requests. The server has no model client. No paid API was needed.

For reproduction use README.md. The Docker QA run used the host CA bundle at build time and an alternate web port. The native preview on port 3000 uses a production build with API_URL set to http://127.0.0.1:8100 and SECURE_COOKIE=1 for HTTPS. The cloud instance may stop when idle. These tests exercised the app directly inside the cloud machine, not the remote owner's authenticated preview gateway.

GitHub-hosted CI, real phones, other browser engines, Windows, native sharing menus, production load and a full accessibility audit remain unverified. SQL still runs inside the API process. Rate limits are local to a worker. Grading is educational and cannot prove independent work. See SECURITY.md for production prerequisites.

## Scope and next step

Setup commands and troubleshooting are in README.md. See ARCHITECTURE.md for the account, reward and simulation models. See SECURITY.md before any public deployment.

The system requires the API even without AI. No live model, arbitrary topic generation, advanced skill graph, full offline cache, sound, light mode, translated lessons, recovery email, payments or administrator tools are included. Language, target and goal are saved preferences. Attempts and in-progress control settings are not saved. An open session expires after seven days. A fixed exercise can be solved by guessing.

Next, define ExperienceSpec v1 in Pydantic, export JSON Schema and migrate the three curated definitions to it. Validate template bounds, reject unknown keys and unsafe fields, and test the renderer without a model before adding an optional provider. Keep these account and reward tests green. See PRODUCT_ROADMAP.md for subsequent milestones.
