import { beforeEach, describe, expect, it } from "vitest";
import { handleBrowserDemoRequest } from "./browser-api";
import type { Snapshot } from "../lib/signal-engine";

const session = "example-session-123";
const url = (path: string) => new URL(`https://demo.example${path}`);
const state = async () => handleBrowserDemoRequest(url(`/api/state?session=${session}`));
const action = async (type: string, incidentId: string, actionKey: string, detail = "") =>
  handleBrowserDemoRequest(url("/api/action"), { method: "POST", body: JSON.stringify({ session, type, incidentId, actionKey, detail }) });
const readState = async () => await (await state()).json() as Snapshot & { mode: string; savedActions: number };
const readStatus = async (response: Response) => await response.json() as { status: string };

describe("public browser-local demo API", () => {
  beforeEach(() => localStorage.clear());

  it("starts from fictional baseline and never sends a request", async () => {
    const response = await state();
    expect(response.status).toBe(200);
    const data = await readState();
    expect(data.mode).toBe("browser-local-demo");
    expect(data.savedActions).toBe(0);
    expect(data.incidents.some((i: { id: string }) => i.id === "INC-2410")).toBe(false);
  });

  it("enforces ownership, recovery sequence, persistence and reset", async () => {
    expect((await action("SIMULATE_OUTAGE", "INC-2410", "outage-key-01")).status).toBe(201);
    expect((await action("RESTORE", "INC-2410", "restore-key-01")).status).toBe(409);
    expect((await action("ASSIGN", "INC-2410", "assign-key-01")).status).toBe(201);
    expect((await action("RETRY", "INC-2410", "retry-key-01")).status).toBe(409);
    expect((await action("ADD_NOTE", "INC-2410", "note-key-0001", "Merchant notified and incident under investigation.")).status).toBe(201);
    expect((await action("RESTORE", "INC-2410", "restore-key-02")).status).toBe(201);
    expect((await action("RETRY", "INC-2410", "retry-key-02")).status).toBe(201);
    expect((await action("RESOLVE", "INC-2410", "resolve-key-1")).status).toBe(201);
    const snapshot = await readState();
    expect(snapshot.savedActions).toBe(6);
    expect(snapshot.incidents.find((i: { id: string }) => i.id === "INC-2410")?.status).toBe("resolved");
    expect(snapshot.supportCases.find((i: { incidentId: string }) => i.incidentId === "INC-2410")?.notes).toHaveLength(1);
    const reset = await handleBrowserDemoRequest(url(`/api/action?session=${session}`), { method: "DELETE" });
    expect(reset.status).toBe(200);
    expect((await readState()).savedActions).toBe(0);
  });

  it("handles duplicate action keys and rejects conflicting payloads", async () => {
    expect((await action("SIMULATE_OUTAGE", "INC-2410", "same-key-0001")).status).toBe(201);
    expect((await readStatus(await action("SIMULATE_OUTAGE", "INC-2410", "same-key-0001"))).status).toBe("already-applied");
    expect((await action("ASSIGN", "INC-2410", "same-key-0001")).status).toBe(409);
    expect((await readState()).savedActions).toBe(1);
  });
});
