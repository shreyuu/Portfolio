// MOTION-01: the shared motion maths (src/lib/motion.js) and its CSS tokens.

import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import {
  springEasing, SPRING, rubberBand, elastic, shouldCommit, revealRadius, FLICK_VELOCITY,
} from "../src/lib/motion.js";

const css = readFileSync(join(__dirname, "..", "src/styles/globals.css"), "utf8");
const token = (name) => css.match(new RegExp(`${name}:\\s*([^;]+);`))?.[1].trim();

describe("springEasing", () => {
  it("starts at 0, ends at 1 and settles inside a UI duration", () => {
    const { easing, duration } = springEasing(SPRING.snappy);
    const points = easing.slice("linear(".length, -1).split(", ").map(Number);
    expect(points[0]).toBe(0);
    expect(points.at(-1)).toBe(1);
    expect(duration).toBeGreaterThan(200);
    expect(duration).toBeLessThan(700);
  });

  it("overshoots by under 1%, so a settle never reads as a bounce", () => {
    const points = springEasing(SPRING.snappy).easing.slice(7, -1).split(", ").map(Number);
    expect(Math.max(...points)).toBeLessThan(1.01);
  });

  it("matches the --spring token in globals.css", () => {
    const { easing, duration } = springEasing(SPRING.snappy);
    expect(token("--spring")).toBe(easing);
    expect(token("--dur-spring")).toBe(`${duration}ms`);
  });
});

describe("rubberBand / elastic", () => {
  it("follows less the further it is pulled, and never passes the dimension", () => {
    const a = rubberBand(50, 300);
    const b = rubberBand(500, 300);
    expect(a).toBeGreaterThan(0);
    expect(a).toBeLessThan(50);
    expect(b - a).toBeLessThan(500 - 50);
    expect(rubberBand(1e6, 300)).toBeLessThan(300);
    expect(rubberBand(-50, 300)).toBeCloseTo(-a);
  });

  it("passes values inside the range straight through", () => {
    expect(elastic(-40, -176, 0, 300)).toBe(-40);
    expect(elastic(30, -176, 0, 300)).toBeGreaterThan(0);
    expect(elastic(30, -176, 0, 300)).toBeLessThan(30);
  });
});

describe("shouldCommit", () => {
  it("commits past the distance threshold", () => {
    expect(shouldCommit(90, 0, 88)).toBe(true);
    expect(shouldCommit(40, 0, 88)).toBe(false);
  });

  it("commits on a flick, but not on a flick back the other way", () => {
    expect(shouldCommit(20, FLICK_VELOCITY + 0.1, 88)).toBe(true);
    expect(shouldCommit(-20, -1, 88)).toBe(false);
    expect(shouldCommit(20, -1, 88)).toBe(false);
  });
});

describe("revealRadius", () => {
  it("reaches the furthest corner from the origin", () => {
    // From the top-right corner the furthest point is bottom-left
    expect(revealRadius(1000, 0, 1000, 800)).toBeCloseTo(Math.hypot(1000, 800));
    // From the centre every corner is the same distance
    expect(revealRadius(500, 400, 1000, 800)).toBeCloseTo(Math.hypot(500, 400));
  });
});
