# Lotwise

A perishable inventory system with lot traceability, expiry-aware fulfillment and a stock ledger.

[Explore Lotwise](https://anhvu1107.github.io/lotwise-inventory/) · [Run locally](#run-locally) · [CI results](https://github.com/Anhvu1107/lotwise-inventory/actions/workflows/check.yml) · [Business rules](src/domain.ts) · [API tests](test/api.test.ts)

[![Interactive Lotwise overview](docs/landing.png)](https://anhvu1107.github.io/lotwise-inventory/)

## Inside the workspace

![Lotwise running with sample data](docs/preview.png)

## Isolate a lot without losing stock

Hold ES-18. A 25-unit issue now uses only ES-21. Release the held lot and issue 25. The plan should split across ES-18 and ES-21. Filter the movement log by either code.

When running locally, select the primary action on the overview to open the application, then create an account with an email and password to get your own private workspace. Save a change, sign out, restart the server and sign in again. The same SQLite file retains your changes.

[Sign-in preview](docs/login.png) · [Workspace isolation tests](test/email.test.ts) · [Persistence check](test/restart.mjs)

## How it works

First-expired, first-out allocation sorts usable batches by expiry date and then lot code. The server recomputes the pick list before deducting any units. Insufficient stock rejects the entire issue.

The business date is fixed at 18 December 2026 for reproducible examples. Lots remain eligible through the printed expiry date. The model covers one stockroom and whole units.

### Engineering notes

Quarantine changes availability without subtracting physical stock. The server recalculates every deduction against the current state, even when the client has already previewed a pick list.

Expired or depleted lots cannot change hold status. New movements store structured lot codes. Older movements without codes remain visible in All lots.

## Run locally

Use Node.js 24.2 or newer and npm. No external services or API keys are required.

```sh
git clone https://github.com/Anhvu1107/lotwise-inventory.git
cd lotwise-inventory
npm ci
npm run build
npm start
```

Open [localhost on port 4107](http://localhost:4107). Set `PORT` or `DB_PATH` to override the defaults. The local database is `inventory.db`. For a disposable session use `DB_PATH=:memory:`.

## Manage access on the local server

Select **Create account**. Enter an email address and a unique passphrase of 15–128 characters. Registration signs you in as the administrator of a new workspace. Email is a local identifier. There is no verification email or password recovery. Use sample data.

Use **Team** to invite a Viewer, Editor or Admin by username. A teammate can select **I have an invitation** to activate a one-time code and then use **Team sign-in**. Members see only their own workspace. Sign in with an email for a personal account.

[Setup and HTTP headers](docs/ACCESS.md) · [Enforcement](src/access.ts) · [Access tests](test/access.test.ts) · [Load results](docs/LOAD.md)

<details>
<summary>Team management in the connected app</summary>

![Team and role controls](docs/team.png)

</details>

## Public overview

The root page runs an interactive example with sample data in English and Vietnamese. It makes no session or data requests. Open the workspace through the primary button or visit /app.html directly. Existing sessions resume there. Sign-in, registration and writes stay on the application server.

Run npm run build:overview to generate site-dist for static hosting. This build links to setup instructions and contains no sign-in form. After both builds, use npm run test:landing with CHROME_CHANNEL set to chrome to check layouts, language switching, sample calculations and navigation.

## Verify persistence

With Chrome installed and CHROME_CHANNEL set to chrome, run npm run test:restart after building. The test uses a disposable on-disk database, signs up in Chrome, commits a business action, signs out, stops the Node process and checks the complete saved snapshot from a fresh browser session after restarting. It leaves your application database untouched.

## Local API

The following routes describe the local Fastify server. Use an authenticated client for these examples. POST and PATCH requests require `X-Workspace: 1` and authenticated mutations require the session's `X-CSRF-Token`. Retry keys are scoped to the signed-in account. Only admins can read the history endpoint.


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

### Another scenario

Use a quality action to hold a batch. Set held to false to return it to allocation.

```json
{
  "type": "quality",
  "code": "ES-18",
  "held": true
}
```

### Lost responses and concurrent edits

The [browser client](src/workspace.ts) attaches an `Idempotency-Key` to a write. The server stores a fingerprint of the parsed payload and its committed version in the same transaction as the state. If the HTTP response disappears, the client retries once with the original key and payload. A replay returns the **latest** state plus `Idempotency-Replayed: true` and the original `Committed-Version`. Reusing a key with a different command returns 409. A rejected operation consumes no key.

For a manual check, send the first POST twice with the same version and `Idempotency-Key: test-run-001`. Inspect `GET /api/inventory/history` and verify that the command appears once. When sending a new edit, use a fresh key and the latest version.

## Verification

Run `npm run test:smoke` for the CI workload. The [benchmark guide](docs/LOAD.md) gives the exact commands, measured latencies and limits for the full and multi-account workloads.

```sh
npm test
npm run build
npx playwright-core install chromium
npm run test:browser
```

The tests exercise the domain rules, competing updates, rollback and reopening a file-backed database. The browser check starts a temporary server and exercises the built UI at 1360 and 390 pixels. The connected check deliberately drops a successful POST response and verifies a single replay. The demo check corrupts one storage entry, reloads, then verifies that recovery preserves unrelated browser data.

Run `npm run demo` to produce `demo-dist/` independently of the connected build in `dist/`. Set `TEST_DEMO=1` when running `npm run test:browser` against the standalone build. Use `npm run dev:demo` for development. On browsers with the Web Locks API, tabs serialize local writes. Other browsers rely on a best-effort revision check.

## Standalone scope

This local workspace uses synthetic data. Each revision stores a complete snapshot for recovery and inspection. Before a wider rollout, address backup and retention policies, recovery for lost passwords, TLS termination and the cost of growing snapshot history.
