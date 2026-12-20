// Hero — instrument nameplate + a rack of measured, cited results

import React from "react";
import { PORTFOLIO } from "../data/portfolio.jsx";
import { ArrowDown, ArrowUpRight } from "../components/primitives.jsx";
import { projectFromHash } from "../lib/work.js";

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
            dateTime={time.toISOString()}
            aria-label={`Local time in Nottingham: ${timeStr} ${zone}`}
          >
            {timeStr} {zone}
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

      <style>{`
        .hero {
          padding: 132px 0 var(--section-end);
          position: relative;
        }

        .hero__strip {
          display: flex;
          align-items: center;
          gap: 10px 26px;
          flex-wrap: wrap;
          padding-bottom: 14px;
          border-bottom: 1px solid var(--rule-soft);
          margin-bottom: 30px;
          animation: fadeIn 600ms ease both;
        }

        .hero__strip-t { margin-left: auto; }

        .hero__live {
          display: inline-block;
          width: 6px; height: 6px;
          background: var(--accent);
          margin-right: 8px;
          vertical-align: 1px;
          animation: blip 2.4s steps(1, end) infinite;
        }

        /* The name fades as one plate. Fading each line on its own let the
           first line's descenders cross the second line's caps at half
           opacity, a darker seam mid-animation, and read as two pieces. */
        .hero__name {
          margin: 0;
          font-size: var(--t-display);
          display: grid;
          animation: plate-in 700ms ease-out both;
        }

        /* The nameplate calibrates in: the variable width axis settles from
           condensed to its resting width, the way a gauge swings to true.
           It starts legible (thin, condensed, partly lit) so the name is
           readable from the first frame and counts as painted at once. */
        .hero__line {
          display: block;
          font-variation-settings: "wdth" 87, "wght" 700;
          animation: calibrate 1000ms cubic-bezier(.2,.75,.2,1) both;
          animation-delay: calc(var(--i) * 110ms);
          white-space: nowrap;
        }

        @keyframes plate-in {
          from { opacity: 0.35; }
          to   { opacity: 1; }
        }

        @keyframes calibrate {
          from { font-variation-settings: "wdth" 75, "wght" 300; letter-spacing: 0.06em; }
          to   { font-variation-settings: "wdth" 87, "wght" 700; letter-spacing: -0.015em; }
        }

        @keyframes fadeIn { from { opacity: 0; } }

        @keyframes blip {
          0%, 55% { opacity: 1; }
          56%, 100% { opacity: 0.25; }
        }

        .hero__thesis {
          display: grid;
          grid-template-columns: minmax(0, 1.35fr) minmax(0, 1fr);
          gap: 40px;
          align-items: end;
          margin-top: 40px;
          padding-top: 26px;
          border-top: 1px solid var(--rule-soft);
        }

        .hero__lede {
          margin: 0;
          font-size: clamp(18px, 1.9vw, 25px);
          line-height: 1.45;
          letter-spacing: -0.015em;
          color: var(--ink);
          max-width: 34ch;
        }

        .hero__lede em {
          font-style: italic;
          color: var(--accent);
        }

        .hero__cta {
          display: flex;
          gap: 10px;
          flex-wrap: wrap;
          justify-content: flex-end;
        }

        /* Rack — four channels, hairline-separated, like a meter bridge */
        .rack {
          margin-top: 56px;
          display: grid;
          grid-template-columns: repeat(4, minmax(0, 1fr));
          border-top: 1px solid var(--rule);
          border-bottom: 1px solid var(--rule-soft);
        }

        .rack__cell { border-right: 1px solid var(--rule-hair); }
        .rack__cell:last-child { border-right: 0; }

        /* Each readout opens its source. It lights the way a project row
           does: a channel-coloured trace sweeps across the top edge. */
        .readout {
          position: relative;
          height: 100%;
          padding: 20px 20px 18px;
          display: grid;
          gap: 5px;
          align-content: start;
          text-decoration: none;
          color: inherit;
          transition: background .22s ease;
        }

        .readout::before {
          content: "";
          position: absolute;
          left: 0; right: 0; top: -1px;
          height: 2px;
          background: var(--tone);
          transform: scaleX(0);
          transform-origin: left;
          transition: transform .32s var(--ease);
        }

        .readout:focus-visible { background: var(--bg-raised); outline-offset: -2px; }
        .readout:focus-visible::before { transform: scaleX(1); }

        @media (hover: hover) and (pointer: fine) {
          .readout:hover { background: var(--bg-raised); }
          .readout:hover::before { transform: scaleX(1); }
          .readout:hover .readout__s { color: var(--ink); }
          .readout:hover .readout__s svg { color: var(--tone); }
        }

        .readout__v {
          color: var(--tone);
          font-family: var(--mono);
          font-variation-settings: "wdth" 82, "wght" 700;
          font-size: clamp(30px, 3.4vw, 46px);
          line-height: 1;
          letter-spacing: -0.03em;
          font-variant-numeric: tabular-nums;
        }

        .readout__u {
          font-size: 0.46em;
          margin-left: 0.12em;
          font-variation-settings: "wdth" 82, "wght" 500;
          vertical-align: 0.5em;
        }

        .readout__l {
          font-family: var(--mono);
          font-variation-settings: "wdth" 88, "wght" 500;
          font-size: var(--t-label);
          letter-spacing: 0.14em;
          text-transform: uppercase;
          color: var(--ink);
          margin-top: 4px;
        }

        .readout__s {
          display: inline-flex;
          align-items: baseline;
          gap: 6px;
          font-size: var(--t-caption);
          line-height: 1.45;
          color: var(--ink-mute);
          transition: color .2s ease;
        }

        .readout__s svg { align-self: center; transition: color .2s ease; }

        @media (max-width: 980px) {
          .hero__thesis { grid-template-columns: 1fr; gap: 26px; align-items: start; }
          .hero__cta { justify-content: flex-start; }
          .rack { grid-template-columns: repeat(2, minmax(0, 1fr)); }
          .rack__cell:nth-child(2) { border-right: 0; }
          .rack__cell:nth-child(-n+2) { border-bottom: 1px solid var(--rule-hair); }
        }

        @media (max-width: 560px) {
          .hero { padding-top: 112px; }
          .hero__strip { gap: 14px; }
          .hero__strip-t { margin-left: 0; }
          .rack { grid-template-columns: 1fr; }
          .rack__cell { border-right: 0; border-bottom: 1px solid var(--rule-hair); }
          .rack__cell:last-child { border-bottom: 0; }
        }

        @media (prefers-reduced-motion: reduce) {
          .hero__strip, .hero__name { animation: none; }
          .hero__line {
            animation: none;
            font-variation-settings: "wdth" 87, "wght" 700;
          }
          .hero__live { animation: none; }
          /* The sweep becomes a fade */
          .readout::before { transform: none; opacity: 0; transition: opacity .15s ease; }
          .readout:hover::before, .readout:focus-visible::before { opacity: 1; }
        }
      `}</style>
    </section>
  );
}
