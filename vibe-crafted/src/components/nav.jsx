// Chart-recorder spine + top navigation + theme toggle

import React from "react";
import { PORTFOLIO } from "../data/portfolio.jsx";
import { Download } from "./primitives.jsx";
import { lockScroll } from "../lib/scroll-lock.js";

// Vertical event labels are ~64px tall and centred on their mark, so the
// plotting band is inset top and bottom to keep the first and last readable.
const SPINE_PAD = 56;

const SECTIONS = [
  { id: "top",        label: "Origin" },
  { id: "about",      label: "About" },
  { id: "projects",   label: "Work" },
  { id: "experience", label: "Trajectory" },
  { id: "contact",    label: "Contact" },
];

// The spine is only displayed from this width up (see `.spine` in
// globals.css); below it the recorder has nothing to draw into.
const SPINE_QUERY = "(min-width: 1180px)";

// Each sample carries ±0.025 of deliberate noise, so "at rest" means inside
// that band, not zero. A little headroom keeps float error from holding the
// loop open.
const NOISE_FLOOR = 0.03;
const PEN_AT_REST = 0.005;

/**
 * Has the recorder gone quiet enough to stop drawing until the next scroll?
 *
 * `buf` is the rolling window of the last N pen positions (−1…1, newest last)
 * and `pen` is the current pen offset. Returning true pauses the rAF loop: the
 * canvas keeps its last frame, and the next scroll event starts it again.
 *
 * Settled = the pen has come back to rest and every sample still on the drum
 * is noise. From then on each frame would draw the same flat line, so holding
 * the last one looks identical and costs nothing. A scroll burst therefore
 * runs the loop for about three seconds (the drum's length), then it sleeps.
 */
export function hasTraceSettled(buf, pen) {
  if (Math.abs(pen) > PEN_AT_REST) return false;
  return buf.every((v) => Math.abs(v) < NOISE_FLOOR);
}

// Scroll position as 0–100, read at most once per frame
function useScrollPercent() {
  const [pct, setPct] = React.useState(0);
  React.useEffect(() => {
    let raf = 0;
    const read = () => {
      raf = 0;
      const h = document.documentElement;
      const max = h.scrollHeight - h.clientHeight;
      setPct(max > 0 ? (h.scrollTop / max) * 100 : 0);
    };
    const schedule = () => {
      if (!raf) raf = requestAnimationFrame(read);
    };
    read();
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
    };
  }, []);
  return pct;
}

/**
 * Spine — the page's signature.
 *
 * A strip-chart recorder in the left gutter. The trace is a real recording:
 * each animation frame it samples how fast you are scrolling and pushes that
 * onto a rolling buffer, so the waveform you see is a plot of your own
 * movement through the page. Section boundaries are annotated at their true
 * document offsets, and the playhead reads out how far through you are.
 *
 * The recorder only runs while it can be seen: from SPINE_QUERY up, in a
 * visible tab, and (once hasTraceSettled says so) only while you scroll.
 * Under prefers-reduced-motion the trace is not recorded at all — the axis,
 * the events, and the numeric readout carry the same information statically.
 */
export function Spine() {
  const canvasRef = React.useRef(null);
  const sectionTops = React.useRef([]);
  const pct = useScrollPercent();
  const [marks, setMarks] = React.useState([]);
  const [activeId, setActiveId] = React.useState("top");

  // Measure where each section actually sits in the document, again whenever
  // the page changes height (fonts settling, a module list opening).
  React.useEffect(() => {
    const measure = () => {
      const docH = document.documentElement.scrollHeight;
      const found = SECTIONS.map((s) => {
        const el = document.getElementById(s.id);
        return el ? { ...s, top: el.getBoundingClientRect().top + window.scrollY } : null;
      }).filter(Boolean);
      sectionTops.current = found;
      setMarks(found.map((s) => ({ ...s, at: Math.min(1, Math.max(0, s.top / docH)) })));
    };
    measure();
    const main = document.getElementById("main");
    const ro = typeof ResizeObserver !== "undefined" && main ? new ResizeObserver(measure) : null;
    ro?.observe(main);
    window.addEventListener("resize", measure);
    return () => {
      ro?.disconnect();
      window.removeEventListener("resize", measure);
    };
  }, []);

  // Which section is under the top third of the viewport — from the cached
  // offsets, so scrolling costs no layout reads.
  React.useEffect(() => {
    let raf = 0;
    const read = () => {
      raf = 0;
      const line = window.scrollY + window.innerHeight * 0.3;
      let current = SECTIONS[0].id;
      for (const s of sectionTops.current) {
        if (s.top <= line) current = s.id;
      }
      setActiveId(current);
    };
    const schedule = () => {
      if (!raf) raf = requestAnimationFrame(read);
    };
    read();
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
    };
  }, []);

  // The recording itself
  React.useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const wide = window.matchMedia(SPINE_QUERY);

    const N = 160;
    const buf = new Array(N).fill(0);
    let lastY = window.scrollY;
    let pen = 0; // the pen has inertia — it ramps toward the signal and decays
    let raf = 0;
    let running = false;
    let w = 0;
    let h = 0;

    const styles = getComputedStyle(document.documentElement);

    // Axis and ticks. Drawn every frame with the trace, or once on its own
    // when motion is reduced — the graduated axis is information, not motion.
    const drawFurniture = () => {
      const hair = styles.getPropertyValue("--rule-soft").trim() || "rgba(0,0,0,.14)";
      const cx = w * 0.52;
      ctx.strokeStyle = hair;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(cx + 0.5, 0);
      ctx.lineTo(cx + 0.5, h);
      ctx.stroke();

      for (let i = 0; i <= 10; i++) {
        const ty = Math.round((i / 10) * h) + 0.5;
        ctx.beginPath();
        ctx.moveTo(cx - (i % 5 === 0 ? 6 : 3), ty);
        ctx.lineTo(cx + (i % 5 === 0 ? 6 : 3), ty);
        ctx.stroke();
      }
      return cx;
    };

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = canvas.clientWidth;
      h = canvas.clientHeight;
      canvas.width = w * dpr;
      canvas.height = h * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      if (reduced) {
        ctx.clearRect(0, 0, w, h);
        drawFurniture();
      }
    };
    resize();

    if (reduced) {
      // The axis colours follow the theme, so redraw it when the theme flips
      const themeObs = new MutationObserver(resize);
      themeObs.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme", "style"] });
      window.addEventListener("resize", resize);
      return () => {
        window.removeEventListener("resize", resize);
        themeObs.disconnect();
      };
    }

    const frame = () => {
      const y = window.scrollY;
      const v = y - lastY;
      lastY = y;

      // Normalised, clamped velocity. The pen eases toward the signal rather
      // than snapping to it, so a scroll burst leaves a readable excursion
      // instead of a one-frame spike, and settles back with a little noise.
      const target = Math.max(-1, Math.min(1, v / 30));
      pen += (target - pen) * 0.22;
      buf.push(pen + (Math.random() - 0.5) * 0.05);
      buf.shift();

      ctx.clearRect(0, 0, w, h);
      const cx = drawFurniture();

      // The trace — newest sample at the playhead, scrolling up the drum
      const accent = styles.getPropertyValue("--accent").trim() || "#c42e63";
      ctx.strokeStyle = accent;
      ctx.lineWidth = 1.3;
      ctx.globalAlpha = 0.9;
      ctx.beginPath();
      for (let i = 0; i < N; i++) {
        const ty = (i / (N - 1)) * h;
        const tx = cx + buf[i] * (w * 0.36);
        if (i === 0) ctx.moveTo(tx, ty);
        else ctx.lineTo(tx, ty);
      }
      ctx.stroke();
      ctx.globalAlpha = 1;

      if (hasTraceSettled(buf, pen)) {
        running = false; // idle: hold the last frame until the next scroll
        return;
      }
      raf = requestAnimationFrame(frame);
    };

    const start = () => {
      if (running || !wide.matches || document.hidden) return;
      running = true;
      raf = requestAnimationFrame(frame);
    };
    const stop = () => {
      running = false;
      cancelAnimationFrame(raf);
    };
    const onVisibility = () => (document.hidden ? stop() : start());
    const onWidth = () => {
      if (!wide.matches) return stop();
      resize();
      start();
    };
    // Resizing clears the canvas, and a theme change recolours it: either
    // way a sleeping recorder has to draw again.
    const redraw = () => {
      resize();
      start();
    };
    const themeObs = new MutationObserver(start);
    themeObs.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme", "style"] });

    window.addEventListener("resize", redraw);
    window.addEventListener("scroll", start, { passive: true });
    document.addEventListener("visibilitychange", onVisibility);
    wide.addEventListener("change", onWidth);
    start();

    return () => {
      stop();
      themeObs.disconnect();
      window.removeEventListener("resize", redraw);
      window.removeEventListener("scroll", start);
      document.removeEventListener("visibilitychange", onVisibility);
      wide.removeEventListener("change", onWidth);
    };
  }, []);

  return (
    <div className="spine" aria-hidden="true">
      <canvas ref={canvasRef} className="spine__trace" />

      {marks.map((m) => (
        <div
          key={m.id}
          className={`spine__evt ${activeId === m.id ? "on" : ""}`}
          style={{ top: `calc(${SPINE_PAD}px + ${m.at} * (100% - ${SPINE_PAD * 2}px))` }}
        >
          <span className="spine__tick" />
          <span className="spine__evt-lbl">{m.label}</span>
        </div>
      ))}

      <div className="spine__head" style={{ top: `calc(${SPINE_PAD}px + ${pct / 100} * (100% - ${SPINE_PAD * 2}px))` }}>
        <span className="spine__head-bar" />
        <span className="spine__head-val">{String(Math.round(pct)).padStart(2, "0")}</span>
      </div>
    </div>
  );
}

// Fallback progress bar for viewports too narrow for the spine
export function ScrollProgress() {
  const pct = useScrollPercent();
  return (
    <div className="scroll-progress" aria-hidden="true">
      <div className="scroll-progress__fill" style={{ transform: `scaleX(${pct / 100})` }} />
    </div>
  );
}

export function ThemeToggle({ theme, toggleTheme }) {
  const isDark = theme === "dark";
  // A pointer press reveals from the pointer; a keyboard press (no position,
  // detail 0) lets App start it from the toggle's centre
  const toggle = (e) => {
    const fromPointer = e.detail > 0 && (e.clientX || e.clientY);
    toggleTheme(fromPointer ? { x: e.clientX, y: e.clientY } : undefined);
  };
  return (
    <button
      type="button"
      onClick={toggle}
      aria-label={`${isDark ? "Dark" : "Light"} theme, switch to ${isDark ? "light" : "dark"}`}
      className="lbl nav-ctl nav-toggle"
    >
      {/* Gain meter: two bars, the lit one is the active mode. The word
          beside it says the same thing for anyone who can't tell the bars. */}
      <span className="nav-toggle__meter" aria-hidden="true">
        <span className={isDark ? "" : "on"} />
        <span className={isDark ? "on" : ""} />
      </span>
      <span className="nav-toggle__txt">{isDark ? "Dark" : "Light"}</span>
    </button>
  );
}

export function Nav({ theme, toggleTheme, openCmdK }) {
  const [scrolled, setScrolled] = React.useState(false);
  const [menuOpen, setMenuOpen] = React.useState(false);
  const burgerRef = React.useRef(null);

  // Escape and the burger hand focus back to the burger; a menu link does not,
  // so the browser can carry focus on to the section it jumps to.
  const closeMenu = React.useCallback((restoreFocus) => {
    setMenuOpen(false);
    if (restoreFocus) burgerRef.current?.focus();
  }, []);

  React.useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  // While the menu covers the page, the page behind it is inert so Tab cannot
  // wander into content the reader can't see.
  React.useEffect(() => {
    if (!menuOpen) return;
    const main = document.getElementById("main");
    const unlock = lockScroll();
    main?.setAttribute("inert", "");
    const onKey = (e) => e.key === "Escape" && closeMenu(true);
    window.addEventListener("keydown", onKey);
    // Above 940px CSS hides the menu and the burger; close it there (e.g. a
    // tablet rotating) so the page isn't left inert with no way out.
    const wide = window.matchMedia("(min-width: 941px)");
    const onWide = (e) => e.matches && closeMenu(false);
    wide.addEventListener("change", onWide);
    return () => {
      unlock();
      main?.removeAttribute("inert");
      window.removeEventListener("keydown", onKey);
      wide.removeEventListener("change", onWide);
    };
  }, [menuOpen, closeMenu]);

  const items = [
    { href: "#about", label: "About" },
    { href: "#projects", label: "Work" },
    { href: "#experience", label: "Trajectory" },
    { href: "#contact", label: "Contact" },
  ];

  return (
    <nav className={`nav${scrolled ? " is-scrolled" : ""}`} aria-label="Main">
      <div className="wrap nav__bar">

        {/* Nameplate */}
        <a href="#top" className="nav__home">
          <svg width="22" height="22" viewBox="0 0 64 64" aria-hidden="true" style={{ flex: "none" }}>
            <path d="M4 42 L17 42 L23 18 L32 54 L41 10 L47 42 L60 42" fill="none"
              stroke="var(--accent)" strokeWidth="5" strokeLinecap="square" strokeLinejoin="miter" />
          </svg>
          <span className="nav-plate">
            <span className="mono nav-plate__name">Shreyash Meshram</span>
            <span className="lbl nav-plate__sub">Data science × Python</span>
          </span>
        </a>

        <ul className="nav-links">
          {items.map((it) => (
            <li key={it.href}>
              <a href={it.href} className="lbl nav-link">{it.label}</a>
            </li>
          ))}
        </ul>

        <div className="nav__ctls">
          <button
            type="button"
            onClick={openCmdK}
            aria-label="Query, open the command palette"
            aria-keyshortcuts="Meta+K Control+K"
            className="lbl nav-ctl cmdk-trigger"
          >
            <span>Query</span>
            <kbd className="nav-kbd">⌘K</kbd>
          </button>

          <a href={PORTFOLIO.resume} download className="stamp stamp--sm" aria-label="CV, download PDF">
            <span>CV</span>
            <Download size={11} />
          </a>

          <ThemeToggle theme={theme} toggleTheme={toggleTheme} />

          <button
            type="button"
            ref={burgerRef}
            onClick={() => (menuOpen ? closeMenu(true) : setMenuOpen(true))}
            aria-label={menuOpen ? "Close menu" : "Open menu"}
            aria-expanded={menuOpen}
            aria-controls="mobile-menu"
            className={`nav-ctl nav-burger${menuOpen ? " is-open" : ""}`}
          >
            <span />
            <span />
          </button>
        </div>
      </div>

      {/* Mobile menu. Inert while closed, so its links leave the tab order and
          the accessibility tree together. */}
      <div
        id="mobile-menu"
        className={`nav-mobile${menuOpen ? " open" : ""}`}
        inert={menuOpen ? undefined : ""}
      >
        <div className="nav-mobile__inner">
          <ul className="nav-mobile__list">
            {items.map((it, i) => (
              <li key={it.href}>
                <a
                  href={it.href}
                  onClick={() => closeMenu(false)}
                  className="display nav-mobile__link"
                  style={{ "--i": i }}
                >
                  <span className="lbl nav-mobile__idx">{String(i + 1).padStart(2, "0")}</span>
                  {it.label}
                </a>
              </li>
            ))}
          </ul>
          <a
            href={PORTFOLIO.resume}
            download
            onClick={() => closeMenu(false)}
            className="stamp stamp--hot nav-mobile__cv"
          >
            <span>Download CV (PDF)</span>
            <Download size={12} />
          </a>
        </div>
      </div>

      <style>{`
        .nav {
          position: fixed;
          top: 0; left: 0; right: 0;
          z-index: var(--z-nav);
          padding: 12px 0;
          border-bottom: 1px solid transparent;
          transition: background-color var(--dur-3) ease, border-color var(--dur-3) ease;
        }

        /* Solid once scrolled, not frosted. A translucent bar let the page
           under it pull the muted labels below 4.5:1, and a blur repaints on
           every scrolled frame. Never put backdrop-filter (or filter,
           transform) on .nav itself: it becomes the containing block for
           the fixed menu inside it, and the full-screen menu shrinks to the
           bar's 62px. */
        .nav.is-scrolled {
          background-color: var(--bg);
          border-bottom-color: var(--rule-hair);
        }

        .nav__bar {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: var(--s-5);
        }

        .nav__home {
          display: inline-flex;
          align-items: center;
          gap: 10px;
          min-width: 0;
          text-decoration: none;
        }

        .nav-plate {
          display: flex;
          flex-direction: column;
          line-height: 1.25;
          min-width: 0;
        }

        .nav-plate__name {
          font-size: 11.5px;
          font-variation-settings: "wdth" 85, "wght" 600;
          letter-spacing: -0.01em;
          white-space: nowrap;
        }

        .nav-plate__sub {
          font-size: var(--t-micro);
          letter-spacing: 0.14em;
          white-space: nowrap;
        }

        .nav-links {
          display: flex;
          gap: 26px;
          margin: 0;
          padding: 0;
          list-style: none;
        }

        .nav-link {
          text-decoration: none;
          transition: color var(--dur-2) ease;
        }

        .nav__ctls {
          display: flex;
          align-items: center;
          gap: var(--s-2);
          flex: none;
        }

        /* Every control in the bar shares one height and one hairline */
        .nav-ctl {
          display: inline-flex;
          align-items: center;
          justify-content: center;
          gap: var(--s-2);
          min-height: var(--control-h-sm);
          padding: 0 11px;
          border: 1px solid var(--rule-soft);
          color: var(--ink);
          transition: border-color var(--dur-2) ease, color var(--dur-2) ease, transform var(--dur-1) var(--ease-out);
        }

        .nav-kbd {
          font-family: var(--mono);
          font-size: var(--t-micro);
          font-variation-settings: "wdth" 80, "wght" 500;
          letter-spacing: 0.04em;
          line-height: 1.4;
          padding: 1px 5px;
          border: 1px solid var(--rule-soft);
          color: var(--ink);
        }

        /* Room for the longer word, so the controls to its left don't jump
           one character on every theme change */
        .nav-toggle__txt { display: inline-block; min-width: calc(5ch + 5 * 0.16em); text-align: left; }

        .nav-toggle__meter {
          display: inline-flex;
          gap: 2px;
          align-items: flex-end;
        }

        /* The lit bar rises to full height on the spring as the theme
           flips; the other drops back. Grown from the baseline, like a
           level meter. */
        .nav-toggle__meter > span {
          width: 3px;
          background: var(--rule-soft);
          transform: scaleY(0.62);
          transform-origin: bottom;
          transition: background var(--dur-3) ease, transform var(--dur-spring) var(--spring);
        }

        .nav-toggle__meter > span.on { transform: none; }

        .nav-toggle__meter > span:first-child { height: 9px; }
        .nav-toggle__meter > span:last-child { height: 13px; }
        .nav-toggle__meter > span.on { background: var(--accent); }

        .nav-burger {
          display: none;
          width: var(--control-h-sm);
          padding: 0;
          flex-direction: column;
          gap: 4px;
        }

        .nav-burger > span {
          display: block;
          width: 15px;
          height: 1.5px;
          background: currentColor;
          transition: transform .25s var(--ease);
        }

        .nav-burger.is-open > span:first-child { transform: translateY(2.75px) rotate(45deg); }
        .nav-burger.is-open > span:last-child { transform: translateY(-2.75px) rotate(-45deg); }

        @media (hover: hover) and (pointer: fine) {
          .nav-link:hover { color: var(--accent); }
          .nav-ctl:hover { border-color: var(--ink); }
        }

        .nav-ctl:active { border-color: var(--ink); }

        /* Mobile menu: a full-viewport sheet under the bar. Auto margins on
           the inner block centre it when there is room and fall back to
           top-aligned scrolling when there is not (a phone on its side), so
           no link is ever pushed above the top edge out of reach. */
        .nav-mobile {
          position: fixed;
          inset: 0;
          z-index: -1;
          display: flex;
          flex-direction: column;
          overflow-y: auto;
          overscroll-behavior: contain;
          padding:
            calc(var(--nav-h) + var(--s-4) + env(safe-area-inset-top))
            clamp(20px, 6vw, 48px)
            calc(var(--s-8) + env(safe-area-inset-bottom));
          background: var(--bg);
          opacity: 0;
          pointer-events: none;
          transition: opacity 240ms ease;
        }

        .nav-mobile.open { opacity: 1; pointer-events: auto; }

        .nav-mobile__inner { margin-block: auto; }

        .nav-mobile__list {
          list-style: none;
          margin: 0;
          padding: 0;
          display: grid;
          gap: var(--s-1);
        }

        .nav-mobile__link {
          display: flex;
          align-items: baseline;
          gap: 14px;
          padding: 10px 0;
          border-bottom: 1px solid var(--rule-hair);
          /* Capped by height too: a phone on its side has width to spare and
             no height, and the last link fell below the fold */
          font-size: clamp(26px, min(8vw, 8vh), 46px);
          font-size: clamp(26px, min(8vw, 8svh), 46px);
          font-variation-settings: "wdth" 80, "wght" 600;
          line-height: 1.05;
          color: var(--ink);
          text-decoration: none;
          opacity: 0;
          transform: translateY(12px);
          transition:
            transform 380ms var(--ease) calc(70ms + var(--i) * 55ms),
            opacity 320ms ease calc(70ms + var(--i) * 55ms);
        }

        .nav-mobile.open .nav-mobile__link { opacity: 1; transform: none; }

        .nav-mobile__idx { color: var(--accent); font-size: var(--t-micro); }

        .nav-mobile__cv {
          margin-top: 34px;
          opacity: 0;
          transition: opacity 340ms ease 330ms;
        }

        .nav-mobile.open .nav-mobile__cv { opacity: 1; }

        @media (max-height: 500px) {
          .nav-mobile__link { padding: 6px 0; }
          .nav-mobile__cv { margin-top: var(--s-4); }
        }

        /* Below this the plate would collide with the controls */
        @media (max-width: 620px) {
          .nav-plate__sub { display: none; }
          .nav-toggle__txt { display: none; }
        }

        @media (max-width: 344px) {
          .nav-plate__name { display: none; }
        }

        @media (max-width: 940px) {
          .nav-links { display: none; }
          .cmdk-trigger { display: none; }
          .nav-burger { display: inline-flex; }
        }

        @media (min-width: 941px) {
          .nav-mobile { display: none; }
        }
      `}</style>
    </nav>
  );
}
