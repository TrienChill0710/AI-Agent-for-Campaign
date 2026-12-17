import { waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { ArtworkWordcloudLayer } from '@makeit-pod/core/artwork/layers/wordcloud/schema';
import { WORDCLOUD_TEMPLATES } from '@makeit-pod/core/artwork/layers/wordcloud/templates';

const load = vi.hoisted(() => vi.fn());

vi.mock('../ui/bakeWordcloudContent', () => ({ loadWordcloudContent: load }));

const mainWordOf = (layer: ArtworkWordcloudLayer) => layer.wordcloud.mainWords[0];

beforeEach(() => {
  vi.resetModules();
  load.mockReset();
});

describe('prebakeWordcloudTemplate', () => {
  it('prebakes one tile at a time, keeping only the last one hovered meanwhile', async () => {
    let finish: () => void = () => {};
    load.mockImplementation(
      () =>
        new Promise<void>((resolve) => {
          finish = resolve;
        }),
    );
    const { prebakeWordcloudTemplate } = await import('../ui/prebakeWordcloudTemplate');
    for (const { id } of WORDCLOUD_TEMPLATES.slice(0, 4)) prebakeWordcloudTemplate(id);
    expect(load).toHaveBeenCalledTimes(1);
    expect(mainWordOf(load.mock.calls[0][0])).toBe(WORDCLOUD_TEMPLATES[0].config.mainWords[0]);
    finish();
    await waitFor(() => expect(load).toHaveBeenCalledTimes(2));
    expect(mainWordOf(load.mock.calls[1][0])).toBe(WORDCLOUD_TEMPLATES[3].config.mainWords[0]);
  });

  it('a failed prebake is ignored and frees the queue', async () => {
    load.mockRejectedValueOnce(new Error('font down')).mockResolvedValue(undefined);
    const { prebakeWordcloudTemplate } = await import('../ui/prebakeWordcloudTemplate');
    prebakeWordcloudTemplate(WORDCLOUD_TEMPLATES[0].id);
    await new Promise((resolve) => setTimeout(resolve, 0));
    prebakeWordcloudTemplate(WORDCLOUD_TEMPLATES[1].id);
    expect(load).toHaveBeenCalledTimes(2);
  });
});
