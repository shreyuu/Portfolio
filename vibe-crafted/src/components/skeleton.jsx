// Skeleton-to-content. Nothing on the live site loads asynchronously, so this
// is a reusable piece demonstrated in lab.html, ready for the first section
// that fetches.
//
// The rules it enforces:
//   - A fast load never flashes a skeleton: it appears only after SHOW_DELAY.
//   - Once shown, it stays for MIN_SHOW so it never blinks on and off.
//   - The skeleton holds the content's space from the first frame (invisible
//     until the delay passes), so the swap never shifts the layout.
//   - Content fades in; the shimmer sweeps with transform and stops under
//     reduced motion.

import React, { useEffect, useRef, useState } from "react";
import { announce } from "../lib/announce.js";

export const SHOW_DELAY = 200;
export const MIN_SHOW = 500;

/**
 * True once `on` has stayed true for `delay` ms; then stays true for at least
 * `minShow` ms, even if `on` drops sooner.
 */
export function useDelayedFlag(on, { delay = SHOW_DELAY, minShow = MIN_SHOW } = {}) {
  const [shown, setShown] = useState(false);
  const shownAt = useRef(0);

  useEffect(() => {
    if (on && !shown) {
      const t = setTimeout(() => {
        shownAt.current = Date.now();
        setShown(true);
      }, delay);
      return () => clearTimeout(t);
    }
    if (!on && shown) {
      const left = minShow - (Date.now() - shownAt.current);
      const t = setTimeout(() => setShown(false), Math.max(0, left));
      return () => clearTimeout(t);
    }
    return undefined;
  }, [on, shown, delay, minShow]);

  return shown;
}

/** One grey block. Size it like the text or media it stands in for. */
export function Skeleton({ width = "100%", height = "1em", className = "" }) {
  return <span className={`skel ${className}`} style={{ width, height }} aria-hidden="true" />;
}

/**
 * Shows `skeleton` while loading, `children` when ready, and an error with a
 * retry button on failure. `label` names the content for announcements.
 */
export function Loadable({ status, skeleton, children, label = "Content", onRetry }) {
  const loading = status === "loading";
  const showSkeleton = useDelayedFlag(loading);
  // Skeleton phase: the delay hasn't passed, or it has and MIN_SHOW still runs.
  const view = loading || showSkeleton ? "skeleton" : status;
  const previous = useRef(view);

  // Announce what is on screen, so "loaded" never runs ahead of the content
  useEffect(() => {
    if (previous.current === view) return;
    previous.current = view;
    if (view === "ready") announce(`${label} loaded`);
    if (view === "error") announce(`${label} failed to load`);
  }, [view, label]);

  if (view === "skeleton") {
    return (
      <div className="loadable" aria-busy="true" data-skeleton={showSkeleton ? "shown" : "pending"}>
        <span className="sr-only">Loading {label.toLowerCase()}</span>
        {skeleton}
      </div>
    );
  }

  if (view === "error") {
    return (
      <div className="loadable loadable--error" role="group" aria-label={`${label} failed to load`}>
        <p className="loadable__msg">Couldn&rsquo;t load {label.toLowerCase()}. Nothing else is affected.</p>
        {onRetry && (
          <button type="button" className="stamp stamp--sm" onClick={onRetry}>
            <span>Try again</span>
          </button>
        )}
      </div>
    );
  }

  return <div className="loadable loadable__content">{children}</div>;
}

export function SkeletonStyles() {
  return (
    <style>{`
      .skel {
        display: block;
        position: relative;
        overflow: hidden;
        background: var(--bg-sunk);
        border: 1px solid var(--rule-hair);
      }
      .skel::after {
        content: "";
        position: absolute;
        inset: 0;
        background: linear-gradient(90deg, transparent, var(--rule-hair), transparent);
        transform: translateX(-100%);
        animation: skel-sweep 1.4s linear infinite;
      }
      @keyframes skel-sweep { to { transform: translateX(100%); } }

      /* Holds the space from the first frame; fades in once the delay passes */
      .loadable[data-skeleton] > :not(.sr-only) { transition: opacity var(--dur-2) var(--ease-out); }
      .loadable[data-skeleton="pending"] > :not(.sr-only) { opacity: 0; }
      .loadable[data-skeleton="pending"] .skel::after { animation: none; }

      .loadable__content { animation: loadable-in var(--dur-2) var(--ease-out); }
      @keyframes loadable-in {
        from { opacity: 0; transform: translateY(4px); }
        to { opacity: 1; transform: none; }
      }

      .loadable--error {
        display: grid;
        justify-items: start;
        gap: var(--s-3);
        padding: var(--s-4) 0;
        animation: loadable-in var(--dur-2) var(--ease-out);
      }
      .loadable__msg { margin: 0; color: var(--ink-soft); overflow-wrap: anywhere; }

      @media (prefers-reduced-motion: reduce) {
        .skel::after { animation: none; }
        .loadable__content, .loadable--error { animation-name: loadable-fade; }
        @keyframes loadable-fade { from { opacity: 0; } }
      }
    `}</style>
  );
}
