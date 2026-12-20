# Design system: "Instrument"

How the portfolio at www.shreyash.codes is built to look and behave. `PRODUCT.md` says what the site is for and what it may claim. This file says how a new section or component should be made so it matches the rest. The tokens live in `src/styles/globals.css`. Component styles sit in a `<style>` block inside each component and use those tokens.

The identity is fixed: a graph-paper ground, a magma signal ramp, Martian Mono for display and labels, Instrument Sans for reading, square corners, hairline rules and the chart-recorder spine. Refine inside it. Don't drift toward cream and serif, glass, gradients or rounded cards.

## Colour

Colours are hex values, tuned by hand for contrast and noted next to each token. The page has no gradient palette and no decorative colour.

| Role | Tokens | Rule |
|---|---|---|
| Ground | `--bg`, `--bg-raised`, `--bg-sunk` | Blue-tinted graph paper. Sections step between raised and sunk; nothing else changes the ground. |
| Ink | `--ink`, `--ink-soft`, `--ink-mute` | Three steps only. `--ink-mute` clears 4.5:1 on `--bg` in both themes (4.54 light, 5.51 dark), so muted text may sit on `--bg` or `--bg-raised`, never on a translucent layer or `--bg-sunk` (use `--ink-soft` there). |
| Rules | `--rule`, `--rule-soft`, `--rule-hair`, `--grid` | Separation is a 1px rule, not a shadow or a fill. |
| Signal | `--sig-0` … `--sig-4`, `--accent` (= `--sig-2`), `--accent-ink` | Sampled from the magma colour map. The accent is the only "hot" colour: selection, focus, the live mark, the hot stamp. |
| Channels | `--ch-vision`, `--ch-ml`, `--ch-data`, `--ch-llm`, `--ch-app`, `--ch-systems` | One per project class, each 4.5:1 or better. A swatch is always paired with its name. |

- Mix with `color-mix(in oklab, var(--token) N%, transparent)` for tints. Keep any tint off text that relies on the token's contrast.
- Native controls follow the theme through `color-scheme` (light on `:root`, dark on `html[data-theme="dark"]`).
- Case-study pages copy these tokens in `public/case-studies/case-study.css`. Change both together.

## Typography

| Token | Size | Use |
|---|---|---|
| `--t-display` | clamp(50px, 12.5vw, 168px) | The nameplate |
| `--t-h1` … `--t-h4` | clamped | Section and entry headings |
| `--t-body` | 16px | Reading text |
| `--t-body-s` | 15px | Secondary prose: role blurbs, drawer lists |
| `--t-small` | 14px | Notes, list items, spec values |
| `--t-caption` | 13px | Sources, hints, module lists. The floor for sans text. |
| `--t-label`, `--t-micro` | 11px | Mono only: labels, counts, chips, key hints |

- **Two families.** Mono (Martian Mono, variable `wdth`/`wght`) carries both ends of the scale. Sans (Instrument Sans) carries reading text. Never set sans below 13px, and never use a weight under 400 for small text.
- **Figures.** Martian Mono's zero is slashed by default. `pre, code, kbd, .mono` also set `tabular-nums slashed-zero`, so a fallback mono keeps the same figures and live numbers (the clock, counts) don't jitter.
- **Wrapping.** `h1–h3` use `text-wrap: balance`. `p, li, dd` use `text-wrap: pretty`. Long unbroken strings (titles, emails, URLs) get `overflow-wrap: anywhere` on their own element, plus `min-width: 0` when they're a flex or grid child.
- **Hanging punctuation.** `p, li, dd, blockquote` set `hanging-punctuation: first allow-end last` (Safari only). On wide layouts, list markers hang outside the text column (negative margin equal to the marker plus its gap), so item text lines up with the paragraph above it.
- **Highlights.** `::selection` is the accent. `mark` and inline value chips get about 0.12em of side padding and `box-decoration-break: clone`, so a highlight that wraps keeps its padding on every line. Where a highlight sits on an accent-filled row, it becomes an underline, because a tint there would drop the text below 4.5:1.

## Space and layout

- **Spacing** uses a 4px base: `--s-1` (4) through `--s-16` (64). Pick the nearest step; don't invent a value.
- **Container:** `.wrap` is `max-width: var(--wrap-max)` (1360px) with `padding-inline: var(--gutter)`. The spine anchors to the container's edge, so ultrawide screens don't strand it.
- **Sections** use `--section-pad` / `--section-end` (smaller under 720px).
- **Grids** use `minmax(0, 1fr)`, never a bare `1fr`. A bare `1fr` track can't shrink below its longest word, and that is what pushed the page sideways at 320px.
- **No global `overflow-x: hidden`.** Fix the element that overflows. A component may scroll on its own axis (`pre` does).
- **Viewport height:** write a `vh` line, then the `svh` (stable) or `dvh` (follows the browser bars) line after it. Full-screen layers add `env(safe-area-inset-*)` to their padding.
- **Anchors:** `html` has `scroll-padding-top: calc(var(--nav-h) + var(--s-4))`, so jumped-to headings and focused elements clear the fixed bar (WCAG 2.4.11).

## Controls

| Pattern | Class | Notes |
|---|---|---|
| Action | `.stamp`, `.stamp--solid`, `.stamp--hot` | `min-height: var(--control-h)` (48px). `.stamp--sm` is 38px, for the nav. Icon 10–12px, text in mono caps. |
| Nav control | `.nav-ctl` | 38px tall, shares the stamp border. |
| Filter | `.chan-btn` | `aria-pressed`. Selected is filled ink: a change of fill, not only of colour. |
| Tag | `.tag`, `.tag--btn` | Only a tag that filters something is a button. |
| Disclosure | `<details>`/`<summary>` | SVG chevron that rotates 90°. Opening animates height where `::details-content` is supported; elsewhere it opens at once. |

- Related actions sit on one line at the same height. Under 520px they may stack full-width; they never wrap mid-label.
- A control whose label changes reserves the width of its longest label (`min-width` in `ch` plus tracking), so nothing beside it moves.
- Hover styles go inside `@media (hover: hover) and (pointer: fine)`. Nothing is reachable only on hover.
- Use authored SVG icons, not text glyphs (no "✕", "›" or "✓" as icons).

## Elevation

Only surfaces that float over the page cast a shadow: the command palette (`--elev-overlay`) and the project drawer (`--elev-edge`). Light-theme shadows are tinted from the ground's navy and layered (contact, mid, ambient). Dark-theme shadows are neutral, because a tint disappears on a near-black ground; depth there comes from the border. Everything printed on the page stays flat and ruled. An element parked off-screen drops its shadow (`.pdx[aria-hidden="true"]`).

The nav bar is solid `--bg` once scrolled, not frosted. Never put `backdrop-filter`, `filter` or `transform` on `.nav`: that makes it the containing block for the fixed mobile menu inside it, and the menu shrinks to 62px.

## Motion

- **Durations by job:** `--dur-1` 120ms (row highlight), `--dur-2` 200ms (hover colour), `--dur-3` 320ms (fills, drawer, nav bar), `--dur-4` 720ms (reveals). One curve: `--ease`.
- **Animate `transform` and `opacity`.** The scroll progress bar is a `scaleX`, not a width. `will-change` is left to the browser.
- **Fade groups, not parts.** The nameplate fades as one element while each line calibrates its width axis. Lines fading separately showed a darker seam where they overlapped. Theme changes use the View Transitions API: the old and new page cross-fade as one snapshot. Transitioning colour on every element dropped to about 15fps under 4× CPU throttling; the snapshot cross-fade holds 60fps.
- **Content is never hidden behind motion.** The nameplate starts at 35% opacity, so it counts as painted on the first frame (observed LCP equals FCP). Reveals enhance text that is already present.
- **Reduced motion:** `prefers-reduced-motion: reduce` switches off entrance animations, the calibrate effect, the row fade, the spine animation and the theme cross-fade. State changes stay instant and complete.
- **Stacking:** use the z tokens (`--z-spine` 700 < `--z-nav` 800 < `--z-progress` 900 < `--z-cmdk` 1100 < `--z-drawer` 1200 < `--z-skip` 2000). Don't write raw z-index numbers.

## States in words

Colour is never the only signal.

- **Availability:** the blinking square is `aria-hidden`; the words "Available for work" carry the meaning.
- **Copy email:** the hint reads Copy, Copied or Failed (all the same width), and the result is announced through `announce()` (`#sr-status`). A failure stays on screen with the address as selectable text. `copyText()` tries the Clipboard API, then the legacy `execCommand` route, and only then reports failure.
- **Filters:** the pressed button is filled, and the change is announced ("Showing 2 LLM projects").
- **Links:** a link that opens a new tab has a hidden "(opens in a new tab)" after its text. Downloads say "PDF".
- **Palette:** the footer shows the result count. An empty search explains itself and suggests what to try.

## Overlays (palette, drawer, mobile menu)

- Closed: `inert`, out of the tab order, and the backdrop is inert too.
- Open: focus moves inside. Tab is trapped. Escape closes. Page scroll is locked with `lockScroll()`, and the overlay uses `overscroll-behavior: contain`.
- Closed again: focus returns to the opener. If the opener is gone, it goes to the matching `[data-project]` row.
- The palette supports ⌘K and Ctrl+K, arrow keys and Enter. It marks the matched text and keeps its listbox mounted even when empty, so `aria-controls` stays valid. Its input turns off autocorrect and autocapitalise and sets `enterkeyhint="go"` for phone keyboards.

## Focus

- `:focus-visible` gets a `--focus-w` (2px) accent outline at `--focus-offset` (3px). The accent clears 3:1 against both grounds.
- Never remove an outline without a replacement. The only exception is `#main:focus`: `main` is a skip-link target, not a control.
- The skip link is the first stop in the tab order and moves focus into `main` (`tabIndex={-1}`).

## Metadata

`index.html` carries the title, description, canonical, robots (`max-image-preview:large`), Open Graph (with `og:locale` `en_GB`, image type, 1200×630 size and alt text), the X large-image card with alt text, JSON-LD `Person`, `favicon.ico` plus SVG favicon, the apple-touch icon and a `theme-color` per scheme. `public/robots.txt` and `public/sitemap.xml` list the site and its case studies. The inline theme script is pinned by hash in the CSP in `vercel.json`, and `tests/security-headers.test.js` checks it.

## Checklist for a new component

1. Tokens only: colour, type step, spacing step, control height, duration, z layer.
2. No horizontal overflow from 320px to 3440px, and at 200% zoom (a 720px-wide layout on a 1440px screen). Check long strings.
3. Keyboard: reachable, visible focus, Escape and focus return if it overlays anything.
4. States in words, with announcements for results that don't move focus.
5. Reduced motion respected. Only `transform` and `opacity` animate.
6. Contrast of 4.5:1 for text and 3:1 for UI, in both themes.
7. Run `npm test` and `npm run build`. Check it in the browser in both themes.
