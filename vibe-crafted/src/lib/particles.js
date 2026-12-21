// A small burst of signal-coloured squares and ticks from a point, for an
// action that has just succeeded (an address or link reached the clipboard).
// Call it only after the success is confirmed.
//
// Each particle is one element animated with the Web Animations API on
// transform and opacity only. Its path is real physics, drag plus gravity,
// sampled into keyframes by time, so it plays the same at any refresh rate.
// Elements are removed when their animation ends; nothing loops.

import { EFFECTS, prefersReducedMotion } from "./motion.js";

export const PARTICLES = {
  count: 14,          // 8–20
  spread: 72,         // px the furthest particle travels
  minMs: 480,
  maxMs: 820,
  gravity: 260,       // px/s²: pulls the burst down as it fades
  drag: 5,            // 1/s: fast out, slowing
  maxLive: 2,         // bursts on screen at once; more are dropped
  keyframes: 8,
};

// The magma ramp the page already plots with, cold to hot
const COLOURS = ["--sig-0", "--sig-1", "--sig-2", "--sig-3", "--sig-4"];

let live = 0;
let layer = null;

function getLayer() {
  if (layer?.isConnected) return layer;
  layer = document.createElement("div");
  layer.className = "fx-layer";
  layer.setAttribute("aria-hidden", "true");
  document.body.appendChild(layer);
  return layer;
}

const rand = (a, b) => a + Math.random() * (b - a);

/** Position at time t (s) for launch angle `a`, reach `r` and lifetime `T`. */
export function particleAt(t, a, r, T, { drag, gravity } = PARTICLES) {
  const reach = (1 - Math.exp(-drag * t)) / (1 - Math.exp(-drag * T));
  return { x: Math.cos(a) * r * reach, y: Math.sin(a) * r * reach + 0.5 * gravity * t * t };
}

/**
 * Burst at viewport point (x, y). Returns false, doing nothing, when motion is
 * reduced, the effect is off, the browser lacks WAAPI, or enough bursts are
 * already running.
 */
export function burst(x, y, options = {}) {
  const cfg = { ...PARTICLES, ...options };
  if (!EFFECTS.particles || prefersReducedMotion()) return false;
  if (typeof Element.prototype.animate !== "function" || live >= cfg.maxLive) return false;

  // Smaller and fewer on a phone, where 72px is a large share of the screen
  const scale = window.innerWidth < 560 ? 0.7 : 1;
  const styles = getComputedStyle(document.documentElement);
  const colours = COLOURS.map((c) => styles.getPropertyValue(c).trim()).filter(Boolean);
  const host = getLayer();
  const animations = [];
  live += 1;

  for (let i = 0; i < Math.round(cfg.count * scale); i++) {
    const el = document.createElement("span");
    const tick = i % 4 === 0;
    const size = rand(2, 6);
    el.className = "fx-particle";
    el.style.width = `${tick ? 1.5 : size}px`;
    el.style.height = `${tick ? 7 : size}px`;
    el.style.background = colours[i % colours.length] || "currentColor";
    host.appendChild(el);

    // Mostly upward, fanned across 250°, so the burst reads as rising off
    // the button rather than falling out of it
    const a = -Math.PI / 2 + rand(-1, 1) * 2.2;
    const r = cfg.spread * scale * rand(0.42, 1);
    const T = rand(cfg.minMs, cfg.maxMs) / 1000;
    const spin = rand(-200, 200);
    const frames = [];
    for (let k = 0; k <= cfg.keyframes; k++) {
      const f = k / cfg.keyframes;
      const p = particleAt(f * T, a, r, T, cfg);
      frames.push({
        offset: f,
        transform: `translate(${x + p.x}px, ${y + p.y}px) rotate(${spin * f}deg) scale(${1 - 0.5 * f})`,
        opacity: f < 0.55 ? 1 : 1 - (f - 0.55) / 0.45,
      });
    }
    animations.push(el.animate(frames, { duration: T * 1000, easing: "linear", fill: "forwards" }));
  }

  Promise.allSettled(animations.map((anim) => anim.finished)).then(() => {
    animations.forEach((anim) => anim.effect?.target?.remove());
    live -= 1;
  });
  return true;
}

/** Burst from the centre of an element (a button that just succeeded). */
export function burstFrom(el, options) {
  if (!el?.getBoundingClientRect) return false;
  const box = el.getBoundingClientRect();
  return burst(box.left + box.width / 2, box.top + box.height / 2, options);
}
