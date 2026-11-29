import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
// Import the design tokens CSS so [data-breeze-theme] variables resolve.
// Vite handles plain CSS imports out of the box.
import "../../src/tokens.css";
import App from "./App";

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
