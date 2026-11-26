import type { Incident, Snapshot } from "./signal-engine";

export type TraceState = "delayed" | "pending" | "delivered";
export interface TraceStep {
  title: string;
  time: string;
  description: string;
  state: "complete" | "warning" | "waiting";
}
export interface TracedOrder {
  id: string;
  merchantId: string;
  merchantName: string;
  incidentId?: string;
  receivedAt: string;
  integration: string;
  requestId: string;
  items: number;
  amountEur: number;
  state: TraceState;
  stateLabel: string;
  handoffLatencyMs: number;
  steps: TraceStep[];
}

type OrderSeed = Omit<TracedOrder, "merchantName" | "integration" | "state" | "stateLabel" | "handoffLatencyMs" | "steps">;

const orders: OrderSeed[] = [
  { id: "ORD-10842", merchantId: "M-101", incidentId: "INC-2408", receivedAt: "09:41:58", requestId: "req_pos_842", items: 3, amountEur: 32.80 },
  { id: "ORD-10843", merchantId: "M-101", incidentId: "INC-2408", receivedAt: "09:42:04", requestId: "req_pos_843", items: 2, amountEur: 24.50 },
  { id: "ORD-10831", merchantId: "M-103", incidentId: "INC-2406", receivedAt: "09:17:22", requestId: "req_evt_831", items: 5, amountEur: 42.60 },
  { id: "ORD-10832", merchantId: "M-103", incidentId: "INC-2406", receivedAt: "09:17:43", requestId: "req_evt_832", items: 2, amountEur: 17.90 },
  { id: "ORD-10797", merchantId: "M-102", incidentId: "INC-2404", receivedAt: "08:10:14", requestId: "req_pos_797", items: 2, amountEur: 18.40 },
  { id: "ORD-10798", merchantId: "M-102", receivedAt: "08:15:02", requestId: "req_pos_798", items: 1, amountEur: 9.90 },
  { id: "ORD-10788", merchantId: "M-108", receivedAt: "08:05:44", requestId: "req_pos_788", items: 4, amountEur: 39.20 },
  { id: "ORD-10772", merchantId: "M-107", receivedAt: "07:52:11", requestId: "req_pos_772", items: 6, amountEur: 58.30 },
  { id: "ORD-10999", merchantId: "M-105", incidentId: "INC-2410", receivedAt: "Just now", requestId: "req_pos_999", items: 3, amountEur: 31.50 },
  { id: "ORD-11000", merchantId: "M-105", incidentId: "INC-2410", receivedAt: "Just now", requestId: "req_pos_000", items: 2, amountEur: 23.80 },
  { id: "ORD-11001", merchantId: "M-105", incidentId: "INC-2410", receivedAt: "Just now", requestId: "req_pos_001", items: 1, amountEur: 12.90 },
];

const step = (title: string, time: string, description: string, state: TraceStep["state"]): TraceStep => ({ title, time, description, state });

function stepsFor(seed: OrderSeed, incident: Incident | undefined, snapshot: Snapshot): TraceStep[] {
  if (!incident || (incident.status === "resolved" && incident.id === "INC-2404")) {
    return [
      step("Order received", seed.receivedAt, "Synthetic order accepted by the merchant gateway", "complete"),
      step("Validated and routed", "~ +1s", "Request checked and mapped to the POS adapter", "complete"),
      step("POS acknowledgment", "~ +2s", "Partner system confirmed the handoff", "complete"),
      step("In preparation", "~ +3m", "Merchant started preparing the order", "complete"),
      step("Ready for pickup", "~ +17m", "Order status synchronized successfully", "complete"),
    ];
  }

  const isWebhook = incident.kind === "webhook";
  const recovered = incident.integration === "online";
  const delivered = incident.affected === 0;
  const relevant = snapshot.events.filter((e) => e.incidentId === incident.id);
  const repaired = relevant.find((e) => /restored|validated|recovered|reconciled/i.test(e.label) && e.type === "success");
  const replayed = relevant.find((e) => /replayed|published|redelivered|verified/i.test(e.label) && e.type === "success");
  return [
    step("Order received", seed.receivedAt, "Merchant order gateway accepted the request", "complete"),
    step("Payload validated", "~ +1s", "Order reference and merchant mapping verified", "complete"),
    step(isWebhook ? "Status event delayed" : "Initial POS handoff failed", "~ +3s", isWebhook ? "Webhook consumer exceeded its delivery window" : "Partner endpoint returned a timeout; request was safely queued", "warning"),
    step(isWebhook ? "Consumer recovery" : "Connection recovery", recovered ? repaired?.time || "Recovered" : "Waiting", recovered ? "Integration health check passed" : "Awaiting a healthy integration", recovered ? "complete" : "waiting"),
    step(isWebhook ? "Event redelivery" : "Idempotent order replay", delivered ? replayed?.time || "Confirmed" : "Waiting", delivered ? "Queued work acknowledged without duplicate delivery" : "Queued request remains pending until replay", delivered ? "complete" : "waiting"),
    step(isWebhook ? "Status synchronized" : "Merchant acknowledgment", delivered ? replayed?.time || "Confirmed" : "Waiting", delivered ? "Merchant and support views now reflect the completed handoff" : "No completion is claimed before partner acknowledgment", delivered ? "complete" : "waiting"),
  ];
}

export function getOrderTraces(snapshot: Snapshot): TracedOrder[] {
  return orders.filter((seed) => !seed.incidentId || snapshot.incidents.some((incident) => incident.id === seed.incidentId)).map((seed) => {
    const incident = snapshot.incidents.find((item) => item.id === seed.incidentId);
    const merchant = snapshot.merchants.find((item) => item.id === seed.merchantId);
    const delivered = !incident || incident.affected === 0;
    const pending = !delivered && incident?.integration === "online";
    const state: TraceState = delivered ? "delivered" : pending ? "pending" : "delayed";
    const stateLabel = delivered ? "Acknowledged" : pending ? "Replay pending" : incident?.kind === "webhook" ? "Event delayed" : "POS timeout";
    return {
      ...seed,
      merchantName: merchant?.name || "Unknown merchant",
      integration: merchant?.partner || "Partner adapter",
      state,
      stateLabel,
      handoffLatencyMs: incident?.latencyMs || 145,
      steps: stepsFor(seed, incident, snapshot),
    };
  }).sort((a, b) => b.id.localeCompare(a.id));
}

export function traceMetrics(traces: TracedOrder[]) {
  const sorted = traces.map((order) => order.handoffLatencyMs).sort((a, b) => a - b);
  return {
    sampled: traces.length,
    awaitingAck: traces.filter((order) => order.state !== "delivered").length,
    acknowledged: traces.filter((order) => order.state === "delivered").length,
    p95Ms: sorted[Math.max(0, Math.ceil(sorted.length * 0.95) - 1)] || 0,
  };
}
