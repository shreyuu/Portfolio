// Motion lab: the interactions with no honest home on the live site, each as
// a reusable component with a working demo, plus an index of where the rest
// live on the site. Dev only (lab.html); never imported by the app.

import React, { useEffect, useRef, useState } from "react";
import { PORTFOLIO } from "../data/portfolio.jsx";
import { announce } from "../lib/announce.js";
import { prefersReducedMotion, shake } from "../lib/motion.js";
import { Loadable, Skeleton, SkeletonStyles } from "../components/skeleton.jsx";
import { Field, FieldStyles, useFieldState } from "../components/field.jsx";
import { HoldToConfirm, HoldStyles } from "../components/hold-to-confirm.jsx";
import { StackSelect, StackStyles } from "../components/stack-select.jsx";

const PROJECTS = PORTFOLIO.projects;

const INDEX = [
  ["01", "Theme switch", "Nav toggle: a circle grows from the button", "src/app.jsx (setTheme)"],
  ["02", "Connected progress", "Experience: the rail fills and nodes light as you read", "src/lib/timeline.js"],
  ["03", "Skeleton to content", "This lab: nothing on the site loads asynchronously", "src/components/skeleton.jsx"],
  ["04", "Input feedback", "Command palette (shake, clear, announce) and this lab's form", "src/components/field.jsx"],
  ["05", "Elastic overscroll", "Touch: drag a project row or the open drawer past its edge", "src/lib/motion.js (elastic)"],
  ["06", "Swipe to action", "Touch: swipe a project row left; swipe the drawer right to close", "src/lib/swipe.js"],
  ["07", "Hold to confirm", "This lab: the site has no destructive action", "src/components/hold-to-confirm.jsx"],
  ["08", "Selection toolbar", "Select text in About, Experience or a project (mouse)", "src/components/selection-toolbar.jsx"],
  ["09", "Particle burst", "Copy the email address, or a project link", "src/lib/particles.js"],
  ["10", "Multi-select stacking", "This lab: the site has no bulk actions", "src/components/stack-select.jsx"],
  ["11", "Empty state", "Command palette: search for something that isn't there", "src/components/command-palette.jsx"],
];

/* ── 03 ─────────────────────────────────────────────────────────────── */

const LOADS = { fast: 80, slow: 1200, fail: 900 };

function useFakeLoad() {
  const [status, setStatus] = useState("ready");
  const token = useRef(0);
  const timer = useRef(0);
  useEffect(() => () => clearTimeout(timer.current), []);
  const load = (mode) => {
    const mine = ++token.current;
    clearTimeout(timer.current);
    setStatus("loading");
    timer.current = setTimeout(() => {
      if (mine === token.current) setStatus(mode === "fail" ? "error" : "ready");
    }, LOADS[mode]);
  };
  return { status, load };
}

function RowSkeleton() {
  return (
    <ul className="lab-rows" aria-hidden="true">
      {PROJECTS.slice(0, 3).map((p) => (
        <li key={p.n} className="lab-row">
          <Skeleton width="2ch" height="0.9em" />
          <Skeleton width="70%" height="1.1em" />
          <Skeleton width="9ch" height="0.9em" />
        </li>
      ))}
    </ul>
  );
}

function LoadDemo() {
  const { status, load } = useFakeLoad();
  const [lastMode, setLastMode] = useState("slow");
  const run = (mode) => {
    setLastMode(mode);
    load(mode);
  };
  return (
    <>
      <div className="lab-controls" role="group" aria-label="Simulate a load">
        <button type="button" className="stamp stamp--sm" onClick={() => run("fast")}><span>Fast (80 ms)</span></button>
        <button type="button" className="stamp stamp--sm" onClick={() => run("slow")}><span>Slow (1.2 s)</span></button>
        <button type="button" className="stamp stamp--sm" onClick={() => run("fail")}><span>Fail</span></button>
      </div>
      <p className="lab-note">
        Fast never shows the skeleton (it waits 200 ms). Slow shows it for at least 500 ms, so it never blinks.
      </p>
      <Loadable status={status} label="Projects" skeleton={<RowSkeleton />} onRetry={() => run(lastMode === "fail" ? "slow" : lastMode)}>
        <ul className="lab-rows">
          {PROJECTS.slice(0, 3).map((p) => (
            <li key={p.n} className="lab-row">
              <span className="mono lab-row__n">{p.n}</span>
              <span className="lab-row__title">{p.title}</span>
              <span className="mono lab-row__meta">{p.status || p.domain}</span>
            </li>
          ))}
        </ul>
      </Loadable>
    </>
  );
}

/* ── 04 ─────────────────────────────────────────────────────────────── */

const MESSAGE_MIN = 20;
const MESSAGE_MAX = 500;
const SEND_MS = 900;
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const validators = {
  name: (v) => (v.trim().length < 2 ? "Enter your name, two characters or more." : null),
  email: (v) => {
    if (!v.trim()) return "Enter your email address.";
    return EMAIL.test(v.trim()) ? null : "That doesn\u2019t look like an email address.";
  },
  message: (v) => (v.trim().length < MESSAGE_MIN ? `Write at least ${MESSAGE_MIN} characters.` : null),
};

function FormDemo() {
  const fields = {
    name: useFieldState(validators.name),
    email: useFieldState(validators.email),
    message: useFieldState(validators.message),
  };
  const boxes = { name: useRef(null), email: useRef(null), message: useRef(null) };
  const [phase, setPhase] = useState("idle"); // idle | sending | sent | failed
  const [failNext, setFailNext] = useState(false);
  const timer = useRef(0);
  const sentRef = useRef(null);
  useEffect(() => () => clearTimeout(timer.current), []);
  useEffect(() => {
    if (phase === "sent") sentRef.current?.focus();
  }, [phase]);

  const onSubmit = (e) => {
    e.preventDefault();
    if (phase === "sending") return;
    const invalid = Object.keys(fields).filter((k) => fields[k].message);
    Object.values(fields).forEach((f) => f.touch());
    if (invalid.length) {
      const first = invalid[0];
      shake(boxes[first].current);
      document.getElementById(`lab-${first}`)?.focus();
      announce(`${invalid.length} ${invalid.length === 1 ? "field needs" : "fields need"} attention`);
      return;
    }
    setPhase("sending");
    announce("Sending");
    // Demo only: a timer stands in for the network. Nothing leaves the page.
    timer.current = setTimeout(() => {
      const failed = failNext;
      setPhase(failed ? "failed" : "sent");
      announce(failed ? "Couldn\u2019t send. Your message is still here." : "Message ready. Demo only, nothing was sent.");
    }, SEND_MS);
  };

  const reset = () => {
    Object.values(fields).forEach((f) => f.reset());
    setPhase("idle");
  };

  if (phase === "sent") {
    return (
      <div className="lab-sent" ref={sentRef} tabIndex={-1}>
        <p className="lab-sent__title">Message ready</p>
        <p className="lab-note">Demo only: it was validated and then dropped. Nothing left this page.</p>
        <button type="button" className="stamp stamp--sm" onClick={reset}><span>Write another</span></button>
      </div>
    );
  }

  const sending = phase === "sending";
  return (
    <form className="lab-form" onSubmit={onSubmit} noValidate>
      <div className="lab-form__row">
        <Field id="lab-name" label="Name" field={fields.name} autoComplete="off" boxRef={boxes.name} />
        <Field id="lab-email" label="Email" type="email" field={fields.email} autoComplete="off" boxRef={boxes.email} />
      </div>
      <Field
        id="lab-message"
        label="Message"
        multiline
        maxLength={MESSAGE_MAX}
        hint={`At least ${MESSAGE_MIN} characters.`}
        field={fields.message}
        boxRef={boxes.message}
      />
      {phase === "failed" && (
        <p className="lab-form__error">Couldn&rsquo;t send. Your message is still here, so you can try again.</p>
      )}
      <div className="lab-controls">
        <button type="submit" className="stamp stamp--solid" aria-disabled={sending || undefined}>
          <span>{sending ? "Sending\u2026" : phase === "failed" ? "Try again" : "Send"}</span>
        </button>
        <label className="lab-check">
          <input type="checkbox" checked={failNext} onChange={(e) => setFailNext(e.target.checked)} />
          <span>Make the next send fail</span>
        </label>
      </div>
    </form>
  );
}

/* ── 07 ─────────────────────────────────────────────────────────────── */

function HoldDemo() {
  const [round, setRound] = useState(0);
  const [done, setDone] = useState(false);
  return (
    <div className="lab-controls">
      <HoldToConfirm
        key={round}
        label="Hold to delete drafts"
        doneLabel="Drafts deleted"
        onConfirm={() => setDone(true)}
      />
      {done && (
        <button type="button" className="stamp stamp--sm" onClick={() => { setDone(false); setRound((r) => r + 1); }}>
          <span>Reset demo</span>
        </button>
      )}
    </div>
  );
}

/* ── 10 ─────────────────────────────────────────────────────────────── */

const STACK_ITEMS = PROJECTS.slice(0, 8).map((p) => ({
  id: p.n,
  title: p.title,
  meta: [p.domain, p.status].filter(Boolean).join(" \u00b7 "),
}));

function StackDemo() {
  const [inbox, setInbox] = useState(STACK_ITEMS);
  const [archived, setArchived] = useState([]);
  const onMove = (ids) => {
    setInbox((list) => list.filter((i) => !ids.includes(i.id)));
    setArchived((list) => [...list, ...STACK_ITEMS.filter((i) => ids.includes(i.id))]);
  };
  return (
    <>
      <StackSelect items={inbox} label="Projects to sort" targetLabel="Archive" targetCount={archived.length} onMove={onMove} />
      {archived.length > 0 && (
        <button type="button" className="stamp stamp--sm" onClick={() => { setInbox(STACK_ITEMS); setArchived([]); }}>
          <span>Restore all</span>
        </button>
      )}
    </>
  );
}

/* ── Page ───────────────────────────────────────────────────────────── */

function Demo({ n, title, why, children }) {
  return (
    <section className="lab-sec" aria-labelledby={`lab-h-${n}`}>
      <header className="lab-sec__head">
        <span className="lbl">{n}</span>
        <h2 id={`lab-h-${n}`} className="lab-sec__title">{title}</h2>
        <p className="lab-note">{why}</p>
      </header>
      {children}
    </section>
  );
}

export function Lab({ themeKey }) {
  const [theme, setTheme] = useState(() => document.documentElement.getAttribute("data-theme"));
  const flip = () => {
    const next = theme === "dark" ? "light" : "dark";
    document.documentElement.setAttribute("data-theme", next);
    try {
      localStorage.setItem(themeKey, next);
    } catch (e) {
      /* storage blocked: the choice lasts for this page only */
    }
    setTheme(next);
  };

  return (
    <main className="wrap lab">
      <SkeletonStyles />
      <FieldStyles />
      <HoldStyles />
      <StackStyles />
      <LabStyles />
      <div className="sr-only" role="status" aria-live="polite" id="sr-status" />

      <header className="lab-top">
        <p className="lbl">Dev only · not in the build</p>
        <h1 className="lab-title">Motion lab</h1>
        <p className="lab-note">
          Reusable interactions with no honest place on the portfolio yet. Same tokens, same motion system.
          Reduced motion is {prefersReducedMotion() ? "on" : "off"} in this browser.
        </p>
        <button type="button" className="stamp stamp--sm" aria-pressed={theme === "dark"} onClick={flip}>
          <span>Dark theme: {theme === "dark" ? "on" : "off"}</span>
        </button>
      </header>

      <Demo n="03" title="Skeleton to content" why="Holds the layout while data loads, then fades the content in. Errors get words and a retry.">
        <LoadDemo />
      </Demo>
      <Demo n="04" title="Real-time input feedback" why="A check as soon as a value is right; an error only after you leave the field, then live until it's fixed.">
        <FormDemo />
      </Demo>
      <Demo n="07" title="Hold to confirm" why="Hold for one second; letting go drains the bar. A tap arms it instead, and a second press confirms.">
        <HoldDemo />
      </Demo>
      <Demo n="10" title="Multi-select stacking" why="Select cards, then drag one: the selection gathers under the pointer. Escape cancels. Keyboard: arrows, Space, then the Move button.">
        <StackDemo />
      </Demo>

      <section className="lab-sec" aria-labelledby="lab-h-index">
        <header className="lab-sec__head">
          <span className="lbl">Index</span>
          <h2 id="lab-h-index" className="lab-sec__title">Where each interaction lives</h2>
        </header>
        <ol className="lab-index">
          {INDEX.map(([n, name, where, file]) => (
            <li key={n} className="lab-index__row">
              <span className="mono lab-row__n">{n}</span>
              <span className="lab-index__name">{name}</span>
              <span className="lab-index__where">{where}</span>
              <code className="mono lab-index__file">{file}</code>
            </li>
          ))}
        </ol>
      </section>
    </main>
  );
}

function LabStyles() {
  return (
    <style>{`
      .lab { padding-top: var(--s-10); padding-bottom: var(--s-16); display: grid; gap: var(--s-12); }
      .lab-top { display: grid; justify-items: start; gap: var(--s-3); }
      .lab-title { margin: 0; font-family: var(--display); font-size: var(--t-h1); line-height: 1; }
      .lab-note { margin: 0; max-width: 62ch; color: var(--ink-soft); font-size: var(--t-body-s); overflow-wrap: anywhere; }

      .lab-sec { display: grid; gap: var(--s-5); padding-top: var(--s-6); border-top: 1px solid var(--rule-soft); }
      .lab-sec__head { display: grid; gap: var(--s-2); }
      .lab-sec__title { margin: 0; font-size: var(--t-h3); }

      .lab-controls { display: flex; flex-wrap: wrap; align-items: center; gap: var(--s-3); }

      .lab-rows { display: grid; margin: 0; padding: 0; list-style: none; border-top: 1px solid var(--rule-hair); }
      .lab-row {
        display: grid;
        grid-template-columns: 3ch minmax(0, 1fr) auto;
        align-items: center;
        gap: var(--s-4);
        min-height: 56px;
        border-bottom: 1px solid var(--rule-hair);
      }
      .lab-row__n { color: var(--ink-soft); font-size: var(--t-small); }
      .lab-row__title { color: var(--ink); overflow-wrap: anywhere; }
      .lab-row__meta { color: var(--ink-soft); font-size: var(--t-micro); text-transform: uppercase; }

      .lab-form { display: grid; gap: var(--s-5); max-width: 44rem; }
      .lab-form__row { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 14rem), 1fr)); gap: var(--s-5); }
      .lab-form__error { margin: 0; color: var(--accent); font-size: var(--t-small); animation: lab-in var(--dur-2) var(--ease-out); }
      .lab-check { display: inline-flex; align-items: center; gap: var(--s-2); color: var(--ink-soft); font-size: var(--t-small); }
      .lab-check input { width: 16px; height: 16px; accent-color: var(--accent); }

      .lab-sent { display: grid; justify-items: start; gap: var(--s-3); max-width: 44rem; padding: var(--s-5); border: 1px solid var(--rule-soft); animation: lab-in var(--dur-2) var(--ease-out); }
      .lab-sent:focus { outline: none; }
      .lab-sent:focus-visible { outline: 2px solid var(--accent); outline-offset: 2px; }
      .lab-sent__title { margin: 0; font-size: var(--t-h4); color: var(--ink); }
      @keyframes lab-in { from { opacity: 0; transform: translateY(4px); } }

      .lab-index { margin: 0; padding: 0; list-style: none; }
      .lab-index__row {
        display: grid;
        grid-template-columns: 3ch minmax(0, 12rem) minmax(0, 1fr) minmax(0, 16rem);
        gap: var(--s-4);
        padding: var(--s-3) 0;
        border-bottom: 1px solid var(--rule-hair);
        font-size: var(--t-body-s);
      }
      .lab-index__name { color: var(--ink); }
      .lab-index__where { color: var(--ink-soft); }
      .lab-index__file { color: var(--ink-soft); font-size: var(--t-micro); overflow-wrap: anywhere; }
      @media (max-width: 760px) {
        .lab-index__row { grid-template-columns: 3ch minmax(0, 1fr); }
        .lab-index__where, .lab-index__file { grid-column: 2; }
      }

      @media (prefers-reduced-motion: reduce) {
        .lab-form__error, .lab-sent { animation-name: lab-fade; }
        @keyframes lab-fade { from { opacity: 0; } }
      }
    `}</style>
  );
}
