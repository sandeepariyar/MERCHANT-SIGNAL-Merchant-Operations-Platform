# MERCHANT SIGNAL

**An independent merchant-operations engineering case study by Sandeep Pariyar.** Built with React, TypeScript, Cloudflare Workers, D1 and an interactive component library.

<p>
  <a href="https://sandeep-merchant-signal.pages.dev/"><img alt="Launch full interactive React app" src="https://img.shields.io/badge/LAUNCH-FULL%20REACT%20APP-0f8c70?style=for-the-badge&logo=cloudflarepages&logoColor=white" /></a>
  <a href="https://sandeepariyar.github.io/MERCHANT-SIGNAL-Merchant-Operations-Platform/"><img alt="Open interactive web showcase" src="https://img.shields.io/badge/OPEN-WEB%20SHOWCASE-0f8c70?style=for-the-badge&logo=githubpages&logoColor=white" /></a>
  <a href="https://sandeepariyar.github.io/MERCHANT-SIGNAL-Merchant-Operations-Platform/#workflow"><img alt="Try the incident walkthrough" src="https://img.shields.io/badge/TRY-INCIDENT%20WALKTHROUGH-15363d?style=for-the-badge" /></a>
  <a href="https://sandeep-merchant-signal.pages.dev/design-system"><img alt="Explore design system" src="https://img.shields.io/badge/EXPLORE-DESIGN%20SYSTEM-327f76?style=for-the-badge" /></a>
</p>
<p>
  <a href="docs/ARCHITECTURE.md"><img alt="Architecture documentation" src="https://img.shields.io/badge/READ-ARCHITECTURE-607e77?style=flat-square" /></a>
  <a href="docs/SECURITY.md"><img alt="Security boundaries" src="https://img.shields.io/badge/READ-SECURITY%20NOTES-607e77?style=flat-square" /></a>
  <a href="actions"><img alt="Automated checks" src="https://img.shields.io/badge/VIEW-TEST%20RUNS-607e77?style=flat-square" /></a>
</p>

MERCHANT SIGNAL is a modern, interactive operations workspace for a fictional Helsinki-region merchant network. It explores reliable order delivery, POS integrations, incident response and internal support tools: the kinds of problems described in Wolt's merchant platform and support engineering roles.

![MERCHANT SIGNAL overview with operational metrics, activity and merchant health](public/showcase/overview.jpg)

**[Open the public web view](https://sandeepariyar.github.io/MERCHANT-SIGNAL-Merchant-Operations-Platform/)** to explore a responsive product case study, click through a simulated POS recovery and interact with design-system status components. The web showcase is static and uses fictional data. It does not connect to the backend.

**[Launch the full React operations app](https://sandeep-merchant-signal.pages.dev/)** on Cloudflare Pages. This is the real React workspace and component library, with incident actions validated and saved entirely in your browser. Try the outage, ownership, recovery, support notes, order trace and design system. The original Worker + D1 deployment remains owner-private; its server-backed API is never exposed by the public Pages build. See [public demo boundaries](docs/PUBLIC_DEMO.md).

This is **not** a Wolt product, a Wolt integration, or a copy of its internal tools. Every merchant, order, event and status in this demonstration is synthetic.

## Try the connected incident workflow

1. Open **Overview** and select **Simulate POS outage**.
2. Open the generated incident (`INC-2410`) in the **Incident desk**.
3. **Take ownership** and examine the technical context and linked merchant support case.
4. Add an **internal support note** or **escalate** the case to the integrations team.
5. Open **Explore linked order journey**. The order is queued at a failed POS handoff.
6. Return to the incident, **Restore POS connection**, then **Replay queued orders**.
7. Inspect the order again: the replay and merchant acknowledgement stages are now complete.
8. **Verify and resolve** the incident. Inspect its saved audit timeline.
9. Refresh the page: the scenario persists in your browser's isolated demo session. Use **Reset scenario** to start again.

The shared TypeScript domain engine enforces ownership and the order of recovery operations in the public browser-local demo; the separate private API also validates those transitions server-side. A replay is rejected if the upstream integration is still degraded, and a case cannot be resolved while affected operations remain. Repeated requests with the same action key and payload are idempotent; reusing a key with a different payload is rejected.

The four incident types have **different recovery plans**. POS failures restore/replay order handoffs, menu errors validate/republish items, webhook delays recover/redeliver queued events, and catalog mismatches reconcile/verify pricing. The UI only claims completion after the corresponding state-machine action has succeeded.

## Product surfaces

| Workspace | What it demonstrates |
| --- | --- |
| Overview | Partner-health KPIs, scenario-derived operational risk, illustrative order activity and priority work |
| Incident desk | Searchable/filterable queue, ownership, incident-specific diagnosis and recovery, linked support cases, notes, escalation and audit trail |
| Merchants | Eight simulated partners with live status derived from incidents |
| Order trace | Eleven sampled synthetic orders, trace IDs, stage-level timestamps, failed/replayed handoffs and acknowledgement states linked to incidents |
| System design | Architecture, reliability and accessibility decisions |
| Design system (`/design-system`) | Live component specimens, semantic tokens, states, typography, spacing and accessibility principles |

The full application's design-system page reuses its `StatusPill`, `MetricCards`, `IncidentQueue`, `Timeline`, `MerchantMark` and `ActivityGraph`. It is a read-only component explorer: interacting with its specimens does not write to the demo API. The public [web view](https://sandeepariyar.github.io/MERCHANT-SIGNAL-Merchant-Operations-Platform/#design) features a separate static status specimen.

## Engineering architecture

- **Frontend:** React 19, TypeScript, Next-compatible routing through Vinext for the full-stack app, and a static Vite build reusing those React components for Cloudflare Pages.
- **Backend:** TypeScript API routes on a Cloudflare Worker. All scenario mutations are validated on the server, not only in the UI.
- **Persistence:** Cloudflare D1 + Drizzle ORM. An append-only action history drives a deterministic projection of current state and incident timelines.
- **Reliability:** Per-session action keys with payload conflict detection, database-row-ordered replay, explicit ownership/state transitions, disabled invalid actions, resilient API-error presentation and polling for state refresh.
- **Testing:** Eight Node domain tests, eleven React Testing Library / browser-adapter interaction tests and seven live Worker/D1 HTTP integration scenarios. The API suite covers malformed JSON, idempotency, persistence, ownership, recovery and reset. TypeScript runs in strict mode.
- **Delivery:** A GitHub Actions workflow runs lint, strict type checking, domain/UI tests, a production build, D1 migrations and Worker API scenarios.

The backend is **TypeScript**, not Go. The route shapes are straightforward to implement in Go later; `contracts/openapi.yaml` records the current HTTP contract. Neither real Wolt account access nor merchant APIs are required.

Further reading: [Architecture and state model](docs/ARCHITECTURE.md), [Design language](docs/DESIGN_SYSTEM.md), [Security and publishing boundaries](docs/SECURITY.md).

## API

| Method | Route | Purpose |
| --- | --- | --- |
| `GET` | `/api/state?session=<id>` | Read the projected demo snapshot and saved-action count |
| `POST` | `/api/action` | Apply a validated ownership, recovery, support-note, escalation or simulation action |
| `DELETE` | `/api/action?session=<id>` | Reset only this demo session's action history |

Example:

```json
{
  "session": "7c3206cb-11e8-49ac-ad6e-88d7d0462f9d",
  "type": "RESTORE",
  "incidentId": "INC-2410",
  "actionKey": "bd130178-4501-47cc-aef8-296bd12c91e8"
}
```

Session IDs and action keys are random identifiers created by the client. This is a portfolio demo, not a production authentication or authorization design. The Worker + D1 preview remains private until appropriate hardening; the public Cloudflare Pages demo has no writable backend.

Additional action types: `FIX_MENU`, `PUBLISH_MENU`, `DRAIN_WEBHOOK`, `REPLAY_WEBHOOK`, `RECONCILE_CATALOG`, `VERIFY_CATALOG`, `ADD_NOTE`, and `ESCALATE`. `ADD_NOTE` requires a `detail` string between 4 and 280 characters. The linked support cases are fictional and notes exist only in the isolated demo session. See [the OpenAPI contract](contracts/openapi.yaml).

## Run locally

Requires Node.js 22.13+ and npm.

For a public GitHub clone, first copy `.openai/hosting.example.json` to `.openai/hosting.json` and replace the placeholder with your own Site project ID (if hosting through Sites). The original private deployment identity is not part of the public mirror. A local development setup can use the same D1 binding name, `DB`.

```bash
npm ci
npm run lint
npm run db:generate
npm run build
node --import ./scripts/sites-env.mjs ./node_modules/wrangler/bin/wrangler.js d1 execute DB --local --config dist/server/wrangler.json --persist-to .wrangler/state --file drizzle/0000_magical_sprite.sql
node --import ./scripts/sites-env.mjs ./node_modules/wrangler/bin/wrangler.js d1 execute DB --local --config dist/server/wrangler.json --persist-to .wrangler/state --file drizzle/0001_funny_lady_vermin.sql
npm run dev
```

Only apply a given D1 migration once to a local database. The app uses an isolated local D1 database in development; deployment applies D1 migrations separately. For production-style local Worker testing, use `npm start` after building.

Run the checks:

```bash
./node_modules/.bin/tsc --noEmit
npm run test:domain
npm run test:ui
npm run test:api
npm run lint
```

## Decisions and scope

- The GitHub Pages web view is a standalone, read-only presentation with a simulated walkthrough. It does not imply the authenticated application backend is deployed publicly.
- Synthetic data keeps the demo safe, reproducible and usable without a merchant account.
- An action log provides a simple audit history and allows deterministic reconstruction of state.
- The chart is explicitly illustrative; it is not live partner telemetry.
- Order stage timestamps and p95 latency are simulated. The overview chart is illustrative, while the order trace's state and sampled metrics are derived from the incident model.
- The simulated POS recovery demonstrates a controlled workflow, **not** an external network repair or real-order replay.
- A production version would require authenticated session ownership, rate limiting, CSRF protection, transactional concurrency control, per-merchant tenancy, event retention, observability, background jobs and integration-specific retry policies.

**Designed and engineered by Sandeep Pariyar · 2026**
