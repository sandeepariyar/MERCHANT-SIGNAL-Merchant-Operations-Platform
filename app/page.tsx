"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import {
  Activity, BookOpenText, CheckCircle2, CircleHelp, DatabaseZap,
  LayoutDashboard, Layers3, Menu, Play, RotateCcw, Search,
  ShoppingBag, Store, X, Zap,
} from "lucide-react";
import { deriveSnapshot, type ActionType, type Snapshot } from "../lib/signal-engine";
import { getOrderTraces } from "../lib/order-trace";
import { ActivityGraph, IncidentQueue, MerchantGrid, MerchantMark, MetricCards, StatusPill, SystemDesign, filterIncidents } from "./components/signal-ui";
import { IncidentDetail } from "./components/incident-detail";
import { OrderJourney } from "./components/order-journey";

type View = "overview" | "incidents" | "merchants" | "orders" | "system";
type Connection = "connecting" | "persistent" | "unavailable";
type SnapshotResponse = Snapshot & { mode: string; savedActions: number };
type Notice = { message: string; error: boolean } | null;

const navItems: { id: View; label: string; icon: typeof LayoutDashboard }[] = [
  { id: "overview", label: "Overview", icon: LayoutDashboard },
  { id: "incidents", label: "Incident desk", icon: Activity },
  { id: "merchants", label: "Merchants", icon: Store },
  { id: "orders", label: "Order trace", icon: ShoppingBag },
  { id: "system", label: "System design", icon: Layers3 },
];

const viewTitles: Record<View, { eyebrow: string; title: string; subtitle: string }> = {
  overview: { eyebrow: "LIVE / OPERATIONS WORKSPACE", title: "Operations, in focus.", subtitle: "One clear view of merchant health, integrations and the work that matters now." },
  incidents: { eyebrow: "INCIDENT RESPONSE", title: "Make every minute count.", subtitle: "Follow the evidence, recover failed workflows and leave a clear audit trail." },
  merchants: { eyebrow: "PARTNER NETWORK", title: "Closer to every merchant.", subtitle: "Understand partner health across restaurants, retail and grocery." },
  orders: { eyebrow: "ORDER INTEGRATIONS", title: "Trace the whole journey.", subtitle: "See how an order moves through partner services and where delivery is delayed." },
  system: { eyebrow: "PRODUCT ENGINEERING", title: "Designed to be dependable.", subtitle: "A small but complete system with reusable components and honest operational states." },
};

export default function Home() {
  const [view, setView] = useState<View>("overview");
  const [state, setState] = useState<Snapshot>(() => deriveSnapshot());
  const [selected, setSelected] = useState("INC-2408");
  const [selectedOrder, setSelectedOrder] = useState("ORD-10842");
  const [filter, setFilter] = useState("active");
  const [query, setQuery] = useState("");
  const sessionRef = useRef("");
  const [connection, setConnection] = useState<Connection>("connecting");
  const [pending, setPending] = useState(false);
  const [notice, setNotice] = useState<Notice>(null);
  const [savedCount, setSavedCount] = useState(0);
  const [demoMode, setDemoMode] = useState("");
  const [mobileNav, setMobileNav] = useState(false);
  const searchRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const requestedView = new URLSearchParams(window.location.search).get("view");
    if (navItems.some((item) => item.id === requestedView)) queueMicrotask(() => setView(requestedView as View));
  }, []);

  const refresh = useCallback(async (sid: string) => {
    const response = await fetch(`/api/state?session=${encodeURIComponent(sid)}`, { cache: "no-store" });
    const body: SnapshotResponse | { error: string } = await response.json();
    if (!response.ok || !("incidents" in body)) throw new Error("error" in body ? body.error : "Could not load demo state.");
    setState(body);
    setSavedCount(body.savedActions || 0);
    setDemoMode(body.mode);
    setConnection("persistent");
  }, []);

  useEffect(() => {
    let sid = localStorage.getItem("merchant-signal-session") || "";
    if (!/^[a-zA-Z0-9_-]{8,64}$/.test(sid)) {
      sid = crypto.randomUUID();
      localStorage.setItem("merchant-signal-session", sid);
    }
    sessionRef.current = sid;
    let active = true;
    queueMicrotask(() => {
      if (active) refresh(sid).catch((error) => {
        if (active) {
          setConnection("unavailable");
          setNotice({ message: error instanceof Error ? error.message : "Demo storage unavailable.", error: true });
        }
      });
    });
    const timer = window.setInterval(() => refresh(sid).catch(() => setConnection("unavailable")), 15000);
    return () => { active = false; window.clearInterval(timer); };
  }, [refresh]);

  useEffect(() => {
    const keyboard = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        searchRef.current?.focus();
      }
      if (event.key === "Escape") setMobileNav(false);
    };
    document.addEventListener("keydown", keyboard);
    return () => document.removeEventListener("keydown", keyboard);
  }, []);

  const doAction = async (type: ActionType, incidentId = selected, detail = ""): Promise<boolean> => {
    const session = sessionRef.current;
    if (!session || connection !== "persistent" || pending) return false;
    setPending(true);
    setNotice(null);
    try {
      const response = await fetch("/api/action", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ session, type, incidentId, detail, actionKey: crypto.randomUUID() }),
      });
      const body = await response.json() as { error?: string; status?: string };
      if (!response.ok) throw new Error(body.error || "The operation failed.");
      await refresh(session);
      if (type === "SIMULATE_OUTAGE") { setSelected("INC-2410"); setView("incidents"); setFilter("active"); }
      if (type === "RESOLVE") setFilter("all");
      const messages: Record<ActionType, string> = {
        SIMULATE_OUTAGE: "Scenario started. A synthetic POS outage is now in the incident queue.",
        ASSIGN: "You now own this incident. The change was saved.",
        RESTORE: "Connection restored. The upstream health check is now passing.",
        RETRY: "Queued operations replayed successfully. The incident can now be resolved.",
        RESOLVE: "Incident resolved. The audit record has been saved.",
        FIX_MENU: "Menu availability corrected and validation passed. Ready to republish.",
        PUBLISH_MENU: "Corrected menu items published successfully in the simulation.",
        DRAIN_WEBHOOK: "Webhook consumer recovered. Delayed status events are ready for delivery.",
        REPLAY_WEBHOOK: "Status events delivered and acknowledgments recorded.",
        RECONCILE_CATALOG: "Catalog price versions reconciled. Run the verification step.",
        VERIFY_CATALOG: "Price checks passed. No remaining mismatches in the simulated catalog.",
        ADD_NOTE: "Internal case note saved to the support thread.",
        ESCALATE: "Support case escalated to the integrations team.",
      };
      setNotice({ message: messages[type], error: false });
      return true;
    } catch (error) {
      setNotice({ message: error instanceof Error ? error.message : "Action unsuccessful.", error: true });
      return false;
    } finally { setPending(false); }
  };

  const reset = async () => {
    const session = sessionRef.current;
    if (!session || connection !== "persistent" || pending) return;
    setPending(true); setNotice(null);
    try {
      const response = await fetch(`/api/action?session=${encodeURIComponent(session)}`, { method: "DELETE" });
      const body = await response.json() as { error?: string; status?: string };
      if (!response.ok) throw new Error(body.error || "Could not reset demo.");
      await refresh(session);
      setSelected("INC-2408"); setView("overview"); setFilter("active");
      setNotice({ message: "Demo reset. Your fictional operational scenario is back to its baseline.", error: false });
    } catch (error) { setNotice({ message: error instanceof Error ? error.message : "Reset failed.", error: true }); }
    finally { setPending(false); }
  };

  const chooseView = (next: View) => { setView(next); setMobileNav(false); window.scrollTo({ top: 0, behavior: "smooth" }); };
  const openIncident = (id: string) => { setSelected(id); setFilter("all"); chooseView("incidents"); };
  const openOrder = (reference: string) => { setSelectedOrder(reference); chooseView("orders"); };
  const incident = useMemo(() => state.incidents.find((i) => i.id === selected) || state.incidents[0], [state.incidents, selected]);
  const merchant = state.merchants.find((m) => m.id === incident.merchantId) || state.merchants[0];
  const incidentEvents = state.events.filter((event) => event.incidentId === incident.id);
  const supportCase = state.supportCases.find((item) => item.incidentId === incident.id);
  const traces = useMemo(() => getOrderTraces(state), [state]);
  const visibleIncidents = filterIncidents(state.incidents, state.merchants, query, filter);
  const showDetail = visibleIncidents.some((item) => item.id === incident.id);
  const currentTitle = viewTitles[view];
  const statusSummary = state.summary.openIncidents === 0 ? "All merchant incidents are resolved" : `${state.summary.openIncidents} operational incidents need attention`;

  return <div className="app-shell">
    {mobileNav && <button className="mobile-backdrop" type="button" aria-label="Close navigation" onClick={() => setMobileNav(false)} />}
    <aside className={`app-sidebar ${mobileNav ? "mobile-open" : ""}`}>
      <div className="brand-lockup"><span className="brand-icon"><span /><span /><span /></span><div className="brand-text"><strong>MERCHANT<span>SIGNAL</span></strong><small>OPERATIONS STUDIO</small></div></div>
      <div className="sidebar-section-label">WORKSPACE</div>
      <nav className="main-nav" aria-label="Main navigation">{navItems.map((item) => <button key={item.id} type="button" className={`nav-item ${view === item.id ? "nav-active" : ""}`} onClick={() => chooseView(item.id)} aria-current={view === item.id ? "page" : undefined}><item.icon size={18} strokeWidth={1.8} /><span>{item.label}</span>{item.id === "incidents" && <span className="nav-count">{state.summary.openIncidents}</span>}</button>)}</nav>
      <Link className="nav-item design-system-nav" href="/design-system"><BookOpenText size={18} strokeWidth={1.8} /><span>Design system</span></Link>
      <div className="sidebar-spacer" />
      <div className="sidebar-section-label sidebar-bottom-label">DEMO CONTROLS</div>
      <button type="button" className="nav-item sub-nav-item" onClick={reset} disabled={pending || connection !== "persistent"}><RotateCcw size={17} /><span>Reset scenario</span></button>
      <div className="sidebar-bottom-card"><div className="sidebar-card-orb"><Activity size={18} /></div><strong>Built for clarity.</strong><p>A focused exploration of reliable merchant operations and support workflows.</p><span>Independent Wolt application concept</span></div>
      <div className="sidebar-copyright"><span className="online-dot" /> By Sandeep Pariyar <span className="copyright-year">2026</span></div>
    </aside>

    <main className="app-main">
      <header className="topbar"><div className="topbar-left"><button className="mobile-menu icon-button" type="button" onClick={() => setMobileNav(true)} aria-label="Open navigation"><Menu size={20} /></button><span className="breadcrumb">Workspace</span><span className="breadcrumb-separator">/</span><strong>{navItems.find((item) => item.id === view)?.label}</strong><span className="topbar-mode">DEMO ENVIRONMENT</span></div><div className="topbar-right"><div className="topbar-search"><Search size={16} /><input ref={searchRef} value={query} onChange={(e) => setQuery(e.target.value)} onFocus={() => { if (view !== "overview" && view !== "incidents") setView("incidents"); }} placeholder="Search incidents" aria-label="Search incidents" /><kbd>⌘ K</kbd></div><span className="topbar-separator" /><span className="agent-avatar" title="Demo operator">SP</span></div></header>

      <div className="page-container">
        <div className="page-intro"><div><div className="page-eyebrow"><span className="signal-square" /> {currentTitle.eyebrow}</div><h1>{currentTitle.title}</h1><p>{currentTitle.subtitle}</p></div><div className="intro-actions"><div className={`connection-label ${connection}`}><span />{connection === "persistent" ? demoMode === "browser-local-demo" ? "Browser-local demo ready" : "Demo API connected" : connection === "connecting" ? "Loading scenario" : "Scenario storage unavailable"}</div><button className="run-button" type="button" disabled={pending || connection !== "persistent" || state.incidents.some((i) => i.id === "INC-2410")} onClick={() => doAction("SIMULATE_OUTAGE", "INC-2410")}><Play size={16} fill="currentColor" />{state.incidents.some((i) => i.id === "INC-2410") ? "Scenario running" : pending ? "Working..." : "Simulate POS outage"}</button></div></div>

        {notice && <div className={`toast-banner ${notice.error ? "toast-error" : "toast-success"}`} role="status"><span>{notice.error ? <CircleHelp size={18} /> : <CheckCircle2 size={18} />}</span><p>{notice.message}</p><button aria-label="Dismiss notice" type="button" onClick={() => setNotice(null)}><X size={16} /></button></div>}

        {view === "overview" && <>
          <div className="overview-alert"><div className="alert-left"><span className="alert-pulse"><Activity size={17} /></span><div><strong>{statusSummary}</strong><p>Monitor integration signals, investigate anomalies, and restore the merchant journey.</p></div></div><button type="button" className="alert-link" onClick={() => chooseView("incidents")}>Open incident desk</button></div>
          <MetricCards summary={state.summary} />
          <div className="insights-grid"><section className="panel chart-panel"><div className="panel-heading"><div><div className="section-kicker"><span className="accent-line" /> OPERATIONAL OVERVIEW</div><h2>Order activity <span className="chart-timestamp">Last 24 hours</span></h2></div><StatusPill tone="info">Illustrative series</StatusPill></div><div className="chart-overview"><div className="chart-value"><span>1,181</span><div><strong>Processed orders</strong><small>Across monitored merchants</small></div></div><ActivityGraph data={state.activity} /><div className="chart-hours"><span>00:00</span><span>06:00</span><span>12:00</span><span>18:00</span><span>Now</span></div></div></section>
            <section className="panel network-panel"><div className="panel-heading"><div><div className="section-kicker"><span className="accent-line" /> PARTNER MONITOR</div><h2>Merchant signals</h2></div><button type="button" className="quiet-link" onClick={() => chooseView("merchants")}>View all</button></div><div className="network-list">{state.merchants.slice(0, 4).map((m) => <div key={m.id} className="network-row"><MerchantMark merchant={m} size="sm" /><div><strong>{m.name}</strong><span>{m.area} <span>·</span> {m.partner}</span></div><StatusPill tone={m.signal === "healthy" ? "resolved" : m.signal === "at-risk" ? "critical" : "medium"}>{m.signal === "healthy" ? "Healthy" : m.signal === "at-risk" ? "At risk" : "Watch"}</StatusPill></div>)}</div></section></div>
          <div className="section-heading-row"><div><div className="section-kicker"><span className="accent-line" /> INCIDENT RESOLUTION</div><h2>The resolution workspace</h2></div><span>Actionable, not just observable.</span></div>
          <div className="workbench-grid"><IncidentQueue incidents={state.incidents} merchants={state.merchants} selected={selected} onSelect={setSelected} query={query} filter={filter} onFilter={setFilter} />{showDetail ? <IncidentDetail key={incident.id} incident={incident} merchant={merchant} events={incidentEvents} supportCase={supportCase} pending={pending || connection !== "persistent"} onAction={doAction} onOpenOrders={openOrder} /> : <div className="panel missing-selection"><Search size={28} /><strong>Choose a visible incident</strong><p>Your current search or filter excludes the selected case. Clear the search or pick an item from the queue.</p><button type="button" className="text-action" onClick={() => { setQuery(""); setFilter("active"); }}>Clear filters</button></div>}</div>
        </>}

        {view === "incidents" && <><div className="overview-alert incident-page-alert"><div className="alert-left"><span className="alert-pulse"><Zap size={17} /></span><div><strong>Resolve the cause, then replay safely.</strong><p>Each action is validated by the API and recorded in the audit trail.</p></div></div><StatusPill tone="info">{savedCount} stored actions</StatusPill></div><div className="workbench-grid incident-page-grid"><IncidentQueue incidents={state.incidents} merchants={state.merchants} selected={selected} onSelect={setSelected} query={query} filter={filter} onFilter={setFilter} />{showDetail ? <IncidentDetail key={incident.id} incident={incident} merchant={merchant} events={incidentEvents} supportCase={supportCase} pending={pending || connection !== "persistent"} onAction={doAction} onOpenOrders={openOrder} /> : <div className="panel missing-selection"><Search size={28} /><strong>Choose a visible incident</strong><p>Your search or filter excludes the selected case.</p><button type="button" className="text-action" onClick={() => { setQuery(""); setFilter("active"); }}>Clear filters</button></div>}</div></>}

        {view === "merchants" && <><div className="merchant-summary-strip"><div><Store size={19} /><strong>{state.merchants.length} monitored partners</strong><span>Across the Helsinki region</span></div><div><CheckCircle2 size={19} /><strong>{state.summary.healthyMerchants} healthy</strong><span>Based on current scenario state</span></div><div><Activity size={19} /><strong>{state.summary.merchantsAffected} need attention</strong><span>Linked to open incidents</span></div></div><MerchantGrid merchants={state.merchants} incidents={state.incidents} onOpenIncident={openIncident} /></>}

        {view === "orders" && <><div className="overview-alert"><div className="alert-left"><span className="alert-pulse"><DatabaseZap size={17} /></span><div><strong>Follow every handoff, including failures.</strong><p>Realistic synthetic order lifecycles, connection recovery and replay acknowledgments.</p></div></div></div><OrderJourney orders={traces} selected={selectedOrder} onSelect={setSelectedOrder} onOpenIncident={openIncident} /></>}

        {view === "system" && <SystemDesign />}

        <footer className="page-footer"><span>MERCHANT SIGNAL / ENGINEERING CONCEPT</span><span>Fictional data · No real merchant integration · Not affiliated with Wolt</span></footer>
      </div>
    </main>
  </div>;
}
