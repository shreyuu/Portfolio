// Chart-recorder spine + top navigation + theme toggle

import React from "react";
import { PORTFOLIO } from "../data/portfolio.jsx";
import { Download } from "./primitives.jsx";
import { lockScroll } from "../lib/scroll-lock.js";
import "./nav.css";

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

// The drum advances on time, not on frames, so the trace runs at the same speed
// on a 60Hz, 120Hz or 180Hz display.
const SAMPLE_MS = 1000 / 60;

/** Whole samples due after `elapsed` ms. Rounded, so 60Hz frame jitter can't skip one. */
export const samplesDue = (elapsed) => Math.max(0, Math.round(elapsed / SAMPLE_MS));

// Calls onChange with the scroll position (0–1), at most once per frame. It
// writes to the DOM itself, so scrolling never re-renders React.
function useScrollFraction(onChange) {
  const latest = React.useRef(onChange);
  latest.current = onChange;
  React.useEffect(() => {
    let raf = 0;
    const read = () => {
      raf = 0;
      const h = document.documentElement;
      const max = h.scrollHeight - h.clientHeight;
      latest.current(max > 0 ? h.scrollTop / max : 0);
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
  const headRef = React.useRef(null);
  const headValRef = React.useRef(null);
  useScrollFraction((f) => {
    headRef.current.style.transform = `translateY(${f * 100}%)`;
    const val = String(Math.round(f * 100)).padStart(2, "0");
    // Writing the same text would still cost a layout
    if (headValRef.current.textContent !== val) headValRef.current.textContent = val;
  });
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

    let sampledAt = 0;

    // Read once per theme, not per frame: each read can force a style pass
    const styles = getComputedStyle(document.documentElement);
    let hair = "";
    let accent = "";
    const readColours = () => {
      hair = styles.getPropertyValue("--rule-soft").trim() || "rgba(0,0,0,.14)";
      accent = styles.getPropertyValue("--accent").trim() || "#c42e63";
    };
    readColours();

    // Axis and ticks. Drawn every frame with the trace, or once on its own
    // when motion is reduced — the graduated axis is information, not motion.
    const drawFurniture = () => {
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
      const themeObs = new MutationObserver(() => {
        readColours();
        resize();
      });
      themeObs.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme", "style"] });
      window.addEventListener("resize", resize);
      return () => {
        window.removeEventListener("resize", resize);
        themeObs.disconnect();
      };
    }

    const frame = (now) => {
      const due = Math.min(N, samplesDue(now - sampledAt));
      if (due === 0) {
        raf = requestAnimationFrame(frame);
        return;
      }
      sampledAt += due * SAMPLE_MS;
      const y = window.scrollY;
      const v = (y - lastY) / due; // px per sample
      lastY = y;

      // Normalised, clamped velocity. The pen eases toward the signal rather
      // than snapping to it, so a scroll burst leaves a readable excursion
      // instead of a one-frame spike, and settles back with a little noise.
      const target = Math.max(-1, Math.min(1, v / 30));
      for (let i = 0; i < due; i++) {
        pen += (target - pen) * 0.22;
        buf.push(pen + (Math.random() - 0.5) * 0.05);
        buf.shift();
      }

      ctx.clearRect(0, 0, w, h);
      const cx = drawFurniture();

      // The trace — newest sample at the playhead, scrolling up the drum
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
      sampledAt = performance.now() - SAMPLE_MS; // the first frame takes a sample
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
    const themeObs = new MutationObserver(() => {
      readColours();
      start();
    });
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

      {/* A full-height track, so moving the head is a transform, not a layout */}
      <div ref={headRef} className="spine__track" style={{ top: SPINE_PAD, bottom: SPINE_PAD }}>
        <div className="spine__head">
          <span className="spine__head-bar" />
          <span ref={headValRef} className="spine__head-val">00</span>
        </div>
      </div>
    </div>
  );
}

// Fallback progress bar for viewports too narrow for the spine
export function ScrollProgress() {
  const fillRef = React.useRef(null);
  useScrollFraction((f) => {
    fillRef.current.style.transform = `scaleX(${f})`;
  });
  return (
    <div className="scroll-progress" aria-hidden="true">
      <div ref={fillRef} className="scroll-progress__fill" />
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
            <span className="lbl nav-plate__sub">Data analysis × Python</span>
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
    </nav>
  );
}
