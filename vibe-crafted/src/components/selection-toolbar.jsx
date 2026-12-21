// Selection toolbar — select a phrase of prose and a small bar floats above it
// with Copy, Link (a URL that scrolls straight to that phrase) and, where the
// browser can, Share.
//
// Scope: only text inside [data-selectable], never in fields, buttons or
// editable content. Only with a fine pointer: on touch the OS draws its own
// selection menu, and a second bar would fight it. It never takes focus or
// changes the selection, so ⌘C and the native context menu work as before.

import React from "react";
import { copyText } from "../lib/clipboard.js";
import { announce } from "../lib/announce.js";
import { burstFrom } from "../lib/particles.js";
import { EFFECTS } from "../lib/motion.js";

const GAP = 10;        // between the selection and the bar
const EDGE = 8;        // closest the bar comes to a viewport edge
const MIN_CHARS = 2;
const COPIED_MS = 1400;
const EXCLUDED = "input, textarea, select, button, [contenteditable]:not([contenteditable='false'])";

/**
 * Where the bar goes for a selection box `sel` (viewport coords): centred
 * above it, clamped inside the viewport, and flipped below when there is no
 * room above (under the fixed nav, `topInset`).
 */
export function placeToolbar(sel, size, viewport, topInset = 0) {
  const centre = sel.left + sel.width / 2;
  const x = Math.min(Math.max(centre - size.w / 2, EDGE), Math.max(EDGE, viewport.w - size.w - EDGE));
  const above = sel.top - GAP - size.h;
  if (above >= topInset + EDGE) return { x, y: above, below: false };
  return { x, y: Math.min(sel.bottom + GAP, viewport.h - size.h - EDGE), below: true };
}

// Text fragments treat these as syntax, so a literal one must be escaped
const encodeFragment = (s) => encodeURIComponent(s).replace(/-/g, "%2D");

/**
 * A link that scrolls to and highlights `text` (a text fragment) on top of
 * `base`. Long selections use the first and last four words, which is all
 * the browser needs to find the range. Browsers without text fragments just
 * land on `base`.
 */
export function textFragmentUrl(base, text) {
  const words = text.trim().split(/\s+/);
  const directive = words.length <= 8
    ? encodeFragment(words.join(" "))
    : `${encodeFragment(words.slice(0, 4).join(" "))},${encodeFragment(words.slice(-4).join(" "))}`;
  return `${base}${base.includes("#") ? "" : "#"}:~:text=${directive}`;
}

function readSelection() {
  const sel = document.getSelection?.();
  if (!sel || sel.isCollapsed || sel.rangeCount === 0) return null;
  const text = sel.toString().replace(/\s+/g, " ").trim();
  if (text.length < MIN_CHARS) return null;
  const range = sel.getRangeAt(0);
  const node = range.commonAncestorContainer;
  const el = node.nodeType === 1 ? node : node.parentElement;
  if (!el?.closest("[data-selectable]") || el.closest(EXCLUDED)) return null;
  const box = range.getBoundingClientRect?.();
  if (!box || (!box.width && !box.height)) return null;
  return { text, box, el };
}

// The page address for a selection: the open project's URL inside the
// drawer, otherwise the nearest element with an id (an entry, a section)
function baseFor(el) {
  const page = window.location.origin + window.location.pathname + window.location.search;
  if (el.closest(".pdx")) return page + window.location.hash;
  const id = el.closest("[id]")?.id;
  return id ? `${page}#${id}` : page;
}

const navBottom = () => document.querySelector(".nav")?.getBoundingClientRect().bottom ?? 62;

const prevent = (e) => e.preventDefault();

export function SelectionToolbar() {
  const ref = React.useRef(null);
  const [bar, setBar] = React.useState(null); // { text, el, x, y, below }
  const [done, setDone] = React.useState(null); // "copy" | "link"
  const barRef = React.useRef(null);
  barRef.current = bar;
  const lastPos = React.useRef({ x: 0, y: 0, below: false });
  const doneTimer = React.useRef(0);

  const enabled = React.useMemo(
    () => EFFECTS.selectionToolbar && window.matchMedia?.("(hover: hover) and (pointer: fine)").matches === true,
    []
  );
  const canShare = typeof navigator !== "undefined" && typeof navigator.share === "function";

  React.useEffect(() => {
    if (!enabled) return undefined;
    let raf = 0;
    let dragging = false;
    let dismissed = "";

    const update = () => {
      raf = 0;
      if (dragging) return;
      const s = readSelection();
      if (!s) dismissed = "";
      if (!s || s.text === dismissed) {
        setBar(null);
        return;
      }
      const el = ref.current;
      const size = { w: el.offsetWidth, h: el.offsetHeight };
      const pos = placeToolbar(s.box, size, { w: window.innerWidth, h: window.innerHeight }, navBottom());
      lastPos.current = pos;
      setBar((prev) => (prev && prev.text === s.text ? { ...prev, ...pos } : { text: s.text, el: s.el, ...pos }));
    };
    const schedule = () => {
      if (!raf) raf = requestAnimationFrame(update);
    };

    // Hidden while a selection is being dragged out; shown once it lands
    const down = (e) => {
      if (ref.current?.contains(e.target)) return;
      dragging = true;
      setBar(null);
    };
    const up = () => {
      dragging = false;
      schedule();
    };
    const onKey = (e) => {
      if (e.key !== "Escape" || !barRef.current) return;
      dismissed = barRef.current.text;
      setBar(null);
    };

    document.addEventListener("selectionchange", schedule);
    document.addEventListener("pointerdown", down);
    document.addEventListener("pointerup", up);
    document.addEventListener("keydown", onKey);
    // Capture, so a scroll inside the drawer moves the bar too
    window.addEventListener("scroll", schedule, { passive: true, capture: true });
    window.addEventListener("resize", schedule);
    return () => {
      cancelAnimationFrame(raf);
      window.clearTimeout(doneTimer.current);
      document.removeEventListener("selectionchange", schedule);
      document.removeEventListener("pointerdown", down);
      document.removeEventListener("pointerup", up);
      document.removeEventListener("keydown", onKey);
      window.removeEventListener("scroll", schedule, { capture: true });
      window.removeEventListener("resize", schedule);
    };
  }, [enabled]);

  if (!enabled) return null;

  const flash = (which) => {
    setDone(which);
    window.clearTimeout(doneTimer.current);
    doneTimer.current = window.setTimeout(() => setDone(null), COPIED_MS);
  };

  const copy = async (e) => {
    const button = e.currentTarget;
    const ok = await copyText(bar.text);
    announce(ok ? "Selection copied" : "Couldn't copy the selection. Use your copy shortcut instead.");
    if (!ok) return;
    flash("copy");
    burstFrom(button, { count: 10, spread: 44 });
  };

  const link = async (e) => {
    const button = e.currentTarget;
    const url = textFragmentUrl(baseFor(bar.el), bar.text);
    const ok = await copyText(url);
    announce(ok ? "Link to the selection copied" : `Couldn't copy. The link is ${url}`);
    if (!ok) return;
    flash("link");
    burstFrom(button, { count: 10, spread: 44 });
  };

  const share = () => {
    const url = textFragmentUrl(baseFor(bar.el), bar.text);
    // Cancelling the share sheet rejects with AbortError: not a failure
    navigator.share({ title: document.title, text: `“${bar.text}”`, url }).catch(() => {});
  };

  const pos = bar || lastPos.current;
  return (
    <div
      ref={ref}
      className="sel-bar"
      role="toolbar"
      aria-label="Selected text"
      data-open={bar ? "" : undefined}
      data-below={pos.below ? "" : undefined}
      inert={bar ? undefined : ""}
      style={{ transform: `translate(${Math.round(pos.x)}px, ${Math.round(pos.y)}px)` }}
      onMouseDown={prevent}
    >
      <div className="sel-bar__inner">
        <button type="button" onClick={copy}>
          <svg width="11" height="11" viewBox="0 0 24 24" fill="none" aria-hidden="true">
            <path d="M8 8H20V20H8Z M16 8V4H4V16H8" stroke="currentColor" strokeWidth="2" strokeLinecap="square" />
          </svg>
          <span className="sel-bar__lbl">{done === "copy" ? "Copied" : "Copy"}</span>
        </button>
        <button type="button" onClick={link}>
          <svg width="11" height="11" viewBox="0 0 24 24" fill="none" aria-hidden="true">
            <path d="M10 14L14 10 M9 7L12 4H20V12L17 15 M15 17L12 20H4V12L7 9" stroke="currentColor" strokeWidth="2" strokeLinecap="square" />
          </svg>
          <span className="sel-bar__lbl">{done === "link" ? "Copied" : "Link"}</span>
        </button>
        {canShare && (
          <button type="button" onClick={share}>
            <svg width="11" height="11" viewBox="0 0 24 24" fill="none" aria-hidden="true">
              <path d="M12 15V3 M12 3L7 8 M12 3L17 8 M5 12V21H19V12" stroke="currentColor" strokeWidth="2" strokeLinecap="square" />
            </svg>
            <span className="sel-bar__lbl">Share</span>
          </button>
        )}
      </div>

      <style>{`
        /* Positioned by transform alone, so following a scroll is a
           composite, not a layout */
        .sel-bar {
          position: fixed;
          top: 0;
          left: 0;
          z-index: var(--z-fx);
          pointer-events: none;
        }

        .sel-bar[data-open] { pointer-events: auto; }

        /* A floating surface, so it may cast the overlay shadow. Inverted
           ink, like a tooltip; no blur. Grows from the selection's side. */
        .sel-bar__inner {
          display: flex;
          background: var(--ink);
          color: var(--bg);
          box-shadow: var(--elev-overlay);
          opacity: 0;
          transform: translateY(4px) scale(0.96);
          transform-origin: 50% 100%;
          transition: opacity 150ms ease, transform 180ms var(--ease-out);
        }

        .sel-bar[data-below] .sel-bar__inner {
          transform: translateY(-4px) scale(0.96);
          transform-origin: 50% 0;
        }

        .sel-bar[data-open] .sel-bar__inner { opacity: 1; transform: none; }

        .sel-bar button {
          display: inline-flex;
          align-items: center;
          gap: 7px;
          min-height: 34px;
          padding: 0 11px;
          color: var(--bg);
          font-family: var(--mono);
          font-variation-settings: "wdth" 88, "wght" 500;
          font-size: var(--t-micro);
          letter-spacing: 0.14em;
          text-transform: uppercase;
          transition: background-color var(--dur-1) ease, transform var(--dur-1) var(--ease-out);
        }

        .sel-bar button + button { border-left: 1px solid color-mix(in oklab, var(--bg) 24%, transparent); }

        /* Fits Copied, the longest label, so the bar never changes width */
        .sel-bar__lbl { display: inline-block; min-width: calc(6ch + 6 * 0.14em); text-align: left; }

        .sel-bar button:active { transform: scale(0.96); }
        .sel-bar button:focus-visible { outline-color: var(--accent); outline-offset: -3px; }

        @media (hover: hover) and (pointer: fine) {
          .sel-bar button:hover { background: color-mix(in oklab, var(--bg) 14%, transparent); }
        }
      `}</style>
    </div>
  );
}
