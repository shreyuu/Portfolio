// Command Palette (⌘K / Ctrl+K) — keyboard-first navigation

import React from "react";
import { PORTFOLIO } from "../data/portfolio.jsx";
import { copyText } from "../lib/clipboard.js";
import { announce } from "../lib/announce.js";
import { lockScroll } from "../lib/scroll-lock.js";
import { burstFrom } from "../lib/particles.js";
import { shake } from "../lib/motion.js";
import { Cross } from "./primitives.jsx";

// An empty axis with a flat trace: no signal for this query
function NoSignal() {
  return (
    <svg className="cmdk-empty__icon" width="44" height="28" viewBox="0 0 44 28" fill="none" aria-hidden="true">
      <path d="M2 2V26H42" stroke="currentColor" strokeWidth="1.2" strokeLinecap="square" />
      <path d="M6 18H14L17 18L20 18H38" stroke="var(--accent)" strokeWidth="1.4" strokeLinecap="square" strokeDasharray="2 3" />
    </svg>
  );
}

// How long a result (e.g. "Email address copied") stays in the footer before
// the palette closes itself.
const NOTICE_MS = 900;

// Lights the part of a label that matched the query, so it's clear why a
// result is listed (a match found only in a project's stack lights nothing)
function Highlight({ text, query }) {
  const q = query.trim();
  const at = q ? text.toLowerCase().indexOf(q.toLowerCase()) : -1;
  if (at < 0) return text;
  return <>{text.slice(0, at)}<mark>{text.slice(at, at + q.length)}</mark>{text.slice(at + q.length)}</>;
}

function buildCommands({ toggleTheme, theme, openProject, setOpen, notify }) {
  const p = PORTFOLIO || {};
  const sections = [
    { id: "top", label: "Top", section: "Section" },
    { id: "about", label: "About", section: "Section" },
    { id: "projects", label: "Work", section: "Section" },
    { id: "experience", label: "Trajectory", section: "Section" },
    { id: "contact", label: "Contact", section: "Section" },
  ];

  const navCmds = sections.map((s) => ({
    id: `nav-${s.id}`,
    icon: "GO",
    label: `Jump to ${s.label}`,
    section: "Navigate",
    run: () => {
      document.getElementById(s.id)?.scrollIntoView({ behavior: "smooth", block: "start" });
      setOpen(false);
    },
  }));

  const projectCmds = (p.projects || []).map((proj) => ({
    id: `proj-${proj.n}`,
    icon: proj.n,
    label: proj.title,
    section: "Open Project",
    // Searched, not shown: "pytorch" or "vision" finds the projects using it
    keywords: [proj.domain, ...proj.stack].join(" "),
    run: () => {
      openProject(proj);
      setOpen(false);
    },
  }));

  // Contact actions lead: they are what a visitor most often opens the
  // palette to do, so they sit above navigation and the project list.
  const actionCmds = [
    {
      id: "copy-email",
      icon: "@",
      label: "Copy email address",
      section: "Action",
      run: async () => {
        const ok = await copyText(p.email || "");
        if (ok) burstFrom(document.getElementById("cmdk-opt-copy-email"));
        notify(ok ? "Email address copied" : `Couldn't copy. The address is ${p.email}`);
        // A failure stays open, so the address in the footer can be read
        if (ok) window.setTimeout(() => setOpen(false), NOTICE_MS);
      },
    },
    {
      id: "open-cv",
      icon: "EXT",
      label: "Open CV",
      section: "Action",
      run: () => {
        try {
          window.open(p.resume, "_blank", "noopener");
        } catch (e) {
          console.error("Failed to open CV:", e);
        }
        setOpen(false);
      },
    },
    {
      id: "open-linkedin",
      icon: "EXT",
      label: "Open LinkedIn",
      section: "Action",
      run: () => {
        window.open(p.linkedin, "_blank", "noopener");
        setOpen(false);
      },
    },
    {
      id: "open-github",
      icon: "EXT",
      label: "Open GitHub profile",
      section: "Action",
      run: () => {
        window.open(p.github, "_blank", "noopener");
        setOpen(false);
      },
    },
    {
      id: "theme-toggle",
      icon: "TH",
      label: `Toggle theme — ${theme === "dark" ? "Light" : "Dark"}`,
      section: "Action",
      run: () => {
        toggleTheme();
        setOpen(false);
      },
    },
  ];

  return [...actionCmds, ...navCmds, ...projectCmds];
}

export function CommandPalette({ open, setOpen, theme, toggleTheme, openProject }) {
  const [query, setQuery] = React.useState("");
  const [selectedIdx, setSelectedIdx] = React.useState(0);
  const [notice, setNotice] = React.useState("");
  const inputRef = React.useRef(null);
  const fieldRef = React.useRef(null);
  const listRef = React.useRef(null);
  const shellRef = React.useRef(null);

  const notify = React.useCallback((message) => {
    setNotice(message);
    announce(message);
  }, []);

  const commands = React.useMemo(
    () => buildCommands({ toggleTheme, theme, openProject, setOpen, notify }),
    [theme, openProject, toggleTheme, setOpen, notify]
  );

  const filtered = React.useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return commands;
    return commands.filter((c) =>
      `${c.label} ${c.section || ""} ${c.keywords || ""}`.toLowerCase().includes(q)
    );
  }, [commands, query]);

  // Reset selection when filter changes
  React.useEffect(() => {
    setSelectedIdx(0);
  }, [query, open]);

  // Results coming back after an empty search re-enter in a short stagger,
  // so the list reads as restored rather than swapped. Only then: typing
  // through results, or opening the palette, stays instant. A layout effect,
  // so the attribute lands before the restored rows first paint.
  const [restoring, setRestoring] = React.useState(false);
  const wasEmpty = React.useRef(false);
  React.useLayoutEffect(() => {
    const empty = filtered.length === 0;
    setRestoring(wasEmpty.current && !empty);
    wasEmpty.current = empty;
  }, [filtered.length]);

  const clearQuery = () => {
    setQuery("");
    inputRef.current?.focus();
  };

  // Focus the input on open; on close, hand focus back to whatever opened the
  // palette, unless a command has already moved it (e.g. into a project).
  React.useEffect(() => {
    if (!open) return;
    const opener = document.activeElement;
    setQuery("");
    setNotice("");
    const unlock = lockScroll();
    // delay so transition starts
    const raf = requestAnimationFrame(() => inputRef.current?.focus());
    return () => {
      cancelAnimationFrame(raf);
      unlock();
      const active = document.activeElement;
      const paletteHadFocus = !active || active === document.body || shellRef.current?.contains(active);
      if (paletteHadFocus && opener instanceof HTMLElement && opener.isConnected) opener.focus();
    };
  }, [open]);

  // Global ⌘K / Ctrl+K listener
  React.useEffect(() => {
    const onKey = (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setOpen((v) => !v);
      } else if (e.key === "Escape" && open && !e.defaultPrevented) {
        setOpen(false);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, setOpen]);

  // Keep the highlighted item visible as you arrow through the list
  React.useEffect(() => {
    const el = listRef.current?.children[selectedIdx];
    if (el) el.scrollIntoView({ block: "nearest" });
  }, [selectedIdx]);

  // Arrow nav — focus stays in the input; Tab is trapped so it can't
  // escape to the page behind the open palette.
  const onInputKey = (e) => {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setSelectedIdx((i) => Math.min(filtered.length - 1, i + 1));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setSelectedIdx((i) => Math.max(0, i - 1));
    } else if (e.key === "Enter") {
      e.preventDefault();
      const cmd = filtered[selectedIdx];
      if (cmd) cmd.run();
      else {
        shake(fieldRef.current);
        announce(query.trim() ? `Nothing to open for ${query.trim()}` : "Nothing to open");
      }
    } else if (e.key === "Escape" && query) {
      // First Escape clears the search, the next closes the palette
      e.preventDefault();
      setQuery("");
    } else if (e.key === "Tab") {
      e.preventDefault();
    }
  };

  return (
    <>
      {/* Pointer-only dismiss; keyboard users have Escape. Inert while closed
          so neither the backdrop nor the hidden input sits in the tab order. */}
      <div
        className={`cmdk-backdrop${open ? " open" : ""}`}
        aria-hidden="true"
        inert={open ? undefined : ""}
        onClick={() => setOpen(false)}
      />
      <div
        ref={shellRef}
        className={`cmdk-shell${open ? " open" : ""}`}
        role="dialog"
        aria-modal="true"
        aria-label="Command palette"
        aria-hidden={!open}
        inert={open ? undefined : ""}
      >
        <div className="cmdk-field" ref={fieldRef}>
        <input
          ref={inputRef}
          name="cmdk-search"
          className="cmdk-input"
          type="text"
          placeholder="Search sections, projects, actions…"
          autoComplete="off"
          autoCorrect="off"
          autoCapitalize="none"
          spellCheck={false}
          enterKeyHint="go"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onKeyDown={onInputKey}
          aria-label="Search commands"
          role="combobox"
          aria-expanded={filtered.length > 0}
          aria-controls="cmdk-list"
          aria-activedescendant={
            filtered[selectedIdx] ? `cmdk-opt-${filtered[selectedIdx].id}` : undefined
          }
        />
        {/* Pointer convenience; keyboards clear with Escape. Out of the tab
            order either way, since Tab stays in the input. */}
        <button
          type="button"
          className="cmdk-clear"
          data-shown={query ? "" : undefined}
          tabIndex={-1}
          aria-hidden={!query}
          onPointerDown={(e) => e.preventDefault()}
          onClick={clearQuery}
          aria-label="Clear search"
        >
          <Cross size={12} />
        </button>
        </div>
        {/* The listbox stays mounted, empty, so aria-controls always points
            at something; CSS hides it while it has no options */}
        {filtered.length === 0 && (
          <div className="cmdk-empty">
            <NoSignal />
            <p className="cmdk-empty__text">
              Nothing matches <strong>{query.trim()}</strong>. Try a section, a project
              name, or a tool such as <strong>fastapi</strong>.
            </p>
            <button
              type="button"
              className="stamp stamp--sm cmdk-empty__clear"
              onPointerDown={(e) => e.preventDefault()}
              onClick={clearQuery}
              tabIndex={-1}
            >
              <span>Clear search</span>
            </button>
          </div>
        )}
        <ul
          className="cmdk-list"
          id="cmdk-list"
          ref={listRef}
          role="listbox"
          aria-label="Commands"
          data-restoring={restoring ? "" : undefined}
        >
            {filtered.map((c, i) => (
              <li
                key={c.id}
                id={`cmdk-opt-${c.id}`}
                className="cmdk-item"
                style={i < 8 ? { "--i": i } : undefined}
                role="option"
                aria-selected={i === selectedIdx}
                tabIndex={-1}
                onMouseEnter={() => setSelectedIdx(i)}
                onClick={() => c.run()}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    c.run();
                  }
                }}
              >
                <span className="cmdk-icon" aria-hidden="true">{c.icon}</span>
                <span className="cmdk-label"><Highlight text={c.label} query={query} /></span>
                <span className="cmdk-kbd">{c.section}</span>
              </li>
            ))}
        </ul>
        <div className="cmdk-foot">
          {notice ? (
            <span className="cmdk-foot__notice">{notice}</span>
          ) : (
            <>
              <span className="cmdk-foot__keys" aria-hidden="true">↑ ↓ Navigate · ↵ Select · Esc {query ? "Clear" : "Close"}</span>
              <span>{filtered.length} result{filtered.length === 1 ? "" : "s"}</span>
            </>
          )}
        </div>
      </div>
    </>
  );
}
