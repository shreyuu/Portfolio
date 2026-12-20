// POLISH-01..05: behaviour added in the design-polish pass (see DESIGN_SYSTEM.md).

import React from "react";
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { render, fireEvent, cleanup, screen, within, waitFor, act } from "@testing-library/react";
import { copyText } from "../src/lib/clipboard.js";
import { hasTraceSettled } from "../src/components/nav.jsx";

vi.mock("@vercel/analytics", () => ({ inject: vi.fn() }));

const EMAIL = "shreyashmeshram0031@gmail.com";

beforeEach(() => {
  window.matchMedia = (q) => ({
    matches: false, media: q, addEventListener() {}, removeEventListener() {},
    addListener() {}, removeListener() {},
  });
  window.IntersectionObserver = class {
    observe() {} unobserve() {} disconnect() {}
  };
  window.scrollTo = () => {};
  Element.prototype.scrollIntoView = () => {};
  const ctx = new Proxy({}, { get: (t, k) => (k in t ? t[k] : () => ({ addColorStop() {} })), set: (t, k, v) => ((t[k] = v), true) });
  HTMLCanvasElement.prototype.getContext = () => ctx;
});

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  delete document.execCommand;
  document.getElementById("main")?.removeAttribute("inert");
});

async function renderApp() {
  const { App } = await import("../src/app.jsx");
  return render(<App />);
}

const srStatus = () => document.getElementById("sr-status");

describe("POLISH-01 — palette search", () => {
  it("marks the part of each label that matched", async () => {
    await renderApp();
    fireEvent.keyDown(window, { key: "k", ctrlKey: true });
    fireEvent.change(await screen.findByRole("combobox"), { target: { value: "lINked" } });
    const marks = within(screen.getByRole("listbox")).getAllByText("Linked", { selector: "mark" });
    expect(marks.length).toBe(1);
  });

  it("explains an empty search and keeps the listbox it controls", async () => {
    await renderApp();
    fireEvent.keyDown(window, { key: "k", ctrlKey: true });
    const input = await screen.findByRole("combobox");
    fireEvent.change(input, { target: { value: "zzzz" } });
    expect(screen.getByText(/nothing matches/i)).toBeTruthy();
    const list = document.getElementById(input.getAttribute("aria-controls"));
    expect(list).toBeTruthy();
    expect(list.children.length).toBe(0);
  });
});

describe("POLISH-02 — clipboard fallback", () => {
  it("falls back to the legacy copy when the Clipboard API refuses", async () => {
    Object.defineProperty(navigator, "clipboard", {
      value: { writeText: vi.fn().mockRejectedValue(new Error("denied")) }, configurable: true,
    });
    document.execCommand = vi.fn().mockReturnValue(true);
    await expect(copyText("x")).resolves.toBe(true);
    expect(document.execCommand).toHaveBeenCalledWith("copy");
    expect(document.querySelector("textarea")).toBe(null); // cleaned up
  });

  it("reports failure when both routes refuse", async () => {
    Object.defineProperty(navigator, "clipboard", { value: undefined, configurable: true });
    document.execCommand = vi.fn().mockReturnValue(false);
    await expect(copyText("x")).resolves.toBe(false);
  });
});

describe("POLISH-03 — a failed copy leaves the address on screen", () => {
  it("shows the address as text, in words, without relying on the hint", async () => {
    Object.defineProperty(navigator, "clipboard", {
      value: { writeText: vi.fn().mockRejectedValue(new Error("denied")) }, configurable: true,
    });
    const { container } = await renderApp();
    const button = screen.getByRole("button", { name: new RegExp(EMAIL) });
    await act(async () => { fireEvent.click(button); });
    expect(container.querySelector(".out__fallback").textContent).toContain(EMAIL);
    expect(button.textContent).toMatch(/failed/i);
  });
});

describe("POLISH-04 — filtering the work is announced", () => {
  it("speaks the number of projects a channel holds", async () => {
    const { container } = await renderApp();
    const chan = container.querySelectorAll(".work__filters .chan-btn")[1];
    const n = chan.querySelector(".chan-btn__n").textContent;
    fireEvent.click(chan);
    expect(chan.getAttribute("aria-pressed")).toBe("true");
    await waitFor(() => expect(srStatus().textContent).toMatch(new RegExp(`Showing ${n} `)));
  });
});

describe("POLISH-05 — the spine trace settles", () => {
  it("is settled only when the pen and every sample are at rest", () => {
    expect(hasTraceSettled([0, 0.01, -0.02], 0)).toBe(true);
    expect(hasTraceSettled([0, 0.2, 0], 0)).toBe(false);
    expect(hasTraceSettled([0, 0, 0], 0.1)).toBe(false);
  });
});
