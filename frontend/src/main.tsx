/* Application entry point: loads fonts, design tokens and global styles, then mounts the app. */

import { StrictMode } from "react";
import { createRoot } from "react-dom/client";

import "@fontsource-variable/inter";
import "./styles/tokens.css";
import "./styles/global.css";

import { App } from "./App";

const container = document.getElementById("root");

if (!container) {
  throw new Error("Root container #root is missing from index.html");
}

createRoot(container).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
