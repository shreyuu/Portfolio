// MOTION-03: micro-interactions — palette feedback, selection toolbar maths,
// the swipe tracker and particle cleanup.

import React from "react";
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { render, fireEvent, cleanup, screen, act } from "@testing-library/react";
import { placeToolbar, textFragmentUrl } from "../src/components/selection-toolbar.jsx";
import { trackSwipe } from "../src/lib/swipe.js";
import { burst, PARTICLES } from "../src/lib/particles.js";

vi.mock("@vercel/analytics", () => ({ inject: vi.fn() }));

let reduced = false;

beforeEach(() => {
  reduced = false;
  window.matchMedia = (q) => ({
    matches: q.includes("reduce") ? reduced : false, media: q,
    addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {},
  });
  window.IntersectionObserver = class { observe() {} unobserve() {} disconnect() {} };
  window.scrollTo = () => {};
  Element.prototype.scrollIntoView = () => {};
  const ctx = new Proxy({}, { get: (t, k) => (k in t ? t[k] : () => ({ addColorStop() {} })), set: (t, k, v) => ((t[k] = v), true) });
  HTMLCanvasElement.prototype.getContext = () => ctx;
});

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  vi.useRealTimers();
  delete Element.prototype.animate;
});

async function openPalette() {
  const { App } = await import("../src/app.jsx");
  render(<App />);
  fireEvent.keyDown(window, { key: "k", ctrlKey: true });
  return screen.findByRole("combobox");
}

describe("palette input feedback", () => {
  it("clears the search on the first Escape and closes on the second", async () => {
    const input = await openPalette();
    fireEvent.change(input, { target: { value: "drift" } });
    fireEvent.keyDown(input, { key: "Escape" });
    expect(input.value).toBe("");
    expect(screen.getByRole("dialog", { name: "Command palette" }).getAttribute("aria-hidden")).toBe("false");
    fireEvent.keyDown(input, { key: "Escape" });
    expect(document.querySelector(".cmdk-shell").classList.contains("open")).toBe(false);
  });

  it("says so when Enter finds nothing to open", async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    const input = await openPalette();
    fireEvent.change(input, { target: { value: "zzzz" } });
    fireEvent.keyDown(input, { key: "Enter" });
    act(() => vi.advanceTimersByTime(100));
    expect(document.getElementById("sr-status").textContent).toBe("Nothing to open for zzzz");
  });

  it("offers a way back from an empty search that restores every result", async () => {
    const input = await openPalette();
    const all = document.getElementById("cmdk-list").children.length;
    fireEvent.change(input, { target: { value: "zzzz" } });
    fireEvent.click(screen.getByText("Clear search"));
    expect(input.value).toBe("");
    expect(document.getElementById("cmdk-list").children.length).toBe(all);
    expect(document.getElementById("cmdk-list").hasAttribute("data-restoring")).toBe(true);
  });
});

describe("placeToolbar", () => {
  const size = { w: 200, h: 34 };
  const vp = { w: 1000, h: 800 };

  it("centres above the selection", () => {
    const p = placeToolbar({ left: 400, width: 100, top: 300, bottom: 320 }, size, vp, 62);
    expect(p).toEqual({ x: 350, y: 300 - 10 - 34, below: false });
  });

  it("flips below when the nav leaves no room above", () => {
    const p = placeToolbar({ left: 400, width: 100, top: 80, bottom: 100 }, size, vp, 62);
    expect(p.below).toBe(true);
    expect(p.y).toBe(110);
  });

  it("stays inside the viewport at either edge", () => {
    expect(placeToolbar({ left: 0, width: 20, top: 300, bottom: 320 }, size, vp, 62).x).toBe(8);
    expect(placeToolbar({ left: 990, width: 10, top: 300, bottom: 320 }, size, vp, 62).x).toBe(1000 - 200 - 8);
  });
});

describe("textFragmentUrl", () => {
  it("links a short phrase whole, escaping the dash text fragments reserve", () => {
    expect(textFragmentUrl("https://x.test/#about", "drift-detection research"))
      .toBe("https://x.test/#about:~:text=drift%2Ddetection%20research");
  });

  it("links a long passage by its first and last four words", () => {
    const text = "one two three four five six seven eight nine ten";
    expect(textFragmentUrl("https://x.test/", text))
      .toBe("https://x.test/#:~:text=one%20two%20three%20four,seven%20eight%20nine%20ten");
  });
});

function pointer(el, type, x, y, extra = {}) {
  const e = new MouseEvent(type, { bubbles: true, cancelable: true, clientX: x, clientY: y });
  Object.defineProperties(e, {
    pointerId: { value: extra.pointerId ?? 1 },
    pointerType: { value: extra.pointerType ?? "touch" },
  });
  el.dispatchEvent(e);
}

describe("trackSwipe", () => {
  it("follows a horizontal touch drag and swallows the click it would cause", () => {
    const el = document.createElement("div");
    document.body.appendChild(el);
    const onMove = vi.fn();
    const onEnd = vi.fn();
    const onClick = vi.fn();
    el.addEventListener("click", onClick);
    const stop = trackSwipe(el, { onMove, onEnd });

    pointer(el, "pointerdown", 100, 100);
    pointer(el, "pointermove", 70, 102);
    pointer(el, "pointerup", 40, 103);
    el.click();

    expect(onMove).toHaveBeenCalledWith(-30);
    expect(onEnd).toHaveBeenCalledWith(expect.objectContaining({ dx: -60, cancelled: false }));
    expect(onClick).not.toHaveBeenCalled();
    stop();
    el.remove();
  });

  it("lets a vertical gesture go to the page, and ignores the mouse", () => {
    const el = document.createElement("div");
    const onMove = vi.fn();
    trackSwipe(el, { onMove, onEnd() {} });

    pointer(el, "pointerdown", 100, 100);
    pointer(el, "pointermove", 104, 140);
    pointer(el, "pointermove", 60, 140);
    pointer(el, "pointerup", 60, 140);

    pointer(el, "pointerdown", 100, 100, { pointerType: "mouse", pointerId: 2 });
    pointer(el, "pointermove", 40, 100, { pointerId: 2 });
    expect(onMove).not.toHaveBeenCalled();
  });
});

describe("particle burst", () => {
  it("does nothing under reduced motion", () => {
    Element.prototype.animate = vi.fn();
    reduced = true;
    expect(burst(10, 10)).toBe(false);
    expect(Element.prototype.animate).not.toHaveBeenCalled();
  });

  it("removes every particle once its animation finishes", async () => {
    let finish;
    const done = new Promise((r) => { finish = r; });
    Element.prototype.animate = function animate() {
      return { finished: done, effect: { target: this } };
    };
    expect(burst(10, 10)).toBe(true);
    const layer = document.querySelector(".fx-layer");
    expect(layer.children.length).toBe(PARTICLES.count);
    expect(layer.getAttribute("aria-hidden")).toBe("true");
    finish();
    await done;
    await new Promise((r) => setTimeout(r, 0));
    expect(layer.children.length).toBe(0);
  });
});
