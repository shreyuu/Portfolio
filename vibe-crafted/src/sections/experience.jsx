// Trajectory — work and study as two parallel logs

import React from "react";
import { PORTFOLIO } from "../data/portfolio.jsx";
import { SectionHeader, Reveal, Chip } from "../components/primitives.jsx";
import { useTimeline } from "../lib/timeline.js";

// One log with its rail. The rail fills to the reading line as the page
// scrolls, and each entry's node lights as the line crosses it. Decorative:
// the dates and order already say where each entry sits.
function Log({ children }) {
  const logRef = React.useRef(null);
  const fillRef = React.useRef(null);
  useTimeline(logRef, fillRef);
  return (
    <div className="traj__log" ref={logRef}>
      <span className="traj__rail" aria-hidden="true"><span className="traj__fill" ref={fillRef} /></span>
      <ul className="traj__list">{children}</ul>
    </div>
  );
}

export function ExperienceSection() {
  const p = PORTFOLIO;

  return (
    <section id="experience" data-screen-label="Trajectory" className="traj">
      <div className="wrap">
        <SectionHeader
          index="03"
          label="Trajectory"
          n={`${p.experience.length} roles · ${p.education.length} programmes`}
          title="Where the practice was built."
        />

        <div className="traj__grid" data-selectable>
          {/* Work log */}
          <Reveal>
            <div>
              <div className="traj__col-head">
                <span className="lbl" style={{ color: "var(--ink)" }}>Work</span>
                <span className="traj__rule" />
                <span className="lbl">{p.experience.length} roles</span>
              </div>

              <Log>
                {p.experience.map((e) => (
                  <li className="entry" id={`exp-${e.id}`} key={e.id} data-step="upcoming">
                    <div className="entry__meta">
                      <span className="lbl">{e.period}</span>
                      <span className="lbl entry__dur">{e.duration}</span>
                    </div>

                    <h3 className="entry__role">{e.role}</h3>
                    <div className="entry__org">{e.company}</div>
                    <p className="entry__blurb">{e.blurb}</p>

                    {e.outcomes && e.outcomes.length > 0 && (
                      <ul className="entry__out">
                        {e.outcomes.map((o) => (
                          <li key={o}>
                            <span className="entry__marker" />
                            {o}
                          </li>
                        ))}
                      </ul>
                    )}

                    <div className="entry__tags">
                      {e.skills.map((s) => <Chip key={s}>{s}</Chip>)}
                    </div>
                  </li>
                ))}
              </Log>
            </div>
          </Reveal>

          {/* Study log */}
          <Reveal delay={120}>
            <div>
              <div className="traj__col-head">
                <span className="lbl" style={{ color: "var(--ink)" }}>Education</span>
                <span className="traj__rule" />
                <span className="lbl">{p.education.length} programmes</span>
              </div>

              <Log>
                {p.education.map((e, i) => (
                  <li className="entry" id={e.id ? `edu-${e.id}` : undefined} key={i} data-step="upcoming">
                    <div className="entry__meta">
                      <span className="lbl">{e.period}</span>
                      <span className="lbl entry__dur">{e.place}</span>
                    </div>

                    <h3 className="entry__role">{e.school}</h3>
                    <div className="entry__org">{e.degree}</div>

                    {/* Modules are long lists — collapsed by default so the
                        column stays scannable, expandable for anyone who wants
                        to check the coverage. */}
                    <details className="entry__mods">
                      <summary className="lbl">
                        {e.notes.length} modules
                        <svg className="entry__chev" width="10" height="10" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                          <path d="M9 5L16 12L9 19" stroke="currentColor" strokeWidth="2" strokeLinecap="square" />
                        </svg>
                      </summary>
                      <ul>
                        {e.notes.map((n, j) => (
                          <li key={j}>
                            <span className="entry__marker entry__marker--quiet" />
                            {n}
                          </li>
                        ))}
                      </ul>
                    </details>
                  </li>
                ))}
              </Log>
            </div>
          </Reveal>
        </div>
      </div>

      <style>{`
        .traj { padding: var(--section-pad) 0 var(--section-end); }

        .traj__grid {
          display: grid;
          grid-template-columns: repeat(2, minmax(0, 1fr));
          gap: 52px;
          margin-top: 12px;
        }

        .traj__col-head {
          display: flex;
          align-items: center;
          gap: 14px;
          margin-bottom: 4px;
          padding-bottom: 10px;
          border-bottom: 1px solid var(--rule);
        }

        .traj__rule { flex: 1; height: 1px; background: var(--rule-hair); }

        .traj__list { list-style: none; margin: 0; padding: 0; }

        /* The rail: a hairline down the log's left edge, filled with the
           accent to the reading line (src/lib/timeline.js sets the scaleY) */
        .traj__log { position: relative; padding-left: var(--s-6); }

        .traj__rail {
          position: absolute;
          left: 4px;
          top: 0;
          bottom: 0;
          width: 1px;
          background: var(--rule-soft);
        }

        .traj__fill {
          position: absolute;
          top: 0;
          bottom: 0;
          left: -1px;
          width: 3px;
          background: var(--accent);
          transform: scaleY(0);
          transform-origin: top;
        }

        .entry {
          position: relative;
          padding: 24px 0;
          border-bottom: 1px solid var(--rule-hair);
          scroll-margin-top: 96px; /* clears the fixed nav when a rack readout jumps here */
        }

        /* Node, centred on the rail level with the date line (NODE_INSET).
           Upcoming: hollow. Current: accent, with a ring, and a short pop as
           the line reaches it. Passed: filled ink. Scrolling back reverses
           each step. */
        .entry::before {
          content: "";
          position: absolute;
          left: calc(-1 * var(--s-6));
          top: 28px;
          width: 9px;
          height: 9px;
          background: var(--bg);
          border: 1px solid var(--ink-mute);
          transition:
            background-color var(--dur-2) ease,
            border-color var(--dur-2) ease,
            box-shadow var(--dur-3) var(--ease-out);
        }

        .entry[data-step="passed"]::before { background: var(--ink); border-color: var(--ink); }

        .entry[data-step="current"]::before {
          background: var(--accent);
          border-color: var(--accent);
          box-shadow: 0 0 0 4px color-mix(in oklab, var(--accent) 20%, transparent);
          animation: node-hit var(--dur-3) var(--ease-out);
        }

        @keyframes node-hit {
          45% { transform: scale(1.45); }
        }

        /* Arriving from a rack readout: the role lights once, then settles,
           so the reader sees which entry the number came from. The spread
           shadow carries the tint past the text edge without moving it. The
           hold covers the smooth scroll and the column's first reveal. */
        .entry:target { animation: entry-found 2600ms var(--ease) both; }

        @keyframes entry-found {
          0%, 50% {
            background: color-mix(in oklab, var(--accent) 12%, transparent);
            box-shadow: 0 0 0 14px color-mix(in oklab, var(--accent) 12%, transparent);
          }
          100% { background: transparent; box-shadow: 0 0 0 14px transparent; }
        }

        .entry__meta {
          display: flex;
          justify-content: space-between;
          gap: 12px;
          flex-wrap: wrap;
          margin-bottom: 12px;
        }

        .entry__dur { color: var(--ink-mute); }

        .entry__role {
          margin: 0 0 5px;
          font-family: var(--mono);
          font-variation-settings: "wdth" 84, "wght" 600;
          font-size: clamp(16px, 1.5vw, 19px);
          line-height: 1.25;
          letter-spacing: -0.025em;
          color: var(--ink);
          overflow-wrap: anywhere;
        }

        .entry__org {
          font-family: var(--mono);
          font-variation-settings: "wdth" 86, "wght" 500;
          font-size: var(--t-caption);
          line-height: 1.45;
          letter-spacing: 0.02em;
          color: var(--accent);
          margin-bottom: 12px;
        }

        .entry__blurb {
          margin: 0 0 14px;
          font-size: var(--t-body-s);
          line-height: 1.6;
          color: var(--ink-soft);
          max-width: 62ch;
        }

        .entry__out {
          list-style: none;
          margin: 0 0 16px;
          padding: 0;
          display: grid;
          gap: 8px;
        }

        .entry__out li {
          display: flex;
          gap: 11px;
          align-items: baseline;
          font-size: var(--t-small);
          line-height: 1.5;
          color: var(--ink);
        }

        /* Hanging markers where the gutter allows: the outcome text lines up
           with the blurb above it instead of sitting 17px in */
        @media (min-width: 720px) {
          .entry__out li { margin-left: -17px; }       /* 6px marker + 11px gap */
          .entry__mods ul li { margin-left: -15px; }   /* 5px marker + 10px gap */
        }

        .entry__marker {
          width: 6px; height: 6px;
          background: var(--accent);
          flex: none;
          transform: translateY(-1px);
        }

        .entry__marker--quiet { background: var(--rule-soft); width: 5px; height: 5px; }

        .entry__tags { display: flex; flex-wrap: wrap; gap: 5px; }

        /* Modules disclosure */
        .entry__mods summary {
          cursor: pointer;
          list-style: none;
          display: inline-flex;
          align-items: center;
          gap: 8px;
          min-height: 32px;
          padding: 0 10px;
          border: 1px solid var(--rule-soft);
          color: var(--ink-mute);
          transition: color var(--dur-2) ease, border-color var(--dur-2) ease;
        }

        .entry__mods summary::-webkit-details-marker { display: none; }

        @media (hover: hover) and (pointer: fine) {
          .entry__mods summary:hover { color: var(--ink); border-color: var(--ink); }
        }

        .entry__mods[open] summary { color: var(--ink); }

        .entry__chev {
          flex: none;
          transition: transform .22s var(--ease);
        }

        .entry__mods[open] .entry__chev { transform: rotate(90deg); }

        /* The list grows open instead of snapping, where the browser can
           animate to an auto height (Chrome 131+); elsewhere it opens at
           once. Either way nothing below jumps mid-read. */
        .entry__mods { interpolate-size: allow-keywords; }

        .entry__mods::details-content {
          block-size: 0;
          /* Clip only the height being animated: the hanging markers sit
             outside the box on the x axis and must stay visible */
          overflow-x: visible;
          overflow-y: clip;
          transition: block-size 280ms var(--ease), content-visibility 280ms allow-discrete;
        }

        .entry__mods[open]::details-content { block-size: auto; }

        .entry__mods ul {
          list-style: none;
          margin: 0;
          padding: 14px 0 2px;
          display: grid;
          gap: 7px;
        }

        .entry__mods ul li {
          display: flex;
          gap: 10px;
          align-items: baseline;
          font-size: var(--t-caption);
          line-height: 1.5;
          color: var(--ink-soft);
        }

        @media (max-width: 940px) {
          .traj__grid { grid-template-columns: 1fr; gap: 44px; }
        }
      `}</style>
    </section>
  );
}
