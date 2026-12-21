// Work — a results table, not a card wall.
//
// 17 equal cards force the reader to parse 17 identical shapes to find the one
// they care about. A table lets them scan one column at a time: channel, then
// name, then note. It also happens to be the native form of this subject's
// world — a benchmark run prints rows, not tiles.

import React from "react";
import { PORTFOLIO } from "../data/portfolio.jsx";
import {
  SectionHeader, ArrowUpRight, ArrowLeft, ArrowRight, Cross, StackButton,
} from "../components/primitives.jsx";
import { lockScroll } from "../lib/scroll-lock.js";
import { copyText } from "../lib/clipboard.js";
import { announce } from "../lib/announce.js";
import { burstFrom } from "../lib/particles.js";
import { ALL_WORK, projectsUsing, projectHash } from "../lib/work.js";
import { trackSwipe, slideTo, SETTLE_MS } from "../lib/swipe.js";
import { EFFECTS, elastic, shouldCommit } from "../lib/motion.js";

const CHANNEL_TONE = {
  Vision:  "var(--ch-vision)",
  ML:      "var(--ch-ml)",
  Data:    "var(--ch-data)",
  LLM:     "var(--ch-llm)",
  App:     "var(--ch-app)",
  Systems: "var(--ch-systems)",
};

const tone = (d) => CHANNEL_TONE[d] || "var(--ink-mute)";

const usingCount = (tag) => projectsUsing(PORTFOLIO.projects, tag).length;

const COPY_RESET_MS = 1800;
// Share of the drawer's width a swipe must travel to dismiss it
const DISMISS_SHARE = 1 / 3;
const LINK_LABEL = { idle: "Copy link", copied: "Link copied", failed: "Couldn't copy" };

// The note column: prefer a stated highlight, else the first clause of the blurb
function note(p) {
  if (p.highlights && p.highlights.length) return p.highlights[0];
  const first = p.blurb.split(". ")[0];
  if (first.length <= 92) return first;
  const cut = first.slice(0, 89);
  return cut.slice(0, cut.lastIndexOf(" ")) + "…";
}

/* ── Detail drawer ───────────────────────────────────────────────────────── */

export function ProjectDetail({ project, onClose, sequence = PORTFOLIO.projects, onStep, onShowStack }) {
  const ref = React.useRef(null);
  const lastFocused = React.useRef(null);
  const open = !!project;

  // The last project stays rendered until the panel has slid out, so closing
  // doesn't flash an empty sheet. `shown` clears on the transform's end.
  const [shown, setShown] = React.useState(project);
  React.useEffect(() => {
    if (project) setShown(project);
  }, [project]);
  const view = project || shown;

  const onTransitionEnd = (e) => {
    if (open || e.target !== e.currentTarget) return;
    if (e.propertyName && e.propertyName !== "transform") return;
    setShown(null);
  };

  // The row to land on if whatever opened the drawer has gone
  const lastN = React.useRef(null);
  React.useEffect(() => {
    if (project) lastN.current = project.n;
  }, [project]);

  // Previous/next walk the rows on screen; a project opened from outside them
  // (palette, rack), or a filter of one, walks the full list. Both ends wrap.
  const list = view && sequence.length > 1 && sequence.includes(view) ? sequence : PORTFOLIO.projects;
  const at = view ? list.indexOf(view) : -1;
  const neighbour = (d) => list[(at + d + list.length) % list.length];

  const step = (d) => {
    const next = neighbour(d);
    if (!next || !onStep) return;
    onStep(next);
    if (ref.current) ref.current.scrollTop = 0;
    announce(`${next.title}, ${list.indexOf(next) + 1} of ${list.length}`);
  };
  // The key handler reads the latest step without re-running the focus effect
  const stepRef = React.useRef(step);
  stepRef.current = step;

  // idle → copied | failed → idle, reset whenever the project changes
  const [linkState, setLinkState] = React.useState("idle");
  React.useEffect(() => {
    setLinkState("idle");
  }, [view]);

  const copyLink = async (e) => {
    const button = e.currentTarget;
    const url = window.location.href;
    const ok = await copyText(url);
    if (ok) burstFrom(button);
    setLinkState(ok ? "copied" : "failed");
    announce(ok ? "Link copied" : `Couldn't copy. The link is ${url}`);
    window.setTimeout(() => setLinkState("idle"), COPY_RESET_MS);
  };

  // Swipe right to dismiss (touch). It follows the finger, resists being
  // pulled left past its edge, and either carries on out (past a third of
  // its width, or flicked) or springs back. Close and Escape do the same.
  React.useEffect(() => {
    const el = ref.current;
    if (!open || !el) return undefined;
    let width = 0;
    return trackSwipe(el, {
      onStart: () => { width = el.offsetWidth; },
      onMove: (dx) => slideTo(el, elastic(dx, 0, width, width), false),
      onEnd: ({ dx, vx, cancelled }) => {
        if (!cancelled && shouldCommit(dx, vx, width * DISMISS_SHARE)) {
          el.style.transition = ""; // its own slide carries it the rest of the way
          onClose();
        } else {
          slideTo(el, 0, true);
        }
      },
    });
  }, [open, onClose]);

  React.useEffect(() => {
    if (!open) return;
    const unlock = lockScroll();
    lastFocused.current = document.activeElement;

    const focusables = () =>
      ref.current
        ? ref.current.querySelectorAll('a[href], button, [tabindex]:not([tabindex="-1"])')
        : [];

    const first = focusables()[0];
    if (first) first.focus();

    const onKey = (e) => {
      if (e.key === "Escape") onClose();
      // Arrows step only from inside the drawer, never from a field above it,
      // and never with a modifier: ⌘← / Alt+← is the browser's Back
      const modified = e.metaKey || e.altKey || e.ctrlKey || e.shiftKey;
      if ((e.key === "ArrowRight" || e.key === "ArrowLeft") && !modified && ref.current?.contains(e.target)) {
        e.preventDefault();
        stepRef.current(e.key === "ArrowRight" ? 1 : -1);
      }
      if (e.key === "Tab") {
        const els = focusables();
        if (!els.length) return;
        const firstEl = els[0];
        const lastEl = els[els.length - 1];
        if (e.shiftKey && document.activeElement === firstEl) {
          e.preventDefault();
          lastEl.focus();
        } else if (!e.shiftKey && document.activeElement === lastEl) {
          e.preventDefault();
          firstEl.focus();
        }
      }
    };

    window.addEventListener("keydown", onKey);
    return () => {
      unlock();
      window.removeEventListener("keydown", onKey);
      // Back to whatever opened the drawer; if that was the page itself (the
      // palette opened from nowhere), land on the project's own row.
      const back = lastFocused.current;
      if (back && back !== document.body && back.isConnected) back.focus();
      else document.querySelector(`[data-project="${lastN.current}"]`)?.focus();
    };
  }, [open, onClose]);

  return (
    <>
      {/* Pointer-only dismiss; the Close button and Escape cover keyboards */}
      <div
        aria-hidden="true"
        onClick={onClose}
        className="pdx-backdrop"
        style={{ opacity: open ? 1 : 0, pointerEvents: open ? "auto" : "none" }}
      />

      <div
        ref={ref}
        role="dialog"
        aria-modal="true"
        aria-hidden={!open}
        inert={open ? undefined : ""}
        aria-label={view ? `${view.title} details` : undefined}
        className="pdx"
        style={{ transform: open ? "translateX(0)" : "translateX(100%)" }}
        onTransitionEnd={onTransitionEnd}
      >
        {view && (
          <>
            <div className="pdx__bar">
              <span className="lbl">
                <span
                  className="pdx__dot"
                  style={{ background: tone(view.domain) }}
                />
                {view.domain} · {view.n}
                {view.status && (
                  <span className="pdx__status">{view.status}</span>
                )}
              </span>
              <button type="button" onClick={onClose} className="lbl pdx__close" aria-label="Close">
                Close <Cross size={11} />
              </button>
            </div>

            <div className="pdx__body" data-selectable>
              <h2 className="display pdx__title">{view.title}</h2>
              <p className="pdx__blurb">{view.blurb}</p>

              {view.highlights && view.highlights.length > 0 && (
                <>
                  <div className="lbl pdx__lbl">What it does</div>
                  <ul className="pdx__list">
                    {view.highlights.map((h) => (
                      <li key={h}>
                        <span
                          className="pdx__bullet"
                          style={{ background: tone(view.domain) }}
                        />
                        {h}
                      </li>
                    ))}
                  </ul>
                </>
              )}

              <div className="lbl pdx__lbl">
                Stack <span className="pdx__lbl-hint">· pick one to list every project using it</span>
              </div>
              <div className="pdx__tags">
                {view.stack.map((s) => (
                  <StackButton key={s} tag={s} count={usingCount(s)} onPick={onShowStack} />
                ))}
              </div>

              <div className="pdx__actions">
                <a href={view.href} target="_blank" rel="noreferrer" className="stamp stamp--solid">
                  <span>Source</span><span className="sr-only"> (opens in a new tab)</span><ArrowUpRight size={12} />
                </a>
                {view.caseStudy && (
                  <a href={view.caseStudy} target="_blank" rel="noreferrer" className="stamp">
                    <span>Case study</span><span className="sr-only"> (opens in a new tab)</span><ArrowUpRight size={12} />
                  </a>
                )}
                <button type="button" onClick={copyLink} className="stamp">
                  <span>{LINK_LABEL[linkState]}</span>
                </button>
              </div>

              <nav className="pdx__pager" aria-label="More projects">
                <div className="lbl pdx__pos">
                  {at + 1} of {list.length}
                  <span className="pdx__keys"> · ← → to step</span>
                </div>
                <button type="button" className="pdx__step pdx__step--prev" onClick={() => step(-1)}>
                  <span className="lbl"><ArrowLeft size={11} /> Previous project</span>
                  <span className="pdx__step-t">{neighbour(-1).title}</span>
                </button>
                <button type="button" className="pdx__step pdx__step--next" onClick={() => step(1)}>
                  <span className="lbl">Next project <ArrowRight size={11} /></span>
                  <span className="pdx__step-t">{neighbour(1).title}</span>
                </button>
              </nav>
            </div>
          </>
        )}
      </div>

      <style>{`
        .pdx-backdrop {
          position: fixed; inset: 0;
          background: color-mix(in oklab, var(--bg-sunk) 68%, transparent);
          backdrop-filter: blur(5px);
          -webkit-backdrop-filter: blur(5px);
          transition: opacity 260ms ease;
          z-index: var(--z-drawer);
          cursor: pointer;
        }

        /* 100%, not 100vw: on a desktop with classic scrollbars 100vw is
           wider than the viewport and the panel's right edge is cut off */
        .pdx {
          position: fixed;
          top: 0; right: 0; bottom: 0;
          width: min(660px, 100%);
          background: var(--bg);
          border-left: 1px solid var(--ink);
          box-shadow: var(--elev-edge);
          transition: transform 340ms var(--ease), box-shadow 340ms ease;
          z-index: calc(var(--z-drawer) + 1);
          overflow-y: auto;
          overscroll-behavior: contain;
          /* Vertical scroll and zoom stay the browser's; a horizontal swipe
             is ours (dismiss) */
          touch-action: pan-y pinch-zoom;
        }

        /* Parked off-screen it would still cast its shadow into the page */
        .pdx[aria-hidden="true"] { box-shadow: none; }

        /* Solid, not frosted: the bar sticks while the drawer scrolls, and a
           blur under it would repaint on every scrolled frame */
        .pdx__bar {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 16px;
          padding: 18px 30px;
          position: sticky;
          top: 0;
          background: var(--bg);
          border-bottom: 1px solid var(--rule-soft);
          z-index: 1;
        }

        .pdx__dot {
          display: inline-block;
          width: 7px; height: 7px;
          margin-right: 8px;
          vertical-align: 0;
        }

        .pdx__status {
          margin-left: 10px;
          padding: 2px 6px;
          border: 1px solid var(--accent);
          color: var(--accent);
          font-size: var(--t-micro);
          letter-spacing: 0.14em;
        }

        .pdx__close {
          display: inline-flex;
          align-items: center;
          gap: var(--s-2);
          min-height: 32px;
          color: var(--ink);
          transition: color var(--dur-2) ease;
        }

        @media (hover: hover) and (pointer: fine) {
          .pdx__close:hover { color: var(--accent); }
        }

        .pdx__body { padding: 34px 30px calc(64px + env(safe-area-inset-bottom)); }

        /* Long titles wrap onto several lines here, so the nameplate's 0.92
           leading would let descenders touch the line below */
        .pdx__title {
          margin: 0 0 18px;
          font-size: clamp(28px, 4vw, 44px);
          font-variation-settings: "wdth" 82, "wght" 700;
          line-height: 1.04;
          overflow-wrap: anywhere;
        }

        .pdx__blurb {
          margin: 0 0 30px;
          font-size: 17px;
          line-height: 1.65;
          color: var(--ink-soft);
          max-width: 58ch;
        }

        .pdx__lbl {
          padding-bottom: 9px;
          border-bottom: 1px solid var(--rule-soft);
          margin-bottom: 16px;
        }

        .pdx__list {
          list-style: none;
          margin: 0 0 32px;
          padding: 0;
          display: grid;
          gap: 11px;
        }

        .pdx__list li {
          display: flex;
          gap: 12px;
          align-items: baseline;
          font-size: var(--t-body-s);
          line-height: 1.55;
          color: var(--ink);
        }

        .pdx__bullet {
          width: 6px; height: 6px;
          flex: none;
          transform: translateY(-1px);
        }

        /* Hanging bullets: with gutter to spare, the markers sit outside the
           text column so each item's first letter lines up with the blurb */
        @media (min-width: 720px) {
          .pdx__list li { margin-left: -18px; }
        }

        .pdx__tags {
          display: flex;
          flex-wrap: wrap;
          gap: 5px;
          margin-bottom: 36px;
        }

        .pdx__lbl-hint { color: var(--ink-mute); letter-spacing: 0.08em; text-transform: none; }

        .pdx__actions { display: flex; gap: 10px; flex-wrap: wrap; }

        /* Pager — the next run is one press away, and names itself */
        .pdx__pager {
          display: grid;
          grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
          margin-top: 48px;
          border-top: 1px solid var(--rule);
        }

        .pdx__pos {
          grid-column: 1 / -1;
          padding: 11px 0;
          border-bottom: 1px solid var(--rule-hair);
        }

        .pdx__step {
          display: grid;
          gap: 7px;
          align-content: start;
          padding: 16px 16px 4px 0;
          text-align: left;
        }

        .pdx__step--next {
          justify-items: end;
          text-align: right;
          padding: 16px 0 4px 16px;
          border-left: 1px solid var(--rule-hair);
        }

        .pdx__step .lbl {
          display: inline-flex;
          align-items: center;
          gap: 6px;
          transition: color .2s ease;
        }

        .pdx__step-t {
          font-family: var(--mono);
          font-variation-settings: "wdth" 85, "wght" 600;
          font-size: 14px;
          line-height: 1.35;
          letter-spacing: -0.02em;
          color: var(--ink);
          transition: color .2s ease;
        }

        @media (hover: hover) and (pointer: fine) {
          .pdx__step:hover .lbl,
          .pdx__step:hover .pdx__step-t { color: var(--accent); }
        }

        /* No keyboard in hand, no key hint */
        @media (hover: none) { .pdx__keys { display: none; } }

        @media (max-width: 560px) {
          .pdx__bar { padding: 16px 20px; }
          .pdx__body { padding: 26px 20px 52px; }
        }
      `}</style>
    </>
  );
}

/* ── Swipe actions (touch) ───────────────────────────────────────────────── */

const ACTION_W = 88;
const ACTIONS_W = 2 * ACTION_W;
const ROW_CLOSE_MS = 700;
const SWIPE_CLICK_MS = 400;

// The one open row's close: opening another row shuts it first
let closeOpenRow = null;

/**
 * On a touch screen a row slides left to show two shortcuts beneath it:
 * Source and Copy link. They repeat the drawer's own buttons, which a tap on
 * the row still opens, so nothing is reachable only by gesture. Actions are
 * inert until revealed; screen readers and keyboards use the drawer.
 */
function SwipeItem({ project, children }) {
  const liRef = React.useRef(null);
  const actsRef = React.useRef(null);
  const closeRef = React.useRef(() => {});
  const [open, setOpen] = React.useState(false);
  const [copied, setCopied] = React.useState(false);

  React.useEffect(() => {
    const li = liRef.current;
    const row = li?.querySelector(".row--item");
    if (!row) return undefined;
    const acts = Array.from(actsRef.current.children);
    let base = 0;
    let hideTimer = 0;
    let swipedAt = -Infinity;

    // The actions grow in as the row uncovers them
    const reveal = (x) => {
      const p = Math.min(1, Math.max(0, -x / ACTIONS_W));
      acts.forEach((a) => {
        a.style.opacity = String(p);
        a.style.transform = `scale(${0.85 + 0.15 * p})`;
      });
    };
    const to = (x, settle) => {
      slideTo(row, x, settle);
      reveal(x);
    };
    const close = () => {
      base = 0;
      to(0, true);
      setOpen(false);
      if (closeOpenRow === close) closeOpenRow = null;
      hideTimer = window.setTimeout(() => li.removeAttribute("data-swipe"), SETTLE_MS);
    };
    closeRef.current = close;

    const stopSwipe = trackSwipe(row, {
      onStart: () => {
        window.clearTimeout(hideTimer);
        if (closeOpenRow && closeOpenRow !== close) closeOpenRow();
        li.setAttribute("data-swipe", "");
      },
      onMove: (dx) => to(elastic(base + dx, -ACTIONS_W, 0, ACTIONS_W), false),
      onEnd: ({ dx, vx, cancelled }) => {
        swipedAt = performance.now();
        // From closed, opening is a swipe left; from open, a swipe right closes
        const opening = !cancelled && (base === 0
          ? shouldCommit(-dx, -vx, ACTIONS_W / 2)
          : !shouldCommit(dx, vx, ACTIONS_W / 2));
        if (!opening) return close();
        base = -ACTIONS_W;
        to(base, true);
        setOpen(true);
        closeOpenRow = close;
      },
    });

    // While open, a press anywhere else closes it. A press on the row itself
    // may be a drag (left to keep it open, right to shut it), so the row
    // waits for the click: a plain tap on an open row closes it rather than
    // opening the drawer.
    const onDown = (e) => {
      if (base === 0 || li.contains(e.target)) return;
      close();
    };
    const onRowClick = (e) => {
      // The click a swipe itself produces is trackSwipe's to swallow
      if (base === 0 || performance.now() - swipedAt < SWIPE_CLICK_MS) return;
      e.preventDefault();
      e.stopPropagation();
      close();
    };
    document.addEventListener("pointerdown", onDown, true);
    row.addEventListener("click", onRowClick, true);
    return () => {
      stopSwipe();
      window.clearTimeout(hideTimer);
      document.removeEventListener("pointerdown", onDown, true);
      row.removeEventListener("click", onRowClick, true);
      if (closeOpenRow === close) closeOpenRow = null;
    };
  }, []);

  const copyLink = async (e) => {
    const button = e.currentTarget;
    const url = window.location.origin + window.location.pathname + projectHash(project);
    const ok = await copyText(url);
    announce(ok ? `Link to ${project.title} copied` : `Couldn't copy. The link is ${url}`);
    if (!ok) return;
    burstFrom(button);
    setCopied(true);
    window.setTimeout(() => {
      setCopied(false);
      closeRef.current();
    }, ROW_CLOSE_MS);
  };

  return (
    <li ref={liRef} className="work__item">
      <div className="swipe-acts" ref={actsRef} inert={open ? undefined : ""}>
        <a href={project.href} target="_blank" rel="noreferrer" className="swipe-act swipe-act--src">
          <ArrowUpRight size={14} />
          <span>Source</span><span className="sr-only"> (opens in a new tab)</span>
        </a>
        <button type="button" className="swipe-act swipe-act--link" onClick={copyLink}>
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" aria-hidden="true">
            <path d="M10 14L14 10 M9 7L12 4H20V12L17 15 M15 17L12 20H4V12L7 9" stroke="currentColor" strokeWidth="1.6" strokeLinecap="square" />
          </svg>
          <span>{copied ? "Copied" : "Copy link"}</span>
        </button>
      </div>
      {children}
    </li>
  );
}

/* ── Table ───────────────────────────────────────────────────────────────── */

// The filter lives in App, so the toolkit and the drawer's stack tags can set
// it too: a channel, or a stack tag picked elsewhere on the page.
export function Projects({ onOpenProject, rows = PORTFOLIO.projects, filter = ALL_WORK, setFilter }) {
  const projects = PORTFOLIO.projects;
  const handleOpen = onOpenProject || (() => undefined);
  const isOn = (c) => filter.type === "channel" && filter.value === c;

  const channels = React.useMemo(() => {
    const seen = [];
    projects.forEach((p) => { if (!seen.includes(p.domain)) seen.push(p.domain); });
    return ["All", ...seen];
  }, [projects]);

  const countFor = (c) => (c === "All" ? projects.length : projects.filter((p) => p.domain === c).length);

  // The pressed button shows the choice; the result count is spoken, so a
  // screen-reader user hears what the table now holds without hunting for it.
  const pickChannel = (c) => {
    setFilter({ type: "channel", value: c });
    const n = countFor(c);
    announce(c === "All" ? `Showing all ${n} projects` : `Showing ${n} ${c} project${n === 1 ? "" : "s"}`);
  };

  // Remounting the list on a filter change replays its short fade, which is
  // the cue that the rows below were swapped
  const listKey = `${filter.type}:${filter.value}`;

  // Swipe actions only where there is a finger and no hover
  const swipeable = React.useMemo(
    () => EFFECTS.swipe && window.matchMedia?.("(hover: none) and (pointer: coarse)").matches === true,
    []
  );

  return (
    <section id="projects" data-screen-label="Work" className="work">
      <div className="wrap">
        <SectionHeader
          index="02"
          label="Selected work"
          n={`n=${projects.length}`}
          title="Eighteen runs, seventeen shipped."
          kicker="Pick a channel to narrow the list, or open a row for the full write-up and source."
        />

        {/* Channel filter */}
        <div className="work__filters" role="group" aria-label="Filter by channel">
          {channels.map((c) => (
            <button
              key={c}
              type="button"
              onClick={() => pickChannel(c)}
              aria-pressed={isOn(c)}
              className={`chan-btn ${isOn(c) ? "on" : ""}`}
              style={c === "All" ? undefined : { "--tone": tone(c) }}
            >
              {c !== "All" && <span className="chan-btn__dot" aria-hidden="true" />}
              {c}
              <span className="chan-btn__n">{countFor(c)}</span>
            </button>
          ))}

          {/* A stack picked in the toolkit or a drawer. Pressing it again
              clears it, like any other pressed toggle. */}
          {filter.type === "stack" && (
            <button
              type="button"
              data-stack-chip
              onClick={(e) => {
                // The chip unmounts once cleared; keep focus in the group, on "All"
                e.currentTarget.parentElement.querySelector("button").focus();
                setFilter(ALL_WORK);
              }}
              aria-pressed="true"
              className="chan-btn on chan-btn--stack"
            >
              Stack · {filter.value}
              <span className="chan-btn__n">{rows.length}</span>
              <Cross size={10} />
            </button>
          )}
        </div>

        {/* Column heads */}
        <div className="row row--head" aria-hidden="true">
          <span>#</span>
          <span>Project</span>
          <span>Channel</span>
          <span className="row__note-h">Note</span>
          <span className="row__stack-h" style={{ textAlign: "right" }}>Stack</span>
          <span />
        </div>

        <ul className="work__rows" key={listKey}>
          {rows.map((p) => {
            /* Named by its own content (number, title, channel, note); the
               stack tags repeat in the drawer, so they stay out of the name. */
            const row = (
              <button
                className={`row row--item${swipeable ? " row--swipe" : ""}`}
                onClick={() => handleOpen(p)}
                aria-haspopup="dialog"
                data-project={p.n}
                style={{ "--tone": tone(p.domain) }}
              >
                <span className="row__n">{p.n}</span>
                <span className="row__title">
                  {p.title}
                  {p.status && <span className="row__status">{p.status}</span>}
                </span>
                <span className="row__chan">
                  <span className="row__dot" />
                  {p.domain}
                </span>
                <span className="row__note">{note(p)}</span>
                <span className="row__stack" aria-hidden="true">
                  {p.stack.slice(0, 3).map((s) => <span className="tag" key={s}>{s}</span>)}
                  {p.stack.length > 3 && <span className="lbl row__more">+{p.stack.length - 3}</span>}
                </span>
                <span className="row__go" aria-hidden="true"><ArrowUpRight size={13} /></span>
              </button>
            );
            return swipeable
              ? <SwipeItem key={p.n} project={p}>{row}</SwipeItem>
              : <li key={p.n}>{row}</li>;
          })}
        </ul>

        {rows.length === 0 && <p className="work__empty">No runs on that channel.</p>}
      </div>

      <style>{`
        .work { padding: var(--section-pad) 0 var(--section-end); }

        .work__filters {
          display: flex;
          gap: 6px;
          flex-wrap: wrap;
          margin-bottom: 26px;
        }

        .chan-btn {
          display: inline-flex;
          align-items: center;
          gap: 7px;
          min-height: 34px;
          padding: 0 11px;
          border: 1px solid var(--rule-soft);
          font-family: var(--mono);
          font-variation-settings: "wdth" 85, "wght" 500;
          font-size: var(--t-label);
          letter-spacing: 0.1em;
          text-transform: uppercase;
          color: var(--ink-mute);
          transition: color .2s ease, border-color .2s ease, background .2s ease, transform var(--dur-1) var(--ease-out);
        }

        .chan-btn__dot {
          width: 6px; height: 6px;
          background: var(--tone, var(--ink-mute));
          flex: none;
        }

        .chan-btn__n {
          font-size: var(--t-micro);
          padding-left: 3px;
          border-left: 1px solid currentColor;
          margin-left: 2px;
        }

        @media (hover: hover) and (pointer: fine) {
          .chan-btn:hover { color: var(--ink); border-color: var(--ink); }
        }

        /* Selected: filled solid, a change of shape as well as colour */
        .chan-btn.on {
          color: var(--bg);
          background: var(--ink);
          border-color: var(--ink);
        }

        .chan-btn:active { border-color: var(--ink); }

        /* Rows */
        .work__rows {
          list-style: none;
          margin: 0;
          padding: 0;
          animation: rows-in 240ms var(--ease) both;
        }

        @keyframes rows-in {
          from { opacity: 0; transform: translateY(4px); }
        }

        /* Each row is its own grid, so the stack column is a fixed width that
           fits the widest three 11px tags plus the +n count (316px). */
        .row {
          display: grid;
          grid-template-columns: 40px minmax(120px, 0.9fr) 104px minmax(0, 1.35fr) 320px 26px;
          gap: 18px;
          align-items: center;
          width: 100%;
          text-align: left;
          padding: 15px 10px 15px 4px;
        }

        .row--head {
          font-family: var(--mono);
          font-variation-settings: "wdth" 85, "wght" 500;
          font-size: var(--t-micro);
          letter-spacing: 0.16em;
          text-transform: uppercase;
          color: var(--ink-mute);
          padding-bottom: 9px;
          padding-top: 0;
          border-bottom: 1px solid var(--rule);
        }

        .row--item {
          position: relative;
          border-bottom: 1px solid var(--rule-hair);
          color: var(--ink);
          transition: background .22s ease;
        }

        /* The scanline: a channel-coloured bar sweeps in from the left edge,
           the way a selected trace lights up on a scope. */
        .row--item::before {
          content: "";
          position: absolute;
          left: 0; top: 0; bottom: 0;
          width: 2px;
          background: var(--tone);
          transform: scaleY(0);
          transform-origin: center;
          transition: transform .28s var(--ease);
        }

        .row--item:focus-visible { background: var(--bg-raised); }
        .row--item:focus-visible::before { transform: scaleY(1); }

        /* Hover only with a real pointer; on touch it would stay lit after a tap */
        @media (hover: hover) and (pointer: fine) {
          .row--item:hover { background: var(--bg-raised); }
          .row--item:hover::before { transform: scaleY(1); }
          .row--item:hover .row__go { color: var(--tone); transform: translate(2px, -2px); }
          .row--item:hover .row__title { color: var(--tone); }
          .row--item:hover .row__status { color: var(--accent); }
        }

        .row__n {
          font-family: var(--mono);
          font-variation-settings: "wdth" 82, "wght" 500;
          font-size: var(--t-label);
          color: var(--ink-mute);
        }

        .row__status {
          display: inline-block;
          margin-left: 10px;
          padding: 2px 6px;
          border: 1px solid var(--accent);
          color: var(--accent);
          font-family: var(--mono);
          font-variation-settings: "wdth" 82, "wght" 500;
          font-size: var(--t-micro);
          letter-spacing: 0.14em;
          text-transform: uppercase;
          vertical-align: 2px;
          white-space: nowrap;
        }

        .row__title {
          min-width: 0;
          font-family: var(--mono);
          font-variation-settings: "wdth" 85, "wght" 600;
          font-size: 15px;
          line-height: 1.4;
          letter-spacing: -0.02em;
          overflow-wrap: anywhere;
          transition: color .2s ease;
        }

        .row__chan {
          display: inline-flex;
          align-items: center;
          gap: 7px;
          font-family: var(--mono);
          font-variation-settings: "wdth" 85, "wght" 500;
          font-size: var(--t-micro);
          letter-spacing: 0.12em;
          text-transform: uppercase;
          color: var(--ink-soft);
        }

        .row__dot { width: 6px; height: 6px; background: var(--tone); flex: none; }

        .row__note {
          font-size: var(--t-small);
          line-height: 1.45;
          color: var(--ink-soft);
          overflow: hidden;
          display: -webkit-box;
          -webkit-line-clamp: 2;
          -webkit-box-orient: vertical;
        }

        .row__stack {
          display: flex;
          gap: 4px;
          flex-wrap: nowrap;
          align-items: center;
          justify-content: flex-end;
          overflow: hidden;
        }
        .row__more { font-size: var(--t-micro); color: var(--ink-mute); }

        .row__go {
          color: var(--ink-mute);
          display: inline-flex;
          justify-content: flex-end;
          transition: color .2s ease, transform .25s var(--ease);
        }

        /* Swipe actions sit under the row's right end; the row covers them
           (opaque while swiping) until it slides left. Clipped while
           swiping, so a row pulled past its edge never widens the page. */
        .work__item { position: relative; }
        .work__item[data-swipe] { overflow: clip; }
        .work__item[data-swipe] .row--item { background: var(--bg); }
        .row--swipe { touch-action: pan-y pinch-zoom; }

        .swipe-acts {
          position: absolute;
          top: 0;
          right: 0;
          bottom: 1px;
          display: flex;
          visibility: hidden;
        }

        .work__item[data-swipe] .swipe-acts { visibility: visible; }

        .swipe-act {
          width: ${ACTION_W}px;
          display: grid;
          place-content: center;
          justify-items: center;
          gap: 6px;
          opacity: 0;
          font-family: var(--mono);
          font-variation-settings: "wdth" 85, "wght" 500;
          font-size: var(--t-micro);
          letter-spacing: 0.08em;
          text-transform: uppercase;
          text-align: center;
          text-decoration: none;
        }

        .swipe-act--src { background: var(--ink); color: var(--bg); }
        .swipe-act--link { background: var(--accent); color: var(--accent-ink); }

        .work__empty {
          padding: 40px 4px;
          color: var(--ink-mute);
          font-family: var(--mono);
          font-size: var(--t-caption);
        }

        /* Below the table breakpoint the row folds onto two lines. Placement is
           explicit — implicit auto-flow with hidden children reflows wrongly. */
        @media (max-width: 1080px) {
          .row {
            grid-template-columns: 34px minmax(0, 1fr) 100px 24px;
            gap: 6px 14px;
            align-items: start;
          }
          .row__note-h, .row__stack-h, .row__stack { display: none; }

          .row--item .row__n     { grid-column: 1; grid-row: 1; padding-top: 3px; }
          .row--item .row__title { grid-column: 2; grid-row: 1; }
          .row--item .row__chan  { grid-column: 3; grid-row: 1; padding-top: 4px; }
          .row--item .row__go    { grid-column: 4; grid-row: 1; padding-top: 2px; }
          .row--item .row__note  { grid-column: 2 / 4; grid-row: 2; }
        }

        @media (max-width: 560px) {
          .row {
            grid-template-columns: 28px minmax(0, 1fr) 22px;
            gap: 5px 11px;
          }
          .row--head { display: none; }

          .row--item .row__n     { grid-column: 1; grid-row: 1; }
          .row--item .row__title { grid-column: 2; grid-row: 1; }
          .row--item .row__go    { grid-column: 3; grid-row: 1; }
          .row--item .row__chan  { grid-column: 2; grid-row: 2; padding-top: 0; }
          .row--item .row__note  { grid-column: 2; grid-row: 3; }
        }

      `}</style>
    </section>
  );
}
