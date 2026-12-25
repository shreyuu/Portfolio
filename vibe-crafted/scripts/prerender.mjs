// Last build step: writes the rendered page into dist/index.html, so the first
// paint needs no JavaScript, and inlines the stylesheet, which saves the one
// request that would still block it. src/main.jsx then hydrates the page.

import { readFileSync, rmSync, writeFileSync } from "node:fs";

// Before React loads: picks its production build
process.env.NODE_ENV = "production";

const DIST = new URL("../dist/", import.meta.url);
const SSR = new URL("../dist-ssr/", import.meta.url);
const MOUNT = '<div id="app"></div>';
const STYLESHEET = /<link rel="stylesheet"[^>]*href="\.\/(assets\/[^"]+\.css)">/;

const { render } = await import(new URL("entry-server.js", SSR));
const page = new URL("index.html", DIST);
const html = readFileSync(page, "utf8");
const link = html.match(STYLESHEET);

// Fail the build rather than ship an empty or unstyled page
if (!html.includes(MOUNT) || !link) throw new Error("prerender: dist/index.html has no mount point or stylesheet");

const cssFile = new URL(link[1], DIST);
// Its URLs are relative to assets/; the page sits one level up
const css = readFileSync(cssFile, "utf8").replaceAll("../fonts/", "./fonts/");

// Replacer functions: "$" in the content must not read as a pattern
writeFileSync(
  page,
  html.replace(link[0], () => `<style>${css}</style>`).replace(MOUNT, () => `<div id="app">${render()}</div>`)
);
rmSync(cssFile);
rmSync(SSR, { recursive: true });
