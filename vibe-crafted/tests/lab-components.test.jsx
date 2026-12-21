// The lab's reusable components: skeleton timing, field feedback rules,
// hold-to-confirm and keyboard multi-select.

import React, { useState } from "react";
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { render, fireEvent, cleanup, screen, act, renderHook } from "@testing-library/react";
import { useDelayedFlag, Loadable, SHOW_DELAY, MIN_SHOW } from "../src/components/skeleton.jsx";
import { Field, useFieldState } from "../src/components/field.jsx";
import { HoldToConfirm, HOLD_MS, ARM_MS } from "../src/components/hold-to-confirm.jsx";
import { StackSelect } from "../src/components/stack-select.jsx";

beforeEach(() => {
  vi.useFakeTimers();
  window.matchMedia = (q) => ({
    matches: false, media: q,
    addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {},
  });
});

afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

const advance = (ms) => act(() => { vi.advanceTimersByTime(ms); });

function pointer(el, type, extra = {}) {
  const e = new MouseEvent(type, { bubbles: true, cancelable: true, button: 0, detail: extra.detail ?? 1 });
  Object.defineProperties(e, {
    pointerId: { value: 1 },
    pointerType: { value: extra.pointerType ?? "mouse" },
  });
  act(() => { el.dispatchEvent(e); });
}

describe("useDelayedFlag", () => {
  it("waits before showing, then holds for the minimum time", () => {
    const { result, rerender } = renderHook(({ on }) => useDelayedFlag(on), { initialProps: { on: true } });
    advance(SHOW_DELAY - 1);
    expect(result.current).toBe(false);
    advance(1);
    expect(result.current).toBe(true);

    rerender({ on: false });
    advance(MIN_SHOW - 2);
    expect(result.current).toBe(true);
    advance(2);
    expect(result.current).toBe(false);
  });

  it("never shows for a load faster than the delay", () => {
    const { result, rerender } = renderHook(({ on }) => useDelayedFlag(on), { initialProps: { on: true } });
    advance(SHOW_DELAY - 50);
    rerender({ on: false });
    advance(1000);
    expect(result.current).toBe(false);
  });
});

describe("Loadable", () => {
  it("shows an error in words with a retry", () => {
    const onRetry = vi.fn();
    render(<Loadable status="error" label="Projects" skeleton={<span />} onRetry={onRetry}>ok</Loadable>);
    expect(screen.getByText(/Couldn.t load projects/)).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Try again" }));
    expect(onRetry).toHaveBeenCalledTimes(1);
  });

  it("keeps the skeleton invisible during the delay, and busy for assistive tech", () => {
    const { container } = render(<Loadable status="loading" skeleton={<span />}>ok</Loadable>);
    const box = container.querySelector(".loadable");
    expect(box.getAttribute("aria-busy")).toBe("true");
    expect(box.dataset.skeleton).toBe("pending");
    advance(SHOW_DELAY);
    expect(box.dataset.skeleton).toBe("shown");
  });
});

describe("Field", () => {
  const required = (v) => (v.length < 2 ? "Too short." : null);
  function Harness() {
    const field = useFieldState(required);
    return <Field id="f" label="Name" field={field} />;
  }

  it("holds the error until the field is left, then updates live", () => {
    render(<Harness />);
    const input = screen.getByLabelText("Name");
    fireEvent.change(input, { target: { value: "a" } });
    expect(input.getAttribute("aria-invalid")).toBe("false");
    expect(screen.queryByText("Too short.")).toBeNull();

    fireEvent.blur(input);
    expect(input.getAttribute("aria-invalid")).toBe("true");
    expect(screen.getByText("Too short.").id).toBe(input.getAttribute("aria-describedby"));

    fireEvent.change(input, { target: { value: "ab" } });
    expect(input.getAttribute("aria-invalid")).toBe("false");
    expect(input.closest(".field").dataset.status).toBe("valid");
  });
});

describe("HoldToConfirm", () => {
  const setup = () => {
    const onConfirm = vi.fn();
    render(<HoldToConfirm label="Hold to delete" doneLabel="Deleted" onConfirm={onConfirm} />);
    return { onConfirm, button: screen.getByRole("button") };
  };

  it("confirms once after a full hold and then ignores presses", () => {
    const { onConfirm, button } = setup();
    pointer(button, "pointerdown");
    advance(HOLD_MS);
    expect(onConfirm).toHaveBeenCalledTimes(1);
    expect(button.getAttribute("aria-disabled")).toBe("true");
    pointer(button, "pointerup");
    pointer(button, "pointerdown");
    advance(HOLD_MS);
    expect(onConfirm).toHaveBeenCalledTimes(1);
  });

  it("does nothing when released mid-hold", () => {
    const { onConfirm, button } = setup();
    pointer(button, "pointerdown");
    advance(HOLD_MS / 2);
    pointer(button, "pointerup");
    advance(HOLD_MS);
    expect(onConfirm).not.toHaveBeenCalled();
    expect(button.dataset.phase).toBe("idle");
  });

  it("arms on a tap and confirms on a second press, but only within the window", () => {
    const { onConfirm, button } = setup();
    pointer(button, "pointerdown");
    pointer(button, "pointerup");
    expect(button.textContent).toContain("Press again to confirm");
    advance(ARM_MS);
    expect(button.dataset.phase).toBe("idle");

    pointer(button, "pointerdown");
    pointer(button, "pointerup");
    pointer(button, "pointerdown");
    pointer(button, "pointerup");
    expect(onConfirm).toHaveBeenCalledTimes(1);
  });

  it("accepts two clicks with no press behind them (assistive tech)", () => {
    const { onConfirm, button } = setup();
    fireEvent.click(button, { detail: 0 });
    expect(onConfirm).not.toHaveBeenCalled();
    fireEvent.click(button, { detail: 0 });
    expect(onConfirm).toHaveBeenCalledTimes(1);
  });

  it("holds with the keyboard and ignores key repeat", () => {
    const { onConfirm, button } = setup();
    fireEvent.keyDown(button, { key: " " });
    advance(HOLD_MS / 2);
    fireEvent.keyDown(button, { key: " ", repeat: true });
    advance(HOLD_MS / 2);
    expect(onConfirm).toHaveBeenCalledTimes(1);
  });
});

describe("StackSelect", () => {
  const items = [
    { id: "a", title: "Alpha", meta: "ML" },
    { id: "b", title: "Beta", meta: "Data" },
    { id: "c", title: "Gamma", meta: "App" },
  ];

  function Harness({ onMove }) {
    const [list, setList] = useState(items);
    return (
      <StackSelect
        items={list}
        label="Cards"
        targetCount={items.length - list.length}
        onMove={(ids) => { onMove(ids); setList((l) => l.filter((i) => !ids.includes(i.id))); }}
      />
    );
  }

  it("selects with the keyboard and moves the selection with the button", () => {
    const onMove = vi.fn();
    render(<Harness onMove={onMove} />);
    const options = screen.getAllByRole("option");
    expect(options.map((o) => o.tabIndex)).toEqual([0, -1, -1]);

    fireEvent.keyDown(options[0], { key: " " });
    fireEvent.keyDown(options[0], { key: "ArrowRight" });
    expect(document.activeElement).toBe(options[1]);
    fireEvent.keyDown(options[1], { key: "ArrowRight" });
    fireEvent.keyDown(options[2], { key: "Enter" });
    expect(options.map((o) => o.getAttribute("aria-selected"))).toEqual(["true", "false", "true"]);

    fireEvent.click(screen.getByRole("button", { name: "Move 2 to Archive" }));
    expect(onMove).toHaveBeenCalledWith(["a", "c"]);
    expect(screen.getAllByRole("option").map((o) => o.textContent)).toEqual([expect.stringContaining("Beta")]);
    expect(screen.getByText("Nothing selected")).toBeTruthy();
  });

  it("clears the selection on Escape", () => {
    render(<Harness onMove={vi.fn()} />);
    const options = screen.getAllByRole("option");
    fireEvent.keyDown(options[0], { key: "a", metaKey: true });
    expect(screen.getByText("3 selected")).toBeTruthy();
    fireEvent.keyDown(options[0], { key: "Escape" });
    expect(screen.getByText("Nothing selected")).toBeTruthy();
  });
});
