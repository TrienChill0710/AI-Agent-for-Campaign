import { fireEvent, render, screen, within } from '@testing-library/react';
import { beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import StorefrontPreviewPane from '../../StorefrontPreviewPane';
import PersonalizeModalPreview from '../PersonalizeModalPreview';
import { PreviewDevice } from '@/enums/storefront-settings.enum';
import type { BuyerPhotoEdit } from '@/hooks/useBuyerPhotoEdit';
import { INITIAL_TRANSFORM } from '@/hooks/useImageEditTransform';
import {
  DEFAULT_STOREFRONT_SETTINGS,
  type StorefrontSettings,
} from '@/types/storefront-settings.types';

/**
 * `Replace` and `Save` in the personalize popup's own image panel, end to end
 * through the preview pane.
 *
 * Driven from the pane for the same reason as the photo lifecycle beside it:
 * these behaviours are about *ownership*. The backdrop is picked inside the
 * popup but published to the storefront frame outside it, so only the pane
 * holds both ends of that chain.
 *
 * The panel's `Replace` swaps the frame's *backdrop* — the product shot the
 * arrangement sits on — which is what makes it distinct from the upload row's
 * picker and from the overlay's own `Replace`, both of which take the buyer's
 * subject photo.
 */

/** All three image tools on, so the popup renders its edit panel and toolbar. */
const TOOL_SETTINGS: StorefrontSettings = {
  ...DEFAULT_STOREFRONT_SETTINGS,
  allowMove: true,
  allowZoom: true,
  allowRotate: true,
};

let urlCounter = 0;

beforeAll(() => {
  /* jsdom implements neither, and the backdrop is held only as an object URL.
     Counting up is what makes the assertions possible — the frame must end up
     on a different URL than the bundled sample shot it starts on. */
  URL.createObjectURL = vi.fn(() => `blob:background-${++urlCounter}`);
  URL.revokeObjectURL = vi.fn();
});

beforeEach(() => {
  urlCounter = 0;
  /* The revoke assertions below read call arguments, so each test needs a clean
     record — and the counter reset above means URLs repeat across tests. */
  vi.mocked(URL.revokeObjectURL).mockClear();
});

const pngFile = (name: string) => new File(['image-bytes'], name, { type: 'image/png' });

const openPopup = () => fireEvent.click(screen.getByRole('button', { name: 'Personalize' }));

/* The panel's own picker, not the upload row's: the two take different images
   and the whole point of this suite is that they stay separate. */
const backgroundInput = () => screen.getByTestId('personalize-background-input');
const replaceButton = () => screen.getByRole('button', { name: 'Replace' });
const saveButton = () => screen.getByRole('button', { name: 'Save' });

/** The backdrop inside the popup's edit panel. */
const panelBackground = () => screen.getByTestId('image-edit-background') as HTMLImageElement;

/* Read by `src` off the frame's own `img` — the frame holds the product shot
   plus, once saved, the buyer's photo layered over it, so a positional query
   would be ambiguous. */
const previewBackgroundSrc = () =>
  (screen.getByTestId('preview-artwork-frame').querySelector('img') as HTMLImageElement).src;

function renderPane(settings: StorefrontSettings = TOOL_SETTINGS) {
  render(<StorefrontPreviewPane settings={settings} highlightTarget={null} />);
}

/** Opens the popup and picks a backdrop through the panel's `Replace`. */
function openAndReplaceBackground(name = 'backdrop.png') {
  openPopup();
  fireEvent.click(replaceButton());
  fireEvent.change(backgroundInput(), { target: { files: [pngFile(name)] } });
}

describe('personalize panel Replace', () => {
  it('opens the panel picker rather than resetting the placement', () => {
    renderPane();
    openPopup();

    /* The control used to reset the transform; it must now reach a file input
       instead, which is what makes choosing an image possible at all. */
    expect(backgroundInput()).toBeInTheDocument();
    expect(replaceButton()).toBeInTheDocument();
  });

  it('paints the chosen image as the panel frame backdrop', () => {
    renderPane();
    /* Read after opening: the edit panel — and so its backdrop — exists only
       while the popup is up. */
    openPopup();
    const before = panelBackground().src;

    fireEvent.click(replaceButton());
    fireEvent.change(backgroundInput(), { target: { files: [pngFile('backdrop.png')] } });

    expect(panelBackground().src).toBe('blob:background-1');
    expect(panelBackground().src).not.toBe(before);
  });

  it('leaves the storefront frame untouched until Save', () => {
    renderPane();
    const before = previewBackgroundSrc();

    openAndReplaceBackground();

    /* The draft stage: the panel shows the new backdrop while the storefront
       behind it still shows what was last published — which is nothing yet. */
    expect(panelBackground().src).toBe('blob:background-1');
    expect(previewBackgroundSrc()).toBe(before);
  });

  it('swaps the backdrop again without publishing either draft', () => {
    renderPane();
    const before = previewBackgroundSrc();

    openAndReplaceBackground('first.png');
    fireEvent.click(replaceButton());
    fireEvent.change(backgroundInput(), { target: { files: [pngFile('second.png')] } });

    expect(panelBackground().src).toBe('blob:background-2');
    expect(previewBackgroundSrc()).toBe(before);
  });

  it('rejects a non-image file and keeps the sample shot', () => {
    renderPane();
    openPopup();
    const before = panelBackground().src;

    fireEvent.change(backgroundInput(), {
      target: { files: [new File(['x'], 'notes.txt', { type: 'text/plain' })] },
    });

    expect(screen.getByRole('alert')).toBeInTheDocument();
    expect(panelBackground().src).toBe(before);
  });

  /* The rejection belongs to the control that refused the file. Routed through
     the photo row's shared `error`, it would appear beside a picker that had
     not failed — and the photo row must stay quiet, since its own file was
     never touched. */
  it('reports the rejection at the panel, not the photo row', () => {
    renderPane();
    openPopup();
    fireEvent.change(screen.getByTestId('personalize-photo-input'), {
      target: { files: [pngFile('photo.png')] },
    });

    fireEvent.change(backgroundInput(), {
      target: { files: [new File(['x'], 'notes.txt', { type: 'text/plain' })] },
    });

    /* One message, and the photo row still shows its chosen photo rather than
       an error about a file it never saw. */
    expect(screen.getAllByRole('alert')).toHaveLength(1);
    expect(within(screen.getByTestId('personalize-photo-row')).queryByRole('alert')).toBeNull();
  });

  /* Repeated `Replace` used to pile up object URLs: none was ever revoked, on
     the reasoning that the preview might still be painting one — true only of a
     draft that a `Save` actually published. */
  it('releases a draft it replaces without having published it', () => {
    renderPane();
    openAndReplaceBackground('first.png');

    fireEvent.click(replaceButton());
    fireEvent.change(backgroundInput(), { target: { files: [pngFile('second.png')] } });

    expect(URL.revokeObjectURL).toHaveBeenCalledWith('blob:background-1');
  });

  it('keeps a published backdrop alive when the draft moves on', () => {
    renderPane();
    openAndReplaceBackground('first.png');
    fireEvent.click(saveButton());

    /* The preview is painting this one, so replacing the draft must not free
       it — that would blank the storefront behind the popup. */
    openPopup();
    fireEvent.click(replaceButton());
    fireEvent.change(backgroundInput(), { target: { files: [pngFile('second.png')] } });

    expect(URL.revokeObjectURL).not.toHaveBeenCalledWith('blob:background-1');
    expect(previewBackgroundSrc()).toBe('blob:background-1');
  });
});

describe('personalize panel Save', () => {
  it('applies the replaced backdrop to the storefront preview', () => {
    renderPane();
    openAndReplaceBackground();

    fireEvent.click(saveButton());

    expect(previewBackgroundSrc()).toBe('blob:background-1');
  });

  it('dismisses the popup once it has published', () => {
    renderPane();
    openAndReplaceBackground();

    fireEvent.click(saveButton());

    /* `Save` publishes then closes — the buyer is done with the popup, and the
       panel's own picker goes with it. */
    expect(screen.queryByTestId('personalize-background-input')).toBeNull();
  });

  it('publishes only the draft standing when it was pressed', () => {
    renderPane();
    openAndReplaceBackground('first.png');
    fireEvent.click(replaceButton());
    fireEvent.change(backgroundInput(), { target: { files: [pngFile('second.png')] } });

    fireEvent.click(saveButton());

    expect(previewBackgroundSrc()).toBe('blob:background-2');
  });

  it('keeps the published backdrop when the popup is reopened and abandoned', () => {
    renderPane();
    openAndReplaceBackground('first.png');
    fireEvent.click(saveButton());

    /* A second visit replaces the draft but closes without saving, so the
       storefront must still show what the first `Save` published. */
    openPopup();
    fireEvent.click(replaceButton());
    fireEvent.change(backgroundInput(), { target: { files: [pngFile('second.png')] } });
    fireEvent.click(screen.getByRole('button', { name: 'Close the personalize preview' }));

    expect(previewBackgroundSrc()).toBe('blob:background-1');
  });

  it('keeps publishing the placement alongside the backdrop', () => {
    renderPane();
    /* A photo in the row first, so there is a placement to publish — the two
       are one act to the buyer and `Save` must not drop either. */
    openPopup();
    fireEvent.change(screen.getByTestId('personalize-photo-input'), {
      target: { files: [pngFile('photo.png')] },
    });
    fireEvent.click(replaceButton());
    fireEvent.change(backgroundInput(), { target: { files: [pngFile('backdrop.png')] } });

    fireEvent.click(saveButton());

    expect(previewBackgroundSrc()).toBe('blob:background-2');
    expect(screen.getByTestId('preview-saved-photo')).toBeInTheDocument();
  });
});

/**
 * The popup's plain-product-shot branch, mounted directly.
 *
 * With every image tool off the popup has no edit panel, so it has no draft of
 * its own to show and reads the published stage instead — the same one the
 * storefront frame behind it reads. Driven with a stub rather than through the
 * pane because reaching this branch from there would mean publishing a backdrop
 * under one set of settings and then changing them, which no single mounted
 * pane can do.
 */
describe('personalize popup with every tool off', () => {
  it('paints the published backdrop rather than the sample shot', () => {
    render(
      <PersonalizeModalPreview
        onClose={vi.fn()}
        device={PreviewDevice.DESKTOP}
        tools={{ canMove: false, canZoom: false, canRotate: false }}
        photoEdit={
          {
            photoUrl: null,
            error: null,
            isEditOpen: false,
            transform: INITIAL_TRANSFORM,
            popupTransform: INITIAL_TRANSFORM,
            backgroundUrl: 'blob:draft',
            savedBackgroundUrl: 'blob:published',
            acceptBackgroundFile: vi.fn(),
            backgroundError: null,
            applyPopupAction: vi.fn(),
            updatePopupTransform: vi.fn(),
            savePopup: vi.fn(),
            savedPhoto: null,
            applyAction: vi.fn(),
            updateTransform: vi.fn(),
            acceptFile: vi.fn(),
            openEdit: vi.fn(),
            save: vi.fn(),
            cancelEdit: vi.fn(),
          } satisfies BuyerPhotoEdit
        }
      />,
    );

    /* Queried by tag: the product shot is decorative (`alt=''`), so it exposes
       no `img` role to query by. */
    const artwork = screen
      .getByTestId('personalize-modal-artwork')
      .querySelector('img') as HTMLImageElement;

    /* The published stage, not the draft: this branch has no panel in which to
       approve one, so showing `backgroundUrl` would leak an unsaved choice. */
    expect(artwork.src).toContain('blob:published');
  });
});
