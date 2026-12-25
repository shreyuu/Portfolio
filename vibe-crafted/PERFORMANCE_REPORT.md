# Performance report: www.shreyash.codes

Date: 2026-12-21. Branch: `perf/vibe-crafted-performance`, from `main` at `f764df7`. Scope: `vibe-crafted/` only. The root site (shreyash-meshram.vercel.app) is unchanged.

## 1. Executive summary

The site was already fast (Lighthouse mobile 97 locally, 100 live). Four problems remained:

- **Nothing painted until the JavaScript ran.** The HTML was an empty `<div id="app">`.
- **Every file was revalidated on every visit.** Even hashed assets were sent with `max-age=0, must-revalidate`.
- **Fonts were two thirds of the transfer**, and half of each Instrument Sans file was a width axis the site never uses.
- **The scroll recorder ran per frame**, so its trace moved two to three times too fast on 120–180Hz screens.

On an applied slow-4G profile the first paint and LCP went from **1332 ms to 388 ms**, repeat visits from **500 ms to 260 ms** and 7 requests to 2, and the first-visit transfer fell **23%**. The design is unchanged: 14 before/after screenshots differ by at most 1/255 in any colour channel.

## 2. Before and after

All figures are **lab measurements** of production builds on one Mac, served locally with brotli and the headers from `vercel.json`. None of them are field data. Values are medians.

| Metric | Before | After | Change |
|---|---|---|---|
| Lighthouse mobile (perf / a11y / best practices / SEO) | 97 / 100 / 100 / 100 | 99 / 100 / 100 / 100 | +2 |
| Lighthouse desktop | 100 / 100 / 100 / 100 | 100 / 100 / 100 / 100 | same |
| LCP, applied slow 4G, first visit | 1332 ms | 388 ms | −71% |
| LCP, applied slow 4G, repeat visit | 500 ms | 260 ms | −48% |
| LCP, Lighthouse simulated mobile | 2.40 s | 2.10 s | −0.3 s (target of 2.0 s missed in this mode) |
| LCP, Lighthouse desktop | 481 ms | 481 ms | same |
| FCP, applied slow 4G, first visit | 1332 ms | 388 ms | −71% |
| FCP, Lighthouse simulated mobile | 1.50 s | 1.50 s | same (on the 1.5 s target) |
| CLS, Lighthouse mobile | 0.0002 | 0.0002 | same |
| CLS, applied slow 4G | 0.0002 | 0.0016 | slightly higher, far under 0.05 |
| TBT | 0 ms | 0 ms | same |
| INP | not measured | not measured | needs field data |
| TTFB, live site | 63 ms | not measured | needs a deployment |
| JavaScript (raw / brotli) | 265.0 / 68.8 kB | 216.8 / 60.6 kB | −18% / −12% |
| CSS (raw) | 18.3 kB, plus about 36 kB inside the JS | 43.7 kB, inlined in the HTML | moved out of the JS |
| HTML document transfer | 2.0 kB | 17.7 kB | larger: it now holds the page and its CSS |
| Fonts transfer | 159.8 kB | 102.1 kB | −36% |
| Total first-visit transfer | 237.8 kB | 182.4 kB | −23% |
| Image transfer | none on the page | none | n/a |
| Requests, first / repeat visit | 7 / 7 | 6 / 2 | −1 / −5 |
| Scripting during a 3 s scroll (4× CPU slowdown) | 105 ms | 50 ms | −53% |
| Main-thread tasks during that scroll | 568 ms | 433 ms | −24% |
| Dropped frames during that scroll (60Hz) | 0 | 0 | same |
| JS heap after the scroll | 2.4 MB | 2.6 MB | +0.2 MB |
| Case study page transfer | 105.0 kB | 77.8 kB | −26% |
| Database queries, API response time | n/a | n/a | no database or API |

**Method.** Lighthouse 13.0.1, five runs per form factor. "Applied slow 4G" is five interleaved runs in headless Chromium at 150 ms latency, 1.6 Mbps and 4× CPU slowdown, reading the browser's own paint entries. Lighthouse's default mode *models* the slow network from a fast local load, which is why it shows a smaller gain. The scroll figures are medians of three runs. The live site before the change (three runs) scored 100 / 100 with a mobile LCP of 1.68 s.

## 3. Implementation

### Prerendered HTML, then hydration
- **Problem and cause:** the LCP element (the nameplate) waited for the whole bundle to load and run.
- **Change:** `npm run build` now renders `<App>` into `dist/index.html`. The browser paints it at once and React hydrates it. The time, theme, URL and pointer type wait for `useHydrated()`, so the first client render matches the HTML.
- **Files:** `scripts/prerender.mjs`, `src/entry-server.jsx`, `src/lib/hydrated.js`, `src/main.jsx`, `src/app.jsx`, `src/lib/work.js`, `src/components/primitives.jsx`, `src/sections/{hero,projects,contact}.jsx`, `src/components/selection-toolbar.jsx`, `package.json`.
- **Impact:** most of the paint gain. The full page is also readable with JavaScript off.
- **Trade-offs:** render code can't read browser state directly (noted in `AGENTS.md`). A section already on screen when the app starts stays put instead of replaying its reveal. The clock appears, and a dark-theme visitor's toggle becomes visible, once the app is running. A deep-linked project drawer slides in after hydration.
- **Verified by:** `tests/prerender.test.jsx` (dark theme, deep link, year change) and no console errors in the browser.

### CSS out of the bundle and into the page
- **Problem and cause:** seven components carried their CSS as unminified strings in the JavaScript, and the main stylesheet blocked rendering.
- **Change:** each block is now a `.css` file beside its component. The build inlines the one stylesheet.
- **Impact:** first paint 388 ms inlined against 696 ms with the same build and an external stylesheet.
- **Trade-off:** a repeat visit after a deployment downloads the CSS again with the HTML (about 9 kB). Lighthouse's simulated LCP slightly preferred the external file (1.95 s against 2.10 s); the observed measurement decided it.

### Slimmer fonts
- **Change:** Instrument Sans pinned to its normal width: upright 57.1 → 29.8 kB, italic 62.0 → 31.7 kB. Glyphs, weights and OpenType features are the same. New file names, because fonts are now cached for good.
- **Files:** `public/fonts/`, `src/styles/globals.css`, `public/case-studies/case-study.css`, `index.html`.
- **Trade-off:** the dev-only "All-Sans" tweak can no longer condense Instrument Sans. Visitors never see that panel.

### Cache headers
- **Change:** `vercel.json` sends `/assets` and `/fonts` as `max-age=31536000, immutable`, and icons and the social card for a day with stale-while-revalidate. HTML, the case-study CSS and the CV still revalidate, so a deployment shows up at once.
- **Impact:** a repeat visit makes 2 requests instead of 7.

### Scroll recorder and scroll work
- **Change:** the trace samples 60 times a second at any refresh rate. Colours are read once per theme instead of every frame. The playhead and progress bar write a transform directly instead of re-rendering React.
- **File:** `src/components/nav.jsx`.
- **Verified by:** a timing test at 60, 90, 120, 144 and 180Hz (arithmetic, not real displays).

### Smaller changes
- The dev-only Tweaks panel's controls no longer ship in the production bundle.
- The two full-screen blur backdrops are `visibility: hidden` while closed. Their effect was not measured separately.

## 4. Checklist

| Phase | Status |
|---|---|
| 2–3 Database queries and indexes | Not applicable: no database |
| 4 Static asset caching | Implemented and verified locally; confirm the headers after deployment |
| 4 API, backend, Redis and GitHub caching | Not applicable: content is static and the site makes no API calls |
| 5 Images and media | Not applicable: the page has no raster images, video or embeds. `og-image.png` is only fetched by social crawlers |
| 6 Optimistic UI | Already optimised: theme, filters and copy act at once and report failures. There is no contact form (email link and copy button) |
| 7 Bundle | Implemented: CSS and dev-only code removed |
| 7 Lazy-loading the palette and drawer | Deferred: TBT is 0 ms, and splitting would delay the first open |
| 7 Web Workers, duplicate dependencies | Not applicable: no heavy computation; three runtime dependencies |
| 8 Rendering | Implemented: static rendering, no React renders for scroll position. No blanket memoisation |
| 8 List virtualisation, `content-visibility` | Not applicable: 18 rows. Estimated heights would also break the spine's section marks |
| 9 Animation | Implemented: time-based recorder. Pausing off-screen and in hidden tabs, a DPR cap, passive listeners and reduced motion were already there |
| 10 CSS and fonts | Implemented. Preload, WOFF2 and `font-display: swap` were already there |
| 11 Network | Implemented. No third-party origins; analytics is same-origin and deferred |
| 12 Devices | Verified by emulation only: 320, 390, 768, 820, 1440 and 3440 px in Chromium |
| 13 Targets | Met, except simulated mobile LCP (2.10 s against 2.0 s) and FCP, which sits on its limit. INP not measured |
| 14 Regression testing | 117 unit tests (8 new), 27 browser checks, 14 screenshot comparisons |

**Not tested:** Safari, Firefox and Edge; real iPhone, iPad and high-refresh displays; external links (only local ones were requested); a long-session memory-leak hunt.

## 5. Recommendations

- **After deploying**, check the headers with `curl -I` on a `/assets/` file, and re-run Lighthouse on the live site.
- **Monitoring:** Vercel Speed Insights would give real LCP, INP and CLS. It adds a script, so it was not added here.
- **Largest remaining cost:** `react-dom`, about 60% of the JavaScript. Replacing it isn't justified at 0 ms TBT.
- **Suggested budgets:** JavaScript 75 kB gzipped, fonts 105 kB, first visit 200 kB, LCP 2.5 s, CLS 0.05. Lighthouse CI could enforce them.
- **Maintenance:** rename a font when you change it, keep browser state behind `useHydrated()`, and put component styles in `.css` files.
