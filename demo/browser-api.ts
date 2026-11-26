import { actionError, deriveSnapshot, type ActionType, type RecordedAction } from "../lib/signal-engine";

type SavedAction = RecordedAction & { actionKey: string };

const allowed = new Set<ActionType>([
  "SIMULATE_OUTAGE", "ASSIGN", "RESTORE", "RETRY", "RESOLVE", "FIX_MENU", "PUBLISH_MENU",
  "DRAIN_WEBHOOK", "REPLAY_WEBHOOK", "RECONCILE_CATALOG", "VERIFY_CATALOG", "ADD_NOTE", "ESCALATE",
]);

const sessionPattern = /^[a-zA-Z0-9_-]{8,64}$/;
const keyPattern = /^[a-zA-Z0-9-]{8,64}$/;
const incidentPattern = /^[A-Z0-9-]{0,32}$/;
const keyPrefix = "merchant-signal-local-actions-v1:";

function json(body: object, status = 200) {
  return Response.json(body, { status, headers: { "Cache-Control": "no-store" } });
}

function load(storage: Storage, session: string): SavedAction[] {
  const raw = storage.getItem(keyPrefix + session);
  if (!raw) return [];
  const actions: unknown = JSON.parse(raw);
  if (!Array.isArray(actions) || actions.length > 500 || !actions.every((value) =>
    value && typeof value === "object" && typeof value.id === "string" &&
    typeof value.at === "string" && typeof value.incidentId === "string" &&
    typeof value.actionKey === "string" && allowed.has(value.type) &&
    (value.detail === undefined || typeof value.detail === "string"))) {
    throw new Error("The local demo history could not be read. Clear this site's storage to start again.");
  }
  return actions as SavedAction[];
}

/** API-equivalent adapter for the public static build. Nothing is sent to D1 or a remote API. */
export async function handleBrowserDemoRequest(url: URL, options: RequestInit = {}, storage: Storage = localStorage): Promise<Response> {
  const method = (options.method || "GET").toUpperCase();
  if (url.pathname === "/api/state" && method === "GET") {
    const session = url.searchParams.get("session") || "";
    if (!sessionPattern.test(session)) return json({ error: "A valid demo session is required." }, 400);
    try {
      const actions = load(storage, session);
      return json({ ...deriveSnapshot(actions), mode: "browser-local-demo", savedActions: actions.length });
    } catch { return json({ error: "Browser storage is unavailable. Check site permissions or reset local data." }, 503); }
  }

  if (url.pathname !== "/api/action") return json({ error: "Not found." }, 404);
  if (method === "DELETE") {
    const session = url.searchParams.get("session") || "";
    if (!sessionPattern.test(session)) return json({ error: "Invalid session." }, 400);
    try { storage.removeItem(keyPrefix + session); return json({ status: "reset" }); }
    catch { return json({ error: "Could not clear local history." }, 503); }
  }

  if (method !== "POST") return json({ error: "Method not allowed." }, 405);
  const raw = typeof options.body === "string" ? options.body : "";
  if (raw.length > 1500) return json({ error: "Request is too large." }, 413);
  let parsed: unknown;
  try { parsed = JSON.parse(raw); } catch { return json({ error: "Invalid JSON." }, 400); }
  if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) return json({ error: "Expected a JSON object." }, 400);
  const input = parsed as Record<string, unknown>;
  const session = typeof input.session === "string" ? input.session : "";
  const type = typeof input.type === "string" ? input.type as ActionType : null;
  const incidentId = typeof input.incidentId === "string" ? input.incidentId : "";
  const actionKey = typeof input.actionKey === "string" ? input.actionKey : "";
  const detail = typeof input.detail === "string" ? input.detail.trim() : "";
  if (!sessionPattern.test(session) || !type || !allowed.has(type) ||
      !incidentPattern.test(incidentId) || !keyPattern.test(actionKey) ||
      (input.detail !== undefined && typeof input.detail !== "string") || detail.length > 280) {
    return json({ error: "Invalid action parameters." }, 400);
  }
  const effectiveIncidentId = type === "SIMULATE_OUTAGE" ? "INC-2410" : incidentId;
  try {
    const actions = load(storage, session);
    const existing = actions.find((action) => action.actionKey === actionKey);
    if (existing) {
      if (existing.type !== type || existing.incidentId !== effectiveIncidentId || (existing.detail || "") !== detail) {
        return json({ error: "Idempotency key belongs to a different action." }, 409);
      }
      return json({ status: "already-applied", actionId: existing.id });
    }
    if (actions.length >= 200) return json({ error: "Demo history is full. Reset the scenario to continue." }, 409);
    const issue = actionError(deriveSnapshot(actions), type, incidentId, detail);
    if (issue) return json({ error: issue }, 409);
    const record: SavedAction = {
      id: crypto.randomUUID(), actionKey, type, incidentId: effectiveIncidentId,
      at: new Date().toISOString(), ...(detail ? { detail } : {}),
    };
    storage.setItem(keyPrefix + session, JSON.stringify([...actions, record]));
    return json({ status: "applied", actionId: record.id }, 201);
  } catch { return json({ error: "Could not save to browser storage. Try disabling private browsing." }, 503); }
}

export function installBrowserDemoApi() {
  const originalFetch = window.fetch.bind(window);
  window.fetch = (input: RequestInfo | URL, init?: RequestInit): Promise<Response> => {
    const address = input instanceof Request ? input.url : String(input);
    const url = new URL(address, window.location.href);
    if (url.origin === window.location.origin && (url.pathname === "/api/state" || url.pathname === "/api/action")) {
      return handleBrowserDemoRequest(url, init || (input instanceof Request ? { method: input.method } : {}));
    }
    return originalFetch(input, init);
  };
}
