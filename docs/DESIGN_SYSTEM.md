# MERCHANT SIGNAL design language

The [interactive design-system route](/design-system) renders components and CSS variables used by the operations studio. The route is a documented specimen gallery, not a separate visual mockup.

## Principles

- **Calm operations UI:** neutral surfaces, strong legibility and selective teal for action.
- **Meaningful severity:** critical, high, watch, healthy and informational variants use text plus a visual marker, not color alone.
- **One next step:** disabled invalid actions and clear recovery states explain the current constraint.
- **Evidence is traceable:** incident, order and support views link back to recorded actions.
- **Responsive access:** compact screens use a drawer and a smaller information density; keyboard focus remains visible.
- **Reduced motion:** non-essential transitions respect `prefers-reduced-motion`.

## Shared patterns

| Component | Source | Purpose |
| --- | --- | --- |
| `StatusPill` | `app/components/signal-ui.tsx` | Severity and health semantics |
| `MerchantMark` | `app/components/signal-ui.tsx` | Consistent brand-neutral identities |
| `MetricCards` | `app/components/signal-ui.tsx` | Operational summary |
| `IncidentQueue` | `app/components/signal-ui.tsx` | Filterable, selectable priority cases |
| `Timeline` | `app/components/signal-ui.tsx` | Audit and evidence chronology |
| `ActivityGraph` | `app/components/signal-ui.tsx` | Lightweight illustrative trend |
| `OrderJourney` | `app/components/order-journey.tsx` | Linked handoff and acknowledgement stages |

The library's interactive controls demonstrate selected, disabled, input and feedback states without making API calls. The incident specimen is read-only, so it can be explored safely.

## Design tokens

The core colors live in `app/globals.css` under `:root`. The design-system route displays their purpose and values. The vocabulary is intentionally small; this demo does not need a separate token compiler or Storybook installation.

The current UI retains a few feature-local CSS values. Consolidating more of those into semantic spacing, elevation and motion tokens would be a sensible next step before expanding into a multi-product library.
