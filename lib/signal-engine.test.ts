import { test } from "node:test";
import assert from "node:assert/strict";
// @ts-expect-error Node's type-stripping runner supports explicit TypeScript imports.
import { actionError, deriveSnapshot, affectedLabel, type ActionType, type RecordedAction } from "./signal-engine.ts";
// @ts-expect-error Node's type-stripping runner supports explicit TypeScript imports.
import { getOrderTraces, traceMetrics } from "./order-trace.ts";

const event = (type: ActionType, id: string, incidentId = "INC-2408", detail = ""): RecordedAction => ({
  id, type, incidentId, detail, at: "2026-11-26T10:00:00.000Z",
});
const project = (types: ActionType[], incidentId = "INC-2408") => deriveSnapshot(types.map((type, index) => event(type, `test-${index}`, incidentId)));

test("initial operations and linked support cases are coherent", () => {
  const state = deriveSnapshot();
  assert.equal(state.summary.openIncidents, 4);
  assert.equal(state.summary.operationsAtRisk, 40);
  assert.equal(state.incidents.find((i) => i.id === "INC-2408")?.integration, "degraded");
  assert.equal(state.supportCases.find((item) => item.incidentId === "INC-2408")?.id, "SUP-408");
  assert.equal(affectedLabel("menu", 7), "7 menu items");
  assert.equal(affectedLabel("catalog", 1), "1 SKU");
});

test("operators must take ownership and repair the relevant integration before replay", () => {
  assert.match(actionError(deriveSnapshot(), "RESTORE", "INC-2408") || "", /Take ownership/);
  const owned = project(["ASSIGN"]);
  assert.match(actionError(owned, "RETRY", "INC-2408") || "", /Restore POS connection/);
  assert.equal(actionError(owned, "RESTORE", "INC-2408"), null);
  assert.match(actionError(owned, "PUBLISH_MENU", "INC-2408") || "", /not valid/);
});

test("full POS recovery reduces risk and records a detailed audit trail", () => {
  const restored = project(["ASSIGN", "RESTORE"]);
  assert.equal(actionError(restored, "RETRY", "INC-2408"), null);
  const retried = project(["ASSIGN", "RESTORE", "RETRY"]);
  assert.equal(retried.summary.operationsAtRisk, 22);
  assert.equal(actionError(retried, "RESOLVE", "INC-2408"), null);
  const resolved = project(["ASSIGN", "RESTORE", "RETRY", "RESOLVE"]);
  assert.equal(resolved.summary.openIncidents, 3);
  assert.equal(resolved.incidents.find((i) => i.id === "INC-2408")?.status, "resolved");
  assert.equal(resolved.events.filter((e) => e.incidentId === "INC-2408").length, 7);
});

test("menu incidents must validate and republish, not fake a POS health fix", () => {
  const owned = project(["ASSIGN"], "INC-2407");
  assert.match(actionError(owned, "RESTORE", "INC-2407") || "", /not valid/);
  assert.equal(actionError(owned, "FIX_MENU", "INC-2407"), null);
  const validated = project(["ASSIGN", "FIX_MENU"], "INC-2407");
  assert.match(validated.incidents.find((i) => i.id === "INC-2407")?.signal || "", /menu\/validate/);
  assert.equal(actionError(validated, "PUBLISH_MENU", "INC-2407"), null);
  const published = project(["ASSIGN", "FIX_MENU", "PUBLISH_MENU", "RESOLVE"], "INC-2407");
  assert.equal(published.incidents.find((i) => i.id === "INC-2407")?.status, "resolved");
});

test("catalog and webhook issues use independent remediation rules", () => {
  const catalog = project(["ASSIGN", "RECONCILE_CATALOG", "VERIFY_CATALOG", "RESOLVE"], "INC-2405");
  assert.equal(catalog.incidents.find((i) => i.id === "INC-2405")?.status, "resolved");
  assert.match(catalog.events.find((e) => e.incidentId === "INC-2405")?.detail || "", /Recovery verified/);
  const consumer = project(["ASSIGN", "DRAIN_WEBHOOK", "REPLAY_WEBHOOK", "RESOLVE"], "INC-2406");
  assert.equal(consumer.incidents.find((i) => i.id === "INC-2406")?.status, "resolved");
});

test("support notes and escalation attach to their linked case", () => {
  const state = deriveSnapshot([
    event("ASSIGN", "a"),
    event("ADD_NOTE", "b", "INC-2408", "Asked merchant to check terminal network."),
    event("ESCALATE", "c"),
  ]);
  const item = state.supportCases.find((caseItem) => caseItem.incidentId === "INC-2408");
  assert.equal(item?.notes.length, 1);
  assert.match(item?.notes[0].text || "", /terminal network/);
  assert.equal(item?.escalated, true);
  assert.match(actionError(state, "ESCALATE", "INC-2408") || "", /already/);
  assert.match(actionError(state, "ADD_NOTE", "INC-2408", "a") || "", /4–280/);
});

test("outage simulation adds multiple order traces and updates their lifecycle", () => {
  const base = deriveSnapshot([event("SIMULATE_OUTAGE", "outage", "INC-2410")]);
  assert.equal(base.summary.operationsAtRisk, 54);
  assert.equal(base.incidents[0].id, "INC-2410");
  assert.match(actionError(base, "SIMULATE_OUTAGE", "") || "", /already/);
  const affected = getOrderTraces(base).filter((order) => order.incidentId === "INC-2410");
  assert.equal(affected.length, 3);
  assert.equal(affected[0].state, "delayed");
  const restored = deriveSnapshot([
    event("SIMULATE_OUTAGE", "outage", "INC-2410"), event("ASSIGN", "owned", "INC-2410"), event("RESTORE", "heal", "INC-2410"),
  ]);
  assert.equal(getOrderTraces(restored).find((order) => order.id === "ORD-10999")?.state, "pending");
  const replayed = deriveSnapshot([
    event("SIMULATE_OUTAGE", "outage", "INC-2410"), event("ASSIGN", "owned", "INC-2410"), event("RESTORE", "heal", "INC-2410"), event("RETRY", "retry", "INC-2410"),
  ]);
  assert.equal(getOrderTraces(replayed).find((order) => order.id === "ORD-10999")?.state, "delivered");
  assert.equal(traceMetrics(getOrderTraces(replayed)).awaitingAck, 4);
});

test("resolved and unknown incidents reject mutations", () => {
  assert.match(actionError(deriveSnapshot(), "RETRY", "INC-2404") || "", /already resolved/);
  assert.match(actionError(deriveSnapshot(), "ASSIGN", "INC-9999") || "", /no longer available/);
});
