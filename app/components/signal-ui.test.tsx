import { describe, expect, it, vi } from "vitest";
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { deriveSnapshot, type RecordedAction } from "../../lib/signal-engine";
import { getOrderTraces } from "../../lib/order-trace";
import { IncidentQueue } from "./signal-ui";
import { OrderJourney } from "./order-journey";
import { IncidentDetail } from "./incident-detail";

const event = (type: RecordedAction["type"], id: string, incidentId = "INC-2410"): RecordedAction => ({
  id, type, incidentId, at: "2026-11-26T10:00:00.000Z",
});

describe("incident queue", () => {
  it("filters open critical incidents without accidentally including resolved ones", async () => {
    const user = userEvent.setup();
    const state = deriveSnapshot([event("SIMULATE_OUTAGE", "sim"), event("ASSIGN", "own"), event("RESTORE", "heal"), event("RETRY", "retry"), event("RESOLVE", "close")]);
    const select = vi.fn();
    render(<IncidentQueue incidents={state.incidents} merchants={state.merchants} selected="INC-2408" onSelect={select} query="" filter="critical" onFilter={vi.fn()} />);
    expect(screen.getByRole("button", { name: /INC-2408/ })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /INC-2410/ })).not.toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: /INC-2408/ }));
    expect(select).toHaveBeenCalledWith("INC-2408");
  });

  it("explains the no-matches state", () => {
    const state = deriveSnapshot();
    render(<IncidentQueue incidents={state.incidents} merchants={state.merchants} selected="INC-2408" onSelect={vi.fn()} query="nothing-here" filter="active" onFilter={vi.fn()} />);
    expect(screen.getByText("No matching incidents")).toBeInTheDocument();
  });
});

describe("connected merchant journey", () => {
  it("reflects outage, connection restoration and replay in the order timeline", async () => {
    const user = userEvent.setup();
    const outage = deriveSnapshot([event("SIMULATE_OUTAGE", "sim")]);
    const props = { selected: "ORD-10999", onSelect: vi.fn(), onOpenIncident: vi.fn() };
    const view = render(<OrderJourney orders={getOrderTraces(outage)} {...props} />);
    expect(within(screen.getByRole("region", { name: "Journey for ORD-10999" })).getByText("POS timeout")).toBeInTheDocument();
    expect(screen.getByText("Initial POS handoff failed")).toBeInTheDocument();
    const restored = deriveSnapshot([event("SIMULATE_OUTAGE", "sim"), event("ASSIGN", "own"), event("RESTORE", "heal")]);
    view.rerender(<OrderJourney orders={getOrderTraces(restored)} {...props} />);
    expect(within(screen.getByRole("region", { name: "Journey for ORD-10999" })).getByText("Replay pending")).toBeInTheDocument();
    const replayed = deriveSnapshot([event("SIMULATE_OUTAGE", "sim"), event("ASSIGN", "own"), event("RESTORE", "heal"), event("RETRY", "retry")]);
    view.rerender(<OrderJourney orders={getOrderTraces(replayed)} {...props} />);
    expect(within(screen.getByRole("region", { name: "Journey for ORD-10999" })).getByText("Acknowledged")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: /Linked incident INC-2410/ }));
    expect(props.onOpenIncident).toHaveBeenCalledWith("INC-2410");
  });

  it("lets the operator filter by attention state", async () => {
    const user = userEvent.setup();
    const state = deriveSnapshot();
    render(<OrderJourney orders={getOrderTraces(state)} selected="ORD-10842" onSelect={vi.fn()} onOpenIncident={vi.fn()} />);
    await user.click(screen.getByRole("button", { name: "Needs attention" }));
    expect(screen.queryByRole("button", { name: /ORD-10798/ })).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: /ORD-10842/ })).toBeInTheDocument();
  });

  it("requires ownership for recovery and saves a support note", async () => {
    const user = userEvent.setup();
    const action = vi.fn().mockResolvedValue(true);
    const outage = deriveSnapshot([event("SIMULATE_OUTAGE", "sim")]);
    const getIncidentProps = (state: typeof outage) => ({
      incident: state.incidents.find((item) => item.id === "INC-2410")!,
      merchant: state.merchants.find((item) => item.id === "M-105")!,
      events: state.events.filter((item) => item.incidentId === "INC-2410"),
      supportCase: state.supportCases.find((item) => item.incidentId === "INC-2410"),
      pending: false, onAction: action, onOpenOrders: vi.fn(),
    });
    const view = render(<IncidentDetail {...getIncidentProps(outage)} />);
    expect(screen.getByRole("button", { name: "Restore POS connection" })).toBeDisabled();
    await user.click(screen.getByRole("button", { name: "Take ownership" }));
    expect(action).toHaveBeenCalledWith("ASSIGN", "INC-2410");
    const owned = deriveSnapshot([event("SIMULATE_OUTAGE", "sim"), event("ASSIGN", "own")]);
    view.rerender(<IncidentDetail {...getIncidentProps(owned)} />);
    expect(screen.getByRole("button", { name: "Restore POS connection" })).toBeEnabled();
    await user.type(screen.getByRole("textbox", { name: "Internal agent note" }), "Merchant confirmed the network cable was reconnected.");
    await user.click(screen.getByRole("button", { name: "Save note" }));
    expect(action).toHaveBeenCalledWith("ADD_NOTE", "INC-2410", "Merchant confirmed the network cable was reconnected.");
  });
});
