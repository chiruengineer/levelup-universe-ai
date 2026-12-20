# Build status — first playable release

## Delivered in A and B

- Next.js, React, strict TypeScript, Tailwind, locally bundled typography, responsive navigation, web manifest and original orbital art. The landing experiment changes the orbital radius and period.
- Guest Gravity Lab, Business Tycoon and SQL Playground. Each includes controls, a reset, feedback and a scored challenge. SQL has four selectable lessons. Shared lab URLs contain no user data.
- FastAPI, Pydantic, SQLAlchemy and Alembic. SQLite works for local development. Compose provides PostgreSQL. Self-contained services run on CPU.
- Registration, login, onboarding, profile editing, hashed session storage, sign-out and account deletion. Progress survives reloads. The server awards 50 XP once per lab and derives level and mastery from saved rewards. Completing all three unlocks the Explorer badge.
- Curated topic matching, a recommendation based on favorite subject and incomplete labs, and a branch view of the skills. Current progress is capped at 150 XP.

## Verification

- 15 pytest cases passed locally. Starlette reports a TestClient deprecation warning about httpx. Ruff and pip check passed.
- Biome lint at error level, strict TypeScript checking and the Next production build passed.
- Five Playwright tests passed in Chromium against the production frontend and SQLite. Checked 360, 390, 768 and 1440 CSS pixels, including orbital controls, gravity animation and reset on planet change. The account journey tested form validation, a wrong answer, all three clears, XP after refresh, skill inspection, a guest opening a shared link and account deletion. Inspected desktop and mobile screenshots and corrected tablet overlap.
- Alembic found no schema drift on SQLite or PostgreSQL. The Docker builds use an optional host CA mount on this network. The test stack uses port 3100 to avoid the native server on port 3000.
- The Docker web and API images started successfully with PostgreSQL 16. The same Playwright account journey passed against that stack.
- CI is defined but has not run on GitHub. Windows, physical phones, Safari, Firefox and production load remain untested.

## Scope and next step

Setup commands and troubleshooting are in README.md. See ARCHITECTURE.md for the account, reward and simulation models. See SECURITY.md before any public deployment.

The system requires the API even without AI. No live model, arbitrary topic generation, advanced skill graph, full offline cache, sound, light mode, translated lessons, recovery email, payments or administrator tools are included. Language, target and goal are saved preferences. Attempts and in-progress control settings are not saved. An open session expires after seven days. A fixed exercise can be solved by guessing.

Next task: define ExperienceSpec v1 in Pydantic, export JSON Schema and migrate the three curated definitions to it. Validate template bounds, reject unknown keys and unsafe fields, and test the renderer without a model before adding an optional provider. Keep these account and reward tests green. See PRODUCT_ROADMAP.md for subsequent milestones.
