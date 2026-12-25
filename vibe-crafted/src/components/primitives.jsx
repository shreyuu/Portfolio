// Instrument primitives — reveal, masked text, section headers

import React from "react";

const { useEffect, useLayoutEffect, useRef, useState } = React;

function isOnScreen(el) {
  const box = el.getBoundingClientRect();
  return box.top < window.innerHeight && box.bottom > 0;
}

export function useInView(threshold = 0.15) {
  const ref = useRef(null);
  const [inView, setInView] = useState(false);
  // Until App adds the "js" class, everything is visible: a prerendered page has
  // already painted this. Mark what is on screen as arrived, so it stays put.
  useLayoutEffect(() => {
    if (!document.documentElement.classList.contains("js") && isOnScreen(ref.current)) setInView(true);
  }, []);
  useEffect(() => {
    if (!ref.current) return;
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((e) => {
          if (e.isIntersecting) {
            setInView(true);
            io.disconnect();
          }
        });
      },
      { threshold, rootMargin: "0px 0px -8% 0px" }
    );
    io.observe(ref.current);
    return () => io.disconnect();
  }, [threshold]);
  return [ref, inView];
}

export function Reveal({ children, delay = 0, as: As = "div", className = "", style, ...rest }) {
  const [ref, inView] = useInView(0.12);
  return (
    <As
      ref={ref}
      className={`reveal ${inView ? "in" : ""} ${className}`}
      style={{ transitionDelay: `${delay}ms`, ...style }}
      {...rest}
    >
      {children}
    </As>
  );
}

// Word-by-word mask reveal. Real spaces sit between the masks so the heading
// is announced, copied and indexed as words; `.mask-text` trims each space
// back to the original 0.26em gap.
export function MaskText({ text, delay = 0, stagger = 30, className = "", style, as: As = "span" }) {
  const [ref, inView] = useInView(0.1);
  const words = String(text).split(" ");
  return (
    <As ref={ref} className={`mask-text ${className}`} style={style}>
      {words.map((w, i) => (
        <React.Fragment key={i}>
          {i > 0 && " "}
          <span className={`mask ${inView ? "in" : ""}`}>
            <span style={{ "--d": `${delay + i * stagger}ms` }}>{w}</span>
          </span>
        </React.Fragment>
      ))}
    </As>
  );
}

// Section header. `n` is the real count of what follows — the reader learns
// the size of the section before scrolling into it.
export function SectionHeader({ index, label, title, kicker, n }) {
  return (
    <header className="sect-head">
      <div className="sect-meta">
        <span className="sect-meta__idx">{index}</span>
        <span className="sect-meta__name">{label}</span>
        {n && <span className="sect-meta__n">{n}</span>}
      </div>
      {title && <MaskText text={title} as="h2" className="sect-title" />}
      {kicker && (
        <Reveal delay={160}>
          <p className="sect-kicker">{kicker}</p>
        </Reveal>
      )}
    </header>
  );
}

// Stack tag
export function Chip({ children }) {
  return <span className="tag">{children}</span>;
}

// Arrow — drawn on the grid, square joins, no rounded caps
export function ArrowUpRight({ size = 14 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true"
      style={{ transition: "transform .25s cubic-bezier(.2,.7,.2,1)", flex: "none" }}>
      <path d="M7 17L17 7M17 7H8M17 7V16" stroke="currentColor" strokeWidth="1.6" strokeLinecap="square" />
    </svg>
  );
}

// Down the page — for in-page jumps, so they don't wear the external arrow
export function ArrowDown({ size = 14 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true" style={{ flex: "none" }}>
      <path d="M12 5V18M12 18L6 12M12 18L18 12" stroke="currentColor" strokeWidth="1.6" strokeLinecap="square" />
    </svg>
  );
}

// Down onto a baseline — the file is saved, not opened in a new place
export function Download({ size = 14 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true" style={{ flex: "none" }}>
      <path d="M12 4V15M12 15L7 10M12 15L17 10M5 20H19" stroke="currentColor" strokeWidth="1.6" strokeLinecap="square" />
    </svg>
  );
}

// Cross — removes a filter; same stroke and square caps as the arrows
export function Cross({ size = 14 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true" style={{ flex: "none" }}>
      <path d="M6 6L18 18M18 6L6 18" stroke="currentColor" strokeWidth="1.6" strokeLinecap="square" />
    </svg>
  );
}

// Back along the trace — the drawer's previous project
export function ArrowLeft({ size = 14 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true" style={{ flex: "none" }}>
      <path d="M19 12H6M6 12L12 6M6 12L12 18" stroke="currentColor" strokeWidth="1.6" strokeLinecap="square" />
    </svg>
  );
}

// On along the trace — the drawer's next project
export function ArrowRight({ size = 14 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true" style={{ flex: "none" }}>
      <path d="M5 12H18M18 12L12 6M18 12L12 18" stroke="currentColor" strokeWidth="1.6" strokeLinecap="square" />
    </svg>
  );
}

// A stack tag that narrows the work table to the projects using it. The count
// is visible, so the reader can tell it does something before pressing it.
export function StackButton({ tag, count, onPick }) {
  return (
    <button type="button" className="tag tag--btn" onClick={() => onPick(tag)}>
      {tag} <span className="tag__n">{count}</span>
      <span className="sr-only">{count === 1 ? " project" : " projects"}</span>
    </button>
  );
}
