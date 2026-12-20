# LevelUp Universe AI

Play. Learn. Evolve.
[Desktop screenshot](docs/desktop.webp) · [Mobile screenshot](docs/mobile.webp)


**Orbit Rescue** · [Desktop](docs/orbit-rescue.webp) · [Mobile](docs/orbit-mobile.webp)

Open `/#rescue/1` or select Orbit Rescue. Drag to aim through three pilots and the gate, then launch. Gravity bends the route. Pause for two more course changes, rewind a miss or open Flight school for a guided route. Try Daily for a new map at midnight UTC. After docking, share a replay or race your best on this browser. Recipients need access to the same running app.

Write SQL across 1,000 missions, land a spacecraft or run a five-day shop. Guests can try every lab. Create an account and save a profile before solving challenges to earn XP. Open Skill Tree to inspect progress. Topic search matches keywords against three curated lessons. No AI key, subscription or GPU is required.

## Play

- Open **Play** or `/#sql/1` to start the campaign. Pick a tier and range to jump ahead. Mission 501 teaches joins, 801 starts windows, and 1000 combines grouping and ranking. The original four exercises remain at `/#sql/tutorial`.
- Use the editor or tap SQL tokens. Run with Ctrl/Command + Enter. Compare Output with Target. A correct answer must work on two unseen datasets too. Every ten distinct clears advance your SQL level.
- Try **Last burn** at `/#gravity/arcade`. Launch, then brake once in the green window. For untimed play, plan a burn in milliseconds.
- Try **Market rush** at `/#business/arcade`. Choose stock, price and advertising. Close five days above the target. The violet bar forecasts cash and inventory carries over.
- A registered profile saves clears, method bonuses and XP. Guest practice marks last within the browser tab. Shared links require the recipient to have access to the running app.

[SQL campaign](docs/sql-campaign.webp) · [Last burn](docs/last-burn.webp) · [Market rush](docs/market-rush.webp)

## Get the code

After the changes are merged, run these commands in PowerShell or a shell.

```sh
git clone https://github.com/chiruengineer/levelup-universe-ai.git
cd levelup-universe-ai
```

For an existing checkout, save your changes first and run `git pull --ff-only` on the relevant branch. Rerun the dependency and migration commands after updating.

## Docker Compose

Use Docker Desktop with Linux containers or Docker Engine with Compose v2. Copy .env.example to .env once. In PowerShell use `Copy-Item .env.example .env` or in bash use `cp .env.example .env`. Set POSTGRES_PASSWORD to a fresh URL-safe random value, for example the output of `python -c "import secrets;print(secrets.token_hex(24))"`. Keep this file private. Then run

```sh
docker compose up --build
```

Open http://localhost:3000 and check http://localhost:3000/api/health. Use `docker compose down` to stop. PostgreSQL persists in the pg volume. The API migrates at startup. No manual seed is needed. Each SQL run loads its own sample records. The web image uses the private api service. Never publish the database port.

## Local setup without Docker

Use Python 3.12 and Node 24 with npm. Run from the repository root in two terminals. SQLite is the default. Native processes read exported environment variables, not the root Compose .env file.

Terminal one on Linux or macOS

```sh
cd apps/api
python3.12 -m venv .venv
source .venv/bin/activate
python -m pip install -r requirements.txt
alembic upgrade head
python -m uvicorn main:app --reload
```

Terminal one on Windows PowerShell

```powershell
Set-Location apps/api
py -3.12 -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r requirements.txt
.\.venv\Scripts\alembic.exe upgrade head
.\.venv\Scripts\python.exe -m uvicorn main:app --reload
```

Terminal two on either platform

```sh
cd apps/web
npm ci
npm run dev
```

Open http://localhost:3000 or http://localhost:3000/#gravity. Native API docs are at http://127.0.0.1:8000/docs. Cloud development needs only port 3000 forwarded through the supported preview feature. Sessions and share links require a running server reachable by the visitor. A cloud workspace is temporary.

## Verification and troubleshooting

- In apps/api with the virtual environment active, run `alembic check`, `ruff check *.py` and `pytest -q`. In PowerShell you can prefix each executable with `.\.venv\Scripts\`.
- In apps/web run `npm run lint` and `npm run check`. Stop the development frontend before running `npm run build` and `npm start` in the same directory.
- With both servers up, run `npx playwright install chromium` then `npm test` in apps/web. Alternatively set CHROMIUM to the installed browser executable. Set TEST_URL for another base address. Use a disposable local database for tests. Screenshots are written under test-results.
- If npm cannot write its cache, use `npm ci --cache .next/npm-cache`. On a managed network use the approved trust bundle for both package managers. Docker builds support a BuildKit secret named ca containing that bundle.
- If ports conflict, stop the other service or change the frontend port with `npm run dev -- -p 3100`. If the API moves, set API_URL before starting or building Next. Keep cookies on the same hostname.
- If tables are missing check DATABASE_URL, run migrations from apps/api and restart. PostgreSQL URLs use postgresql+psycopg. Existing Compose volumes retain their first password. Restore the matching password before restarting.

See [build status](BUILD_STATUS.md), [architecture](ARCHITECTURE.md), [security](SECURITY.md) and [roadmap](PRODUCT_ROADMAP.md).

### Managed Linux build networks

If the host trusts a corporate or cloud proxy but container installs report a certificate error, use the host's approved CA bundle during the two install layers. The optional override mounts the bundle temporarily and keeps TLS verification enabled.

```sh
docker compose -f docker-compose.yml -f compose.cloud.yml up --build
```
