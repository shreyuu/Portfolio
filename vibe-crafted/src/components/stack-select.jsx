// Multi-selection stacking. Select cards, drag one, and the selection gathers
// into a stack under the pointer; drop it on the target to move them all.
// Nothing on the site needs bulk actions, so this is reusable and
// demonstrated in lab.html.
//
// Motion: the stack gathers with a FLIP from each card's own place (spring,
// so a fast grab still lands softly), follows the pointer through a direct
// transform write (no React render per move), and either flies home on
// cancel or shrinks into the target on drop. Reduced motion skips the flights.
//
// Dragging is never the only way (WCAG 2.5.7): Space selects, the arrow keys
// move focus, and "Move N to …" does what the drop does.

import React, { useEffect, useLayoutEffect, useRef, useState } from "react";
import { announce } from "../lib/announce.js";
import { EASE_OUT, SPRING, prefersReducedMotion, springEasing } from "../lib/motion.js";

const DRAG_SLOP = 5;
const CLICK_AFTER_DRAG_MS = 300;
const DROP_MS = 220;
const GHOST_MAX_W = 260; // a stack, not a copy of a full-width card
// Under the pointer, then two cards fanned out behind it
const SLOTS = [
  { x: 0, y: 0, r: -1.5 },
  { x: 6, y: 6, r: 2.5 },
  { x: 12, y: 12, r: -3 },
];

const toggled = (set, id) => {
  const next = new Set(set);
  if (next.has(id)) next.delete(id);
  else next.add(id);
  return next;
};

const inside = (r, x, y) => x >= r.left && x <= r.right && y >= r.top && y <= r.bottom;

export function StackSelect({ items, label, targetLabel = "Archive", targetCount = 0, onMove }) {
  const [selected, setSelected] = useState(() => new Set());
  const [focusId, setFocusId] = useState(null);
  const [drag, setDrag] = useState(null); // { ids, rects, grab }
  const cards = useRef(new Map());
  const ghosts = useRef([]);
  const floatRef = useRef(null);
  const targetRef = useRef(null);
  const press = useRef(null);
  const handlers = useRef(null); // the exact listeners on window, so a re-render can't orphan them
  const pos = useRef({ x: 0, y: 0 });
  const over = useRef(false);
  const endedAt = useRef(0);
  const live = useRef({});
  live.current = { items, selected, drag };

  const count = items.filter((i) => selected.has(i.id)).length;
  const activeId = items.some((i) => i.id === focusId) ? focusId : items[0]?.id;

  const move = (ids) => {
    if (!ids.length) return;
    onMove(ids);
    setSelected((prev) => new Set([...prev].filter((id) => !ids.includes(id))));
    announce(`Moved ${ids.length} ${ids.length === 1 ? "item" : "items"} to ${targetLabel}`);
  };

  const place = () => {
    const d = live.current.drag;
    if (!d || !floatRef.current) return;
    floatRef.current.style.transform = `translate3d(${pos.current.x - d.grab.x}px, ${pos.current.y - d.grab.y}px, 0)`;
  };

  const setOver = (value) => {
    if (value === over.current) return;
    over.current = value;
    targetRef.current?.toggleAttribute("data-over", value);
  };

  // Gather: each ghost starts where its card sits and springs into its slot
  useLayoutEffect(() => {
    if (!drag) return;
    place();
    if (prefersReducedMotion()) return;
    const left = pos.current.x - drag.grab.x;
    const top = pos.current.y - drag.grab.y;
    const { easing, duration } = springEasing(SPRING.snappy);
    ghosts.current.forEach((el, i) => {
      const r = drag.rects[i];
      const s = SLOTS[i];
      if (!el || !r) return;
      el.animate(
        [
          { transform: `translate(${r.left - left}px, ${r.top - top}px) rotate(0deg)` },
          { transform: `translate(${s.x}px, ${s.y}px) rotate(${s.r}deg)` },
        ],
        { duration, easing },
      );
    });
  }, [drag]);

  const finish = (d, commit) => {
    endedAt.current = Date.now();
    const onTarget = commit && over.current;
    setOver(false);
    const done = () => {
      setDrag(null);
      if (onTarget) move(d.ids);
    };
    if (prefersReducedMotion() || !floatRef.current) return done();

    if (onTarget) {
      const t = targetRef.current.getBoundingClientRect();
      const x = t.left + t.width / 2 - d.width / 2;
      const y = t.top + t.height / 2 - d.rects[0].height / 2;
      floatRef.current
        .animate([{ transform: `translate3d(${x}px, ${y}px, 0) scale(0.6)`, opacity: 0 }], { duration: DROP_MS, easing: EASE_OUT, fill: "forwards" })
        .finished.then(done, done);
      return;
    }

    // Cancelled: each card flies back to the place it left
    const left = pos.current.x - d.grab.x;
    const top = pos.current.y - d.grab.y;
    const { easing, duration } = springEasing(SPRING.snappy);
    const flights = ghosts.current.map((el, i) => {
      const r = d.rects[i];
      if (!el || !r) return null;
      return el.animate([{ transform: `translate(${r.left - left}px, ${r.top - top}px) rotate(0deg)` }], { duration, easing, fill: "forwards" }).finished;
    });
    Promise.allSettled(flights).then(done);
  };

  const stopListening = () => {
    const h = handlers.current;
    if (!h) return;
    handlers.current = null;
    window.removeEventListener("pointermove", h.move);
    window.removeEventListener("pointerup", h.up);
    window.removeEventListener("pointercancel", h.cancel);
  };

  const beginDrag = (p) => {
    const { items: list, selected: sel } = live.current;
    const ids = sel.has(p.id) ? [p.id, ...list.filter((i) => sel.has(i.id) && i.id !== p.id).map((i) => i.id)] : [p.id];
    const rects = ids.map((id) => cards.current.get(id).getBoundingClientRect());
    const width = Math.min(rects[0].width, GHOST_MAX_W);
    try {
      p.el.setPointerCapture(p.pointerId);
    } catch (e) {
      /* capture is a nicety: window listeners still follow the pointer */
    }
    // Keep the grab point on the (possibly narrower) top card
    setDrag({ ids, rects, width, grab: { x: Math.min(p.gx, width - 16), y: p.gy } });
  };

  function onPointerMove(e) {
    const p = press.current;
    if (!p || e.pointerId !== p.pointerId) return;
    pos.current = { x: e.clientX, y: e.clientY };
    if (!p.dragging) {
      if (Math.hypot(e.clientX - p.x, e.clientY - p.y) < DRAG_SLOP) return;
      p.dragging = true;
      beginDrag(p);
      return;
    }
    place();
    if (targetRef.current) setOver(inside(targetRef.current.getBoundingClientRect(), e.clientX, e.clientY));
  }

  function end(commit) {
    stopListening();
    const p = press.current;
    press.current = null;
    const d = live.current.drag;
    if (p?.dragging && d) finish(d, commit);
  }

  function onPointerUp() { end(true); }
  function onPointerCancel() { end(false); }

  useEffect(() => {
    if (!drag) return undefined;
    const onKey = (e) => {
      if (e.key !== "Escape") return;
      e.preventDefault();
      end(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [drag]);

  useEffect(() => stopListening, []);

  const onPointerDown = (e, id) => {
    if (e.button !== 0 || press.current || live.current.drag) return;
    // On touch, only the grip drags, so the rest of the card still scrolls
    if (e.pointerType === "touch" && !e.target.closest(".stack__grip")) return;
    const el = cards.current.get(id);
    const r = el.getBoundingClientRect();
    press.current = { id, el, pointerId: e.pointerId, x: e.clientX, y: e.clientY, gx: e.clientX - r.left, gy: e.clientY - r.top, dragging: false };
    pos.current = { x: e.clientX, y: e.clientY };
    handlers.current = { move: onPointerMove, up: onPointerUp, cancel: onPointerCancel };
    window.addEventListener("pointermove", handlers.current.move);
    window.addEventListener("pointerup", handlers.current.up);
    window.addEventListener("pointercancel", handlers.current.cancel);
  };

  const onClick = (id) => {
    if (Date.now() - endedAt.current < CLICK_AFTER_DRAG_MS) return;
    setFocusId(id);
    setSelected((prev) => toggled(prev, id));
  };

  const focusAt = (index) => {
    const item = items[(index + items.length) % items.length];
    if (!item) return;
    setFocusId(item.id);
    cards.current.get(item.id)?.focus();
  };

  const onKeyDown = (e, index, id) => {
    const keys = {
      ArrowRight: () => focusAt(index + 1),
      ArrowDown: () => focusAt(index + 1),
      ArrowLeft: () => focusAt(index - 1),
      ArrowUp: () => focusAt(index - 1),
      Home: () => focusAt(0),
      End: () => focusAt(items.length - 1),
      " ": () => setSelected((prev) => toggled(prev, id)),
      Enter: () => setSelected((prev) => toggled(prev, id)),
      Escape: () => setSelected(new Set()),
    };
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "a") {
      e.preventDefault();
      setSelected(new Set(items.map((i) => i.id)));
      return;
    }
    if (!keys[e.key] || live.current.drag) return;
    e.preventDefault();
    keys[e.key]();
  };

  const selectedIds = items.filter((i) => selected.has(i.id)).map((i) => i.id);
  const byId = new Map(items.map((i) => [i.id, i]));

  return (
    <div className="stack">
      <ul className="stack__grid" role="listbox" aria-multiselectable="true" aria-label={label}>
        {items.map((item, index) => (
          <li
            key={item.id}
            ref={(el) => (el ? cards.current.set(item.id, el) : cards.current.delete(item.id))}
            role="option"
            aria-selected={selected.has(item.id)}
            tabIndex={item.id === activeId ? 0 : -1}
            className="stack__card"
            data-lifted={drag?.ids.includes(item.id) || undefined}
            onPointerDown={(e) => onPointerDown(e, item.id)}
            onClick={() => onClick(item.id)}
            onKeyDown={(e) => onKeyDown(e, index, item.id)}
          >
            <span className="stack__box" aria-hidden="true" />
            <span className="stack__title">{item.title}</span>
            <span className="stack__meta mono">{item.meta}</span>
            <span className="stack__grip" aria-hidden="true">
              <svg width="10" height="14" viewBox="0 0 10 14" fill="currentColor"><circle cx="2" cy="2" r="1.2" /><circle cx="8" cy="2" r="1.2" /><circle cx="2" cy="7" r="1.2" /><circle cx="8" cy="7" r="1.2" /><circle cx="2" cy="12" r="1.2" /><circle cx="8" cy="12" r="1.2" /></svg>
            </span>
          </li>
        ))}
      </ul>

      <div className="stack__bar">
        <p className="stack__status" aria-live="polite">{count ? `${count} selected` : "Nothing selected"}</p>
        <button type="button" className="stamp stamp--sm" disabled={!count} onClick={() => move(selectedIds)}>
          <span>Move {count || ""} to {targetLabel}</span>
        </button>
      </div>

      <div className="stack__target" ref={targetRef}>
        <span className="lbl">{targetLabel}</span>
        <span className="stack__count mono">{targetCount}</span>
        <span className="stack__hint" data-when="idle">Drag cards here</span>
        <span className="stack__hint" data-when="over">Release to move</span>
      </div>

      {drag && (
        <div className="stack__float" ref={floatRef} aria-hidden="true">
          {drag.ids
            .slice(0, SLOTS.length)
            .map((id, i) => (
              <div
                key={id}
                ref={(el) => (ghosts.current[i] = el)}
                className="stack__ghost"
                style={{
                  width: drag.width,
                  height: drag.rects[0].height,
                  zIndex: SLOTS.length - i,
                  transform: `translate(${SLOTS[i].x}px, ${SLOTS[i].y}px) rotate(${SLOTS[i].r}deg)`,
                }}
              >
                <span className="stack__title">{byId.get(id)?.title}</span>
              </div>
            ))}
          {drag.ids.length > 1 && (
            <span className="stack__badge mono" style={{ left: drag.width - 14 }}>{drag.ids.length}</span>
          )}
        </div>
      )}
    </div>
  );
}

export function StackStyles() {
  return (
    <style>{`
      .stack { display: grid; gap: var(--s-4); }
      .stack__grid {
        display: grid;
        grid-template-columns: repeat(auto-fill, minmax(min(100%, 13rem), 1fr));
        gap: var(--s-3);
        margin: 0;
        padding: 0;
        list-style: none;
      }
      .stack__card {
        position: relative;
        display: grid;
        grid-template-columns: auto minmax(0, 1fr) auto;
        grid-template-areas: "box title grip" "box meta grip";
        column-gap: var(--s-3);
        row-gap: var(--s-1);
        padding: var(--s-4);
        border: 1px solid var(--rule-soft);
        background: var(--bg-raised);
        cursor: grab;
        user-select: none;
        -webkit-user-select: none;
        transition: border-color var(--dur-2) var(--ease), opacity var(--dur-1) var(--ease-out);
      }
      .stack__card[aria-selected="true"] { border-color: var(--accent); }
      .stack__card[data-lifted] { opacity: 0.35; border-style: dashed; }

      .stack__box {
        grid-area: box;
        width: 12px;
        height: 12px;
        margin-top: 4px;
        border: 1px solid var(--ink-soft);
        transition: background-color var(--dur-1) var(--ease);
      }
      .stack__card[aria-selected="true"] .stack__box { background: var(--accent); border-color: var(--accent); }

      .stack__title { grid-area: title; color: var(--ink); font-size: var(--t-body-s); overflow-wrap: anywhere; }
      .stack__meta { grid-area: meta; color: var(--ink-soft); font-size: var(--t-micro); overflow-wrap: anywhere; }
      .stack__grip {
        grid-area: grip;
        display: grid;
        place-items: center;
        width: 28px;
        margin: calc(-1 * var(--s-2)) calc(-1 * var(--s-2)) calc(-1 * var(--s-2)) 0;
        color: var(--ink-soft);
        touch-action: none;
      }

      .stack__bar { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: var(--s-3); }
      .stack__status { margin: 0; color: var(--ink-soft); font-size: var(--t-small); }
      .stamp:disabled { opacity: 0.45; cursor: not-allowed; }

      .stack__target {
        display: grid;
        grid-template-columns: minmax(0, 1fr) auto;
        align-items: center;
        gap: var(--s-2) var(--s-4);
        min-height: 96px;
        padding: var(--s-4);
        border: 1px dashed var(--rule-soft);
        transition: border-color var(--dur-2) var(--ease);
      }
      .stack__target[data-over] { border-style: solid; border-color: var(--accent); }
      .stack__count { font-size: var(--t-h3); color: var(--ink); }
      .stack__hint { grid-column: 1 / -1; color: var(--ink-soft); font-size: var(--t-small); }
      .stack__target[data-over] .stack__hint[data-when="idle"],
      .stack__target:not([data-over]) .stack__hint[data-when="over"] { display: none; }

      .stack__float {
        position: fixed;
        top: 0;
        left: 0;
        z-index: var(--z-fx);
        pointer-events: none;
        will-change: transform;
      }
      .stack__ghost {
        position: absolute;
        top: 0;
        left: 0;
        display: grid;
        align-content: center;
        padding: var(--s-4);
        border: 1px solid var(--ink-soft);
        background: var(--bg-raised);
        box-shadow: var(--elev-overlay);
      }
      .stack__badge {
        position: absolute;
        top: -10px;
        z-index: ${SLOTS.length + 1};
        display: grid;
        place-items: center;
        min-width: 24px;
        height: 24px;
        padding: 0 6px;
        background: var(--accent);
        color: var(--accent-ink);
        font-size: var(--t-micro);
      }
    `}</style>
  );
}
