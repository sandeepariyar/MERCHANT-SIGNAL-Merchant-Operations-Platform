import { NextRequest, NextResponse } from "next/server";
import { eq, and, sql } from "drizzle-orm";
import { getDb } from "../../../db";
import { demoActions } from "../../../db/schema";
import { actionError, deriveSnapshot, type ActionType } from "../../../lib/signal-engine";

export const dynamic = "force-dynamic";

const allowed = new Set<ActionType>([
  "SIMULATE_OUTAGE", "ASSIGN", "RESTORE", "RETRY", "RESOLVE", "FIX_MENU", "PUBLISH_MENU",
  "DRAIN_WEBHOOK", "REPLAY_WEBHOOK", "RECONCILE_CATALOG", "VERIFY_CATALOG", "ADD_NOTE", "ESCALATE",
]);

export async function POST(request: NextRequest) {
  const raw = await request.text();
  if (raw.length > 1500) return NextResponse.json({ error: "Request is too large." }, { status: 413 });
  let parsed: unknown;
  try { parsed = JSON.parse(raw); } catch { return NextResponse.json({ error: "Invalid JSON." }, { status: 400 }); }
  if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) return NextResponse.json({ error: "Expected a JSON object." }, { status: 400 });
  const input = parsed as Record<string, unknown>;
  const session = typeof input.session === "string" ? input.session : "";
  const type = typeof input.type === "string" ? input.type as ActionType : null;
  const incidentId = typeof input.incidentId === "string" ? input.incidentId : "";
  const actionKey = typeof input.actionKey === "string" ? input.actionKey : "";
  const detail = typeof input.detail === "string" ? input.detail.trim() : "";
  if (!/^[a-zA-Z0-9_-]{8,64}$/.test(session) || !type || !allowed.has(type) ||
    !/^[A-Z0-9-]{0,32}$/.test(incidentId) || !/^[a-zA-Z0-9-]{8,64}$/.test(actionKey) ||
    (input.detail !== undefined && typeof input.detail !== "string") || detail.length > 280) {
    return NextResponse.json({ error: "Invalid action parameters." }, { status: 400 });
  }
  const effectiveIncidentId = type === "SIMULATE_OUTAGE" ? "INC-2410" : incidentId;

  try {
    const db = getDb();
    const existing = await db.select().from(demoActions).where(and(eq(demoActions.sessionId, session), eq(demoActions.actionKey, actionKey))).limit(1);
    if (existing.length) {
      const original = existing[0];
      if (original.actionType !== type || original.incidentId !== effectiveIncidentId || (original.detail ?? "") !== detail) {
        return NextResponse.json({ error: "Idempotency key belongs to a different action." }, { status: 409 });
      }
      return NextResponse.json({ status: "already-applied", actionId: original.id });
    }
    const rows = await db.select().from(demoActions).where(eq(demoActions.sessionId, session)).orderBy(sql`rowid`);
    const state = deriveSnapshot(rows.map((row) => ({ id: row.id, type: row.actionType as ActionType, incidentId: row.incidentId, at: row.createdAt, detail: row.detail ?? undefined })));
    const issue = actionError(state, type, incidentId, detail);
    if (issue) return NextResponse.json({ error: issue }, { status: 409 });

    const record = {
      id: crypto.randomUUID(), sessionId: session, actionKey, actionType: type,
      incidentId: effectiveIncidentId, detail: detail || null,
      createdAt: new Date().toISOString(), sequence: Date.now(),
    };
    await db.insert(demoActions).values(record);
    return NextResponse.json({ status: "applied", actionId: record.id }, { status: 201, headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    console.error("action.write_failed", error);
    return NextResponse.json({ error: "Could not save this operation. Please retry." }, { status: 503 });
  }
}

export async function DELETE(request: NextRequest) {
  const session = request.nextUrl.searchParams.get("session") || "";
  if (!/^[a-zA-Z0-9_-]{8,64}$/.test(session)) return NextResponse.json({ error: "Invalid session." }, { status: 400 });
  try {
    await getDb().delete(demoActions).where(eq(demoActions.sessionId, session));
    return NextResponse.json({ status: "reset" });
  } catch (error) {
    console.error("action.reset_failed", error);
    return NextResponse.json({ error: "Could not reset demo state." }, { status: 503 });
  }
}
