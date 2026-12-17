import { act, cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import SharedLayerPanelTooltip from '@/components/artwork/editor/onboarding/SharedLayerPanelTooltip';

function rect(left: number, top: number, width: number, height: number): DOMRect {
  return {
    left,
    top,
    width,
    height,
    right: left + width,
    bottom: top + height,
    x: left,
    y: top,
    toJSON: () => ({}),
  };
}

function mountPanel(rows: Array<{ id: string; top: number }>, panelTop = 80, panelHeight = 600) {
  const panel = document.createElement('aside');
  panel.setAttribute('data-panel', '');
  panel.getBoundingClientRect = () => rect(92, panelTop, 260, panelHeight);
  for (const { id, top } of rows) {
    const row = document.createElement('div');
    row.setAttribute('data-layer-row', '');
    row.setAttribute('data-id', id);
    row.getBoundingClientRect = () => rect(100, top, 240, 32);
    panel.appendChild(row);
  }
  document.body.appendChild(panel);
  return panel;
}

const tooltip = () => screen.queryByRole('dialog', { name: 'Shared layer' });
const tooltipFrame = () => tooltip()?.parentElement as HTMLElement | null;

beforeEach(() => {
  if (typeof globalThis.CSS === 'undefined') {
    Object.defineProperty(globalThis, 'CSS', { value: {}, configurable: true, writable: true });
  }
  if (typeof CSS.escape !== 'function') {
    CSS.escape = (value: string) => value.replace(/["\\]/g, '\\$&');
  }
});

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  document.body.innerHTML = '';
});

async function renderTooltip(onDismiss: () => void = () => {}) {
  render(<SharedLayerPanelTooltip layerId='txt' onDismiss={onDismiss} />);
  await act(async () => {
    await Promise.resolve();
  });
}

describe('SharedLayerPanelTooltip', () => {
  it('anchors next to the Layer-panel row of the shared layer', async () => {
    mountPanel([{ id: 'txt', top: 200 }]);

    await renderTooltip();

    expect(tooltip()).toBeInTheDocument();
    expect(tooltipFrame()).toHaveStyle({ left: '360px', top: `${216 - 88}px` });
  });

  it('stays hidden while the row is scrolled out of the panel', async () => {
    mountPanel([{ id: 'txt', top: 900 }]);

    await renderTooltip();

    expect(tooltip()).toBeNull();
  });

  it('keeps looking for the row for a few frames after the panel opens', async () => {
    const frames: FrameRequestCallback[] = [];
    vi.spyOn(window, 'requestAnimationFrame').mockImplementation((cb) => frames.push(cb));
    vi.spyOn(window, 'cancelAnimationFrame').mockImplementation(() => {});

    await renderTooltip();
    expect(tooltip()).toBeNull();
    expect(frames.length).toBeGreaterThan(0);

    mountPanel([{ id: 'txt', top: 200 }]);
    await act(async () => {
      frames.at(-1)?.(performance.now());
      await Promise.resolve();
    });

    expect(tooltip()).toBeInTheDocument();
  });

  it('re-measures when the panel content changes', async () => {
    const panel = mountPanel([{ id: 'txt', top: 200 }]);
    await renderTooltip();
    expect(tooltipFrame()).toHaveStyle({ top: `${216 - 88}px` });

    const row = panel.querySelector<HTMLElement>('[data-id="txt"]') as HTMLElement;
    row.getBoundingClientRect = () => rect(100, 300, 240, 32);
    await act(async () => {
      panel.appendChild(document.createElement('div'));
      await Promise.resolve();
    });

    expect(tooltipFrame()).toHaveStyle({ top: `${316 - 88}px` });
  });

  it('"Got It" dismisses the tooltip', async () => {
    mountPanel([{ id: 'txt', top: 200 }]);
    const onDismiss = vi.fn();
    await renderTooltip(onDismiss);

    await userEvent.click(screen.getByRole('button', { name: 'Got It' }));

    expect(onDismiss).toHaveBeenCalledTimes(1);
  });
});
