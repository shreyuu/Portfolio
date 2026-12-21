// The motion system's JS half. Durations and curves live in globals.css as
// tokens; this file reads them, generates the spring curve, and holds the
// gesture maths, so every interaction draws on one set of values.

// One switch per effect. Turning one off leaves its feature working, just
// without the motion (or, for the toolbar, without the floating UI).
export const EFFECTS = {
  themeReveal: true,
  particles: true,
  selectionToolbar: true,
  swipe: true,
};

// Strong ease-out for entrances and settles; mirrors --ease-out in globals.css
export const EASE_OUT = "cubic-bezier(0.23, 1, 0.32, 1)";

// Gesture settles. Slightly under critical damping (ζ ≈ 0.86 and 0.81), so a
// released row or drawer overshoots by under 1% and comes to rest: physical,
// not bouncy.
export const SPRING = {
  snappy: { stiffness: 380, damping: 30, mass: 0.8 },
  gentle: { stiffness: 260, damping: 26, mass: 1 },
};

export const prefersReducedMotion = () =>
  typeof window !== "undefined" &&
  typeof window.matchMedia === "function" &&
  window.matchMedia("(prefers-reduced-motion: reduce)").matches === true;

/** A duration token ("320ms" or "0.32s") in ms, or `fallback` before CSS loads. */
export function cssMs(name, fallback) {
  const raw = getComputedStyle(document.documentElement).getPropertyValue(name).trim();
  const n = parseFloat(raw);
  if (!Number.isFinite(n)) return fallback;
  return raw.endsWith("ms") ? n : raw.endsWith("s") ? n * 1000 : n;
}

const STEP_S = 0.001;
const MAX_S = 3;
const REST = 0.001;

/**
 * A damped spring from 0 to 1, simulated in 1ms steps and sampled as a CSS
 * `linear()` easing. The curve is a function of time, not of frames, so it
 * plays the same at 60Hz, 120Hz or 180Hz. Returns the easing and the time
 * the spring takes to settle, which is the duration to pair it with.
 */
export function springEasing({ stiffness, damping, mass }, samples = 32) {
  const xs = [];
  let x = 0;
  let v = 0;
  let t = 0;
  while (t < MAX_S) {
    const a = (-stiffness * (x - 1) - damping * v) / mass;
    v += a * STEP_S;
    x += v * STEP_S;
    t += STEP_S;
    xs.push(x);
    if (t > 0.05 && Math.abs(x - 1) < REST && Math.abs(v) < REST * 10) break;
  }
  const points = [];
  for (let i = 0; i <= samples; i++) {
    const at = Math.round((i / samples) * (xs.length - 1));
    points.push(Number(xs[at].toFixed(3)));
  }
  points[0] = 0;
  points[samples] = 1;
  return { easing: `linear(${points.join(", ")})`, duration: Math.round(t * 1000) };
}

/**
 * Rubber-band resistance past an edge (the iOS formula): the further you
 * pull, the less the element follows, and it never passes `dimension`.
 */
export function rubberBand(overshoot, dimension, constant = 0.55) {
  if (overshoot === 0 || dimension <= 0) return 0;
  const x = Math.abs(overshoot);
  return Math.sign(overshoot) * (1 - 1 / ((x * constant) / dimension + 1)) * dimension;
}

/** Clamp `value` to [min, max], with rubber-band travel beyond either end. */
export function elastic(value, min, max, dimension) {
  if (value < min) return min + rubberBand(value - min, dimension);
  if (value > max) return max + rubberBand(value - max, dimension);
  return value;
}

// Px per ms. A flick this fast commits even when the distance is short.
export const FLICK_VELOCITY = 0.5;

/**
 * Does a released drag commit? `distance` and `velocity` are signed in the
 * direction that commits (positive = toward the action), so a fast flick back
 * the other way never counts.
 */
export function shouldCommit(distance, velocity, threshold) {
  if (distance >= threshold) return true;
  return velocity >= FLICK_VELOCITY && distance > 0;
}

/** Radius of a circle centred on (x, y) that reaches the furthest corner. */
export function revealRadius(x, y, width, height) {
  return Math.hypot(Math.max(x, width - x), Math.max(y, height - y));
}

// A short, damped side-to-side shake: "that went nowhere" (an Enter with no
// result, a form sent with errors). Under a third of a second, transform only.
const SHAKE = [
  { transform: "translateX(0)" },
  { transform: "translateX(-6px)" },
  { transform: "translateX(5px)" },
  { transform: "translateX(-3px)" },
  { transform: "translateX(2px)" },
  { transform: "translateX(0)" },
];
const SHAKE_MS = 300;

/** Shake `el` once. Under reduced motion it does nothing: the message says it. */
export function shake(el) {
  if (!el || prefersReducedMotion() || typeof el.animate !== "function") return;
  el.animate(SHAKE, { duration: SHAKE_MS, easing: "ease-out" });
}
