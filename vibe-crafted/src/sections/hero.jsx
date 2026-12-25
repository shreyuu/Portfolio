// Hero — instrument nameplate + a rack of measured, cited results

import React from "react";
import { PORTFOLIO } from "../data/portfolio.jsx";
import { ArrowDown, ArrowUpRight } from "../components/primitives.jsx";
import { projectFromHash } from "../lib/work.js";
import { useHydrated } from "../lib/hydrated.js";
import "./hero.css";

/**
 * Every figure here is real and carries its provenance. A number without a
 * source is decoration; a number with one is evidence, and the reader can
 * weigh it. That distinction is the whole point of the rack.
 */
// `href` is where the number comes from: a project drawer (#work/…) or the
// role in Trajectory (#exp-…). tests/work-interactions checks each resolves.
const RACK = [
  { value: "7",      unit: "windows", label: "Drift warning lead", source: "Dissertation · refitted SHAP", tone: "var(--sig-2)", href: "#work/feature-drift-mcr" },
  { value: "0.872",  unit: "",    label: "Churn ROC-AUC",      source: "MSc · out-of-time test split",    tone: "var(--sig-3)", href: "#edu-nottingham" },
  { value: "~1,554", unit: "",    label: "Automated tests",    source: "Black Spot rebuild · 5 suites",   tone: "var(--sig-4)", href: "#work/accident-black-spot" },
  { value: "5",      unit: "segments", label: "From 3,000 customers", source: "Retail segmentation · K-means", tone: "var(--sig-0)", href: "#work/retail-segmentation" },
];

// A plain click opens the drawer in place; a modified or middle click keeps
// the browser's own behaviour, so the readout can open in a new tab.
const isPlainClick = (e) => e.button === 0 && !e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey;

const MINUTE_MS = 60_000;

// The clock reads hours and minutes, so it re-renders once a minute, on the
// minute, instead of polling and lagging the real time by up to 30s.
function useMinuteClock() {
  const [time, setTime] = React.useState(() => new Date());
  React.useEffect(() => {
    let id = 0;
    const tick = () => {
      const now = new Date();
      setTime(now);
      id = window.setTimeout(tick, MINUTE_MS - (now.getTime() % MINUTE_MS) + 50);
    };
    id = window.setTimeout(tick, MINUTE_MS - (Date.now() % MINUTE_MS) + 50);
    return () => window.clearTimeout(id);
  }, []);
  return time;
}

export function Hero({ onOpenProject }) {
  const p = PORTFOLIO;
  const hydrated = useHydrated();
  const time = useMinuteClock();

  // The zone label comes from Intl too, so it reads BST in summer and GMT in
  // winter instead of a hard-coded suffix that is wrong half the year.
  const parts = new Intl.DateTimeFormat("en-GB", {
    hour: "2-digit", minute: "2-digit", hour12: false,
    timeZone: "Europe/London", timeZoneName: "short",
  }).formatToParts(time);
  const part = (type) => parts.find((x) => x.type === type)?.value ?? "";
  const timeStr = `${part("hour")}:${part("minute")}`;
  const zone = part("timeZoneName");

  return (
    <section id="top" data-screen-label="Hero" className="hero">
      <div className="wrap">

        {/* Instrument header strip */}
        <div className="hero__strip">
          <span className="lbl" style={{ color: "var(--ink)" }}>{p.role}</span>
          {/* The square blinks, the words carry the meaning */}
          <span className="lbl" style={{ color: "var(--ink)" }}>
            <span className="hero__live" aria-hidden="true" />Available for work
          </span>
          <span className="lbl">{p.location}</span>
          <span className="lbl">MSc Business Analytics · 2026</span>
          <time
            className="lbl hero__strip-t"
            dateTime={hydrated ? time.toISOString() : undefined}
            aria-label={hydrated ? `Local time in Nottingham: ${timeStr} ${zone}` : undefined}
            style={hydrated ? undefined : { visibility: "hidden" }}
          >
            {/* The build doesn't know the time: hold its width until we do */}
            {hydrated ? `${timeStr} ${zone}` : "00:00 GMT"}
          </time>
        </div>

        {/* Nameplate. Mono at display size is conventionally wrong — the even
            advance widths make big words airy and strange. That strangeness is
            the point: it reads as stamped output, not lettering. */}
        <h1 className="hero__name display">
          {/* The trailing space keeps the two block lines one name for screen
              readers and copy-paste; it is invisible at the line end. */}
          <span className="hero__line" style={{ "--i": 0 }}>Shreyash </span>
          <span className="hero__line" style={{ "--i": 1 }}>
            Meshra<span style={{ color: "var(--accent)" }}>m</span>
          </span>
        </h1>

        {/* Thesis. Visible from the first paint: the nameplate's calibration
            is the fold's one authored moment, and the calls to action should
            never wait on it. */}
        <div className="hero__thesis">
          <p className="hero__lede">
            I build machine-learning systems, and I <em>measure whether they work</em>.
          </p>
          <div className="hero__cta">
            <a href="#projects" className="stamp stamp--solid">
              <span>See the {p.projects.length} projects</span>
              <ArrowDown size={12} />
            </a>
            <a href="#contact" className="stamp">
              <span>Get in touch</span>
            </a>
          </div>
        </div>

        {/* Measurement rack */}
        <div className="rack" role="list" aria-label="Selected measured results">
          {RACK.map((r) => {
            const project = projectFromHash(r.href);
            const onClick = (e) => {
              if (!project || !onOpenProject || !isPlainClick(e)) return;
              e.preventDefault();
              onOpenProject(project);
            };
            return (
              <div className="rack__cell" role="listitem" key={r.label}>
                <a
                  className="readout"
                  href={r.href}
                  onClick={onClick}
                  aria-haspopup={project ? "dialog" : undefined}
                  style={{ "--tone": r.tone }}
                >
                  <span className="readout__v">
                    {r.value}<span className="readout__u">{r.unit}</span>
                  </span>
                  <span className="readout__l">{r.label}</span>
                  <span className="readout__s">
                    {r.source}
                    {/* In-page jumps don't wear the arrow that opens things */}
                    {project ? <ArrowUpRight size={10} /> : <ArrowDown size={10} />}
                  </span>
                </a>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
