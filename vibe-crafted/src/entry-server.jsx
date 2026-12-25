// Build-time entry: scripts/prerender.mjs renders the page to HTML with this.
import React from "react";
import { renderToString } from "react-dom/server";
import { App } from "./app.jsx";

export const render = () => renderToString(<App />);
