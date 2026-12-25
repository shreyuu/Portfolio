// The build ships the page prerendered and hydrates it. If the first client
// render differs from that HTML, React throws the page away and starts again,
// which costs more than prerendering saves; these visits must all match.

import React, { act } from "react";
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { hydrateRoot } from "react-dom/client";
import { renderToString } from "react-dom/server";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { App } from "../src/app.jsx";
import { samplesDue } from "../src/components/nav.jsx";

vi.mock("@vercel/analytics", () => ({ inject: vi.fn() }));

globalThis.IS_REACT_ACT_ENVIRONMENT = true;
const root = document.documentElement;
let mounted;

beforeEach(() => {
  // Every media query matches: a dark theme, a touch screen and a mouse at once
  window.matchMedia = (q) => ({ matches: !q.includes("reduce"), media: q, addEventListener() {}, removeEventListener() {} });
  window.IntersectionObserver = class { observe() {} disconnect() {} };
  window.scrollTo = () => {};
  Element.prototype.scrollIntoView = () => {};
  HTMLCanvasElement.prototype.getContext = () => new Proxy({}, { get: () => () => {}, set: () => true });
});

afterEach(() => {
  act(() => mounted.unmount());
  mounted = undefined;
  document.body.innerHTML = "";
  root.removeAttribute("class");
  root.removeAttribute("data-theme");
  window.history.replaceState(null, "", "/");
  vi.useRealTimers();
  vi.restoreAllMocks();
});

function hydrateAt(html) {
  const errors = [];
  vi.spyOn(console, "error").mockImplementation((...args) => errors.push(String(args[0])));
  document.body.innerHTML = `<div id="app">${html}</div>`;
  act(() => {
    mounted = hydrateRoot(document.getElementById("app"), <App />, { onRecoverableError: (e) => errors.push(e.message) });
  });
  return errors;
}

describe("prerendered page", () => {
  it("hydrates cleanly for a dark theme, a deep link and a later year", () => {
    vi.useFakeTimers({ now: new Date("2026-06-01T12:00:00Z"), toFake: ["Date"] });
    const html = renderToString(<App />);
    expect(html).toContain("Meshra");

    vi.setSystemTime(new Date("2027-01-02T09:30:00Z"));
    root.setAttribute("data-theme", "dark");
    window.history.replaceState(null, "", "/#work/fengine");

    expect(hydrateAt(html)).toEqual([]);
    expect(document.querySelector(".pdx").getAttribute("aria-hidden")).toBe("false");
    expect(document.querySelector(".nav-toggle__txt").textContent).toBe("Dark");
    expect(document.querySelector(".hero__strip-t").textContent).toBe("09:30 GMT");
    expect(document.querySelector(".out__foot").textContent).toContain("© 2027 Shreyash");
  });

  it("never hides content that has already painted", () => {
    // jsdom has no layout: the first two reveals are on screen, the rest below
    const html = renderToString(<App />);
    let seen = 0;
    vi.spyOn(Element.prototype, "getBoundingClientRect").mockImplementation(function () {
      const top = this.matches?.(".reveal, .mask-text") && seen++ < 2 ? 100 : 5000;
      return { top, bottom: top + 50, left: 0, right: 0, width: 0, height: 50 };
    });
    hydrateAt(html);
    expect(root.classList.contains("js")).toBe(true);
    expect(document.querySelectorAll(".reveal.in, .mask.in").length).toBeGreaterThan(0);
    expect(document.querySelectorAll(".reveal:not(.in)").length).toBeGreaterThan(5);
  });
});

describe("scroll recorder timing", () => {
  it.each([60, 90, 120, 144, 180])("takes about 60 samples a second at %iHz", (hz) => {
    let at = 0;
    let total = 0;
    for (let f = 1; f <= hz; f++) {
      const due = samplesDue((f * 1000) / hz - at);
      at += due * (1000 / 60);
      total += due;
    }
    mounted = { unmount() {} };
    expect(Math.abs(total - 60)).toBeLessThanOrEqual(1);
  });
});

describe("cache headers", () => {
  const { headers } = JSON.parse(readFileSync(join(__dirname, "..", "vercel.json"), "utf8"));
  const cacheFor = (path) => headers
    .filter((r) => new RegExp(`^${r.source}$`).test(path))
    .flatMap((r) => r.headers)
    .find((h) => h.key === "Cache-Control")?.value;

  it("caches versioned files for good and leaves pages and the CV to revalidate", () => {
    mounted = { unmount() {} };
    expect(cacheFor("/assets/index-abc.js")).toContain("immutable");
    expect(cacheFor("/fonts/martian-mono-latin.woff2")).toContain("immutable");
    for (const path of ["/", "/case-studies/fengine.html", "/case-studies/case-study.css", "/resources/Shreyash-Meshram-CV.pdf"]) {
      expect(cacheFor(path)).toBeUndefined();
    }
  });
});
