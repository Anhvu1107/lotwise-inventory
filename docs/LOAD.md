# Lotwise · API benchmark

**45,936 measured requests** across two separate runs. All response counts and state checks passed. Receive a new, uniquely coded lot and issue one unit by expiry order.

Measured 2026-12-18 UTC on Windows with Node.js v24.18.0, Intel(R) Core(TM) i7-10750H CPU @ 2.60GHz and 16 GiB RAM.

## Burst workload

| Scenario | Max in flight | Requests | Responses | req/s | p50 ms | p95 ms | p99 ms | max ms |
| --- | ---: | ---: | --- | ---: | ---: | ---: | ---: | ---: |
| read | 16 | 2,000 | 200 × 2,000 | 8,227.42 | 1.72 | 3.33 | 5.05 | 5.9 |
| read | 64 | 5,000 | 200 × 5,000 | 10,011.72 | 6.1 | 7.81 | 11.84 | 15.55 |
| read | 128 | 10,000 | 200 × 10,000 | 10,084.91 | 12.24 | 15.49 | 25.37 | 33.98 |
| mixed | 10 | 5,000 | 200 × 5,000 | 1,978.26 | 2.87 | 5.91 | 8.24 | 14.71 |
| access | 32 | 1,000 | 401 × 500, 403 × 500 | 13,166.9 | 2.33 | 2.77 | 3.96 | 3.99 |
| contention | 16 | 400 | 200 × 25, 409 × 375 | 1,525.6 | 6.02 | 9.09 | 9.87 | 10.69 |

Final version **525**. All 375 conflicts and 1,000 access rejections were expected.

## Multi-account workload

| Scenario | Max in flight | Requests | Responses | req/s | p50 ms | p95 ms | p99 ms | max ms |
| --- | ---: | ---: | --- | ---: | ---: | ---: | ---: | ---: |
| active | 24 | 7,800 | 200 × 7,800 | 777.35 | 3.02 | 5.71 | 8.03 | 26.04 |
| disabled | 24 | 7,488 | 200 × 7,176, 401 × 312 | 747.69 | 3.19 | 6.2 | 8.03 | 11.84 |
| re-enabled | 24 | 7,248 | 200 × 6,946, 401 × 302 | 722.89 | 3.71 | 7.08 | 8.9 | 13.21 |

Final version **118** in a separate, fresh database. The revoked session received 614 HTTP 401 responses while other sessions kept working.

## Run it again

After the installation step in the README, run these commands from the application directory. Each command starts and stops its own API. The scripts accept no target URL, credentials or existing database.

```sh
npm run test:smoke
npm run test:load
npm run test:steady
```

[Workload](../test/load.mjs) · [Full measurements](load.json) · [Multi-account measurements](steady.json)

The driver starts Fastify in a child process on a random loopback port with a temporary file-backed SQLite database in WAL mode. Requests use HTTP keep-alive, real session cookies and CSRF proofs. Responses are parsed before the timer stops. The driver checks expected status codes, one winner per contested version, the final audit event and the final snapshot and report against in-process domain calculations. A timeout, transport failure, unexpected response or mismatched state fails the run. Setup, control calls, account activation and 250 warm-up reads per measured profile are excluded.

### What the rows measure

- **Read** alternates current state and report for a single signed-in Viewer at three concurrency limits. Concurrency counts in-flight requests. It does not represent distinct people.
- **Mixed** runs 500 batches. Each includes nine Viewer reads and one Editor command. The next batch waits for the previous one. This produces 500 accepted writes.
- **Access** attempts 500 anonymous writes and 500 Viewer writes. Exactly 500 responses of each type, 401 and 403, are required. The snapshot must remain unchanged.
- **Contention** submits 25 groups of 16 commands against the same revision using different retry keys. Exactly one must commit in each group, giving 25 successes and 375 expected 409s.
- **Multi-account** uses 23 different Viewer sessions and one Editor session. The driver sends one request per session in each batch, waits 20 ms between batches and writes every eighth batch. A separate Admin disables a Viewer after ten seconds and re-enables it ten seconds later. The original session must receive 401 in both later windows. Other sessions must continue returning 200. Throughput includes the pacing delay. Latency excludes it.
- **CI** uses a smaller smoke profile on each push. The larger workloads run locally and are kept out of the public demo.

### How to read the numbers

Latencies use nearest-rank percentiles in milliseconds across all expected statuses for each row. Results are a single run on a development machine, with possible background activity. Each profile starts from the sample data. The full profile is a short burst and the multi-account profile spans about 30 seconds. Neither measures simultaneous password hashing, TLS, external networks, browser rendering, long-running stability or production capacity. The load generator shares the machine with the server, which has a single SQLite writer and stores a snapshot per revision.
