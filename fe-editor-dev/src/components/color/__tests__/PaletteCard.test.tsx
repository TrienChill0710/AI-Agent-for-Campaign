import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import PaletteCard from '@/components/color/PaletteCard';
import type { PaletteItem } from '@/interfaces/colorAsset.interface';
import { signedFile } from '@/test-utils/uploadFiles';

vi.mock('@/components/system/Toast/Toast', () => ({
  default: { danger: vi.fn(), success: vi.fn(), warn: vi.fn() },
}));

const push = vi.fn();
vi.mock('next/navigation', () => ({ useRouter: () => ({ push }) }));

vi.mock('next/image', () => ({
  // biome-ignore lint/performance/noImgElement: a stand-in for next/image in tests
  default: ({ src, alt }: { src: string; alt: string }) => <img src={src} alt={alt} />,
}));

const palette: PaletteItem = {
  id: 7,
  name: 'Sunset',
  colors: ['#FF5733', '#33C1FF'],
  itemsCount: 2,
};

/** The menu only lists an action the screen can actually run. */
const renderCard = (props: Partial<Parameters<typeof PaletteCard>[0]> = {}) =>
  render(
    <PaletteCard
      item={palette}
      href='/assets/color/3/palette/7'
      onDuplicate={vi.fn()}
      onViewInfo={vi.fn()}
      onDelete={vi.fn()}
      move={{ targets: [], onMove: vi.fn() }}
      {...props}
    />,
  );

const openMenu = () => userEvent.click(screen.getByRole('button', { name: /Actions/ }));

beforeEach(() => {
  URL.createObjectURL = vi.fn(() => 'blob:picked');
  URL.revokeObjectURL = vi.fn();
});

describe('PaletteCard', () => {
  it('offers the six actions of US-13P when it can save a thumbnail', async () => {
    renderCard({ onChangeThumbnail: vi.fn() });

    await openMenu();

    expect(await screen.findByRole('menuitem', { name: 'Change thumbnail' })).toBeInTheDocument();
    expect(screen.getAllByRole('menuitem')).toHaveLength(6);
  });

  it('leaves the action out for a screen that cannot save one', async () => {
    renderCard();

    await openMenu();

    expect(await screen.findByRole('menuitem', { name: 'Rename' })).toBeInTheDocument();
    expect(screen.queryByRole('menuitem', { name: 'Change thumbnail' })).toBeNull();
  });

  it('keeps the stripes and shows the thumbnail on a badge over them', () => {
    const { container } = renderCard({
      item: { ...palette, thumbnailUrl: 'https://cdn/sunset.png' },
    });

    expect(container.querySelector('img')).toHaveAttribute('src', 'https://cdn/sunset.png');
    expect(container.querySelector('[style*="rgb(255, 87, 51)"]')).not.toBeNull();
  });

  it('opens the thumbnail editor from the pencil on the badge', async () => {
    renderCard({ onChangeThumbnail: vi.fn().mockResolvedValue(true) });

    await userEvent.click(screen.getByRole('button', { name: 'Edit Sunset thumbnail' }));

    expect(await screen.findByRole('dialog', { name: 'Change thumbnail' })).toBeInTheDocument();
  });

  it('hands the picked picture to the screen', async () => {
    const onChangeThumbnail = vi.fn().mockResolvedValue(true);
    renderCard({ onChangeThumbnail });

    await openMenu();
    await userEvent.click(await screen.findByRole('menuitem', { name: 'Change thumbnail' }));
    const dialog = await screen.findByRole('dialog', { name: 'Change thumbnail' });
    const picked = signedFile('picked.png');
    await userEvent.upload(dialog.querySelector('input[type="file"]') as HTMLInputElement, picked);
    await userEvent.click(screen.getByRole('button', { name: 'Save' }));

    expect(onChangeThumbnail).toHaveBeenCalledWith(
      expect.objectContaining({ file: picked, sourceFile: picked }),
    );
  });

  it('opens the palette on a double click while the info panel is open', async () => {
    renderCard({ href: '/assets/color/1/palette/7', isInfoOpen: true, onViewInfo: vi.fn() });

    await userEvent.dblClick(screen.getByText('Sunset'));

    expect(push).toHaveBeenCalledWith('/assets/color/1/palette/7');
  });
});
