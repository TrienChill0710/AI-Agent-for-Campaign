'use client';

import { useCallback, useEffect, useLayoutEffect, useState } from 'react';
import { type Theme, ThemeContext } from '@/hooks/useTheme';

const THEME_STORAGE_KEY = 'theme';

/**
 * Switches the token set with every CSS transition off. Elements with
 * `transition-colors` (menu rows, the active menu icon tile) would otherwise fade
 * from the old palette to the new one while their surroundings switch at once,
 * which reads as a flash on the menu.
 */
function applyThemeWithoutTransitions(theme: Theme) {
  const style = document.createElement('style');
  style.textContent = '*,*::before,*::after{transition:none!important}';
  document.head.appendChild(style);

  document.documentElement.setAttribute('data-theme', theme);

  // Flush styles so the new colors are computed while transitions are still off,
  // then bring transitions back for hover and open/close animations.
  window.getComputedStyle(document.body);
  setTimeout(() => style.remove(), 1);
}

export default function ThemeProvider({ children }: { children: React.ReactNode }) {
  const [theme, setThemeState] = useState<Theme>('light');
  const [mounted, setMounted] = useState(false);

  // Initialize theme from localStorage or system preference
  useEffect(() => {
    const storedTheme = localStorage.getItem(THEME_STORAGE_KEY) as Theme | null;
    if (storedTheme) {
      setThemeState(storedTheme);
    } else if (window.matchMedia('(prefers-color-scheme: dark)').matches) {
      setThemeState('dark');
    }
    setMounted(true);
  }, []);

  // Apply theme to document via data-theme attribute (tokens.css handles the rest).
  // A layout effect so the tokens switch in the same frame as the components that
  // render from `theme` (the toggle icon, theme-specific decorations).
  useLayoutEffect(() => {
    if (!mounted) return;

    applyThemeWithoutTransitions(theme);
    localStorage.setItem(THEME_STORAGE_KEY, theme);
  }, [theme, mounted]);

  const setTheme = useCallback((newTheme: Theme) => {
    setThemeState(newTheme);
  }, []);

  const toggleTheme = useCallback(() => {
    setThemeState((prev) => (prev === 'light' ? 'dark' : 'light'));
  }, []);

  // Prevent flash of wrong theme
  if (!mounted) {
    return null;
  }

  return (
    <ThemeContext.Provider value={{ theme, setTheme, toggleTheme }}>
      {children}
    </ThemeContext.Provider>
  );
}
