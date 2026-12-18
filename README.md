# Lotwise

A perishable inventory system with lot traceability, expiry-aware fulfillment and a stock ledger.

[Open interactive demo](https://anhvu1107.github.io/lotwise-inventory/) · [CI results](https://github.com/Anhvu1107/lotwise-inventory/actions/workflows/check.yml) · [Business rules](src/domain.ts) · [API tests](test/api.test.ts)

![Lotwise running with sample data](docs/preview.png)

## Try it

Issue 25 units of espresso. Inspect the split between lots ES-18 and ES-21, then receive a fresh batch with a unique code.

The GitHub Pages demo stores sample data in your browser. Use **Reset demo** to restore the starting state. Run the server below to try the API and SQLite persistence.

## How it works

First-expired, first-out allocation sorts usable batches by expiry date and then lot code. The server recomputes the pick list before deducting any units. Insufficient stock rejects the entire issue.

The business date is fixed at 18 December 2026 for reproducible examples. Lots remain eligible through the printed expiry date. The model covers one stockroom and whole units.

## Run locally

Use Node.js 24.2 or newer and npm. No external services or API keys are required.

```sh
git clone https://github.com/Anhvu1107/lotwise-inventory.git
cd lotwise-inventory
npm ci
npm run build
npm start
```

Open [localhost on port 3000](http://127.0.0.1:3000). Set `PORT` or `DB_PATH` to override the defaults. The local database is `inventory.db`. For a disposable session use `DB_PATH=:memory:`.

## API

| Request | Result |
| --- | --- |
| GET `/api/inventory` | Latest state and version |
| POST `/api/inventory` | Check the supplied version, apply a command and persist the result |
| GET `/api/inventory/report` | Computed available units per product after excluding expired lots |
| GET `/api/inventory/history` | Latest 30 revisions, operation names and UTC timestamps |

Send the following JSON to `POST /api/inventory` with `Content-Type: application/json` on a fresh database. Use the latest version from GET for later edits.

```json
{
  "version": 0,
  "action": {
    "type": "issue",
    "sku": 0,
    "units": 25
  }
}
```

[Fastify](src/server.ts) validates input with Zod. Each write acquires a SQLite writer lock before checking the version. Malformed commands return 400, stale writes return 409 and rejected business rules return 422. A failure leaves the current revision intact.

[React](src/App.tsx) shares the TypeScript rules with the server. The connected UI checks for changes every five seconds while visible. The standalone browser demo uses local storage and cannot provide SQLite transaction guarantees.

## Verification

```sh
npm test
npm run build
npx playwright-core install chromium
npm run test:browser
```

The tests exercise the domain rules, competing updates, rollback and reopening a file-backed database. The browser check starts a temporary server and exercises the built UI at 1360 and 390 pixels. Use `npm run dev:demo` to iterate on the standalone version.

## Scope

This is a local, single-workspace portfolio app with synthetic data. The API binds to loopback and has no user authentication. Each revision stores a whole snapshot for straightforward recovery and inspection. For a shared deployment, add identity and permissions, normalize growing collections and define a retention policy before exposing the service.

