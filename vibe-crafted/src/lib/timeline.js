// Scroll-linked progress for a vertical list of milestones (the Trajectory
// logs). A reading line sits part-way down the viewport; the rail fills to
// it, and each milestone the line has crossed is passed, the last one current.

import React from "react";

// Where the reading line sits, as a fraction of the viewport height
export const READING_LINE = 0.45;

// A node sits level with its entry's date line, not its top border
// (.entry padding-top plus half the label line); matches .entry::before
const NODE_INSET = 32;

/**
 * Pure state for one list. `line` and `top` are viewport y positions,
 * `height` the list's height, `nodes` each milestone's offset from the list
 * top. Returns the fill (0–1) and a state per node: "passed", "current" or
 * "upcoming". Once the line clears the end, every node is passed.
 */
export function timelineState(line, top, height, nodes) {
  const into = line - top;
  const fill = height > 0 ? Math.min(1, Math.max(0, into / height)) : 0;
  const reached = nodes.filter((y) => y <= into).length;
  const states = nodes.map((_, i) => {
    if (i >= reached) return "upcoming";
    return i === reached - 1 && fill < 1 ? "current" : "passed";
  });
  return { fill, states };
}

/**
 * Drives the rail inside `listRef`. Writes go straight to the DOM (the fill's
 * transform, each entry's data-step), so scrolling never re-renders React.
 * Listens only while the list is near the viewport, reads at most once a
 * frame, and re-measures node offsets when the list changes size (a module
 * list opening).
 */
export function useTimeline(listRef, fillRef) {
  React.useEffect(() => {
    const list = listRef.current;
    const fill = fillRef.current;
    if (!list || !fill) return;
    const entries = Array.from(list.querySelectorAll("[data-step]"));
    let nodes = [];
    let raf = 0;
    let last = "";

    const measure = () => {
      // offsetTop is from the log (position: relative), unaffected by scroll
      nodes = entries.map((el) => el.offsetTop + NODE_INSET);
    };

    const paint = () => {
      raf = 0;
      const box = list.getBoundingClientRect();
      const { fill: p, states } = timelineState(window.innerHeight * READING_LINE, box.top, box.height, nodes);
      fill.style.transform = `scaleY(${p})`;
      const key = states.join();
      if (key === last) return;
      last = key;
      entries.forEach((el, i) => el.setAttribute("data-step", states[i]));
    };

    const schedule = () => {
      if (!raf) raf = requestAnimationFrame(paint);
    };

    measure();
    paint();

    const ro = typeof ResizeObserver !== "undefined" ? new ResizeObserver(() => { measure(); schedule(); }) : null;
    ro?.observe(list);

    // Only follow the scroll while the list is within a screen of view
    let listening = false;
    const listen = (on) => {
      if (on === listening) return;
      listening = on;
      const fn = on ? "addEventListener" : "removeEventListener";
      window[fn]("scroll", schedule, { passive: true });
      window[fn]("resize", schedule);
      if (on) schedule();
    };
    const io = typeof IntersectionObserver !== "undefined"
      ? new IntersectionObserver(([e]) => listen(e.isIntersecting), { rootMargin: "100% 0px" })
      : null;
    if (io) io.observe(list);
    else listen(true);

    return () => {
      cancelAnimationFrame(raf);
      listen(false);
      io?.disconnect();
      ro?.disconnect();
    };
  }, [listRef, fillRef]);
}
