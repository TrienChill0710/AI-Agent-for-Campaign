import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import AssetInfoPanelThumbnail from '@/components/assets/AssetInfoPanelThumbnail';

vi.mock('@/components/system/Toast/Toast', () => ({
  default: { danger: vi.fn(), success: vi.fn(), warn: vi.fn() },
}));

vi.mock('next/image', () => ({
  // biome-ignore lint/performance/noImgElement: a stand-in for next/image in tests
  default: ({ src, alt }: { src: string; alt: string }) => <img src={src} alt={alt} />,
}));

const THUMBNAIL = 'https://cdn/arrow-thumb.png';
const ORIGINAL = 'https://cdn/arrow.png';

const openEditor = () => userEvent.click(screen.getByRole('button', { name: 'Edit thumbnail' }));
const pictures = () => Array.from(document.querySelectorAll('img')).map((image) => image.src);

describe('AssetInfoPanelThumbnail', () => {
  it('opens the editor on the current thumbnail, not the picture it came from', async () => {
    render(
      <AssetInfoPanelThumbnail
        thumbnail={THUMBNAIL}
        thumbnailSource={ORIGINAL}
        name='Arrow'
        onSaveThumbnail={vi.fn()}
      />,
    );

    expect(pictures()).toEqual([THUMBNAIL]);

    await openEditor();

    expect(pictures()).toEqual([THUMBNAIL, THUMBNAIL]);
  });

  it('edits the picture when there is no thumbnail yet', async () => {
    render(
      <AssetInfoPanelThumbnail thumbnailSource={ORIGINAL} name='Arrow' onSaveThumbnail={vi.fn()} />,
    );

    await openEditor();

    expect(pictures()).toEqual([ORIGINAL]);
  });

  it('edits the thumbnail itself when there is nothing else to crop from', async () => {
    render(
      <AssetInfoPanelThumbnail thumbnail={THUMBNAIL} name='Arrow' onSaveThumbnail={vi.fn()} />,
    );

    await openEditor();

    expect(pictures()).toEqual([THUMBNAIL, THUMBNAIL]);
  });

  // Spec V6: without a save handler the pencil opened a modal that could never save.
  it('offers no pencil when the thumbnail cannot be saved', () => {
    render(<AssetInfoPanelThumbnail thumbnail={THUMBNAIL} name='Arrow' />);

    expect(screen.queryByRole('button', { name: 'Edit thumbnail' })).toBeNull();
  });
});
