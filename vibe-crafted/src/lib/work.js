// The work table's shared logic: a project's URL (#work/<slug>), the drawer's
// history handling, and which projects use a given tool.

import React from "react";
import { PORTFOLIO } from "../data/portfolio.jsx";
import { useHydrated } from "./hydrated.js";

const HASH_PREFIX = "#work/";

// The case study's file name is already a short, stable, unique slug
// (fengine, feature-drift-mcr); a project without one falls back to its number.
export function projectSlug(p) {
  const m = p.caseStudy && p.caseStudy.match(/([^/]+)\.html$/);
  return m ? m[1] : p.n;
}

export const projectHash = (p) => HASH_PREFIX + projectSlug(p);

export function projectFromHash(hash, projects = PORTFOLIO.projects) {
  if (!hash || !hash.startsWith(HASH_PREFIX)) return null;
  // Compared raw, never decoded: slugs are plain names, and decoding a mangled
  // link ("#work/%E0") throws while the page first renders.
  const slug = hash.slice(HASH_PREFIX.length);
  return projects.find((p) => projectSlug(p) === slug) || null;
}

// shortcut: three hand-kept aliases for where the toolkit names a tool
// differently from the project stacks; add one when a toolkit tag shows no count.
const ALIASES = { tailwindcss: "tailwind", postgresql: "postgres", "rest apis": "rest" };

const norm = (s) => s.toLowerCase();

// "Django" also finds "Django Channels"; "C" does not find "CNN".
function usesTool(stackItem, tag) {
  const item = norm(stackItem);
  return item === tag || item.startsWith(`${tag} `);
}

export function projectsUsing(projects, tag) {
  const t = ALIASES[norm(tag)] || norm(tag);
  return projects.filter((p) => p.stack.some((s) => usesTool(s, t)));
}

export const ALL_WORK = { type: "channel", value: "All" };

export function filterProjects(projects, filter) {
  if (filter.type === "stack") return projectsUsing(projects, filter.value);
  if (filter.value === ALL_WORK.value) return projects;
  return projects.filter((p) => p.domain === filter.value);
}

const isDrawerEntry = () => window.history.state?.drawer === true;
const pageUrl = () => window.location.pathname + window.location.search;

/**
 * The open project lives in the URL, so a drawer can be linked to, and Back
 * closes it instead of leaving the site. Opening pushes one history entry;
 * stepping between projects replaces it, so Back never walks the list.
 */
export function useProjectRoute() {
  // The prerendered page has every drawer closed; a deep link opens its own
  // straight after hydration
  const hydrated = useHydrated();
  const [active, setActive] = React.useState(() => (hydrated ? projectFromHash(window.location.hash) : null));

  React.useEffect(() => {
    const sync = () => setActive(projectFromHash(window.location.hash));
    sync();
    window.addEventListener("popstate", sync);
    window.addEventListener("hashchange", sync);
    return () => {
      window.removeEventListener("popstate", sync);
      window.removeEventListener("hashchange", sync);
    };
  }, []);

  const swap = React.useCallback((p) => {
    window.history.replaceState(window.history.state, "", projectHash(p));
    setActive(p);
  }, []);

  // A drawer already in the URL (opened here or deep-linked) is swapped, so
  // closing never lands on the project that was open before.
  const open = React.useCallback((p) => {
    if (projectFromHash(window.location.hash)) return swap(p);
    window.history.pushState({ drawer: true }, "", projectHash(p));
    setActive(p);
  }, [swap]);

  // `to` lands the URL somewhere else instead (e.g. "#projects" after picking
  // a stack filter), replacing the drawer's entry so Back skips it.
  const close = React.useCallback((to) => {
    setActive(null);
    if (to) window.history.replaceState(null, "", to);
    else if (isDrawerEntry()) window.history.back();
    else window.history.replaceState(null, "", pageUrl());
  }, []);

  return { active, open, swap, close };
}
