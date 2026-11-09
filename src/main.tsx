import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "./styles/index.css";
import App from "./App";
import { migrateFromLocalStorage } from "./lib/migrate";

async function init() {
  if (new URLSearchParams(window.location.search).get("desktop-widget") === "true") {
    const { default: DesktopWidget } = await import("./components/timer/DesktopWidget");
    createRoot(document.getElementById("root")!).render(<StrictMode><DesktopWidget /></StrictMode>);
    return;
  }
  await migrateFromLocalStorage();
  createRoot(document.getElementById("root")!).render(
    <StrictMode>
      <App />
    </StrictMode>
  );
}

init();
