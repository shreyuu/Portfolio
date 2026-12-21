// Hold-to-confirm, for a destructive action that must not fire by accident.
// The site has no destructive action, so it is demonstrated in lab.html.
//
// Timing is asymmetric on purpose: the hold fills linearly over HOLD_MS (the
// user is deciding, so the bar must read as a clock), and letting go drains
// it in 200ms on --ease-out (the system answering).
//
// Holding is not the only way in (WCAG 2.5.7: a single-pointer alternative
// to a timed press). A short press arms the button ("Press again to
// confirm"), and a second press within ARM_MS confirms. That covers
// keyboards, switch access and screen readers, whose activations arrive as
// clicks with no press at all.

import React, { useEffect, useId, useRef, useState } from "react";
import { announce } from "../lib/announce.js";

export const HOLD_MS = 1000;
export const TAP_MS = 250;   // a press shorter than this is a tap, not a hold
export const ARM_MS = 3000;  // how long an armed button waits for the second press
const HAPTIC_MS = 18;

const KEYS = new Set([" ", "Enter"]);

export function HoldToConfirm({ label, holdingLabel = "Keep holding", armedLabel = "Press again to confirm", doneLabel = "Done", onConfirm }) {
  const [phase, setPhase] = useState("idle"); // idle | holding | armed | done
  const hintId = useId();
  const pressedAt = useRef(0);
  const holdTimer = useRef(0);
  const armTimer = useRef(0);
  const touch = useRef(false);
  const phaseRef = useRef(phase);
  phaseRef.current = phase;

  useEffect(() => () => {
    clearTimeout(holdTimer.current);
    clearTimeout(armTimer.current);
  }, []);

  const confirm = () => {
    clearTimeout(holdTimer.current);
    clearTimeout(armTimer.current);
    setPhase("done");
    if (touch.current) navigator.vibrate?.(HAPTIC_MS);
    announce(doneLabel);
    onConfirm?.();
  };

  const arm = () => {
    setPhase("armed");
    announce(armedLabel);
    clearTimeout(armTimer.current);
    armTimer.current = setTimeout(() => setPhase("idle"), ARM_MS);
  };

  const pressStart = (isTouch) => {
    if (phaseRef.current === "done" || phaseRef.current === "holding") return;
    touch.current = isTouch;
    pressedAt.current = Date.now();
    if (phaseRef.current === "armed") return; // the release confirms
    setPhase("holding");
    holdTimer.current = setTimeout(confirm, HOLD_MS);
  };

  const pressEnd = () => {
    const current = phaseRef.current;
    if (current === "done" || !pressedAt.current) return;
    const held = Date.now() - pressedAt.current;
    pressedAt.current = 0;
    clearTimeout(holdTimer.current);
    if (current === "armed") return confirm();
    if (held < TAP_MS) return arm();
    setPhase("idle"); // let go mid-hold: a deliberate abort
  };

  // Leaving the button, losing focus or a cancelled touch all abort a hold
  const abort = () => {
    if (phaseRef.current !== "holding") return;
    pressedAt.current = 0;
    clearTimeout(holdTimer.current);
    setPhase("idle");
  };

  const onKeyDown = (e) => {
    if (!KEYS.has(e.key)) return;
    e.preventDefault(); // no native click: the hold handles activation
    if (!e.repeat) pressStart(false);
  };

  const onKeyUp = (e) => {
    if (!KEYS.has(e.key)) return;
    e.preventDefault();
    pressEnd();
  };

  // detail 0: a click with no press behind it (assistive tech, scripts)
  const onClick = (e) => {
    if (e.detail !== 0 || phaseRef.current === "done") return;
    if (phaseRef.current === "armed") confirm();
    else arm();
  };

  const text = { idle: label, holding: holdingLabel, armed: armedLabel, done: doneLabel }[phase];

  return (
    <button
      type="button"
      className="hold"
      data-phase={phase}
      aria-disabled={phase === "done" || undefined}
      aria-describedby={hintId}
      onPointerDown={(e) => e.button === 0 && pressStart(e.pointerType === "touch")}
      onPointerUp={pressEnd}
      onPointerLeave={abort}
      onPointerCancel={abort}
      onBlur={abort}
      onKeyDown={onKeyDown}
      onKeyUp={onKeyUp}
      onClick={onClick}
      onContextMenu={(e) => e.preventDefault()}
    >
      <span className="hold__label">{text}</span>
      <span className="hold__bar" aria-hidden="true" />
      <span id={hintId} className="sr-only">Hold for one second, or press twice.</span>
    </button>
  );
}

export function HoldStyles() {
  return (
    <style>{`
      .hold {
        position: relative;
        display: inline-flex;
        align-items: center;
        min-height: var(--control-h);
        min-width: 15rem;
        padding: 0 var(--s-5);
        border: 1px solid var(--accent);
        background: transparent;
        color: var(--accent);
        font-family: var(--mono);
        font-variation-settings: "wdth" 88, "wght" 500;
        font-size: var(--t-label);
        letter-spacing: 0.16em;
        text-transform: uppercase;
        cursor: pointer;
        overflow: hidden;
        user-select: none;
        -webkit-user-select: none;
        -webkit-touch-callout: none;
        touch-action: manipulation;
        transition: transform var(--dur-1) var(--ease-out);
      }
      .hold[data-phase="holding"] { transform: scale(0.97); }
      .hold[data-phase="armed"] { background: var(--accent); color: var(--accent-ink); }
      .hold[data-phase="done"] { border-color: var(--rule-soft); color: var(--ink-soft); cursor: default; }

      /* The meter: drains fast on release, fills on a linear clock while held */
      .hold__bar {
        position: absolute;
        left: 0;
        right: 0;
        bottom: 0;
        height: 3px;
        background: var(--accent);
        transform: scaleX(0);
        transform-origin: left;
        transition: transform 200ms var(--ease-out);
      }
      .hold[data-phase="holding"] .hold__bar {
        transform: scaleX(1);
        transition: transform ${HOLD_MS}ms linear;
      }
      .hold[data-phase="done"] .hold__bar { transform: scaleX(1); background: var(--rule-soft); transition: none; }

      @media (prefers-reduced-motion: reduce) {
        .hold[data-phase="holding"] { transform: none; }
      }
    `}</style>
  );
}
