# AGENTS.md

Guidance for coding agents working in this repository.

## Layout: two live sites, one repo

| Folder | Stack | Vercel project | Live at |
|---|---|---|---|
| `vibe-crafted/` | Vite 8 + React 18, plain CSS, Vitest | `shreyash` (Root Directory `vibe-crafted`) | https://www.shreyash.codes/ (the apex 308-redirects to `www`) |
| repo root | Create React App via CRACO, Tailwind, Framer Motion, EmailJS, Jest | `shreyash-meshram-portfolio` | https://shreyash-meshram.vercel.app/ |

Both are kept live on purpose. Every push to `main` deploys both. Before you change one, check which folder you're in. Absolute URLs in `vibe-crafted/` use `https://www.shreyash.codes`.

`resources/` holds the CV source files (.docx and .pdf). Each app serves its own copy at `/resources/Shreyash-Meshram-CV.pdf`.

## Commands

Use Node 24 for both apps. npm 11 writes the lockfiles, and npm 10 rejects them in `npm ci`.

- `vibe-crafted/`: `npm run dev` (port 5173), `npm test` (Vitest), `npm run build` (writes `dist/`), `npm run preview`
- Root: `npm start`, `npm test` (Jest), `npm run lint`, `npm run build` (writes `build/`)

CI (`.github/workflows/ci.yml`) runs `npm ci`, the tests and the build for both apps, plus lint for the root app. For `vibe-crafted`, it also checks that the bundle has no dev-only edit-mode code.

## Rules for `vibe-crafted/`

- Read `vibe-crafted/PRODUCT.md` before changing content or design. The "Instrument" identity is binding, and every number needs a source.
- Content comes from `vibe-crafted/src/data/portfolio.jsx`. The case studies in `vibe-crafted/public/case-studies/` are self-contained static HTML. Keep their tokens in `case-study.css` in step with `src/styles/globals.css`.
- The CSP in `vibe-crafted/vercel.json` pins a SHA-256 of the inline theme script in `index.html`. If you change that script, update the hash. `tests/security-headers.test.js` checks it.
- The build prerenders the page (`scripts/prerender.mjs`) and `src/main.jsx` hydrates it. Never read `window`, the time, the theme or the URL while rendering: gate it on `useHydrated()` (`src/lib/hydrated.js`). `tests/prerender.test.jsx` checks the two renders match.
- `/fonts` and `/assets` are cached as immutable. Changing a font file means giving it a new name.
- Gate dev-only code with `import.meta.env.DEV` read directly. If you wrap it in a helper function, the minifier keeps the code in the production bundle.

## Design polish rules for `vibe-crafted/`

`vibe-crafted/DESIGN_SYSTEM.md` has the full system. These rules are the ones a change most often breaks:

- Use the tokens in `src/styles/globals.css` (spacing `--s-*`, type `--t-*`, `--control-h`, `--dur-*`, `--z-*`, `--elev-*`) instead of new raw values.
- Grid tracks are `minmax(0, 1fr)`, and long strings get `overflow-wrap: anywhere`. Never hide overflow on `body`: fix the element. The site must not scroll sideways from 320px to 3440px.
- Write `vh` with an `svh`/`dvh` line after it, and pad full-screen layers with `env(safe-area-inset-*)`.
- Never put `backdrop-filter`, `filter` or `transform` on `.nav`. The mobile menu is fixed inside it and would shrink to the bar's height.
- Animate only `transform` and `opacity`, and honour `prefers-reduced-motion`. Theme changes go through the View Transitions cross-fade in `app.jsx`; don't transition colour on every element.
- Say states in words, not only colour. Announce results through `announce()`. Overlays are `inert` when closed, trap Tab, close on Escape and return focus.
- Text contrast is 4.5:1 in both themes. `--ink-mute` has no headroom (4.54:1 on light `--bg`), so keep it off translucent or sunk surfaces.
- Shadows are for floating surfaces only (the palette and the drawer). Use SVG icons, not text glyphs.

## Root app

- Its CSP is in the root `vercel.json`. It allows Google Fonts, cdnjs (Font Awesome) and `api.emailjs.com`.
- The build sets `INLINE_RUNTIME_CHUNK=false`, so CRA emits no inline script for the CSP to block.
