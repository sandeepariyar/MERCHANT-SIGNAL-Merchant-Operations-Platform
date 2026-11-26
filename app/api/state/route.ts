import { NextRequest, NextResponse } from "next/server";
import { eq, sql } from "drizzle-orm";
import { getDb } from "../../../db";
import { demoActions } from "../../../db/schema";
import { deriveSnapshot, type ActionType } from "../../../lib/signal-engine";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const session = request.nextUrl.searchParams.get("session") || "";
  if (!/^[a-zA-Z0-9_-]{8,64}$/.test(session)) {
    return NextResponse.json({ error: "A valid demo session is required." }, { status: 400 });
  }
  try {
    const rows = await getDb().select().from(demoActions).where(eq(demoActions.sessionId, session)).orderBy(sql`rowid`);
    const state = deriveSnapshot(rows.map((row) => ({ id: row.id, type: row.actionType as ActionType, incidentId: row.incidentId, at: row.createdAt, detail: row.detail ?? undefined })));
    return NextResponse.json({ ...state, mode: "persistent-demo", savedActions: rows.length }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    console.error("state.read_failed", error);
    return NextResponse.json({ error: "Demo storage is temporarily unavailable." }, { status: 503 });
  }
}
