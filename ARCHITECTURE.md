# Architecture

The Next.js app serves a responsive single-page learning flow. Hash routes carry public lab identifiers only. A same-origin rewrite forwards /api requests to FastAPI. In Docker the browser needs only the web port. Frontend files live in apps/web/app. Page handles navigation, account handles authentication, orbit models relative circular periods and lab handles controls, feedback and results. The manifest enables standalone display where supported. Server connectivity is required.

The Python modular monolith in apps/api separates endpoints in main.py, persistence in models.py and grading in labs.py. Alembic owns schema changes. The users table holds identity and one serialized set of Pydantic-validated preferences. Sessions and rewards reference it. A composite primary key on user and reward identifier makes each payout idempotent. Level equals one plus total XP divided by 100 rounded down. Three completions unlock a derived Explorer badge. Mastery reflects a single exercise, not a qualification.

## API

See /openapi.json on the native backend. GET /api/me returns the current account projection or null. GET /api/health checks the database. POST /api/register and /api/login take email and password. POST /api/profile saves onboarding preferences. POST /api/logout ends the browser session. POST /api/delete requires a JSON password field and removes the account, sessions and rewards atomically. Include X-Levelup set to 1 on all writes and use same-origin cookies. POST /api/check accepts an Attempt and returns correct, award, user and optional SQL rows and columns. The server ignores browser calculations and validates the submitted settings itself.

## Learning models

- Orbital period ratio is the radius ratio raised to 1.5 for circular motion around a fixed central mass. Size and speed are illustrative.
- Gravity uses constant acceleration from rest with no drag. Height is in metres. Time is sqrt(2h/g) and downward speed is gt. The view normalizes the full drop to the available height.
- Business demand is max(0, 200 − 4 × price + floor(marketing / 10)). Profit equals units × (price − cost) − marketing. These are fictional assumptions.
- SQL uses fresh in-memory SQLite tables per request. Grading compares unordered result rows including duplicates and checks which tables were read. The final JOIN must also produce correct totals on a second dataset with different names and orders. Only that task awards XP within the quick tutorial. Earlier lessons can be practiced independently.

The curated catalog is shipped in shared.ts and the Python query function seeds fictional data on demand. There is no external model or code execution pipeline. Future generated content must select trusted renderers through a versioned, bounded schema.

## Campaign and arcade contracts

GET /api/campaign/{number} returns the prompt, schemas, sample data, target rows and previously earned methods. POST /api/campaign accepts number and sql. The catalog combines 10 tiers, 10 worlds per tier and 10 exercises per world. Grading executes a trusted reference query and the submitted read-only query separately on three deterministic fixtures. It checks columns by position, duplicate row counts and ordering where requested. The function allowlist supports aggregates, text operations and analytical windows. Method recognition combines unquoted keywords with SQLite read, function and query-plan metadata. Recognition is heuristic and does not establish optimality.

Ledger keys sql/N award 20 XP in tier one, increasing by 5 per tier. Every tenth mission adds 25 XP. Keys sql/N/Method award 5 XP once per method, including on the first submission if applicable. Priority is Window, CTE, Subquery, Join, Aggregate, Set. Direct answers have no technique bonus. The SQL branch opens after the tutorial JOIN or 10 campaign clears. The independent SQL level starts at 1 and reaches 101 after 1,000 clears. Existing reward keys and database schema are unchanged.

GET /api/arcade/{stage} supplies parameters for stages 1 through 12. POST /api/arcade accepts a flight with burn time in milliseconds or a venture with one to five orders. The API recomputes the outcome. A clear awards 30 XP once under flight/N or venture/N. Timing is self-reported and can also be selected with a slider. This is intended for individual learning.

- Last burn models a constant gravitational field and an instantaneous pulse setting velocity to zero. Braking at or after impact fails. The green band represents remaining safe time or height.
- Market rush begins with $500. Each day charges quantity times wholesale cost plus ads before sales. Demand equals the daily baseline minus three times price plus floor(ads / 5), bounded below by zero. Sales are limited by available inventory. Remaining inventory has no terminal cash value.
