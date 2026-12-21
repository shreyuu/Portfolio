// Horizontal touch swipes on one element, shared by the project rows (swipe
// to reveal actions) and the drawer (swipe to dismiss).
//
// The element must set `touch-action: pan-y`: the browser keeps vertical
// scrolling, and only a gesture that starts out horizontal reaches here. A
// vertical one is the page's; we let it go at once. Touch only: a mouse drag
// on these elements selects text, and a click already does the job.

import { EFFECTS } from "./motion.js";

// Movement before the gesture picks an axis; under it, a tap stays a tap
const SLOP_PX = 8;
// Window the release velocity is measured over
const VELOCITY_MS = 100;
// A touch release can deliver its click a little later than the next task
const CLICK_WINDOW_MS = 350;

/**
 * Track swipes on `el`. Calls onStart() once the gesture locks horizontal,
 * onMove(dx) per move, and onEnd({ dx, vx, cancelled }) on release, where vx
 * is px/ms over the last 100ms. A click right after a swipe is swallowed, so
 * a swipe never also opens what it was dragged over. Returns a cleanup.
 */
export function trackSwipe(el, { onStart, onMove, onEnd, canStart = () => true }) {
  if (!el || !EFFECTS.swipe) return () => {};
  let id = null;
  let x0 = 0;
  let y0 = 0;
  let axis = null;
  let samples = [];

  const reset = () => {
    id = null;
    axis = null;
    samples = [];
  };

  const down = (e) => {
    // One finger at a time: a second touch mid-drag would make it jump
    if (id !== null || e.pointerType !== "touch" || !canStart(e)) return;
    id = e.pointerId;
    x0 = e.clientX;
    y0 = e.clientY;
    axis = null;
    samples = [{ x: x0, t: e.timeStamp }];
  };

  const move = (e) => {
    if (e.pointerId !== id) return;
    const dx = e.clientX - x0;
    const dy = e.clientY - y0;
    if (axis === null) {
      if (Math.hypot(dx, dy) < SLOP_PX) return;
      axis = Math.abs(dx) > Math.abs(dy) ? "x" : "y";
      if (axis === "y") return reset();
      onStart?.();
      // Keeps the drag when the finger leaves the element. Best effort: it
      // throws for a pointer the browser no longer counts as active.
      try {
        el.setPointerCapture?.(id);
      } catch {
        /* the drag still works while the finger stays on the element */
      }
    }
    samples.push({ x: e.clientX, t: e.timeStamp });
    while (samples.length > 2 && e.timeStamp - samples[0].t > VELOCITY_MS) samples.shift();
    onMove(dx);
  };

  const end = (e) => {
    if (e.pointerId !== id) return;
    const swiped = axis === "x";
    const first = samples[0];
    const vx = first ? (e.clientX - first.x) / Math.max(1, e.timeStamp - first.t) : 0;
    const dx = e.clientX - x0;
    reset();
    if (!swiped) return;
    swallowNextClick(el);
    onEnd({ dx, vx, cancelled: e.type === "pointercancel" });
  };

  el.addEventListener("pointerdown", down);
  el.addEventListener("pointermove", move);
  el.addEventListener("pointerup", end);
  el.addEventListener("pointercancel", end);
  return () => {
    el.removeEventListener("pointerdown", down);
    el.removeEventListener("pointermove", move);
    el.removeEventListener("pointerup", end);
    el.removeEventListener("pointercancel", end);
  };
}

function swallowNextClick(el) {
  const swallow = (e) => {
    e.stopPropagation();
    e.preventDefault();
  };
  el.addEventListener("click", swallow, { capture: true, once: true });
  // Only the click this release produces; a later, real tap goes through
  window.setTimeout(() => el.removeEventListener("click", swallow, { capture: true }), CLICK_WINDOW_MS);
}

/**
 * Move `el` to `x` px. `settle` animates it there on the spring (a release);
 * without it the element follows the finger with no transition.
 */
const settles = new WeakMap();

export function slideTo(el, x, settle) {
  window.clearTimeout(settles.get(el));
  el.style.transition = settle ? "transform var(--dur-spring) var(--spring)" : "none";
  el.style.transform = x ? `translateX(${x}px)` : "";
  // Hand the element back to its stylesheet transition once it has settled
  if (settle) settles.set(el, window.setTimeout(() => { el.style.transition = ""; }, SETTLE_MS));
}

export const SETTLE_MS = 500; // --dur-spring (440ms) plus a frame or two
