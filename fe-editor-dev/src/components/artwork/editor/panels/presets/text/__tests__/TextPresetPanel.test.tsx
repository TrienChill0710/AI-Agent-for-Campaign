import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import TextPresetPanel from '@/components/artwork/editor/panels/presets/text/TextPresetPanel';

// The Special Text buttons come from the warp UI set: a warp plugin shows up with no change
// to the panel itself.
vi.mock('@/lib/artwork/layerSet', async () =>
  (await import('@/textWarpPlugins/__tests__/pluginWarpsLayerSet')).layerSetModule(),
);
vi.mock('@/components/artwork/editor/textWarpKinds', async () =>
  (await import('@/textWarpPlugins/__tests__/pluginWarpsUI')).textWarpKindsModule(),
);

const SPECIAL_TEXT = /^(Arch|Circle|Angle|Rise|Wave|Flag|Distort|Wrap|Bulge)$/;

describe('TextPresetPanel', () => {
  it('lists the designed Special Text in its order, then warp plugins, without Wrap', () => {
    render(
      <TextPresetPanel
        onClose={() => {}}
        onAddText={() => {}}
        onAddSpecialText={() => {}}
        onAddWaveText={() => {}}
      />,
    );

    const labels = screen
      .getAllByRole('button', { name: SPECIAL_TEXT })
      .map((button) => button.getAttribute('aria-label'));
    expect(labels).toEqual(['Arch', 'Circle', 'Angle', 'Rise', 'Wave', 'Flag', 'Distort', 'Bulge']);
  });

  it('adds the pressed warp', () => {
    const onAddSpecialText = vi.fn();
    render(
      <TextPresetPanel
        onClose={() => {}}
        onAddText={() => {}}
        onAddSpecialText={onAddSpecialText}
        onAddWaveText={() => {}}
      />,
    );

    fireEvent.click(screen.getByRole('button', { name: 'Bulge' }));
    fireEvent.click(screen.getByRole('button', { name: 'Circle' }));

    expect(onAddSpecialText.mock.calls).toEqual([['acme.bulge'], ['circle']]);
  });

  it('adds Arch, Angle, Rise, Wave and Flag as wave presets', () => {
    const onAddSpecialText = vi.fn();
    const onAddWaveText = vi.fn();
    render(
      <TextPresetPanel
        onClose={() => {}}
        onAddText={() => {}}
        onAddSpecialText={onAddSpecialText}
        onAddWaveText={onAddWaveText}
      />,
    );

    for (const name of ['Arch', 'Angle', 'Rise', 'Wave', 'Flag']) {
      fireEvent.click(screen.getByRole('button', { name }));
    }

    expect(onAddWaveText.mock.calls).toEqual([['arch'], ['angle'], ['rise'], ['wave'], ['flag']]);
    expect(onAddSpecialText).not.toHaveBeenCalled();
  });
});
