import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { GlassStyles } from "@/pkg/liquid-glass";
import { App } from "./App";
import "./index.css";

const rootEl = document.getElementById("root");
if (!rootEl) {
  throw new Error("[ERROR] Missing #root mount element in index.html");
}

createRoot(rootEl).render(
  <StrictMode>
    <GlassStyles />
    <App />
  </StrictMode>,
);
