# Security and publishing scope

## Public source, private hosted application

This repository can be read publicly because every merchant, order, support message and operational event is fictional. It includes no production credentials and no access to Wolt or other companies' systems.

The *running demo* should remain owner-private until it has proper abuse controls and session identity. The current API accepts a random browser session ID as a namespace, but the ID is **not an authentication or authorization boundary**. Someone possessing another session ID could read or reset its synthetic action history. There is no production-grade identity, tenancy, rate limiting or CSRF enforcement.

## What public reviewers can safely inspect

- React/TypeScript interface and semantic component patterns.
- Cloudflare Worker API validation and state transitions.
- Synthetic order traces and merchant support cases.
- D1/Drizzle schema, migrations and tests.
- Design-system specimens at `/design-system` when the app is run locally.

No merchant accounts, credentials or live data are required to run the source locally. The private Sites project identity is intentionally excluded from the public GitHub mirror; a fresh hosting project or configuration is needed for deployment outside the original environment.

## Before allowing anonymous live access

1. Bind each scenario to an authenticated principal, or deliberately make it stateless/read-only with no shared server-side writes.
2. Add request-rate limits, CSRF defense and input/audit retention policies.
3. Add transactional concurrency guarantees for conflicting state transitions.
4. Separate or rotate the demonstration database between public visitors.
5. Reassess dependency versions and test with multiple anonymous sessions.

Report a security concern privately to the repository owner rather than publishing real secrets or personal information in an issue.
