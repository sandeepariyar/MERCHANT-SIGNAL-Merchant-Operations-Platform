"use client";

import {
  AlertTriangle, Activity, CheckCircle2, CircleDot, Clock3, DatabaseZap,
  Layers3, Store, Terminal, TrendingUp,
  Workflow, ShieldCheck, SlidersHorizontal, Search,
} from "lucide-react";
import { affectedLabel, type Incident, type Merchant, type SignalEvent, type Snapshot, type Severity } from "../../lib/signal-engine";

export const severityLabels: Record<Severity, string> = {
  critical: "Critical", high: "High", medium: "Medium", low: "Low",
};

export function StatusPill({ tone, children, dot = true }: { tone: string; children: React.ReactNode; dot?: boolean }) {
  return <span className={`status-pill tone-${tone}`}>{dot && <span className="status-dot" />}{children}</span>;
}

export function MerchantMark({ merchant, size = "md" }: { merchant: Merchant; size?: "sm" | "md" | "lg" }) {
  return <span className={`merchant-mark mark-${size}`} style={{ background: merchant.color }}>{merchant.initials}</span>;
}

export function ActivityGraph({ data, compact = false }: { data: number[]; compact?: boolean }) {
  const width = 620, height = compact ? 86 : 170, pad = compact ? 9 : 16;
  const coords = data.map((value, index) => ({ x: (index / (data.length - 1)) * width, y: height - pad - (value / 110) * (height - pad * 2) }));
  const line = coords.map((p, i) => `${i === 0 ? "M" : "L"}${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(" ");
  const area = `${line} L${width},${height} L0,${height} Z`;
  return (
    <svg className={`activity-graph ${compact ? "graph-compact" : ""}`} viewBox={`0 0 ${width} ${height}`} role="img" aria-label="Illustrative merchant order activity across the last 24 hours">
      <defs>
        <linearGradient id={compact ? "signal-mini" : "signal-main"} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#26aeb2" stopOpacity="0.30" />
          <stop offset="100%" stopColor="#26aeb2" stopOpacity="0.01" />
        </linearGradient>
      </defs>
      {!compact && [30, 75, 120].map((y) => <line key={y} x1="0" x2={width} y1={y} y2={y} stroke="#e6ecea" strokeDasharray="4 7" />)}
      <path d={area} fill={`url(#${compact ? "signal-mini" : "signal-main"})`} />
      <path d={line} fill="none" stroke="#1ca9ad" strokeWidth={compact ? 4 : 3} strokeLinejoin="round" strokeLinecap="round" />
      {!compact && <><circle cx={coords[coords.length - 1].x} cy={coords[coords.length - 1].y} r="7" fill="#ffffff" stroke="#1ca9ad" strokeWidth="3" /><circle cx={coords[coords.length - 1].x} cy={coords[coords.length - 1].y} r="2.2" fill="#1ca9ad" /></>}
    </svg>
  );
}

export function MetricCards({ summary }: { summary: Snapshot["summary"] }) {
  return (
    <div className="metric-grid">
      <section className="metric-card metric-feature">
        <div className="metric-top"><span>Operations requiring attention</span><span className="metric-icon metric-icon-dark"><Activity size={18} /></span></div>
        <div className="metric-number">{summary.operationsAtRisk}<span className="metric-suffix"> items</span></div>
        <div className="metric-bottom"><span className="mini-danger"><span /> In recovery queue</span><span>{summary.recoveredOperations} recovered</span></div>
        <div className="metric-feature-glow" />
      </section>
      <section className="metric-card">
        <div className="metric-top"><span>Open incidents</span><span className="metric-icon"><AlertTriangle size={18} /></span></div>
        <div className="metric-number">{String(summary.openIncidents).padStart(2, "0")}<span className="metric-suffix"> active</span></div>
        <div className="metric-bottom"><span className="mini-warning">{summary.criticalIncidents} critical</span><span>Across partner network</span></div>
      </section>
      <section className="metric-card">
        <div className="metric-top"><span>Healthy merchants</span><span className="metric-icon"><Store size={18} /></span></div>
        <div className="metric-number">{summary.healthyMerchants}<span className="metric-suffix"> / 8</span></div>
        <div className="metric-bottom"><span className="mini-positive">Monitored venues</span><span>Helsinki region</span></div>
      </section>
      <section className="metric-card">
        <div className="metric-top"><span>Simulated order flow</span><span className="metric-icon"><TrendingUp size={18} /></span></div>
        <div className="metric-number">{summary.reliability}<span className="metric-suffix">%</span></div>
        <div className="metric-bottom"><span className="mini-positive">Derived from POS risk</span><span>Daily sampled volume</span></div>
      </section>
    </div>
  );
}

export function filterIncidents(incidents: Incident[], merchants: Merchant[], query: string, filter: string) {
  const merchantName = (id: string) => merchants.find((m) => m.id === id)?.name || "Unknown merchant";
  return incidents.filter((i) => (filter === "all" || (i.status !== "resolved" && (filter === "active" || i.severity === filter))) &&
    `${i.id} ${i.title} ${i.short} ${merchantName(i.merchantId)}`.toLowerCase().includes(query.toLowerCase()))
    .sort((a, b) => (a.status === "resolved" ? 1 : 0) - (b.status === "resolved" ? 1 : 0) ||
      (["critical", "high", "medium", "low"].indexOf(a.severity) - ["critical", "high", "medium", "low"].indexOf(b.severity)));
}

export function IncidentQueue({ incidents, merchants, selected, onSelect, query, filter, onFilter }: {
  incidents: Incident[]; merchants: Merchant[]; selected: string; onSelect: (id: string) => void;
  query: string; filter: string; onFilter: (filter: string) => void;
}) {
  const merchantName = (id: string) => merchants.find((m) => m.id === id)?.name || "Unknown merchant";
  const items = filterIncidents(incidents, merchants, query, filter);
  return (
    <div className="panel incident-panel">
      <div className="panel-heading">
        <div><div className="section-kicker"><span className="accent-line" /> INCIDENT MANAGEMENT</div><h2>Priority queue <span className="count-badge">{items.length}</span></h2></div>
        <div className="filter-chip"><SlidersHorizontal size={15} /><select value={filter} onChange={(e) => onFilter(e.target.value)} aria-label="Filter incidents"><option value="active">Active</option><option value="all">All incidents</option><option value="critical">Critical</option><option value="high">High</option><option value="medium">Medium</option></select></div>
      </div>
      <div className="incident-list">
        {items.length === 0 && <div className="empty-state"><Search size={24} /><strong>No matching incidents</strong><span>Try another search or severity filter.</span></div>}
        {items.map((incident) => <button type="button" key={incident.id} onClick={() => onSelect(incident.id)} className={`incident-item ${selected === incident.id ? "selected" : ""}`} aria-pressed={selected === incident.id}>
          <div className="incident-topline"><span className="incident-id"><span className={`priority-marker priority-${incident.severity}`} />{incident.id}</span><span className="incident-time"><Clock3 size={13} /> {incident.opened}</span></div>
          <strong className="incident-name">{incident.title}</strong>
          <span className="incident-merchant">{merchantName(incident.merchantId)} <span className="small-divider">·</span> {incident.short}</span>
          <div className="incident-item-bottom"><StatusPill tone={incident.status === "resolved" ? "resolved" : incident.severity}>{incident.status === "resolved" ? "Resolved" : severityLabels[incident.severity]}</StatusPill><span className="incident-impact">{incident.affected ? `${affectedLabel(incident.kind, incident.affected)} affected` : "No affected items"}</span></div>
        </button>)}
      </div>
      <div className="panel-footer">Synthetic operational data <span>·</span> Updated on action</div>
    </div>
  );
}

export function Timeline({ events }: { events: SignalEvent[] }) {
  return <div className="timeline">{events.slice(0, 7).map((event, index) => <div className="timeline-item" key={event.id}>
    <div className="timeline-rail"><span className={`timeline-node event-${event.type}`}>{event.type === "success" ? <CheckCircle2 size={12} /> : event.type === "warning" ? <AlertTriangle size={11} /> : <CircleDot size={11} />}</span>{index < Math.min(events.length, 7) - 1 && <span className="timeline-stem" />}</div>
    <div className="timeline-content"><div><strong>{event.label}</strong><time>{event.time}</time></div><p>{event.detail}</p></div>
  </div>)}</div>;
}

export function MerchantGrid({ merchants, incidents, onOpenIncident }: { merchants: Merchant[]; incidents: Incident[]; onOpenIncident: (id: string) => void }) {
  return <div className="merchant-grid">{merchants.map((merchant) => {
    const issue = incidents.find((i) => i.merchantId === merchant.id && i.status !== "resolved");
    return <article className="merchant-card" key={merchant.id}>
      <div className="merchant-card-top"><MerchantMark merchant={merchant} size="lg" /><StatusPill tone={merchant.signal === "healthy" ? "resolved" : merchant.signal === "at-risk" ? "critical" : "medium"}>{merchant.signal === "healthy" ? "Healthy" : merchant.signal === "at-risk" ? "At risk" : "Watch"}</StatusPill></div>
      <h3>{merchant.name}</h3><p>{merchant.category} <span>·</span> {merchant.area}, {merchant.city}</p>
      <div className="merchant-meta"><div><span>Orders / day</span><strong>{merchant.volume}</strong></div><div><span>POS partner</span><strong>{merchant.partner}</strong></div></div>
      {issue ? <button type="button" className="merchant-issue-button" onClick={() => onOpenIncident(issue.id)}><AlertTriangle size={15} /> Investigate {issue.id}</button> : <div className="merchant-healthy-note"><CheckCircle2 size={15} /> No open incidents</div>}
    </article>;
  })}</div>;
}

export function SystemDesign() {
  const stages = [
    { icon: <Layers3 size={22} />, title: "Interface layer", body: "React, TypeScript, semantic components and responsive operational views.", tag: "FRONTEND" },
    { icon: <Workflow size={22} />, title: "Application API", body: "Typed routes, kind-specific recovery constraints, validated notes and idempotency keys.", tag: "SERVICE" },
    { icon: <DatabaseZap size={22} />, title: "Persistence", body: "Isolated sessions and an append-only action trail. Public Pages demo uses browser storage; the private full-stack deployment uses Cloudflare D1.", tag: "DATA" },
    { icon: <ShieldCheck size={22} />, title: "Quality", body: "State-machine regression tests, real API smoke checks and responsive semantic controls.", tag: "RELIABILITY" },
  ];
  return <div className="design-layout"><div className="design-intro"><span className="section-kicker"><span className="accent-line" /> SYSTEM OVERVIEW</span><h2>A considered system, not just a dashboard.</h2><p>MERCHANT SIGNAL is an independent engineering concept. It uses fictional merchants and orders, with no real Wolt account access or operational data.</p></div>
    <div className="design-grid">{stages.map((stage) => <div className="design-card" key={stage.title}><span className="design-card-icon">{stage.icon}</span><small>{stage.tag}</small><h3>{stage.title}</h3><p>{stage.body}</p></div>)}</div>
    <div className="design-specimens"><div className="specimen-head"><h3>Semantic component language</h3><p>Status is conveyed by text and iconography as well as color.</p></div><div className="specimen-content"><StatusPill tone="critical">Critical</StatusPill><StatusPill tone="high">High priority</StatusPill><StatusPill tone="medium">Monitoring</StatusPill><StatusPill tone="resolved">Healthy</StatusPill><StatusPill tone="info">Informational</StatusPill></div></div>
    <div className="source-note"><Terminal size={18} /><p>Designed and engineered by <strong>Sandeep Pariyar</strong> as a recruiting case study. All outcomes are simulated. Public demo actions stay in this browser; the separate private full-stack service uses D1. Not affiliated with Wolt.</p></div>
  </div>;
}
