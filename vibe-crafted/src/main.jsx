// Entry point — loads the design system and brings the page to life.
import React from "react";
import ReactDOM from "react-dom/client";

// Before App: component styles build on the tokens and base rules
import "./styles/globals.css";
import "./styles/print.css";
import { App } from "./app.jsx";

// A build ships the page prerendered (scripts/prerender.mjs), so it paints
// before this file loads and only needs hydrating; the dev server doesn't.
const container = document.getElementById("app");
if (container.firstElementChild) ReactDOM.hydrateRoot(container, <App />);
else ReactDOM.createRoot(container).render(<App />);
