// Contact + footer

import React from "react";
import { PORTFOLIO } from "../data/portfolio.jsx";
import { Reveal, ArrowUpRight, Download } from "../components/primitives.jsx";
import { copyText } from "../lib/clipboard.js";
import { announce } from "../lib/announce.js";
import { useHydrated } from "../lib/hydrated.js";
import { burstFrom } from "../lib/particles.js";
import "./contact.css";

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
  const hydrated = useHydrated();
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
          <span className="lbl">© {hydrated && new Date().getFullYear()} Shreyash Meshram</span>
          <span className="lbl">Built in Nottingham · v3.0</span>
        </footer>
      </div>
    </section>
  );
}
