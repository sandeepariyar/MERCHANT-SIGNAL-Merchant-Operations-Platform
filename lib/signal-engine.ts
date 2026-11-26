export type Severity = "critical" | "high" | "medium" | "low";
export type IncidentStatus = "open" | "investigating" | "resolved";
export type IntegrationState = "degraded" | "online";
export type IncidentKind = "pos" | "menu" | "webhook" | "catalog";
export type ActionType =
  | "SIMULATE_OUTAGE" | "ASSIGN" | "RESTORE" | "RETRY" | "RESOLVE"
  | "FIX_MENU" | "PUBLISH_MENU" | "DRAIN_WEBHOOK" | "REPLAY_WEBHOOK"
  | "RECONCILE_CATALOG" | "VERIFY_CATALOG" | "ADD_NOTE" | "ESCALATE";

export const recoveryPlans: Record<IncidentKind, {
  repair: ActionType; replay: ActionType; repairLabel: string; replayLabel: string;
  progress: [string, string, string, string]; successSignal: string;
}> = {
  pos: { repair: "RESTORE", replay: "RETRY", repairLabel: "Restore POS connection", replayLabel: "Replay queued orders", progress: ["Detected", "Connected", "Replayed", "Verified"], successSignal: "GET /pos/health · 200 OK" },
  menu: { repair: "FIX_MENU", replay: "PUBLISH_MENU", repairLabel: "Validate corrected menu", replayLabel: "Republish menu items", progress: ["Rejected", "Validated", "Published", "Verified"], successSignal: "POST /menu/validate · 200 OK" },
  webhook: { repair: "DRAIN_WEBHOOK", replay: "REPLAY_WEBHOOK", repairLabel: "Recover webhook consumer", replayLabel: "Redeliver queued events", progress: ["Delayed", "Consumer", "Delivered", "Verified"], successSignal: "GET /webhooks/health · 200 OK" },
  catalog: { repair: "RECONCILE_CATALOG", replay: "VERIFY_CATALOG", repairLabel: "Reconcile catalog versions", replayLabel: "Verify corrected prices", progress: ["Mismatch", "Reconciled", "Verified", "Closed"], successSignal: "GET /catalog/diff · 0 mismatches" },
};

export function affectedLabel(kind: IncidentKind, count: number) {
  const unit: Record<IncidentKind, [string, string]> = {
    pos: ["order", "orders"], menu: ["menu item", "menu items"],
    webhook: ["status event", "status events"], catalog: ["SKU", "SKUs"],
  };
  return `${count} ${count === 1 ? unit[kind][0] : unit[kind][1]}`;
}

export interface Merchant {
  id: string;
  name: string;
  category: string;
  city: string;
  area: string;
  partner: string;
  volume: number;
  signal: "healthy" | "watch" | "at-risk";
  initials: string;
  color: string;
}

export interface Incident {
  id: string;
  merchantId: string;
  kind: IncidentKind;
  severity: Severity;
  title: string;
  description: string;
  short: string;
  opened: string;
  owner: string;
  status: IncidentStatus;
  integration: IntegrationState;
  affected: number;
  originalAffected: number;
  latencyMs: number;
  reference: string;
  reason: string;
  signal: string;
}

export interface SignalEvent {
  id: string;
  incidentId: string;
  time: string;
  label: string;
  detail: string;
  type: "warning" | "info" | "success";
}

export interface RecordedAction {
  id: string;
  type: ActionType;
  incidentId: string;
  at: string;
  detail?: string;
}

export interface SupportNote { id: string; time: string; author: string; text: string; }
export interface SupportCase {
  id: string;
  incidentId: string;
  channel: "Merchant chat" | "Operations alert";
  requester: string;
  firstMessage: string;
  opened: string;
  escalated: boolean;
  notes: SupportNote[];
}

export interface Snapshot {
  merchants: Merchant[];
  incidents: Incident[];
  events: SignalEvent[];
  supportCases: SupportCase[];
  summary: {
    openIncidents: number;
    criticalIncidents: number;
    operationsAtRisk: number;
    recoveredOperations: number;
    merchantsAffected: number;
    healthyMerchants: number;
    reliability: number;
  };
  activity: number[];
}

export const merchants: Merchant[] = [
  { id: "M-101", name: "Kajo Kitchen", category: "Restaurant", city: "Helsinki", area: "Kallio", partner: "Restomatic", volume: 184, signal: "at-risk", initials: "KK", color: "#e3d6bc" },
  { id: "M-102", name: "North & Grain", category: "Bakery", city: "Helsinki", area: "Punavuori", partner: "Lightspeed", volume: 126, signal: "healthy", initials: "NG", color: "#d4e8d9" },
  { id: "M-103", name: "Fika Market", category: "Grocery", city: "Helsinki", area: "Kamppi", partner: "Shopify", volume: 212, signal: "watch", initials: "FM", color: "#dbe5fb" },
  { id: "M-104", name: "Haru Ramen", category: "Restaurant", city: "Espoo", area: "Otaniemi", partner: "Deliverect", volume: 154, signal: "at-risk", initials: "HR", color: "#f4d7d2" },
  { id: "M-105", name: "Meri Deli", category: "Restaurant", city: "Helsinki", area: "Töölö", partner: "Restomatic", volume: 101, signal: "healthy", initials: "MD", color: "#dfdbe9" },
  { id: "M-106", name: "Bistro Sisu", category: "Restaurant", city: "Vantaa", area: "Tikkurila", partner: "Deliverect", volume: 173, signal: "watch", initials: "BS", color: "#eddacb" },
  { id: "M-107", name: "Little Orchard", category: "Grocery", city: "Helsinki", area: "Hakaniemi", partner: "Shopify", volume: 88, signal: "healthy", initials: "LO", color: "#d2e9e0" },
  { id: "M-108", name: "Puro Pizza", category: "Restaurant", city: "Espoo", area: "Leppävaara", partner: "Lightspeed", volume: 143, signal: "healthy", initials: "PP", color: "#e7ddc3" },
];

export const baselineIncidents: Incident[] = [
  { id: "INC-2408", merchantId: "M-101", kind: "pos", severity: "critical", title: "Orders not reaching the POS", short: "POS handoff timeout", description: "The restaurant is accepting new orders, but acknowledgements from the point-of-sale integration have stopped arriving.", opened: "09:42", owner: "Unassigned", status: "open", integration: "degraded", affected: 18, originalAffected: 18, latencyMs: 3200, reference: "ORD-10842", reason: "Upstream endpoint timed out after 3 retries", signal: "POST /orders · 504 Gateway Timeout" },
  { id: "INC-2407", merchantId: "M-104", kind: "menu", severity: "high", title: "Menu publication is failing", short: "Invalid item availability", description: "A menu synchronization contains incompatible availability values. The new catalog has not been published.", opened: "09:31", owner: "Mira K.", status: "investigating", integration: "degraded", affected: 7, originalAffected: 7, latencyMs: 880, reference: "MENU-4221", reason: "Validation rejected an unsupported availability window", signal: "POST /menu · 422 Unprocessable Entity" },
  { id: "INC-2406", merchantId: "M-103", kind: "webhook", severity: "high", title: "Order status updates delayed", short: "Webhook delivery lag", description: "Delivery state events are being queued longer than expected, reducing visibility for the merchant team.", opened: "09:18", owner: "Unassigned", status: "open", integration: "degraded", affected: 11, originalAffected: 11, latencyMs: 2640, reference: "ORD-10831", reason: "Webhook consumer processing backlog", signal: "order.status.updated · delayed 2m 40s" },
  { id: "INC-2405", merchantId: "M-106", kind: "catalog", severity: "medium", title: "Price mismatch detected", short: "Catalog price divergence", description: "An inventory and pricing check found a difference between the menu and the merchant catalog.", opened: "08:57", owner: "Elli P.", status: "investigating", integration: "degraded", affected: 4, originalAffected: 4, latencyMs: 1180, reference: "SKU-9032", reason: "Price source version is older than merchant catalog", signal: "menu.item.price · version conflict" },
  { id: "INC-2404", merchantId: "M-102", kind: "pos", severity: "low", title: "Temporary POS disconnect", short: "Connection recovered", description: "A short-lived connection error was recovered and all pending orders were delivered to the partner system.", opened: "08:12", owner: "Noah T.", status: "resolved", integration: "online", affected: 0, originalAffected: 3, latencyMs: 160, reference: "ORD-10797", reason: "Intermittent socket reset", signal: "POST /orders · 200 OK" },
];

const baselineEvents: SignalEvent[] = [
  { id: "E-101", incidentId: "INC-2408", time: "09:42:14", label: "Incident detected", detail: "POS delivery retries exceeded threshold", type: "warning" },
  { id: "E-102", incidentId: "INC-2408", time: "09:42:08", label: "Upstream timeout", detail: "POST /orders returned HTTP 504", type: "warning" },
  { id: "E-103", incidentId: "INC-2408", time: "09:41:58", label: "Order queued", detail: "ORD-10842 awaiting merchant POS", type: "info" },
  { id: "E-104", incidentId: "INC-2407", time: "09:31:26", label: "Menu validation failed", detail: "Invalid availability rule on 7 items", type: "warning" },
  { id: "E-105", incidentId: "INC-2406", time: "09:18:19", label: "Webhook lag detected", detail: "11 order events waiting for delivery", type: "warning" },
  { id: "E-106", incidentId: "INC-2405", time: "08:57:18", label: "Price mismatch found", detail: "Catalog version behind merchant source", type: "warning" },
];

const initialCases: Record<string, Omit<SupportCase, "incidentId" | "notes" | "escalated">> = {
  "INC-2408": { id: "SUP-408", channel: "Merchant chat", requester: "Kajo Kitchen · Shift lead", firstMessage: "Orders appear on the tablet but aren't reaching our till. Can someone check the POS connection before lunch?", opened: "09:43" },
  "INC-2407": { id: "SUP-407", channel: "Merchant chat", requester: "Haru Ramen · Menu manager", firstMessage: "Our latest menu is still showing the old availability. The publish action says validation failed.", opened: "09:34" },
  "INC-2406": { id: "SUP-406", channel: "Operations alert", requester: "Merchant operations", firstMessage: "Status notifications are delayed for Fika Market. Please inspect the webhook consumer backlog.", opened: "09:20" },
  "INC-2405": { id: "SUP-405", channel: "Merchant chat", requester: "Bistro Sisu · Store owner", firstMessage: "The listed lunch price differs from our current catalog. Please verify the source version.", opened: "09:01" },
  "INC-2404": { id: "SUP-404", channel: "Operations alert", requester: "Integration monitoring", firstMessage: "Short POS disconnect recovered automatically. All handoffs acknowledged.", opened: "08:13" },
  "INC-2410": { id: "SUP-410", channel: "Merchant chat", requester: "Meri Deli · Floor manager", firstMessage: "We're receiving online orders but no tickets are printing. Could you investigate urgently?", opened: "Just now" },
};

export function incidentById(state: Snapshot, id: string) {
  return state.incidents.find((incident) => incident.id === id);
}

export function actionError(state: Snapshot, type: ActionType, incidentId: string, detail = ""): string | null {
  if (type === "SIMULATE_OUTAGE") {
    return state.incidents.some((i) => i.id === "INC-2410") ? "The simulated outage is already in the queue. Reset the demo to run it again." : null;
  }
  const incident = incidentById(state, incidentId);
  if (!incident) return "This incident is no longer available.";
  if (incident.status === "resolved") return "This incident is already resolved.";
  if (type === "ASSIGN" && incident.owner === "You") return "This incident is already assigned to you.";
  if (type === "ASSIGN") return null;
  if (incident.owner !== "You") return "Take ownership before making changes to this incident.";
  if (type === "ADD_NOTE") return detail.trim().length >= 4 && detail.trim().length <= 280 ? null : "An internal note must be 4–280 characters.";
  if (type === "ESCALATE") return state.supportCases.find((item) => item.incidentId === incidentId)?.escalated ? "This support case has already been escalated." : null;
  const plan = recoveryPlans[incident.kind];
  if (type === plan.repair) return incident.integration === "online" ? "This incident's first recovery step is already complete." : null;
  if (type === plan.replay) {
    if (incident.integration !== "online") return `Complete “${plan.repairLabel}” before proceeding.`;
    if (incident.affected === 0) return "There are no remaining affected items to process.";
    return null;
  }
  if (type === "RESOLVE") return incident.affected > 0 || incident.integration !== "online" ? "Complete and verify the recovery steps before resolving the incident." : null;
  return "This action is not valid for this kind of incident.";
}

export function deriveSnapshot(actions: RecordedAction[] = []): Snapshot {
  const incidents: Incident[] = baselineIncidents.map((i) => ({ ...i }));
  const events = [...baselineEvents];
  const supportCases: SupportCase[] = baselineIncidents.map((incident) => ({
    ...initialCases[incident.id], incidentId: incident.id, escalated: false, notes: [],
  }));
  for (const action of actions) {
    if (action.type === "SIMULATE_OUTAGE") {
      if (!incidents.some((i) => i.id === "INC-2410")) {
        incidents.unshift({
          id: "INC-2410", merchantId: "M-105", kind: "pos", severity: "critical",
          title: "Live POS connectivity incident", short: "Simulated POS outage",
          description: "A controlled, synthetic partner connection failure. Investigate, restore the connection and safely replay queued handoffs.",
          opened: "Just now", owner: "Unassigned", status: "open", integration: "degraded",
          affected: 14, originalAffected: 14, latencyMs: 4100, reference: "ORD-10999",
          reason: "Simulated POS service unavailable", signal: "POST /orders · 503 Service Unavailable",
        });
        supportCases.unshift({ ...initialCases["INC-2410"], incidentId: "INC-2410", escalated: false, notes: [] });
      }
    }
    const incident = incidents.find((i) => i.id === (action.type === "SIMULATE_OUTAGE" ? "INC-2410" : action.incidentId));
    if (!incident) continue;
    const eventBase = { id: action.id, incidentId: incident.id, time: new Date(action.at).toLocaleTimeString("en-GB", { hour12: false, timeZone: "Europe/Helsinki" }) };
    const supportCase = supportCases.find((item) => item.incidentId === incident.id);
    if (action.type === "SIMULATE_OUTAGE") events.unshift({ ...eventBase, label: "Outage scenario triggered", detail: "14 fictional orders placed into a failed POS handoff queue", type: "warning" });
    if (action.type === "ASSIGN") {
      incident.owner = "You";
      incident.status = "investigating";
      events.unshift({ ...eventBase, label: "Incident acknowledged", detail: "Assigned to current operator", type: "info" });
    }
    if (action.type === "ADD_NOTE" && supportCase) {
      supportCase.notes.push({ id: action.id, time: eventBase.time, author: "You · Internal", text: action.detail || "" });
      events.unshift({ ...eventBase, label: "Internal support note", detail: "Note added to the linked support case", type: "info" });
    }
    if (action.type === "ESCALATE" && supportCase) {
      supportCase.escalated = true;
      events.unshift({ ...eventBase, label: "Case escalated", detail: "Handoff requested from the integrations team", type: "warning" });
    }
    const plan = recoveryPlans[incident.kind];
    if (action.type === plan.repair) {
      incident.integration = "online";
      incident.latencyMs = 145;
      incident.signal = plan.successSignal;
      const labels: Record<IncidentKind, string> = { pos: "POS connection restored", menu: "Menu rules validated", webhook: "Webhook consumer recovered", catalog: "Catalog versions reconciled" };
      events.unshift({ ...eventBase, label: labels[incident.kind], detail: `${plan.repairLabel} completed; ${affectedLabel(incident.kind, incident.affected)} await final processing`, type: "success" });
    }
    if (action.type === plan.replay) {
      incident.affected = 0;
      const labels: Record<IncidentKind, string> = { pos: "Queued orders replayed", menu: "Menu items published", webhook: "Status events redelivered", catalog: "Catalog prices verified" };
      events.unshift({ ...eventBase, label: labels[incident.kind], detail: `${affectedLabel(incident.kind, incident.originalAffected)} processed and verified in the synthetic workflow`, type: "success" });
    }
    if (action.type === "RESOLVE") {
      incident.status = "resolved";
      events.unshift({ ...eventBase, label: "Incident resolved", detail: "Recovery verified and audit trail recorded", type: "success" });
    }
  }

  const open = incidents.filter((i) => i.status !== "resolved");
  const affectedMerchants = new Set(open.map((i) => i.merchantId));
  const operationsAtRisk = open.reduce((sum, i) => sum + i.affected, 0);
  const posOrdersAtRisk = open.filter((i) => i.kind === "pos").reduce((sum, i) => sum + i.affected, 0);
  const dailyVolume = merchants.reduce((sum, merchant) => sum + merchant.volume, 0);
  return {
    merchants: merchants.map((m) => ({
      ...m,
      signal: affectedMerchants.has(m.id) ? (open.some((i) => i.merchantId === m.id && i.severity === "critical") ? "at-risk" : "watch") : "healthy",
    })),
    incidents,
    events,
    supportCases,
    summary: {
      openIncidents: open.length,
      criticalIncidents: open.filter((i) => i.severity === "critical").length,
      operationsAtRisk,
      recoveredOperations: incidents.reduce((sum, i) => sum + i.originalAffected - i.affected, 0),
      merchantsAffected: affectedMerchants.size,
      healthyMerchants: merchants.length - affectedMerchants.size,
      reliability: Number((100 * Math.max(0, dailyVolume - posOrdersAtRisk) / dailyVolume).toFixed(1)),
    },
    activity: [32, 38, 35, 51, 45, 63, 58, 52, 73, 67, 59, 76, 62, 55, 71, 81, 68, 74, 63, 84, 79, 92, 77, 87],
  };
}
