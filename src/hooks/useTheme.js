import { useState } from 'react';

// Must match the key read by the inline script in index.html, which applies a
// saved dark theme before the first paint.
export const THEME_KEY = 'syllabus-theme';

// Light is the default. The choice is remembered in this browser.
export function useTheme() {
  const [theme, setTheme] = useState(() => {
    try {
      return localStorage.getItem(THEME_KEY) === 'dark' ? 'dark' : 'light';
    } catch {
      return 'light';
    }
  });
  function toggleTheme() {
    const next = theme === 'dark' ? 'light' : 'dark';
    setTheme(next);
    try {
      localStorage.setItem(THEME_KEY, next);
    } catch {
      // Storage may be disabled; the theme still applies until the page reloads.
    }
  }
  return [theme, toggleTheme];
}
