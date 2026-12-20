// Resolves true when the text reached the clipboard and false when the browser
// refused (insecure context, denied permission, no Clipboard API), so each
// caller can show its own fallback instead of failing silently.

export async function copyText(text) {
  if (navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      // Refused (unfocused document, permissions policy): try the old route
    }
  }
  return legacyCopy(text);
}

// The pre-Clipboard-API route: select a hidden textarea and ask the document
// to copy it. Deprecated, but it still works in some places writeText is
// refused, and it reports failure honestly.
function legacyCopy(text) {
  if (typeof document.execCommand !== "function") return false;
  const prev = document.activeElement;
  const ta = document.createElement("textarea");
  ta.value = text;
  ta.setAttribute("readonly", "");
  ta.style.cssText = "position:fixed;top:0;left:0;opacity:0;pointer-events:none";
  document.body.appendChild(ta);
  ta.select();
  let ok = false;
  try {
    ok = document.execCommand("copy");
  } catch {
    ok = false;
  }
  ta.remove();
  if (prev instanceof HTMLElement) prev.focus({ preventScroll: true });
  return ok;
}
