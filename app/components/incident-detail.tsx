"use client";

import { useState } from "react";
import {
  AlertTriangle, ArrowUpRight, CheckCircle2, CircleDot, ClipboardCheck,
  Clock3, Copy, DatabaseZap, Gauge, MessageSquareText, Send, ShieldCheck,
  Sparkles, Terminal, UserRound, Waypoints,
} from "lucide-react";
import { affectedLabel, recoveryPlans, type ActionType, type Incident, type Merchant, type SignalEvent, type SupportCase } from "../../lib/signal-engine";
import { MerchantMark, StatusPill, Timeline } from "./signal-ui";

export function IncidentDetail({ incident, merchant, events, supportCase, pending, onAction, onOpenOrders }: {
  incident: Incident;
  merchant: Merchant;
  events: SignalEvent[];
  supportCase?: SupportCase;
  pending: boolean;
  onAction: (type: ActionType, incidentId: string, detail?: string) => Promise<boolean>;
  onOpenOrders: (reference: string) => void;
}) {
  const [diagnosisOpen, setDiagnosisOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const [note, setNote] = useState("");
  const plan = recoveryPlans[incident.kind];
  const recovered = incident.integration === "online";
  const processed = incident.affected === 0;
  const closed = incident.status === "resolved";
  const isOwner = incident.owner === "You";
  const done = [true, recovered, processed, closed];
  const connectionText = !recovered ? incident.kind === "menu" ? "Invalid menu" : incident.kind === "catalog" ? "Mismatch" : "Degraded" : incident.kind === "menu" ? "Validated" : incident.kind === "catalog" ? "Reconciled" : "Connected";

  const copyReference = async () => {
    try {
      await navigator.clipboard.writeText(incident.id);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch { setCopied(false); }
  };

  const submitNote = async () => {
    if (note.trim().length < 4 || note.trim().length > 280 || pending) return;
    const success = await onAction("ADD_NOTE", incident.id, note.trim());
    if (success) setNote("");
  };

  return <section className="panel detail-panel" aria-label={`Incident ${incident.id}`}>
    <div className="detail-top">
      <div className="detail-eyebrow"><span>INCIDENT WORKSPACE</span><StatusPill tone={closed ? "resolved" : incident.severity}>{closed ? "Resolved" : incident.severity === "critical" ? "Critical priority" : `${incident.severity} priority`}</StatusPill></div>
      <h2>{incident.title}</h2>
      <div className="case-subtitle"><span>{incident.id}</span><button type="button" className="icon-only copy-control" onClick={copyReference} aria-label="Copy incident ID" title="Copy incident ID"><Copy size={14} /></button>{copied && <span className="copied-label">Copied</span>}<span className="small-divider">·</span><Clock3 size={14} /> Opened {incident.opened}</div>
    </div>

    <div className="case-merchant"><MerchantMark merchant={merchant} /><div><span>MERCHANT</span><strong>{merchant.name}</strong><small>{merchant.area}, {merchant.city} <span>·</span> {merchant.partner} integration</small></div><span className={`connection-indicator ${recovered ? "connected" : "degraded"}`}><span />{connectionText}</span></div>

    <div className={`impact-message ${closed ? "impact-cleared" : ""}`}><span className="impact-icon">{closed ? <CheckCircle2 size={18} /> : <AlertTriangle size={18} />}</span><div><strong>{closed ? "Recovery complete" : `${affectedLabel(incident.kind, incident.affected)} affected`}</strong><p>{closed ? "The incident-specific checks and handoffs are complete in this simulation." : incident.description}</p></div></div>

    <div className="case-section-heading"><span>RECOVERY PROGRESS</span><span>{done.filter(Boolean).length} of 4 complete</span></div>
    <div className="recovery-progress" aria-label={`Recovery progress: ${done.filter(Boolean).length} of 4 complete`}>
      {plan.progress.map((step, index) => <div className={`recovery-step ${done[index] ? "completed" : ""}`} key={step}><span className="recovery-track"><span className="recovery-node">{done[index] ? <CheckCircle2 size={16} /> : <CircleDot size={15} />}</span></span><span>{step}</span></div>)}
    </div>

    <div className="case-section-heading"><span>NEXT BEST ACTION</span><span className="assist-note"><Sparkles size={14} /> Rule-based guidance</span></div>
    <div className="recovery-actions">
      {closed ? <div className="resolved-message"><ShieldCheck size={20} /><div><strong>Incident closed</strong><span>The verification history is available below.</span></div></div> : <>
        {!isOwner && <button type="button" className="action-btn action-secondary" disabled={pending} onClick={() => void onAction("ASSIGN", incident.id)}><UserRound size={17} /> Take ownership{incident.owner !== "Unassigned" ? ` from ${incident.owner}` : ""}</button>}
        {!recovered && <button type="button" className="action-btn action-primary" disabled={pending || !isOwner} onClick={() => void onAction(plan.repair, incident.id)}><DatabaseZap size={17} /> {plan.repairLabel}</button>}
        {recovered && !processed && <button type="button" className="action-btn action-primary" disabled={pending || !isOwner} onClick={() => void onAction(plan.replay, incident.id)}><Gauge size={17} /> {plan.replayLabel} · {incident.affected}</button>}
        {processed && <button type="button" className="action-btn action-primary" disabled={pending || !isOwner} onClick={() => void onAction("RESOLVE", incident.id)}><ClipboardCheck size={17} /> Verify and resolve</button>}
      </>}
      <button type="button" className="action-btn action-text" onClick={() => setDiagnosisOpen((open) => !open)} aria-expanded={diagnosisOpen}><Terminal size={17} /> {diagnosisOpen ? "Hide technical context" : "Inspect technical context"}</button>
    </div>

    {diagnosisOpen && <div className="diagnostic-block"><div><strong>Latest integration signal</strong><span>SYNTHETIC</span></div><code>{incident.signal}</code><p><strong>Root cause:</strong> {incident.reason}</p><p><strong>Reference:</strong> {incident.reference} <span>·</span> <strong>Latency:</strong> {incident.latencyMs.toLocaleString()} ms</p>
      {incident.kind === "catalog" && <div className="catalog-diff"><span>CATALOG PRICE DIFF</span><div><strong>SKU-9032</strong><del>€12.90 · stale source</del><ins>€13.50 · merchant catalog</ins></div></div>}
      {incident.kind === "menu" && <div className="catalog-diff"><span>MENU VALIDATION</span><div><strong>MENU-4221</strong><del>availability: overlapping windows</del><ins>availability: non-overlapping intervals</ins></div></div>}
    </div>}

    {supportCase && <div className="support-case">
      <div className="support-case-head"><div><span className="section-kicker"><span className="accent-line" /> MERCHANT SUPPORT</span><h3>Linked case <span>{supportCase.id}</span></h3></div><StatusPill tone={supportCase.escalated ? "high" : closed ? "resolved" : "info"}>{supportCase.escalated ? "Escalated" : closed ? "Closed" : "In progress"}</StatusPill></div>
      <div className="support-channel"><MessageSquareText size={16} /><span>{supportCase.channel} <span>·</span> {supportCase.opened}</span></div>
      <div className="support-message"><div><span className="support-avatar">MK</span><strong>{supportCase.requester}</strong></div><p>{supportCase.firstMessage}</p></div>
      {supportCase.notes.map((item) => <div className="support-note" key={item.id}><div><span className="note-avatar">SP</span><strong>{item.author}</strong><time>{item.time}</time></div><p>{item.text}</p></div>)}
      {!closed && <div className="support-actions"><label htmlFor={`note-${incident.id}`}>Internal agent note</label><textarea id={`note-${incident.id}`} value={note} onChange={(event) => setNote(event.target.value)} maxLength={280} placeholder={isOwner ? "What did you investigate or communicate?" : "Take ownership to add an internal note"} disabled={!isOwner || pending} rows={2} /><div className="support-actions-bottom"><span>{note.length}/280 · visible only in this demo session</span><button type="button" className="support-send" onClick={() => void submitNote()} disabled={!isOwner || pending || note.trim().length < 4}><Send size={15} /> Save note</button></div>
        {!supportCase.escalated && <button type="button" className="support-escalate" disabled={!isOwner || pending} onClick={() => void onAction("ESCALATE", incident.id)}><Waypoints size={17} /> Escalate to integrations team <ArrowUpRight size={16} /></button>}
      </div>}
      {incident.kind === "pos" || incident.kind === "webhook" ? <button type="button" className="support-order-link" onClick={() => onOpenOrders(incident.reference)}>Explore linked order journey <strong>{incident.reference}</strong><ArrowUpRight size={16} /></button> : null}
    </div>}

    <div className="detail-timeline-heading"><div><strong>Activity & audit trail</strong><span>Newest first</span></div><StatusPill tone="info" dot={false}>{events.length} events</StatusPill></div>
    <Timeline events={events} />
  </section>;
}
