"use client";

import { useState } from "react";
import Link from "next/link";
import {
  Activity, ArrowUpRight, BookOpenText, CheckCircle2, ChevronRight,
  CircleHelp, Command, Focus, Layers3, LayoutGrid, Menu, MousePointer2,
  PanelTop, ShieldCheck, SlidersHorizontal, Sparkles, Type, X,
} from "lucide-react";
import { deriveSnapshot } from "../../lib/signal-engine";
import { ActivityGraph, IncidentQueue, MerchantMark, MetricCards, StatusPill, Timeline } from "../components/signal-ui";
import "./design-system.css";

const snapshot = deriveSnapshot();

const sections = [
  { id: "foundations", label: "Foundations", icon: Type },
  { id: "components", label: "Components", icon: LayoutGrid },
  { id: "patterns", label: "Operational patterns", icon: Activity },
  { id: "principles", label: "Principles & access", icon: ShieldCheck },
];

const colors = [
  { name: "Ink", token: "--ink", value: "#1A3039", role: "Primary text" },
  { name: "Teal", token: "--teal", value: "#159DA2", role: "Action / focus" },
  { name: "Surface", token: "--surface", value: "#FFFFFF", role: "Interactive canvas" },
  { name: "Page", token: "--page", value: "#F4F7F7", role: "Quiet foundation" },
  { name: "Line", token: "--line", value: "#E4EAEA", role: "Subtle separation" },
  { name: "Red", token: "--red", value: "#C85B4F", role: "Critical attention" },
  { name: "Amber", token: "--amber", value: "#BF873B", role: "Elevated attention" },
];

const toneSamples = [
  { tone: "critical", label: "Critical", explanation: "Immediate operational risk" },
  { tone: "high", label: "High", explanation: "Important recovery work" },
  { tone: "medium", label: "Watch", explanation: "Needs observation" },
  { tone: "resolved", label: "Healthy", explanation: "Verified recovery" },
  { tone: "info", label: "Informational", explanation: "Context, not alarm" },
];

const formatSnippet = `import { StatusPill, MetricCards } from "./components/signal-ui";

<StatusPill tone="critical">Critical</StatusPill>
<MetricCards summary={snapshot.summary} />`;

function SectionTitle({ eyebrow, title, description }: { eyebrow: string; title: string; description: string }) {
  return <div className="ds-section-heading"><div className="ds-section-number">{eyebrow}</div><h2>{title}</h2><p>{description}</p></div>;
}

export default function DesignSystemPage() {
  const [selectedTone, setSelectedTone] = useState("critical");
  const [selected, setSelected] = useState("INC-2408");
  const [filter, setFilter] = useState("active");
  const [name, setName] = useState("");
  const [notice, setNotice] = useState("");
  const [menuOpen, setMenuOpen] = useState(false);

  return <div className="ds-shell" id="top">
    {menuOpen && <button className="ds-scrim" aria-label="Close navigation" onClick={() => setMenuOpen(false)} />}
    <aside className={`ds-sidebar ${menuOpen ? "ds-sidebar-open" : ""}`}>
      <Link href="/" className="ds-brand" aria-label="Return to Merchant Signal studio"><span className="ds-brand-icon"><span /><span /><span /></span><span className="ds-brand-label"><strong>MERCHANT<span>SIGNAL</span></strong><small>DESIGN SYSTEM</small></span></Link>
      <div className="ds-sidebar-heading">LIBRARY / 01</div>
      <nav aria-label="Design system sections" className="ds-sidebar-nav">
        {sections.map(({ id, label, icon: Icon }) => <a href={`#${id}`} key={id} onClick={() => setMenuOpen(false)}><Icon size={17} strokeWidth={1.8} />{label}<ChevronRight className="ds-nav-chevron" size={15} /></a>)}
      </nav>
      <div className="ds-sidebar-bottom"><div className="ds-sidebar-emblem"><Sparkles size={17} /></div><strong>Designed for the moment of action.</strong><p>Calm under pressure. Explicit about uncertainty. Reusable from tokens to workflows.</p><span>Independent product engineering study</span></div>
      <Link className="ds-sidebar-back" href="/"><ArrowUpRight size={15} /> Open operations studio</Link>
    </aside>

    <div className="ds-content">
      <header className="ds-topbar"><div><button type="button" className="ds-menu-toggle" aria-label="Open navigation" onClick={() => setMenuOpen(true)}><Menu size={20} /></button><span className="ds-breadcrumb">MERCHANT SIGNAL</span><span className="ds-breadcrumb-slash">/</span><strong>Design language</strong></div><Link href="/" className="ds-topbar-link">Return to studio <ArrowUpRight size={16} /></Link></header>
      <main className="ds-main">
        <section className="ds-hero" aria-labelledby="ds-title"><div className="ds-hero-copy"><span className="ds-kicker"><span className="ds-kicker-mark" /> COMPONENT LIBRARY / V1.0</span><h1 id="ds-title">Clarity is a <em>system.</em></h1><p>A reusable interface language for merchant operations. Built around urgency, legibility, restraint and the next right action.</p><div className="ds-hero-chips"><span>React 19</span><span>TypeScript</span><span>Semantic states</span><span>Responsive by design</span></div></div><div className="ds-hero-visual" aria-hidden="true"><div className="ds-visual-grid" /><div className="ds-visual-panel ds-visual-back"><div className="ds-visual-mini-head" /><div className="ds-visual-row"><i /><b /><span /></div><div className="ds-visual-row"><i /><b /><span /></div><div className="ds-visual-row"><i /><b /><span /></div></div><div className="ds-visual-panel ds-visual-front"><span className="ds-visual-eyebrow">OPERATIONAL SIGNAL</span><span className="ds-visual-signal"><Activity size={18} /> All systems observed</span><div className="ds-visual-stat">98.5<span>%</span></div><span className="ds-visual-caption">Illustrative availability sample</span><div className="ds-visual-bars">{[25,41,35,53,45,70,56,62,83,74,90,77].map((n,i) => <i key={i} style={{height:`${n}%`}} />)}</div></div></div></section>

        <div className="ds-intro-strip"><div><BookOpenText size={19} /><span><strong>One system, many decisions.</strong> Every specimen below is derived from the studio&apos;s actual components or tokens.</span></div><span>DESIGN → CODE → OPERATIONS</span></div>

        <section className="ds-section" id="foundations"><SectionTitle eyebrow="01 / FOUNDATIONS" title="A restrained foundation." description="Semantic decisions are captured as reusable tokens. Visual emphasis is reserved for actions, health and risk." />
          <div className="ds-card"><div className="ds-card-head"><div><h3>Semantic color roles</h3><p>Meaning first, decoration second.</p></div><span className="ds-spec-tag">CSS CUSTOM PROPERTIES</span></div><div className="ds-swatches">{colors.map((item) => <div className="ds-swatch" key={item.token}><span className="ds-swatch-color" style={{background:item.value}} /><strong>{item.name}</strong><code>{item.token}</code><small>{item.role}</small></div>)}</div></div>
          <div className="ds-foundation-grid"><div className="ds-card ds-type-card"><div className="ds-card-head"><div><h3>Type hierarchy</h3><p>Dense data, clear priority.</p></div><Type size={20} /></div><div className="ds-type-sample display">Operations, in focus.</div><div className="ds-type-label">DISPLAY / 36–42 PX</div><div className="ds-type-sample heading">Merchant signals</div><div className="ds-type-label">HEADING / 22–26 PX</div><div className="ds-type-sample body">A concise sentence that makes a state understandable.</div><div className="ds-type-label">BODY / 16 PX</div><div className="ds-type-sample metadata">INC-2408 · 09:42 · POS HANDOFF</div><div className="ds-type-label">SECONDARY METADATA / 12–13 PX</div></div><div className="ds-card ds-spacing-card"><div className="ds-card-head"><div><h3>Spacing & shape</h3><p>Four-point rhythm, gentle corners.</p></div><Layers3 size={20} /></div><div className="ds-spacing-scale">{[4,8,12,16,24,32,48].map((size) => <div key={size}><code>{String(size).padStart(2,"0")}</code><span style={{width:`${size*3}px`}} /><small>{size}px</small></div>)}</div><div className="ds-radius-samples"><span className="ds-radius-one">8px</span><span className="ds-radius-two">12px</span><span className="ds-radius-three">16px</span></div></div></div>
        </section>

        <section className="ds-section" id="components"><SectionTitle eyebrow="02 / COMPONENTS" title="Every state tells the truth." description="The interaction vocabulary is compact and deliberate. Try the controls to inspect selected, disabled, validation and feedback states." />
          <div className="ds-components-grid"><div className="ds-card"><div className="ds-card-head"><div><h3>Action hierarchy</h3><p>One primary action per moment.</p></div><span className="ds-spec-tag">LIVE INTERACTION</span></div><div className="ds-button-row"><button type="button" className="ds-button-primary" onClick={() => setNotice(name.trim() ? `Preview saved for ${name.trim()}.` : "Preview action recorded. No live merchant data changed.")}><CheckCircle2 size={16} /> Confirm action</button><button type="button" className="ds-button-secondary" onClick={() => {setNotice("Preview cleared.");setName("");}}>Clear preview</button><button type="button" className="ds-button-primary" disabled>Unavailable</button></div><div className="ds-demo-form"><label htmlFor="ds-merchant-name">Merchant name <span>Optional</span></label><input id="ds-merchant-name" value={name} onChange={(event) => setName(event.target.value)} placeholder="e.g. Kajo Kitchen" /><small>Provide a name before saving, or test the generic feedback.</small></div>{notice && <div className="ds-inline-notice" role="status"><CheckCircle2 size={17} /><span>{notice}</span><button type="button" aria-label="Dismiss preview notification" onClick={() => setNotice("")}><X size={15} /></button></div>}</div><div className="ds-card"><div className="ds-card-head"><div><h3>Semantic status</h3><p>Color is always paired with text.</p></div><SlidersHorizontal size={19} /></div><div className="ds-status-list">{toneSamples.map((sample) => <button type="button" aria-pressed={selectedTone === sample.tone} className={`ds-tone-option ${selectedTone === sample.tone ? "chosen" : ""}`} key={sample.tone} onClick={() => setSelectedTone(sample.tone)}><StatusPill tone={sample.tone}>{sample.label}</StatusPill><span>{sample.explanation}</span>{selectedTone === sample.tone && <CheckCircle2 size={16} />}</button>)}</div><div className="ds-status-selected"><span>SELECTED SEMANTIC TOKEN</span><code>tone=&quot;{selectedTone}&quot;</code></div></div></div>
          <div className="ds-card ds-component-identity"><div className="ds-card-head"><div><h3>Partner identity</h3><p>Consistent marks without relying on external logos.</p></div><span className="ds-spec-tag">REUSABLE MERCHANTMARK</span></div><div className="ds-identity-row">{snapshot.merchants.slice(0,5).map((merchant) => <div key={merchant.id}><MerchantMark merchant={merchant} size="lg" /><span><strong>{merchant.name}</strong><small>{merchant.partner} / {merchant.area}</small></span></div>)}</div></div>
        </section>

        <section className="ds-section" id="patterns"><SectionTitle eyebrow="03 / OPERATIONAL PATTERNS" title="Components with context." description="The same production-view components are rendered here against fictional baseline data. Select an incident and explore how its priority is communicated." />
          <div className="ds-pattern-note"><CircleHelp size={18} /><p>This documentation is interactive but read-only. It does not write actions to the demo API.</p></div>
          <div className="ds-pattern-metrics"><MetricCards summary={snapshot.summary} /></div>
          <div className="ds-pattern-grid"><div className="ds-queue-specimen"><IncidentQueue incidents={snapshot.incidents} merchants={snapshot.merchants} selected={selected} onSelect={setSelected} query="" filter={filter} onFilter={setFilter} /></div><div className="ds-pattern-side"><div className="ds-card"><div className="ds-card-head"><div><h3>Audit language</h3><p>Evidence over decoration.</p></div><span className="ds-spec-tag">TIMELINE</span></div><Timeline events={snapshot.events.filter((item) => item.incidentId === selected)} /></div><div className="ds-card"><div className="ds-card-head"><div><h3>Trend illustration</h3><p>A lightweight SVG pattern.</p></div><span className="ds-spec-tag">ILLUSTRATIVE</span></div><div className="ds-pattern-chart"><ActivityGraph data={snapshot.activity} compact /></div></div></div></div>
        </section>

        <section className="ds-section" id="principles"><SectionTitle eyebrow="04 / PRINCIPLES & ACCESS" title="Made to be understood." description="A considered design system includes behavior, failure states and the boundaries of what a demo can honestly claim." />
          <div className="ds-principles"><div><span><Focus size={21} /></span><h3>Accessible by default</h3><p>Visible keyboard focus, labelled controls, text-based statuses and responsive layouts keep essential work understandable.</p></div><div><span><MousePointer2 size={21} /></span><h3>Motion with restraint</h3><p>Hover and transition feedback confirm intent. Reduced-motion preferences suppress optional movement.</p></div><div><span><PanelTop size={21} /></span><h3>Honest state</h3><p>Connection health is distinct from replay and acknowledgement. Illustrative data is clearly identified as such.</p></div></div>
          <div className="ds-code-card"><div className="ds-code-head"><div><Command size={18} /><strong>Typed component contract</strong></div><span>TSX</span></div><pre><code>{formatSnippet}</code></pre><p>These are the same exports rendered in the operations workspace. No separate duplicate component library is required.</p></div>
        </section>
        <footer className="ds-footer"><span>MERCHANT SIGNAL / DESIGN SYSTEM V1.0</span><span>Designed and engineered by Sandeep Pariyar · Fictional data · Not affiliated with Wolt</span><a href="#top">Back to top ↑</a></footer>
      </main>
    </div>
  </div>;
}
