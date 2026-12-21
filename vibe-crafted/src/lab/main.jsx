// Motion lab entry (dev only). Same tokens and theme key as the site.
import React from "react";
import ReactDOM from "react-dom/client";
import { Lab } from "./lab.jsx";
import "../styles/globals.css";

const THEME_KEY = "portfolio_theme";

let theme = null;
try {
  theme = localStorage.getItem(THEME_KEY);
} catch (e) {
  /* storage blocked: fall back to the system preference */
}
if (theme !== "light" && theme !== "dark") {
  theme = window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
}
document.documentElement.setAttribute("data-theme", theme);
document.documentElement.classList.add("js");

ReactDOM.createRoot(document.getElementById("lab")).render(<Lab themeKey={THEME_KEY} />);
