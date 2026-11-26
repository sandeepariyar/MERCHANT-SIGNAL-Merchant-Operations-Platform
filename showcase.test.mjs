import { readFileSync } from "node:fs";
import { test } from "node:test";
import assert from "node:assert/strict";
import { JSDOM } from "jsdom";

const html = readFileSync(new URL("./index.html", import.meta.url), "utf8");
const script = readFileSync(new URL("./showcase.js", import.meta.url), "utf8");

function createShowcase() {
  const dom = new JSDOM(html, { url: "https://example.test/", runScripts: "outside-only" });
  dom.window.fetch = () => {
    throw new Error("The static web view must not call a backend");
  };
  const dialog = dom.window.document.querySelector("#screenshot-dialog");
  dialog.showModal = () => dialog.setAttribute("open", "");
  dialog.close = () => dialog.removeAttribute("open");
  dom.window.eval(script);
  return dom;
}

test("incident walkthrough enforces the visible recovery order", () => {
  const dom = createShowcase();
  const document = dom.window.document;
  const button = document.querySelector("#next-action");
  assert.match(document.querySelector("#decision-title").textContent, /handoff has failed/);
  assert.equal(button.textContent, "Take ownership ›");

  const expectedActions = [
    ["Ownership is established", "Restore POS connection"],
    ["POS connection restored", "Replay queued order"],
    ["Queued order acknowledged", "Verify and resolve"],
    ["Resolution verified", "Scenario complete"],
  ];
  for (const [title, action] of expectedActions) {
    button.click();
    assert.equal(document.querySelector("#decision-title").textContent, title);
    assert.match(button.textContent, new RegExp(action));
  }
  assert.equal(button.disabled, true);
  assert.equal(document.querySelector("#incident-badge").textContent, "RESOLVED");
  assert.equal(document.querySelectorAll("#audit-list li").length, 5);
  assert.equal(document.querySelectorAll("#stage-list li.done").length, 4);

  document.querySelector("#reset-workflow").click();
  assert.equal(button.disabled, false);
  assert.equal(document.querySelectorAll("#audit-list li").length, 1);
  assert.equal(document.querySelector("#incident-badge").textContent, "DEGRADED");
  dom.window.close();
});

test("design-system controls expose the selected semantic status", () => {
  const dom = createShowcase();
  const document = dom.window.document;
  document.querySelector('[data-status="critical"]').click();
  assert.equal(document.querySelector("#status-label").textContent, "CRITICAL");
  assert.equal(document.querySelector('[data-status="critical"]').getAttribute("aria-pressed"), "true");
  assert.equal(document.querySelector('[data-status="healthy"]').getAttribute("aria-pressed"), "false");
  assert.match(document.querySelector("#status-description").textContent, /blocking failure/);
  dom.window.close();
});

test("hero links lead to the interactive app and the case-study walkthrough", () => {
  const dom = createShowcase();
  const document = dom.window.document;
  assert.equal(document.querySelector(".hero-actions .primary").getAttribute("href"), "#workflow");
  const liveApp = document.querySelector("#open-preview");
  assert.equal(liveApp.getAttribute("href"), "https://sandeep-merchant-signal.pages.dev/");
  assert.equal(liveApp.getAttribute("target"), "_blank");
  dom.window.close();
});

test("screenshot expansion opens and closes its separate image dialog", () => {
  const dom = createShowcase();
  const document = dom.window.document;
  const dialog = document.querySelector("#screenshot-dialog");
  document.querySelector("#open-preview-secondary").click();
  assert.equal(dialog.hasAttribute("open"), true);
  document.querySelector("#close-preview").click();
  assert.equal(dialog.hasAttribute("open"), false);
  dom.window.close();
});
