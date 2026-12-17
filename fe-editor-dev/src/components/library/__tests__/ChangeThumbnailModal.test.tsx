import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import ChangeThumbnailModal, {
  SWATCH_THUMBNAIL_FILE_RULE,
} from '@/components/library/ChangeThumbnailModal';
import { signedFile } from '@/test-utils/uploadFiles';

const toastDanger = vi.hoisted(() => vi.fn());

vi.mock('@/hooks/editor/useRecentColors', () => ({
  useRecentColors: () => ({ colors: [], addColor: () => undefined }),
}));

vi.mock('@/components/system/Toast/Toast', () => ({
  default: { danger: toastDanger, success: vi.fn(), warn: vi.fn() },
}));

const THUMBNAIL = 'https://cdn/arrow.png';

const picture = (name = 'picked.png', size = 1024) => {
  const file = signedFile(name, { type: 'image/png' });
  Object.defineProperty(file, 'size', { value: size });
  return file;
};

const fileInput = () => document.querySelector('input[type="file"]') as HTMLInputElement;
const preview = () => document.querySelector('img') as HTMLImageElement | null;

function renderModal(props: Partial<Parameters<typeof ChangeThumbnailModal>[0]> = {}) {
  const onSave = vi.fn();
  const view = render(
    <ChangeThumbnailModal
      isOpen
      onClose={() => {}}
      name='Arrow'
      imageUrl={THUMBNAIL}
      onSave={onSave}
      {...props}
    />,
  );
  return { ...view, onSave };
}

beforeEach(() => {
  toastDanger.mockReset();
  URL.createObjectURL = vi.fn(() => 'blob:picked');
  URL.revokeObjectURL = vi.fn();
});

afterEach(() => vi.unstubAllGlobals());

describe('ChangeThumbnailModal', () => {
  it('hands the picked picture to onSave', async () => {
    const { onSave } = renderModal();
    const picked = picture();

    await userEvent.upload(fileInput(), picked);
    expect(preview()?.getAttribute('src')).toBe('blob:picked');

    await userEvent.click(screen.getByRole('button', { name: 'Save' }));

    await waitFor(() => expect(onSave).toHaveBeenCalled());
    expect(onSave.mock.calls[0][0]).toMatchObject({ mode: 'image', file: picked, zoom: 1 });
  });

  it('turns Save off for a screen that cannot save yet', () => {
    renderModal({ onSave: undefined });

    expect(screen.getByRole('button', { name: 'Save' })).toBeDisabled();
  });

  it('turns Save off while the picture is being saved', () => {
    renderModal({ isSaving: true });

    expect(screen.getByRole('button', { name: 'Saving...' })).toBeDisabled();
  });

  it('refuses a PNG or JPG over 50MB', async () => {
    renderModal();

    await userEvent.upload(fileInput(), picture('huge.png', 51 * 1024 * 1024));

    expect(toastDanger).toHaveBeenCalledWith(
      'File too large. Max size: 50 MB (PNG/JPG). SVG has no size limit.',
    );
    expect(preview()?.getAttribute('src')).toBe(THUMBNAIL);
  });

  it('takes a picture between the old 10MB cap and 50MB', async () => {
    renderModal();

    await userEvent.upload(fileInput(), picture('large.png', 11 * 1024 * 1024));

    expect(toastDanger).not.toHaveBeenCalled();
    expect(preview()?.getAttribute('src')).toBe('blob:picked');
  });

  it('takes an SVG of any size', async () => {
    renderModal();
    const svg = new File(['<svg/>'], 'art.svg', { type: 'image/svg+xml' });
    Object.defineProperty(svg, 'size', { value: 80 * 1024 * 1024 });

    await userEvent.upload(fileInput(), svg);

    expect(toastDanger).not.toHaveBeenCalled();
  });

  it('refuses a file that is not PNG, JPG or SVG', async () => {
    renderModal();
    const user = userEvent.setup({ applyAccept: false });

    await user.upload(fileInput(), new File(['GIF89a'], 'anim.gif', { type: 'image/gif' }));

    expect(toastDanger).toHaveBeenCalledWith('Unsupported file format. Accepted: PNG, JPG, SVG.');
    expect(preview()?.getAttribute('src')).toBe(THUMBNAIL);
  });

  describe('with the swatch file rule', () => {
    it('refuses a picture over 10MB', async () => {
      renderModal({ fileRule: SWATCH_THUMBNAIL_FILE_RULE });

      await userEvent.upload(fileInput(), picture('large.png', 10 * 1024 * 1024 + 1));

      expect(toastDanger).toHaveBeenCalledWith('File size exceeds 10MB limit');
      expect(preview()?.getAttribute('src')).toBe(THUMBNAIL);
    });

    it('takes a WebP picture', async () => {
      renderModal({ fileRule: SWATCH_THUMBNAIL_FILE_RULE });

      await userEvent.upload(fileInput(), signedFile('photo.webp', { type: 'image/webp' }));

      expect(toastDanger).not.toHaveBeenCalled();
      expect(preview()?.getAttribute('src')).toBe('blob:picked');
    });

    it('refuses an SVG', async () => {
      renderModal({ fileRule: SWATCH_THUMBNAIL_FILE_RULE });
      const user = userEvent.setup({ applyAccept: false });

      await user.upload(fileInput(), new File(['<svg/>'], 'art.svg', { type: 'image/svg+xml' }));

      expect(toastDanger).toHaveBeenCalledWith(
        'Unsupported file format. Accepted: PNG, JPG, WEBP.',
      );
    });
  });

  it('drops an unsaved pick when the modal is reopened', async () => {
    const { rerender } = renderModal();
    await userEvent.upload(fileInput(), picture());
    expect(preview()?.getAttribute('src')).toBe('blob:picked');

    rerender(
      <ChangeThumbnailModal isOpen={false} onClose={() => {}} name='Arrow' imageUrl={THUMBNAIL} />,
    );
    rerender(<ChangeThumbnailModal isOpen onClose={() => {}} name='Arrow' imageUrl={THUMBNAIL} />);

    expect(preview()?.getAttribute('src')).toBe(THUMBNAIL);
    expect(URL.revokeObjectURL).toHaveBeenCalledWith('blob:picked');
  });

  it('keeps the colour thumbnail savable with nothing picked', async () => {
    const { onSave } = renderModal({ imageUrl: undefined });
    expect(screen.getByRole('button', { name: 'Save' })).toBeDisabled();

    await userEvent.click(screen.getByRole('button', { name: /Color thumbnail/ }));

    expect(screen.getByRole('button', { name: 'Save' })).toBeEnabled();
    expect(onSave).not.toHaveBeenCalled();
  });

  it('reopens a saved crop on its uncropped picture, so it can zoom back out', () => {
    renderModal({ crop: { sourceUrl: 'https://cdn/original.png', zoom: 2, x: 0.5, y: 0 } });

    expect(preview()?.getAttribute('src')).toBe('https://cdn/original.png');
    expect(screen.getByLabelText('Zoom')).toHaveValue('2');
    expect(preview()?.style.transform).toContain('translate(121px, 0px) scale(2)');
  });

  it('shows the drag hint when it reopens a saved crop', () => {
    renderModal({ crop: { sourceUrl: 'https://cdn/original.png', zoom: 2, x: 0.5, y: 0 } });

    expect(screen.getByText('Drag to reposition the image')).toBeInTheDocument();
  });

  it('hands the uncropped upload to onSave alongside the cut', async () => {
    const { onSave } = renderModal();
    const picked = picture();

    await userEvent.upload(fileInput(), picked);
    await userEvent.click(screen.getByRole('button', { name: 'Save' }));

    await waitFor(() => expect(onSave).toHaveBeenCalled());
    expect(onSave.mock.calls[0][0].sourceFile).toBe(picked);
  });
});
