import { screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { getToggle, goBack, openScreen, renderView } from './test-utils';

/**
 * Storefront Settings configures the buyer-facing storefront only and must
 * never change the appearance of anything else.
 *
 * A settings sweep must leave the document outside the preview pane untouched —
 * no style written to `documentElement` / `body`, no injected `<style>`, no
 * mutated editor chrome.
 */
describe('Storefront Settings containment', () => {
  /** Drives every setting away from its default across all three screens. */
  async function sweepAllSettings(user: Awaited<ReturnType<typeof renderView>>['user']) {
    await openScreen(user, 'Preview image & interaction');
    await user.click(screen.getByRole('radio', { name: /On Product page/ }));
    await user.click(screen.getByRole('radio', { name: /Zoom on hover/ }));
    await user.click(getToggle('Allow zoom'));
    await user.click(getToggle('Allow rotate'));
    await user.click(getToggle('Allow move'));
    await goBack(user, 'Preview image & interaction');

    await openScreen(user, 'Option styles');
    await user.click(getToggle('Allow collapse each option'));
    await user.click(getToggle('Show scrollbar'));
    await user.click(screen.getByRole('radio', { name: /^Square$/ }));
    await goBack(user, 'Option styles');

    await openScreen(user, 'CTA buttons');
    await user.click(getToggle('Show Share button'));
    await goBack(user, 'CTA buttons');
  }

  it('writes no inline style to the document root or body', async () => {
    const { user } = await renderView();

    const rootStyleBefore = document.documentElement.getAttribute('style');
    const bodyStyleBefore = document.body.getAttribute('style');

    await sweepAllSettings(user);

    expect(document.documentElement.getAttribute('style')).toBe(rootStyleBefore);
    expect(document.body.getAttribute('style')).toBe(bodyStyleBefore);
  });

  it('injects no <style> element', async () => {
    const { user } = await renderView();
    const styleCountBefore = document.querySelectorAll('style').length;

    await sweepAllSettings(user);

    expect(document.querySelectorAll('style')).toHaveLength(styleCountBefore);
  });

  it('leaves the editor chrome outside the preview pane unchanged', async () => {
    const { user } = await renderView();

    const save = screen.getByRole('button', { name: 'Save' });
    const classBefore = save.getAttribute('class');
    const styleBefore = save.getAttribute('style');

    await sweepAllSettings(user);

    const saveAfter = screen.getByRole('button', { name: 'Save' });
    expect(saveAfter.getAttribute('class')).toBe(classBefore);
    expect(saveAfter.getAttribute('style')).toBe(styleBefore);
  });

  it('writes nothing to localStorage', async () => {
    const { user } = await renderView();
    const lengthBefore = window.localStorage.length;

    await sweepAllSettings(user);

    expect(window.localStorage.length).toBe(lengthBefore);
  });
});
