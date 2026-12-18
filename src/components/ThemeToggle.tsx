"use client";

import { MoonIcon, SunIcon } from "./icons";

/**
 * The theme lives in a `data-theme` attribute on <html>, set before first paint by the inline
 * script in the root layout. Both icons are rendered and CSS shows the right one, so this
 * component needs no state and can't mismatch during hydration.
 */
export function ThemeToggle() {
  const toggle = () => {
    const root = document.documentElement;
    const next = root.getAttribute("data-theme") === "dark" ? "light" : "dark";
    root.setAttribute("data-theme", next);
    try {
      localStorage.setItem("theme", next);
    } catch {
      // Private mode: the choice just won't be remembered.
    }
  };

  return (
    <button type="button" onClick={toggle} className="btn btn-quiet btn-icon" aria-label="Switch between light and dark theme" title="Switch theme">
      <MoonIcon className="theme-icon-moon" />
      <SunIcon className="theme-icon-sun" />
    </button>
  );
}
