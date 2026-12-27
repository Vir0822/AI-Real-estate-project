const THEME_SCRIPT = `
(function () {
  try {
    var stored = localStorage.getItem("theme");
    var isDark = stored === "dark" || (stored !== "light" && window.matchMedia("(prefers-color-scheme: dark)").matches);
    document.documentElement.classList.toggle("dark", isDark);
  } catch (e) {}
})();
`

/** Applies the saved (or system) theme to <html> before first paint, so there's no flash of the wrong theme. */
export function ThemeScript() {
  // eslint-disable-next-line react/no-danger -- a fixed text written above: no outside data ever reaches it
  return <script dangerouslySetInnerHTML={{ __html: THEME_SCRIPT }} />
}
