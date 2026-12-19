// WORK-01..04: the interactions that tie the evidence together — a linkable
// project drawer, rack readouts that open their source, filtering the work by
// stack, and a palette that finds projects by the tools they use.

import React from "react";
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { render, fireEvent, cleanup, screen, within, waitFor, act } from "@testing-library/react";
import { PORTFOLIO } from "../src/data/portfolio.jsx";
import { projectSlug, projectFromHash, projectsUsing } from "../src/lib/work.js";

vi.mock("@vercel/analytics", () => ({ inject: vi.fn() }));

const byTitle = (t) => PORTFOLIO.projects.find((p) => p.title === t);
const fengine = byTitle("FENgine");
const dissertation = byTitle("Identifying feature drift using variable importance and MCR");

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
  window.history.replaceState(null, "", "/");
});

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

async function renderApp() {
  const { App } = await import("../src/app.jsx");
  return render(<App />);
}

const openDialog = () => screen.queryByRole("dialog", { name: /details$/i });
const rowTitles = (container) =>
  [...container.querySelectorAll(".row--item .row__title")].map((el) => el.firstChild.textContent);

describe("WORK-01 — the project drawer has its own URL", () => {
  it("slugs every project uniquely and reads the slug back", () => {
    const slugs = PORTFOLIO.projects.map(projectSlug);
    expect(new Set(slugs).size).toBe(PORTFOLIO.projects.length);
    expect(projectSlug(fengine)).toBe("fengine");
    expect(projectFromHash("#work/fengine")).toBe(fengine);
    expect(projectFromHash("#projects")).toBe(null);
    expect(projectFromHash("#work/nope")).toBe(null);
  });

  it("renders the page, with no drawer, from a mangled link", async () => {
    expect(projectFromHash("#work/%E0%A4")).toBe(null);
    window.history.replaceState(null, "", "/#work/%E0%A4");
    const { container } = await renderApp();
    expect(container.querySelector(".pdx").getAttribute("aria-hidden")).toBe("true");
    expect(container.querySelectorAll(".row--item").length).toBe(PORTFOLIO.projects.length);
  });

  it("opens from a deep link on load", async () => {
    window.history.replaceState(null, "", "/#work/fengine");
    await renderApp();
    expect(screen.getByRole("dialog", { name: /FENgine details/i })).toBeTruthy();
  });

  it("puts the project in the URL, and Back closes it", async () => {
    const { container } = await renderApp();
    fireEvent.click(container.querySelector('[data-project="02"]'));
    expect(window.location.hash).toBe("#work/fengine");
    expect(openDialog().getAttribute("aria-hidden")).toBe("false");

    await act(async () => {
      window.history.back();
      await new Promise((r) => window.addEventListener("popstate", r, { once: true }));
    });
    expect(window.location.hash).toBe("");
    expect(container.querySelector(".pdx").getAttribute("aria-hidden")).toBe("true");
  });

  it("closing a drawer it opened steps back off its history entry", async () => {
    const { container } = await renderApp();
    fireEvent.click(container.querySelector('[data-project="02"]'));
    fireEvent.click(within(openDialog()).getByRole("button", { name: /close/i }));
    await waitFor(() => expect(window.location.hash).toBe(""));

    // Stepped back, not overwritten: Forward reopens it
    await act(async () => {
      window.history.forward();
      await new Promise((r) => window.addEventListener("popstate", r, { once: true }));
    });
    expect(window.location.hash).toBe("#work/fengine");
    expect(container.querySelector(".pdx").getAttribute("aria-hidden")).toBe("false");
  });

  it("steps to the next and previous project, wrapping, without new history", async () => {
    const { container } = await renderApp();
    fireEvent.click(container.querySelector('[data-project="02"]'));
    const len = window.history.length;
    const dialog = container.querySelector(".pdx");

    fireEvent.click(within(dialog).getByRole("button", { name: /next project/i }));
    expect(within(dialog).getByRole("heading", { level: 2 }).textContent).toBe("FinCast AI");
    expect(window.location.hash).toBe(`#work/${projectSlug(byTitle("FinCast AI"))}`);

    fireEvent.keyDown(within(dialog).getByRole("button", { name: /next project/i }), { key: "ArrowLeft" });
    expect(within(dialog).getByRole("heading", { level: 2 }).textContent).toBe("FENgine");
    expect(window.history.length).toBe(len);

    // ⌘← / Alt+← are the browser's Back: they must not step the drawer
    const nextBtn = within(dialog).getByRole("button", { name: /next project/i });
    fireEvent.keyDown(nextBtn, { key: "ArrowLeft", metaKey: true });
    fireEvent.keyDown(nextBtn, { key: "ArrowLeft", altKey: true });
    expect(within(dialog).getByRole("heading", { level: 2 }).textContent).toBe("FENgine");

    // Wraps from the first row to the last
    fireEvent.click(within(dialog).getByRole("button", { name: /previous project/i }));
    fireEvent.click(within(dialog).getByRole("button", { name: /previous project/i }));
    fireEvent.click(within(dialog).getByRole("button", { name: /previous project/i }));
    const last = PORTFOLIO.projects[PORTFOLIO.projects.length - 1];
    expect(within(dialog).getByRole("heading", { level: 2 }).textContent).toBe(last.title);
  });

  it("copies the project's link", async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, "clipboard", { value: { writeText }, configurable: true });
    const { container } = await renderApp();
    fireEvent.click(container.querySelector('[data-project="02"]'));
    await act(async () => {
      fireEvent.click(within(openDialog()).getByRole("button", { name: /copy link/i }));
    });
    expect(writeText).toHaveBeenCalledWith(expect.stringMatching(/#work\/fengine$/));
    expect(within(openDialog()).getByRole("button", { name: /link copied/i })).toBeTruthy();
  });
});

describe("WORK-02 — each rack readout opens its source", () => {
  it("links every readout to a project or a role that exists", async () => {
    const { container } = await renderApp();
    const links = container.querySelectorAll(".rack a.readout");
    expect(links.length).toBe(4);
    links.forEach((a) => {
      const hash = a.getAttribute("href");
      expect(projectFromHash(hash) || document.getElementById(hash.slice(1))).toBeTruthy();
    });
  });

  it("opens the Black Spot drawer from its readout", async () => {
    const { container } = await renderApp();
    const readout = [...container.querySelectorAll(".rack a.readout")]
      .find((a) => a.textContent.includes("Black Spot"));
    fireEvent.click(readout);
    expect(screen.getByRole("dialog", { name: /Accident Black Spot Detection details/i })).toBeTruthy();
    expect(window.location.hash).toBe("#work/accident-black-spot");
  });
});

describe("WORK-03 — filter the work by stack", () => {
  it("matches tools case-insensitively, including the toolkit's longer names", () => {
    const titles = (tag) => projectsUsing(PORTFOLIO.projects, tag).map((p) => p.title);
    expect(titles("shap")).toEqual([dissertation.title]);
    expect(titles("pytorch")).toEqual([]); // FENgine is Keras, not PyTorch
    expect(titles("Django")).toContain("DjangoChatify"); // listed as "Django Channels"
    expect(titles("TailwindCSS")).toContain("ZenSpend"); // listed as "Tailwind"
    expect(titles("Java")).toEqual([]);
  });

  it("filters the table from a toolkit tag, and only tags with work are buttons", async () => {
    const { container } = await renderApp();
    const toolkit = container.querySelector(".about__tk");
    expect(within(toolkit).queryByRole("button", { name: /^java\b/i })).toBe(null);

    fireEvent.click(within(toolkit).getByRole("button", { name: /^fastapi\b/i }));
    const expected = projectsUsing(PORTFOLIO.projects, "FastAPI").map((p) => p.title);
    expect(rowTitles(container)).toEqual(expected);

    const chip = container.querySelector("[data-stack-chip]");
    expect(chip.getAttribute("aria-pressed")).toBe("true");
    expect(chip.textContent).toMatch(/fastapi/i);

    // Pressing the chip again clears it, and focus lands on "All", not the page
    chip.focus();
    fireEvent.click(chip);
    expect(rowTitles(container).length).toBe(PORTFOLIO.projects.length);
    const all = container.querySelector(".work__filters button");
    expect(all.textContent).toMatch(/^All/);
    expect(document.activeElement).toBe(all);
  });

  it("filters from a stack tag in the drawer and closes the drawer", async () => {
    const { container } = await renderApp();
    fireEvent.click(container.querySelector('[data-project="02"]'));
    fireEvent.click(within(openDialog()).getByRole("button", { name: /^opencv\b/i }));

    expect(container.querySelector(".pdx").getAttribute("aria-hidden")).toBe("true");
    expect(window.location.hash).toBe("#projects");
    expect(rowTitles(container)).toEqual(projectsUsing(PORTFOLIO.projects, "OpenCV").map((p) => p.title));
  });
});

describe("WORK-04 — the palette finds projects by stack", () => {
  it("lists the dissertation for 'shap'", async () => {
    await renderApp();
    fireEvent.click(screen.getByRole("button", { name: /^query/i }));
    fireEvent.change(screen.getByRole("combobox"), { target: { value: "shap" } });
    const list = screen.getByRole("listbox");
    expect(within(list).getAllByRole("option").map((o) => o.textContent)).toEqual([
      expect.stringContaining("feature drift"),
    ]);
  });
});
