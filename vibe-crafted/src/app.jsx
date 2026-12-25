// App shell — theme management + tweaks + command palette + project detail overlay

import React from "react";
import { flushSync } from "react-dom";
import { Nav, ScrollProgress, Spine } from "./components/nav.jsx";
import { CommandPalette } from "./components/command-palette.jsx";
import {
  useTweaks,
  TweaksPanel,
  TweakSection,
  TweakRadio,
  TweakColor,
} from "./components/tweaks-panel.jsx";
import { Hero } from "./sections/hero.jsx";
import { About } from "./sections/about.jsx";
import { Projects, ProjectDetail } from "./sections/projects.jsx";
import { ExperienceSection } from "./sections/experience.jsx";
import { Contact } from "./sections/contact.jsx";
import { PORTFOLIO } from "./data/portfolio.jsx";
import { ALL_WORK, filterProjects, projectsUsing, useProjectRoute } from "./lib/work.js";
import { announce } from "./lib/announce.js";
import { useHydrated } from "./lib/hydrated.js";
import { EFFECTS, EASE_OUT, cssMs, prefersReducedMotion, revealRadius } from "./lib/motion.js";
import { SelectionToolbar } from "./components/selection-toolbar.jsx";
import { inject } from "@vercel/analytics";

const TWEAK_DEFAULTS = /*EDITMODE-BEGIN*/{
  "accent": "#c42e63",
  "accentDark": "#ff5c8a",
  "density": "comfortable",
  "fontPairing": "instrument",
  "theme": "light"
}/*EDITMODE-END*/;

function applyFontPairing(pairing) {
  const root = document.documentElement;
  const MARTIAN = '"Martian Mono", ui-monospace, "SF Mono", Menlo, monospace';
  const INSTRUMENT = '"Instrument Sans", ui-sans-serif, -apple-system, "Helvetica Neue", Arial, sans-serif';
  const pairs = {
    // Display mono + a real reading face — the default
    instrument: { display: MARTIAN, sans: INSTRUMENT, mono: MARTIAN },
    // Every word on the instrument, labels included
    all_mono:   { display: MARTIAN, sans: MARTIAN, mono: MARTIAN },
    // Quieter: sans everywhere but the measured values
    all_sans:   { display: INSTRUMENT, sans: INSTRUMENT, mono: MARTIAN },
  };
  const pair = pairs[pairing] || pairs.instrument;
  root.style.setProperty("--display", pair.display);
  root.style.setProperty("--sans", pair.sans);
  root.style.setProperty("--mono", pair.mono);
}

// "comfortable" leaves --section-pad to globals.css: an inline value on <html>
// would beat its (max-width: 720px) rule and give phones desktop spacing.
function applyDensity(density) {
  const root = document.documentElement;
  if (density === "tight") {
    root.style.setProperty("--section-pad", "72px");
  } else {
    root.style.removeProperty("--section-pad");
  }
}

// Storage can throw (SecurityError) when the browser blocks site data — the
// theme is a convenience, so fall back to not persisting it.
const THEME_KEY = "portfolio_theme";

function readSavedTheme() {
  try {
    return localStorage.getItem(THEME_KEY);
  } catch (e) {
    return null;
  }
}

function saveTheme(theme) {
  try {
    localStorage.setItem(THEME_KEY, theme);
  } catch (e) {
    /* storage unavailable — keep the in-memory choice */
  }
}

// Where the reveal grows from when the caller has no pointer position (the
// palette, a keyboard press): the nav toggle, or the middle of the screen.
function themeOrigin() {
  const box = document.querySelector(".nav-toggle")?.getBoundingClientRect();
  if (box && box.width > 0) return { x: box.left + box.width / 2, y: box.top + box.height / 2 };
  return { x: window.innerWidth / 2, y: window.innerHeight / 2 };
}

function Analytics() {
  React.useEffect(() => {
    inject({ framework: "react" });
  }, []);

  return null;
}

export function App() {
  const hydrated = useHydrated();
  const [values, setTweak] = useTweaks(TWEAK_DEFAULTS);

  // Theme state (persisted, independent of tweaks default).
  // Order: saved choice > what the pre-paint script already applied
  // (which itself respects prefers-color-scheme) > light.
  const [theme, setThemeState] = React.useState(() => {
    if (typeof document === "undefined") return "light"; // the prerender
    const saved = readSavedTheme();
    if (saved === "light" || saved === "dark") return saved;
    const applied = document.documentElement.getAttribute("data-theme");
    if (applied === "light" || applied === "dark") return applied;
    return window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
  });

  // Theme change as two page snapshots (View Transitions), composited as one
  // layer: the new theme grows as a circle from `origin` (the toggle) over
  // the old one. Transitioning colour on every element re-styled ~1,500 nodes
  // a frame and dropped to ~15fps on a slow CPU; the snapshot holds 60fps.
  // No API, reduced motion or a hidden tab (which renders no frames for the
  // transition to wait on): the switch is instant.
  const activeTransition = React.useRef(null);
  // The theme the last request asked for. During a transition React state
  // lags a frame or two behind (the old page is being captured), so a quick
  // second click must toggle from here, not from the rendered theme.
  const targetTheme = React.useRef(theme);
  const setTheme = React.useCallback((nextTheme, origin) => {
    if (nextTheme === targetTheme.current) return;
    targetTheme.current = nextTheme;
    saveTheme(nextTheme);
    // Applies the latest target, not this call's: a transition's update can
    // run after a quicker second toggle has already landed
    const apply = () => flushSync(() => setThemeState(targetTheme.current));
    const canAnimate = typeof document.startViewTransition === "function" && document.visibilityState === "visible";
    // A toggle mid-reveal lands at once rather than stacking a second circle
    if (prefersReducedMotion() || !canAnimate || activeTransition.current) {
      activeTransition.current?.skipTransition();
      apply();
      return;
    }
    const root = document.documentElement;
    const { x, y } = origin || themeOrigin();
    if (EFFECTS.themeReveal) root.setAttribute("data-theme-reveal", "");
    const transition = document.startViewTransition(apply);
    activeTransition.current = transition;
    transition.ready.then(() => {
      if (!EFFECTS.themeReveal) return;
      const r = revealRadius(x, y, window.innerWidth, window.innerHeight);
      root.animate(
        { clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${r}px at ${x}px ${y}px)`] },
        { duration: cssMs("--dur-theme", 560), easing: EASE_OUT, pseudoElement: "::view-transition-new(root)" }
      );
    }).catch(() => {}); // skipped by a second toggle: expected, not an error
    transition.finished.finally(() => {
      if (activeTransition.current !== transition) return;
      activeTransition.current = null;
      root.removeAttribute("data-theme-reveal");
    });
  }, []);

  const toggleTheme = React.useCallback(
    (origin) => setTheme(targetTheme.current === "dark" ? "light" : "dark", origin),
    [setTheme]
  );

  // Apply theme attribute and accent before paint (layout effects), so the
  // view transition's "after" snapshot already has the new theme
  React.useLayoutEffect(() => {
    document.documentElement.setAttribute("data-theme", theme);
  }, [theme]);

  React.useLayoutEffect(() => {
    const accent = theme === "dark" ? values.accentDark : values.accent;
    document.documentElement.style.setProperty("--accent", accent);
  }, [values.accent, values.accentDark, theme]);

  // Reveal-on-scroll only hides content once the app is running (the class
  // enables it). Without this the page is blank if the bundle fails. Runs after
  // every Reveal's own layout effect, so what is on screen never blinks out.
  React.useLayoutEffect(() => {
    document.documentElement.classList.add("js");
  }, []);

  // Apply font pairing
  React.useEffect(() => {
    applyFontPairing(values.fontPairing);
  }, [values.fontPairing]);

  // Apply density
  React.useEffect(() => {
    applyDensity(values.density);
  }, [values.density]);

  // Command palette state
  const [cmdkOpen, setCmdkOpen] = React.useState(false);

  // Project detail overlay, kept in the URL (#work/<slug>) so it can be linked
  const { active: activeProject, open: openProject, swap: swapProject, close: closeRoute } = useProjectRoute();
  // Stable, so the drawer's focus effect doesn't re-run on every App render.
  // Takes no arguments: an onClick event must never reach closeRoute as `to`.
  const closeProject = React.useCallback(() => closeRoute(), [closeRoute]);

  // The work table's filter, lifted here so the toolkit and the drawer can set it
  const [workFilter, setWorkFilter] = React.useState(ALL_WORK);
  const visibleWork = React.useMemo(
    () => filterProjects(PORTFOLIO.projects, workFilter),
    [workFilter]
  );

  // A stack tag (toolkit or drawer) narrows the table to the projects using it
  const showStack = React.useCallback((tag) => {
    setWorkFilter({ type: "stack", value: tag });
    if (activeProject) closeRoute("#projects");
    const n = projectsUsing(PORTFOLIO.projects, tag).length;
    announce(`Showing ${n} project${n === 1 ? "" : "s"} that use ${tag}`);
    requestAnimationFrame(() => {
      document.getElementById("projects")?.scrollIntoView({ block: "start" });
      document.querySelector("[data-stack-chip]")?.focus({ preventScroll: true });
    });
  }, [activeProject, closeRoute]);

  // The prerendered page can't know the visitor's theme; its labels say light
  const shownTheme = hydrated ? theme : "light";

  return (
    <>
      <a href="#main" className="skip-link mono">Skip to content</a>
      <ScrollProgress />
      <Spine />
      <Nav theme={shownTheme} toggleTheme={toggleTheme} openCmdK={() => setCmdkOpen(true)} />

      {/* tabIndex -1: the skip link moves focus here, not just the scroll */}
      <main id="main" tabIndex={-1}>
        <Hero onOpenProject={openProject} />
        <About onShowStack={showStack} />
        <Projects
          rows={visibleWork}
          filter={workFilter}
          setFilter={setWorkFilter}
          onOpenProject={openProject}
        />
        <ExperienceSection />
        <Contact />
      </main>

      <SelectionToolbar />

      <ProjectDetail
        project={activeProject}
        onClose={closeProject}
        sequence={visibleWork}
        onStep={swapProject}
        onShowStack={showStack}
      />

      <CommandPalette
        open={cmdkOpen}
        setOpen={setCmdkOpen}
        theme={shownTheme}
        toggleTheme={toggleTheme}
        openProject={openProject}
      />

      {/* Read DEV here, so the build drops the panel and its controls */}
      {import.meta.env.DEV && (
        <TweaksPanel title="Tweaks">
          <TweakSection label="Density" />
          <TweakRadio
            label="Section spacing"
            value={values.density}
            options={[
              { value: "comfortable", label: "Comfy" },
              { value: "tight", label: "Tight" },
            ]}
            onChange={(v) => setTweak("density", v)}
          />

          <TweakSection label="Typography" />
          <TweakRadio
            label="Font pairing"
            value={values.fontPairing}
            options={[
              { value: "instrument", label: "Instrument" },
              { value: "all_mono", label: "All-Mono" },
              { value: "all_sans", label: "All-Sans" },
            ]}
            onChange={(v) => setTweak("fontPairing", v)}
          />

          <TweakSection label="Colour" />
          <TweakColor
            label="Accent (light)"
            value={values.accent}
            onChange={(v) => setTweak("accent", v)}
          />
          <TweakColor
            label="Accent (dark)"
            value={values.accentDark}
            onChange={(v) => setTweak("accentDark", v)}
          />
          <TweakRadio
            label="Theme"
            value={theme}
            options={[
              { value: "light", label: "Light" },
              { value: "dark", label: "Dark" },
            ]}
            onChange={setTheme}
          />
        </TweaksPanel>
      )}

      {/* The one polite live region; src/lib/announce.js writes into it */}
      <p id="sr-status" className="sr-only" role="status" aria-live="polite" aria-atomic="true" />

      <Analytics />
    </>
  );
}
