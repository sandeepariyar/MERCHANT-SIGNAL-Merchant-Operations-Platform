/* Public presentation only. No backend requests or user data are collected. */
(() => {
  "use strict";

  const stages = [
    {
      title: "Order handoff has failed",
      detail: "A merchant's POS endpoint is unavailable. Order ORD-2841 is queued, and an operational incident has been raised.",
      badge: "DEGRADED",
      tone: "risk",
      pos: "Unavailable",
      next: "Take ownership",
      hint: "Required before recovery actions",
      event: ["18:42", "POS handoff failed", "Order queued for recovery"],
    },
    {
      title: "Ownership is established",
      detail: "The incident now has an accountable responder. The failed POS connection can be investigated and safely restored before retrying the order.",
      badge: "INVESTIGATING",
      tone: "risk",
      pos: "Unavailable",
      next: "Restore POS connection",
      hint: "Do not replay while POS is unavailable",
      event: ["18:44", "Incident assigned", "Recovery ownership confirmed"],
    },
    {
      title: "POS connection restored",
      detail: "The upstream connection is reachable again. The queued handoff is still pending, so the next action is a controlled replay.",
      badge: "RECOVERING",
      tone: "risk",
      pos: "Connected",
      next: "Replay queued order",
      hint: "Replay is now permitted",
      event: ["18:47", "POS connection restored", "Upstream availability verified"],
    },
    {
      title: "Queued order acknowledged",
      detail: "ORD-2841 has passed the recovered handoff and received merchant acknowledgement. The incident is ready for final verification.",
      badge: "VERIFYING",
      tone: "risk",
      pos: "Connected",
      next: "Verify and resolve",
      hint: "Confirm the outcome and close the audit trail",
      event: ["18:49", "Queued order replayed", "Merchant acknowledgement received"],
    },
    {
      title: "Resolution verified",
      detail: "The merchant connection is healthy, the affected order is acknowledged and the incident has a complete, traceable recovery sequence.",
      badge: "RESOLVED",
      tone: "healthy",
      pos: "Healthy",
      next: "Scenario complete",
      hint: "Reset to walk through the recovery again",
      event: ["18:52", "Incident resolved", "Recovery and audit verified"],
    },
  ];

  const statusOptions = {
    healthy: { label: "HEALTHY", title: "Merchant operations stable", description: "All monitored handoffs are processing normally." },
    risk: { label: "AT RISK", title: "Intervention may be needed", description: "Elevated failure signals have been detected. Investigate before retrying." },
    critical: { label: "CRITICAL", title: "Merchant service interrupted", description: "A blocking failure requires ownership and an explicit recovery plan." },
  };

  const stageList = document.getElementById("stage-list");
  const actionButton = document.getElementById("next-action");
  const resetButton = document.getElementById("reset-workflow");
  const auditList = document.getElementById("audit-list");
  const badge = document.getElementById("incident-badge");
  const signal = document.querySelector(".signal-graphic");
  let currentStep = 0;

  function renderStage() {
    const stage = stages[currentStep];
    document.getElementById("decision-title").textContent = stage.title;
    document.getElementById("decision-copy").textContent = stage.detail;
    document.getElementById("decision-hint").textContent = stage.hint;
    document.getElementById("pos-state").textContent = stage.pos;
    badge.textContent = stage.badge;
    badge.className = `status-pill ${stage.tone}`;
    signal.classList.toggle("recovered", currentStep === stages.length - 1);
    const label = currentStep === stages.length - 1 ? stage.next : `${stage.next} ›`;
    actionButton.textContent = label;
    actionButton.disabled = currentStep === stages.length - 1;
    actionButton.classList.toggle("completed", actionButton.disabled);

    [...stageList.children].forEach((row, index) => {
      row.classList.toggle("current", index === currentStep);
      row.classList.toggle("done", index < currentStep);
      if (index === currentStep) row.setAttribute("aria-current", "step");
      else row.removeAttribute("aria-current");
    });

    auditList.replaceChildren();
    for (let i = 0; i <= currentStep; i += 1) {
      const [time, event, context] = stages[i].event;
      const item = document.createElement("li");
      const timestamp = document.createElement("span");
      const title = document.createElement("strong");
      const explanation = document.createElement("small");
      timestamp.textContent = time;
      title.textContent = event;
      explanation.textContent = context;
      item.append(timestamp, title, explanation);
      auditList.append(item);
    }
    auditList.scrollTop = auditList.scrollHeight;
  }

  actionButton.addEventListener("click", () => {
    if (currentStep >= stages.length - 1) return;
    currentStep += 1;
    renderStage();
  });

  resetButton.addEventListener("click", () => {
    currentStep = 0;
    renderStage();
    actionButton.focus();
  });

  const statusButtons = [...document.querySelectorAll("[data-status]")];
  const specimen = document.getElementById("status-specimen");
  statusButtons.forEach((button) => {
    button.addEventListener("click", () => {
      const selection = button.dataset.status;
      const details = statusOptions[selection];
      if (!details) return;
      statusButtons.forEach((option) => {
        const active = option === button;
        option.classList.toggle("selected", active);
        option.setAttribute("aria-pressed", String(active));
      });
      specimen.className = `status-display ${selection}`;
      const label = document.getElementById("status-label");
      label.textContent = details.label;
      label.className = `status-pill ${selection}`;
      document.getElementById("status-title").textContent = details.title;
      document.getElementById("status-description").textContent = details.description;
    });
  });

  const dialog = document.getElementById("screenshot-dialog");
  for (const id of ["open-preview", "open-preview-secondary"]) {
    document.getElementById(id).addEventListener("click", () => dialog.showModal());
  }
  document.getElementById("close-preview").addEventListener("click", () => dialog.close());
  dialog.addEventListener("click", (event) => {
    if (event.target === dialog) dialog.close();
  });

  renderStage();
})();
