import { createRoot } from "react-dom/client";
import Home from "../app/page";
import DesignSystemPage from "../app/design-system/page";
import { installBrowserDemoApi } from "./browser-api";
import "../app/globals.css";
import "./demo.css";

installBrowserDemoApi();

const designSystem = window.location.pathname.replace(/\/+$/, "") === "/design-system";
const root = document.getElementById("root");
if (!root) throw new Error("Missing application mount element.");

createRoot(root).render(
  <>
    <div className="public-demo-banner" role="note">
      <div><strong>PUBLIC INTERACTIVE DEMO</strong><span>Full React workspace · synthetic data · changes saved only in your browser</span></div>
      <nav className="public-demo-links" aria-label="Project navigation">
        <a href={designSystem ? "/" : "/design-system"}>{designSystem ? "Back to studio" : "Design system"}</a>
        <a href="https://sandeepariyar.github.io/MERCHANT-SIGNAL-Merchant-Operations-Platform/">Back to case study</a>
        <a href="https://github.com/sandeepariyar/MERCHANT-SIGNAL-Merchant-Operations-Platform" target="_blank" rel="noopener noreferrer">Source</a>
      </nav>
    </div>
    {designSystem ? <DesignSystemPage /> : <Home />}
  </>,
);
