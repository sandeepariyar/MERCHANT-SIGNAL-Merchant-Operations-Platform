"use client";

import { useState } from "react";
import { Activity, ArrowUpRight, CheckCircle2, CircleDot, Clock3, DatabaseZap, ShieldCheck, Timer, Workflow } from "lucide-react";
import type { TracedOrder } from "../../lib/order-trace";
import { traceMetrics } from "../../lib/order-trace";
import { StatusPill } from "./signal-ui";

export function OrderJourney({ orders, selected, onSelect, onOpenIncident }: {
  orders: TracedOrder[];
  selected: string;
  onSelect: (id: string) => void;
  onOpenIncident: (id: string) => void;
}) {
  const [filter, setFilter] = useState<"all" | "attention" | "delivered">("all");
  const current = orders.find((order) => order.id === selected) || orders[0];
  const metrics = traceMetrics(orders);
  const visible = orders.filter((order) => filter === "all" || (filter === "attention" ? order.state !== "delivered" : order.state === "delivered"));

  return <div className="order-journey">
    <div className="trace-metrics">
      <div><span className="trace-metric-icon"><Workflow size={20} /></span><strong>{metrics.sampled}</strong><span>Sampled orders</span><small>Synthetic journey records</small></div>
      <div><span className="trace-metric-icon warning"><Clock3 size={20} /></span><strong>{metrics.awaitingAck}</strong><span>Awaiting handoff</span><small>Includes replay-pending orders</small></div>
      <div><span className="trace-metric-icon success"><ShieldCheck size={20} /></span><strong>{metrics.acknowledged}</strong><span>Acknowledged</span><small>Verified in scenario model</small></div>
      <div><span className="trace-metric-icon"><Timer size={20} /></span><strong>{metrics.p95Ms.toLocaleString()} <em>ms</em></strong><span>Sampled p95 latency</span><small>Derived from these traces</small></div>
    </div>

    <div className="orders-grid">
      <section className="panel orders-list-panel" aria-label="Order traces">
        <div className="panel-heading orders-list-heading"><div><div className="section-kicker"><span className="accent-line" /> ORDER HANDOFFS</div><h2>Trace explorer <span className="count-badge">{visible.length}</span></h2></div></div>
        <div className="trace-filters" role="group" aria-label="Order state filter">
          {(["all", "attention", "delivered"] as const).map((value) => <button key={value} type="button" className={filter === value ? "is-active" : ""} aria-pressed={filter === value} onClick={() => setFilter(value)}>{value === "all" ? "All orders" : value === "attention" ? "Needs attention" : "Acknowledged"}</button>)}
        </div>
        <div className="trace-table-scroll"><table className="trace-table"><thead><tr><th>Order</th><th>Merchant</th><th>Handoff state</th><th>Latency</th></tr></thead><tbody>
          {visible.map((order) => <tr key={order.id} className={current.id === order.id ? "trace-selected" : ""}>
            <td><button type="button" className="trace-order-link" onClick={() => onSelect(order.id)} aria-pressed={current.id === order.id}>{order.id}<span>{order.receivedAt}</span></button></td>
            <td>{order.merchantName}</td>
            <td><StatusPill tone={order.state === "delivered" ? "resolved" : order.state === "pending" ? "medium" : "critical"}>{order.stateLabel}</StatusPill></td>
            <td>{order.handoffLatencyMs.toLocaleString()} ms</td>
          </tr>)}
        </tbody></table></div>
        {visible.length === 0 && <div className="empty-state"><CheckCircle2 size={24} /><strong>No orders in this state</strong><span>Try another order-state filter.</span></div>}
        <div className="panel-footer">Select an order ID to inspect its complete simulated journey.</div>
      </section>

      {current && <section className="panel journey-detail" aria-label={`Journey for ${current.id}`}>
        <div className="journey-detail-head"><div className="section-kicker"><span className="accent-line" /> REQUEST TRACE</div><div className="journey-title"><div><h2>{current.id}</h2><p>{current.merchantName} <span>·</span> {current.integration}</p></div><StatusPill tone={current.state === "delivered" ? "resolved" : current.state === "pending" ? "medium" : "critical"}>{current.stateLabel}</StatusPill></div></div>
        <div className="journey-facts"><div><span>Request ID</span><strong>{current.requestId}</strong></div><div><span>Items</span><strong>{current.items}</strong></div><div><span>Basket value</span><strong>€{current.amountEur.toFixed(2)}</strong></div></div>
        <div className="journey-section-title"><Activity size={17} /><strong>Order lifecycle</strong><span>{current.steps.filter((s) => s.state === "complete").length} / {current.steps.length} stages complete</span></div>
        <ol className="journey-steps">{current.steps.map((step, index) => <li className={`journey-step step-${step.state}`} key={`${step.title}-${index}`}><span className="journey-step-rail">{step.state === "complete" ? <CheckCircle2 size={17} /> : step.state === "warning" ? <Activity size={17} /> : <CircleDot size={17} />}</span><div><div className="journey-step-top"><strong>{step.title}</strong><time>{step.time}</time></div><p>{step.description}</p></div></li>)}</ol>
        {current.incidentId && <button type="button" className="journey-case-link" onClick={() => onOpenIncident(current.incidentId!)}><DatabaseZap size={17} /> Linked incident <strong>{current.incidentId}</strong><ArrowUpRight size={16} /></button>}
        <div className="journey-disclaimer">Fictional orders and stage timing. The timeline illustrates an integration lifecycle; no live merchant orders are sent.</div>
      </section>}
    </div>
  </div>;
}
