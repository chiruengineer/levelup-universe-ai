# Build status — Data Lens

## Game recovery

The shared web API client releases controls after a 12-second request timeout and reports network failures. Last Burn clips the submitted time to the impact boundary and can retry the same burn after a failed score request. Vault Breach scores imported decimal tiles exactly and uses an elapsed-time deadline across locks. Untimed practice is available. Regression checks cover score retry, the vault deadline and resubmission after invalid SQL.
Production build, lint, TypeScript, 25 Chromium tests and 27 backend tests passed. A deliberately stalled campaign request timed out and re-enabled the editor controls.


## Interface and branding

The product displays LevelUp Universe in its header, account screens, browser title and install manifest. The homepage leads with the SQL campaign and links directly to scanning, report comparison and the simulation. Shared surfaces, navigation states, focus styles and short route transitions apply across existing screens. Reduced-motion preferences disable the entrance animation. Existing data and feature behavior are preserved.

Production build, lint, TypeScript and all 22 Chromium browser tests passed. Reviewed views at 390, 768 and 1440 pixels. The preview server responded on the configured port from the cloud machine.


## Dashboard Health Check

Open /#health. Compare two CSVs, pasted tables or camera scans of matching reports. The sample is available on entry. Detailed tables use additive totals and rank category contributions by absolute movement. KPI snapshots compare one named measure at a time. Download a plain-text briefing. Check scan accuracy, equal periods, units and filters before using the results. Both reports stay in the current browser session.

## Analyst dashboard update

Choose Analyze · Excel / BI after reviewing a table, CSV or dashboard scan. Tables support grouped sums or averages, ISO date comparisons, quality checks and suggested visuals. Dashboard scans support separate label and number lines with unit labels. Verify pairings manually. Recommendations use local rules. Production build, lint, type check and all seven Data Lens tests passed with generated images and a simulated camera. Physical screen capture and native Excel or Power BI workbooks remain untested.

Open `/#lens` on HTTPS or localhost. Select Table, Question or Dashboard and use Camera or Photo. Review recognized text before projecting. CSV and sample data also work. Drag the panel, tilt it, tap a column to sort, or select a numeric bar to write a filter. Bars show magnitudes for up to twelve numeric entries in source order. Use Switch to 2D for a flat editor.

- OCR and SQLite run locally with assets copied by npm predev and prebuild. Run npm ci first. Use English print and rectangular data with up to 300 rows and 12 columns. Optical recognition can misread labels, currency, separators and digits.
- The camera effect is a screen overlay with manual positioning. Dashboard recognition extracts visible text and simple label/value pairs. Excel and Power BI help generates formula examples assuming normalized headers and a data table. Hidden measures, native workbook files and spatial tracking remain outside this release.
- Chat uses fixed calculations on whole columns. Practice questions last for the current workspace. Queries use a single data table and run in disposable workers. Analyst files at `/#lens/cases` compares query results across five fictional days. Vault Breach at `/#lens/vault` offers three timed or untimed arithmetic locks. Both modes are local practice without account XP.
- Verified production build, lint, TypeScript, 27 backend tests and 18 Playwright tests. Chromium used a simulated camera and generated printed samples. The preview host answered on port 3000. Physical phone and external gateway checks remain pending.
- Next milestone — test angled paper, reflections, permissions and camera stop behavior on iOS and Android, then add user-controlled cropping and perspective correction.

## Orbit Rescue

- Play `/#rescue/1` as a guest or signed in. Twelve sectors progress from one gravity source to three. A deterministic daily map rotates at midnight UTC. Three burns, rewind, slow motion and a guided path support experimentation. [Desktop](docs/orbit-rescue.webp) · [Phone](docs/orbit-mobile.webp)
- Scores reward rescuing pilots, docking quickly and conserving burns. Each burn sets velocity in a simplified 2D field. Replays encode the sector and bounded flight inputs in the URL fragment. The receiving browser recomputes the flight and score. Personal bests use browser storage shared by users of that browser profile. There is no account XP, live multiplayer or verified ranking for this mode. Private preview links require access.
- Verified the production build, TypeScript, Biome, 27 backend tests (one existing TestClient warning) and 12 Chromium suite tests. Checks included full-rescue solutions across 12 sectors and 365 daily seeds, invalid replay rejection, phone play, rewind, redirect, record persistence and a second browser reproducing 3,886 points. Reviewed layouts at 360, 390, 768 and 1440 pixels. The local API health check passed through port 3000. External preview access and physical devices remain unverified.
- Next milestone — observe first-time players on phones, especially whether they discover course correction and voluntarily replay. Then add server replay validation and one first-clear award per sector and daily map before offering account competition.

## SQL campaign and arcade

- Play opens 1,000 SQL missions built from 100 exercise patterns across ten fictional datasets. Difficulty moves from projection through joins, nested queries, windows and multi-stage ranking. Each group of ten ends with a higher-value mission. All tiers are accessible for practice.
- SQL level rises every ten unique clears. Profile XP rises with difficulty, with one extra 5 XP award per recognized method per mission. Every SQL submission gets at most one technique classification. Repeating a paid approach adds nothing. See ARCHITECTURE.md for scoring.
- Last burn has twelve timed or manually planned landing challenges. Market rush has twelve five-day inventory, cash and advertising challenges. Each stage has a 30 XP first-clear reward. The original experiments and quick tutorial remain available.
- New interface elements include an orbital mission map, rank progress, touch SQL tokens, hints, output tabs, animated rewards, a flight meter and a live shop forecast. [Campaign](docs/sql-campaign.webp) · [Last burn](docs/last-burn.webp) · [Market rush](docs/market-rush.webp)

## Previous SQL and arcade verification

- 27 backend tests passed. Every campaign prompt was unique and every reference answer passed on three fixtures with a nonempty visible target. Automated checks cover duplicate rewards, method bonuses, account isolation, SQL limits and a winning strategy for all 24 arcade stages. One existing TestClient deprecation warning remains.
- All 9 Playwright tests passed against SQLite and again against the Docker Compose PostgreSQL stack. Chromium covered touch-sized token entry, progress, method replay, advanced navigation, both arcade modes, the legacy labs, onboarding, login and sharing.
- Reviewed new screens at desktop and mobile sizes. Checked for horizontal overflow at 360, 390, 768 and 1440 CSS pixels. Next production build, TypeScript, Biome, Ruff and Alembic checks on both databases passed. Tested mission 501 via port 3000 on the machine’s non-loopback address.
- No model, hosted inference or paid service is required. The catalog is generated deterministically. Techniques repeat across worlds. Method detection is heuristic. Checks compare results rather than proving semantic equivalence for every possible input. The SQL subset excludes data modification. Guests only retain practice markers in the current tab. Arcade timings are educational and self-reported. Stages can be replayed but an unfinished run is not restored after a reload.


## Delivered in A and B

- Next.js, React, strict TypeScript, Tailwind, locally bundled typography, responsive navigation, web manifest and original orbital art. The landing experiment changes the orbital radius and period.
- Guest Gravity Lab, Business Tycoon and SQL Playground. Each includes controls, a reset, feedback and a scored challenge. The quick tutorial has four selectable lessons. Shared lab URLs contain no user data.
- FastAPI, Pydantic, SQLAlchemy and Alembic. SQLite works for local development. Compose provides PostgreSQL. Self-contained services run on CPU.
- Registration, login, onboarding, profile editing, hashed session storage, sign-out and account deletion. Progress survives reloads. The server awards 50 XP once per lab and derives level and mastery from saved rewards. Completing all three unlocks the Explorer badge.
- Curated topic matching, a recommendation based on favorite subject and incomplete labs, and a branch view of the skills. The introductory challenges alone are worth 150 XP.

## Earlier foundation QA and fixes

Review against the original requirements covered the first three playable labs, navigation, account lifecycle, API, database models and migrations, setup, CI and documentation. A and B remain the working scope. The product is suitable for private testing. Public launch needs the controls in SECURITY.md and broader testing.

- Account deletion now verifies the current password. A wrong password leaves the account intact. Login rotates the browser session. SQLite now enforces the same cascading foreign keys as PostgreSQL. Health checks also check application tables.
- POST bodies require a known size up to 16 KiB. SQL execution limits now include statement size in virtual machine operations and disallow bound parameters. A second JOIN dataset checks that the answer generalizes beyond displayed totals.
- Business Tycoon accepts equivalent numeric profit entries. Gravity grading accepts the requested rounded tenth or an answer accurate within 0.005 seconds. Gravity Lab now shows distance remaining and distinct world colors. The vertical distance is normalized.
- Shared links include only the origin and lab route. Home separates mastery and level progress from Explore. SQL practice now has a next-mission control. No dead controls were observed on the tested paths.
- [Mobile dashboard](docs/dashboard.webp) · [Desktop Gravity Lab](docs/gravity.webp)

## Earlier foundation verification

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

Next, add multi-table case studies and adaptive review based on missed concepts. Then define ExperienceSpec v1 in Pydantic, export JSON Schema and migrate the three curated definitions to it. Validate template bounds, reject unknown keys and unsafe fields, and test the renderer without a model before adding an optional provider. Keep these account and reward tests green. See PRODUCT_ROADMAP.md for subsequent milestones.
