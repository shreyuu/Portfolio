// Trajectory — work and study as two parallel logs

import React from "react";
import { PORTFOLIO } from "../data/portfolio.jsx";
import { SectionHeader, Reveal, Chip, ArrowUpRight } from "../components/primitives.jsx";
import { useTimeline } from "../lib/timeline.js";
import "./experience.css";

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

// Papers, certificates and languages: a titled list with no rail, since most
// of it isn't a timeline.
function Record({ label, count, children }) {
  return (
    <div className="traj__record">
      <div className="traj__col-head">
        <h3 className="lbl" style={{ color: "var(--ink)" }}>{label}</h3>
        <span className="traj__rule" />
        <span className="lbl">{count}</span>
      </div>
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

              <Record label="Publications" count={`${p.publications.length} papers`}>
                {p.publications.map((r) => (
                  <li className="record" key={r.title}>
                    <div className="record__title">
                      {r.href ? (
                        <a href={r.href} target="_blank" rel="noreferrer" className="u-link">
                          {r.title}<span className="sr-only"> (opens in a new tab)</span> <ArrowUpRight size={10} />
                        </a>
                      ) : r.title}
                    </div>
                    <div className="record__note">{r.authors}</div>
                    <div className="record__note">{r.venue} · {r.year}</div>
                  </li>
                ))}
              </Record>

              <Record label="Certificates" count={`${p.certificates.length} held`}>
                {p.certificates.map((c) => (
                  <li className="record" key={c.title}>
                    <div className="record__title">{c.title}</div>
                    <div className="record__note">{[c.issuer, c.year].filter(Boolean).join(" · ")}</div>
                  </li>
                ))}
              </Record>

              <Record label="Languages" count={`${p.languages.length} spoken`}>
                {p.languages.map((l) => (
                  <li className="record" key={l.name}>
                    <div className="record__title">{l.name}</div>
                    <div className="record__note">{l.level}</div>
                  </li>
                ))}
              </Record>
            </div>
          </Reveal>
        </div>
      </div>
    </section>
  );
}
