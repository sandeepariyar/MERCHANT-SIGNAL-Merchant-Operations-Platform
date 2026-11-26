# Architecture and operational model

MERCHANT SIGNAL is a synthetic merchant integration incident-response studio. It demonstrates an end-to-end workflow with a React/TypeScript UI, validated HTTP actions and an auditable event log. Nothing is connected to Wolt systems, live POS providers or actual merchant support chats.

```mermaid
flowchart TD
  A[React / TypeScript interface] --> B[GET /api/state]
  A --> C[POST /api/action]
  C --> D[Action validation]
  D --> E[(Cloudflare D1 action log)]
  E --> F[Deterministic projection]
  F --> B
  B --> A
  F --> G[Order traces and support cases]
```

## Recovery is a state machine

An incident starts with a degraded integration and affected operations. An operator first takes ownership, performs the *incident-kind-specific* first repair, then completes the appropriate replay or verification. Only after successful completion does `RESOLVE` become valid.

| Incident | Stage one | Stage two | Invariant |
| --- | --- | --- | --- |
| POS outage | Restore POS connectivity | Replay queued orders | No acknowledgment before replay |
| Menu rejection | Validate corrected menu | Publish menu items | No published state while validation fails |
| Webhook backlog | Recover consumer | Redeliver status events | Delivery queue remains until consumer recovery |
| Catalog mismatch | Reconcile versions | Verify prices | No verified price before reconciliation |

Ownership, support notes and escalations are state transitions too. Notes are retained as events in the isolated demonstration session. Invalid operations return HTTP 409 and do not alter state.

## Session and API behavior

- Browser-generated IDs select an isolated synthetic scenario. They are **not authentication**.
- The server validates action type, payload shape, ownership, recovery preconditions and note length before writing.
- An action key is idempotent only when the session, incident, action type and detail match the original request. Reusing the key with another payload returns HTTP 409.
- D1 rows are replayed in insertion order for a deterministic projection of incidents, notes, audit events and metrics.
- State and action responses avoid cached GET projections.

## Trace semantics

The trace explorer contains eleven sampled fictional orders (including three created by the simulated outage). A trace has a request ID, handoff status, latency and a staged lifecycle. Its later stages depend on the linked incident's repair and replay state. “Connected” does not imply the merchant has acknowledged the order.

The overview activity chart is explicitly illustrative, while status, operational risk and selected sampled trace metrics are derived from the scenario state. No real-time orders, recovery jobs or external network calls occur.

## Production-hardening boundary

This is a portfolio demonstration, not a real customer-support platform. A production implementation would require authenticated tenant/user identity, authorization tied to merchant ownership, rate limiting, CSRF protections, concurrent-write serialization, a session retention policy, event and request tracing, secure chat integrations, background replay with bounded retries, and observability.

See [Security & publishing](SECURITY.md) and the [OpenAPI contract](../contracts/openapi.yaml).
