# Public interactive demo: browser-local security boundary

The public MERCHANT SIGNAL deployment is the real React 19 + TypeScript operations workspace, not a screen mockup. It reuses the same incident components, state projection, recovery plans, validation rules, support notes, order traces and responsive design system as the private full-stack app.

The public build **does not deploy the Worker API or the D1 database**. A small adapter intercepts only same-origin `/api/state` and `/api/action` requests and stores an append-only action log in the visitor's own `localStorage`. All incidents, orders, merchant names and support conversations are fictional. No visitor action is sent to a Cloudflare database or other server.

## Cloudflare Pages

- Git repository: `sandeepariyar/MERCHANT-SIGNAL-Merchant-Operations-Platform`
- Production branch: `main`
- Root directory: `/` (repository root)
- Build command: `npm run build:public-demo`
- Output directory: `dist/public-demo`
- Node version: 22 (see `.nvmrc`)
- Environment variables/secrets: none
- No Pages Functions, Worker routes, D1 or R2 binding should be added to this public project.

Changes to `main` automatically trigger a new Cloudflare Pages build once connected to the GitHub repository. The full-stack Cloudflare Worker + D1 version remains separately owner-private.

## Validation

```bash
npm ci
npm run build:public-demo
npm run test:ui
npx tsc --noEmit
```

The browser demo adapter uses the same ownership and ordered recovery checks as the full-stack API. Its idempotency keys reject conflicting payloads. Local writes are capped at 200 events per session to keep storage bounded. Reset removes only that session's local actions. Browser-local data is not shared across devices, browsers or visitors, and clearing site data resets the demo.

**Important:** The API route source in this repository is illustrative full-stack code and must not be deployed anonymously with its current random session IDs. Proper production use requires authentication, authorization, rate limiting, tenancy boundaries, and data retention controls.
