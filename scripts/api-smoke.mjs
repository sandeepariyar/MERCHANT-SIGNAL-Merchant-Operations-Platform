import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { spawn } from "node:child_process";
import { setTimeout as wait } from "node:timers/promises";

const port = 18000 + Math.floor(Math.random() * 2000);
const base = process.env.MERCHANT_SIGNAL_BASE_URL || `http://127.0.0.1:${port}`;
const checks = [];
let server;

async function startWorkerIfNeeded() {
  if (process.env.MERCHANT_SIGNAL_BASE_URL) return;
  server = spawn(process.execPath, [
    "--import", "./scripts/sites-env.mjs", "./node_modules/wrangler/bin/wrangler.js",
    "dev", "--config", "dist/server/wrangler.json", "--local", "--persist-to", ".wrangler/state",
    "--ip", "127.0.0.1", "--inspector-port", "0", "--port", String(port),
  ], { cwd: process.cwd(), stdio: ["ignore", "pipe", "pipe"] });
  let diagnostic = "";
  server.stderr.on("data", (data) => { diagnostic = (diagnostic + data.toString()).slice(-1400); });
  for (let attempt = 0; attempt < 70; attempt++) {
    if (server.exitCode !== null) throw new Error(`Local Worker exited early: ${diagnostic}`);
    try {
      const response = await fetch(`${base}/api/state?session=readiness-test`);
      if (response.ok) return;
    } catch { /* Worker startup is still in progress. */ }
    await wait(200);
  }
  throw new Error(`Local Worker did not become ready: ${diagnostic}`);
}

async function request(method, path, payload) {
  const response = await fetch(`${base}${path}`, {
    method,
    headers: payload === undefined ? undefined : { "Content-Type": "application/json" },
    body: payload === undefined ? undefined : typeof payload === "string" ? payload : JSON.stringify(payload),
  });
  const raw = await response.text();
  let body;
  try { body = JSON.parse(raw); } catch { throw new Error(`${method} ${path}: Expected JSON; got HTTP ${response.status} ${raw.slice(0, 120)}`); }
  return { status: response.status, body };
}

async function run() {
  await startWorkerIfNeeded();
  const session = randomUUID();
  const menuSession = randomUUID();
  const sid = (id) => `?session=${encodeURIComponent(id)}`;
  const post = (id, type, incidentId, options = {}) => request("POST", "/api/action", {
    session: id, type, incidentId, actionKey: options.actionKey || randomUUID(), ...(options.detail ? { detail: options.detail } : {}),
  });

  try {
    const initial = await request("GET", `/api/state${sid(session)}`);
    assert.equal(initial.status, 200);
    assert.equal(initial.body.summary.operationsAtRisk, 40);
    checks.push("Initial state and D1 read");

    const bad = await request("POST", "/api/action", "null");
    assert.equal(bad.status, 400);
    assert.match(bad.body.error, /JSON object/);
    checks.push("Malformed JSON object gets structured 400");

    const key = randomUUID();
    const outage = await post(session, "SIMULATE_OUTAGE", "INC-2410", { actionKey: key });
    assert.equal(outage.status, 201);
    const repeated = await post(session, "SIMULATE_OUTAGE", "INC-2410", { actionKey: key });
    assert.equal(repeated.status, 200);
    assert.equal(repeated.body.actionId, outage.body.actionId);
    const conflict = await post(session, "RESOLVE", "INC-2410", { actionKey: key });
    assert.equal(conflict.status, 409);
    assert.match(conflict.body.error, /different action/);
    checks.push("Outage, exact-key idempotency and conflicting-key rejection");

    const forbidden = await post(session, "RETRY", "INC-2410");
    assert.equal(forbidden.status, 409);
    assert.match(forbidden.body.error, /ownership/);
    assert.equal((await post(session, "ASSIGN", "INC-2410")).status, 201);
    const premature = await post(session, "RETRY", "INC-2410");
    assert.equal(premature.status, 409);
    checks.push("Ownership and recovery ordering enforced by API");

    assert.equal((await post(session, "ADD_NOTE", "INC-2410", { detail: "Merchant confirmed terminal went offline during a busy service." })).status, 201);
    assert.equal((await post(session, "ESCALATE", "INC-2410")).status, 201);
    assert.equal((await post(session, "RESTORE", "INC-2410")).status, 201);
    const pending = await request("GET", `/api/state${sid(session)}`);
    assert.equal(pending.body.incidents.find((item) => item.id === "INC-2410").affected, 14);
    assert.equal(pending.body.incidents.find((item) => item.id === "INC-2410").integration, "online");
    assert.equal((await post(session, "RETRY", "INC-2410")).status, 201);
    assert.equal((await post(session, "RESOLVE", "INC-2410")).status, 201);
    const finished = await request("GET", `/api/state${sid(session)}`);
    assert.equal(finished.body.incidents.find((item) => item.id === "INC-2410").status, "resolved");
    const support = finished.body.supportCases.find((item) => item.incidentId === "INC-2410");
    assert.equal(support.escalated, true);
    assert.equal(support.notes.length, 1);
    checks.push("Full connected case, support notes, escalation and recovery persisted");

    assert.equal((await post(menuSession, "ASSIGN", "INC-2407")).status, 201);
    const wrongFix = await post(menuSession, "RESTORE", "INC-2407");
    assert.equal(wrongFix.status, 409);
    assert.equal((await post(menuSession, "FIX_MENU", "INC-2407")).status, 201);
    assert.equal((await post(menuSession, "PUBLISH_MENU", "INC-2407")).status, 201);
    assert.equal((await post(menuSession, "RESOLVE", "INC-2407")).status, 201);
    const published = await request("GET", `/api/state${sid(menuSession)}`);
    assert.match(published.body.incidents.find((item) => item.id === "INC-2407").signal, /menu\/validate/);
    checks.push("Menu-specific recovery and invalid POS action rejected");

    assert.equal((await request("DELETE", `/api/action${sid(session)}`)).status, 200);
    assert.equal((await request("GET", `/api/state${sid(session)}`)).body.savedActions, 0);
    checks.push("Per-session D1 reset");
  } finally {
    await Promise.allSettled([request("DELETE", `/api/action${sid(session)}`), request("DELETE", `/api/action${sid(menuSession)}`)]);
  }

  for (const name of checks) process.stdout.write(`✓ ${name}\n`);
  process.stdout.write(`${checks.length} API integration scenarios passed at ${base}\n`);
}

run().catch((error) => { process.stderr.write(`API integration check failed: ${error.message}\n`); process.exitCode = 1; })
  .finally(() => { server?.kill("SIGTERM"); });
