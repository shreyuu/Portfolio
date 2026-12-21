// MOTION-02: the Trajectory rail's scroll-linked state (src/lib/timeline.js).

import { describe, it, expect } from "vitest";
import { timelineState } from "../src/lib/timeline.js";

const NODES = [30, 330, 630];

describe("timelineState", () => {
  it("is empty and all upcoming before the reading line reaches the list", () => {
    const s = timelineState(100, 400, 900, NODES);
    expect(s.fill).toBe(0);
    expect(s.states).toEqual(["upcoming", "upcoming", "upcoming"]);
  });

  it("marks the last milestone crossed as current, the earlier ones passed", () => {
    const s = timelineState(400 + 400, 400, 900, NODES);
    expect(s.fill).toBeCloseTo(400 / 900);
    expect(s.states).toEqual(["passed", "current", "upcoming"]);
  });

  it("runs backwards the same way when scrolling up", () => {
    const down = timelineState(400 + 700, 400, 900, NODES);
    const up = timelineState(400 + 100, 400, 900, NODES);
    expect(down.states).toEqual(["passed", "passed", "current"]);
    expect(up.states).toEqual(["current", "upcoming", "upcoming"]);
  });

  it("fills completely and passes every node once the line clears the end", () => {
    const s = timelineState(2000, 400, 900, NODES);
    expect(s.fill).toBe(1);
    expect(s.states).toEqual(["passed", "passed", "passed"]);
  });
});
