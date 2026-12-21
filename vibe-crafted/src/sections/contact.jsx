// Contact + footer

import React from "react";
import { PORTFOLIO } from "../data/portfolio.jsx";
import { Reveal, ArrowUpRight, Download } from "../components/primitives.jsx";
import { copyText } from "../lib/clipboard.js";
import { announce } from "../lib/announce.js";
import { burstFrom } from "../lib/particles.js";

const COPY_RESET_MS = 1800;

// Words, not a tick: the state reads the same to everyone. The address in the
// button never changes, so the button keeps its width while the hint flips.
const COPY_LABEL = { idle: "Copy", copied: "Copied", failed: "Failed" };

// Availability as a config file. Mirrors the lede above it: graduate and
// junior roles in data science, ML and Python engineering, UK-wide.
const AVAILABLE_FOR = [
  ["roles", null],
  [null, "data_scientist"],
  [null, "ml_engineer"],
  [null, "python_engineer"],
  ["level", "graduate | junior"],
  ["start_date", "immediate"],
  ["location", null],
  [null, "anywhere_in_uk"],
  [null, "hybrid"],
  [null, "remote"],
  ["response_time", "~24h"],
];

// A break opportunity before the @, so on a narrow phone the address wraps
// as "name / @domain" instead of pushing the button off-screen
function EmailText({ email }) {
  const at = email.indexOf("@");
  if (at < 1) return email;
  return <>{email.slice(0, at)}<wbr />{email.slice(at)}</>;
}

export function Contact() {
  const p = PORTFOLIO;
  // idle → copied | failed. A refused clipboard is reported, not swallowed:
  // a failure stays on screen with the address as plain, selectable text.
  const [copyState, setCopyState] = React.useState("idle");
  const resetRef = React.useRef(0);

  React.useEffect(() => () => window.clearTimeout(resetRef.current), []);

  const copyEmail = async (e) => {
    // Read before the await: React clears currentTarget once the handler returns
    const hint = e.currentTarget.querySelector(".out__mail-hint");
    const ok = await copyText(p.email);
    if (ok) burstFrom(hint);
    setCopyState(ok ? "copied" : "failed");
    announce(ok
      ? "Email address copied"
      : `Couldn't copy the address. Use Write email, or it is ${p.email}.`);
    window.clearTimeout(resetRef.current);
    if (ok) resetRef.current = window.setTimeout(() => setCopyState("idle"), COPY_RESET_MS);
  };

  return (
    <section id="contact" data-screen-label="Contact" className="out">
      <div className="wrap">
        <div className="sect-meta" style={{ marginBottom: 30 }}>
          <span className="sect-meta__idx">04</span>
          <span className="sect-meta__name">Contact</span>
          <span className="sect-meta__n">Replies within ~24h</span>
        </div>

        <Reveal>
          <h2 className="display out__head">
            Send me{" "}
            <br />
            something<span style={{ color: "var(--accent)" }}>.</span>
          </h2>
        </Reveal>

        <div className="out__grid">
          <Reveal delay={120}>
            <div>
              <p className="out__lede">
                I&rsquo;m looking for graduate and junior roles in data science,
                ML and Python engineering, across the UK, hybrid or remote.
                Hiring, building something, or just want to argue about
                evaluation metrics — either way, write.
              </p>

              {/* Copy for the desk, mailto for the phone in your hand */}
              <div className="out__actions">
                {/* Named outright: the <wbr> reads as a space in the computed name */}
                <button
                  type="button"
                  onClick={copyEmail}
                  className="stamp stamp--solid out__mail"
                  aria-label={`${p.email} ${COPY_LABEL[copyState]}`}
                >
                  <span className="out__mail-addr"><EmailText email={p.email} /></span>
                  <span className="out__mail-hint" data-state={copyState}>{COPY_LABEL[copyState]}</span>
                </button>
                <a href={`mailto:${p.email}`} className="stamp out__write">
                  <span>Write email</span>
                  <ArrowUpRight size={12} />
                </a>
              </div>

              {copyState === "failed" && (
                <p className="out__fallback">
                  Your browser blocked the clipboard. Select the address and copy it:{" "}
                  <span className="out__addr">{p.email}</span>
                </p>
              )}

              <dl className="out__spec">
                {[
                  { label: "GitHub", val: "shreyuu", href: p.github },
                  { label: "LinkedIn", val: "in/shreyuu", href: p.linkedin },
                  { label: "Based in", val: p.location, href: null },
                  { label: "CV", val: "Download PDF", href: p.resume, download: true },
                ].map((x) => (
                  <div className="out__spec-row" key={x.label}>
                    <dt className="lbl">{x.label}</dt>
                    <dd>
                      {x.href ? (
                        <a
                          href={x.href}
                          target={x.href.startsWith("http") ? "_blank" : undefined}
                          rel="noreferrer"
                          download={x.download || undefined}
                          className="u-link"
                        >
                          {x.val}
                          {x.download
                            ? <><span className="sr-only"> (PDF)</span><Download size={10} /></>
                            : <><span className="sr-only"> (opens in a new tab)</span><ArrowUpRight size={10} /></>}
                        </a>
                      ) : (
                        <span>{x.val}</span>
                      )}
                    </dd>
                  </div>
                ))}
              </dl>
            </div>
          </Reveal>

          {/* Availability as a config file — the format this reader actually
              reads all day, and it states the terms without a paragraph. */}
          <Reveal delay={220}>
            <div className="out__yml">
              <div className="out__yml-bar">
                <span className="lbl">available_for.yml</span>
              </div>
              {/* Keys in ink, values in the softer ink, list dashes in the
                  accent: the same three-level contrast an editor gives YAML */}
              <pre className="out__yml-body"><code>
                {AVAILABLE_FOR.map(([key, val], i) => (
                  <React.Fragment key={i}>
                    {key
                      ? <><span className="yml-k">{key}</span><span className="yml-p">:</span>{val && <> <span className="yml-v">{val}</span></>}</>
                      : <>  <span className="yml-p">-</span> <span className="yml-v">{val}</span></>}
                    {i < AVAILABLE_FOR.length - 1 && "\n"}
                  </React.Fragment>
                ))}
              </code></pre>
            </div>
          </Reveal>
        </div>

        <footer className="out__foot">
          <span className="lbl">© {new Date().getFullYear()} Shreyash Meshram</span>
          <span className="lbl">Built in Nottingham · v3.0</span>
        </footer>
      </div>

      <style>{`
        .out {
          padding: var(--section-pad) 0 40px;
          border-top: 1px solid var(--rule);
          background: var(--bg-raised);
        }

        .out__head {
          margin: 0;
          font-size: clamp(40px, 8.5vw, 126px);
          font-variation-settings: "wdth" 85, "wght" 700;
        }

        .out__grid {
          display: grid;
          grid-template-columns: minmax(0, 1.25fr) minmax(0, 0.85fr);
          gap: 52px;
          margin-top: 52px;
          align-items: start;
        }

        .out__lede {
          margin: 0 0 30px;
          font-size: clamp(15.5px, 1.35vw, 17.5px);
          line-height: 1.65;
          color: var(--ink-soft);
          max-width: 48ch;
        }

        .out__actions {
          display: flex;
          flex-wrap: wrap;
          gap: 10px;
        }

        /* Both actions share the stamp's 48px height; the address may wrap
           at its <wbr> on a phone, never overflow */
        .out__mail {
          max-width: 100%;
          font-size: 12px;
          letter-spacing: 0.04em;
          text-transform: none;
        }

        .out__mail-addr { min-width: 0; overflow-wrap: anywhere; text-align: left; }

        /* Exactly six monospace characters wide (plus tracking, rule and
           padding), the longest of Copy, Copied and Failed, so the button
           keeps its width when the hint flips */
        .out__mail-hint {
          flex: none;
          min-width: calc(6ch + 6 * 0.16em + 13px);
          font-size: var(--t-micro);
          letter-spacing: 0.16em;
          text-transform: uppercase;
          opacity: 0.75;
          padding-left: 12px;
          border-left: 1px solid currentColor;
        }

        .out__mail-hint[data-state="copied"],
        .out__mail-hint[data-state="failed"] { opacity: 1; }

        .out__fallback {
          margin: var(--s-3) 0 0;
          max-width: 48ch;
          font-size: var(--t-small);
          line-height: 1.55;
          color: var(--ink-soft);
        }

        .out__addr {
          font-family: var(--mono);
          font-size: 13px;
          color: var(--ink);
          padding: 0.1em 0.3em;
          background: var(--bg-sunk);
          -webkit-box-decoration-break: clone;
          box-decoration-break: clone;
          user-select: all;
          overflow-wrap: anywhere;
        }

        .out__spec {
          margin: 34px 0 0;
          border-top: 1px solid var(--rule);
          max-width: 480px;
        }

        .out__spec-row {
          display: grid;
          grid-template-columns: 92px minmax(0, 1fr);
          gap: 16px;
          padding: 12px 0;
          border-bottom: 1px solid var(--rule-hair);
          align-items: baseline;
        }

        .out__spec dt { margin: 0; }
        .out__spec dd { margin: 0; font-size: var(--t-small); min-width: 0; overflow-wrap: anywhere; }

        /* YAML plate */
        .out__yml {
          border: 1px solid var(--rule-soft);
          background: var(--bg);
        }

        .out__yml-bar {
          padding: 11px 16px;
          border-bottom: 1px solid var(--rule-soft);
          background: var(--bg-sunk);
        }

        /* --ink-mute is 4.17:1 on --bg-sunk; the softer ink clears 4.5:1 */
        .out__yml-bar .lbl { color: var(--ink-soft); }

        .out__yml-body {
          margin: 0;
          padding: 18px 16px 20px;
          font-family: var(--mono);
          font-variation-settings: "wdth" 88, "wght" 400;
          font-size: var(--t-caption);
          line-height: 1.8;
          color: var(--ink-soft);
          overflow-x: auto;
        }

        .yml-k { color: var(--ink); }
        .yml-p { color: var(--accent); }
        .yml-v { color: var(--ink-soft); }

        .out__foot {
          margin-top: 88px;
          padding-top: 20px;
          border-top: 1px solid var(--rule-soft);
          display: flex;
          justify-content: space-between;
          align-items: center;
          flex-wrap: wrap;
          gap: 14px;
        }

        @media (max-width: 900px) {
          /* minmax(0, …): a bare 1fr track can't shrink below its longest
             word, which let the email address push the page sideways */
          .out__grid { grid-template-columns: minmax(0, 1fr); gap: 34px; }
        }

        @media (max-width: 520px) {
          .out__mail { width: 100%; justify-content: space-between; padding: 0 var(--s-4); }
          .out__write { width: 100%; justify-content: space-between; }
        }
      `}</style>
    </section>
  );
}
