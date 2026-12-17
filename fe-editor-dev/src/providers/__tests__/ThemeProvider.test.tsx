import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { useTheme } from '@/hooks/useTheme';
import ThemeProvider from '@/providers/ThemeProvider';

function ThemeToggle() {
  const { theme, toggleTheme } = useTheme();
  return (
    <button type='button' onClick={toggleTheme}>
      {theme}
    </button>
  );
}

/** True while a stylesheet that turns every transition off is in the document. */
const transitionsSuppressed = () =>
  Array.from(document.head.querySelectorAll('style')).some((style) =>
    /transition:\s*none\s*!important/.test(style.textContent ?? ''),
  );

/** Records, for every `data-theme` change on <html>, whether transitions were off at that moment. */
function watchThemeSwitches() {
  const switches: { theme: string | null; suppressed: boolean }[] = [];
  const observer = new MutationObserver(() => {
    switches.push({
      theme: document.documentElement.getAttribute('data-theme'),
      suppressed: transitionsSuppressed(),
    });
  });
  observer.observe(document.documentElement, {
    attributes: true,
    attributeFilter: ['data-theme'],
  });
  return { switches, stop: () => observer.disconnect() };
}

describe('ThemeProvider', () => {
  beforeEach(() => {
    // jsdom has no matchMedia; the system preference is light.
    vi.stubGlobal('matchMedia', (query: string) => ({ matches: false, media: query }));
    localStorage.clear();
    document.documentElement.removeAttribute('data-theme');
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    document.head.querySelectorAll('style').forEach((style) => {
      style.remove();
    });
  });

  it('applies the stored theme on mount', async () => {
    localStorage.setItem('theme', 'dark');
    render(
      <ThemeProvider>
        <ThemeToggle />
      </ThemeProvider>,
    );

    expect(await screen.findByRole('button', { name: 'dark' })).toBeInTheDocument();
    expect(document.documentElement).toHaveAttribute('data-theme', 'dark');
  });

  it('switches the theme with every transition turned off, so menus do not flash', async () => {
    const user = userEvent.setup();
    render(
      <ThemeProvider>
        <ThemeToggle />
      </ThemeProvider>,
    );
    const toggle = await screen.findByRole('button', { name: 'light' });

    const watcher = watchThemeSwitches();
    await user.click(toggle);
    await waitFor(() => expect(watcher.switches).toHaveLength(1));
    watcher.stop();

    expect(watcher.switches[0]).toEqual({ theme: 'dark', suppressed: true });
    expect(localStorage.getItem('theme')).toBe('dark');
    // Transitions come back once the new colors are painted, so hover/fade
    // animations keep working after the switch.
    await waitFor(() => expect(transitionsSuppressed()).toBe(false));
  });
});
