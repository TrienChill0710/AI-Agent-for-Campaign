import { fireEvent, render, screen, within } from '@testing-library/react';
import { beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import StorefrontPreviewPane from '../../StorefrontPreviewPane';
import { TRANSFORM_REFERENCE_WIDTH } from '@/hooks/useImageEditTransform';
import {
  PREVIEW_HIGHLIGHT_UPLOAD_ARTWORK,
  type PreviewHighlightTarget,
} from '@/types/storefront-settings-preview-highlight';
import {
  DEFAULT_STOREFRONT_SETTINGS,
  type StorefrontSettings,
} from '@/types/storefront-settings.types';

/**
 * The buyer photo's edit lifecycle, end to end through the preview pane.
 *
 * Driven from the pane rather than the overlay because the behaviours under test
 * are about *ownership*: the photo is picked in a row inside the personalize
 * popup, and the editor that transforms it is a sibling of that popup. Only the
 * pane holds both, so only the pane can show that `Save` outlives the overlay
 * and that closing discards.
 *
 * The transform is driven with the toolbar rather than a pointer drag: the step
 * is exactly 12px per press, so the expected value is known without asking
 * jsdom to lay anything out.
 */

/** Matches `MOVE_STEP` in `useImageEditTransform`. */
const MOVE_STEP = 12;

/**
 * The CSS pan for `steps` presses of a move button.
 *
 * A percentage of the frame rather than raw pixels, because a placement is
 * replayed on more than one surface: the popup panel's canvas is wider than the
 * storefront's product frame, so only a frame-relative pan puts the photo on
 * the same spot of the product in both. `toCssTransform` owns that conversion —
 * this mirrors it, so these assertions stay about the placement rather than
 * about either frame's pixel size.
 */
const panAfter = (steps: number) =>
  `translate(${((MOVE_STEP * steps) / TRANSFORM_REFERENCE_WIDTH) * 100}%, 0%)`;

/** The origin, as the same conversion writes it. */
const PAN_ORIGIN = 'translate(0%, 0%)';

/** All three image tools on, so the toolbar draws its arrows. */
const TOOL_SETTINGS = {
  ...DEFAULT_STOREFRONT_SETTINGS,
  allowMove: true,
  allowZoom: true,
  allowRotate: true,
};

let urlCounter = 0;

beforeAll(() => {
  /* jsdom implements neither, and the photo is held only as an object URL.
     Counting up is what makes the `Replace` assertion possible — the canvas
     must end up on a different URL than it started. */
  URL.createObjectURL = vi.fn(() => `blob:photo-${++urlCounter}`);
  URL.revokeObjectURL = vi.fn();
});

beforeEach(() => {
  urlCounter = 0;
});

const pngFile = (name: string) => new File(['image-bytes'], name, { type: 'image/png' });

const overlay = () => screen.queryByTestId('edit-image-overlay');
const photoButton = () => screen.getByTestId('personalize-photo-button');

/* Scoped to the overlay throughout: the popup renders its own canvas and
   toolbar for the sample product shot whenever an image tool is on, so an
   unscoped query would reach that panel instead of the buyer's photo. */
const inOverlay = () => within(screen.getByTestId('edit-image-overlay'));
/* Named rather than taken as the canvas's first `img`: the canvas paints the
   product shot behind the photo, so a positional query would read the backdrop
   — which never changes on `Replace` — instead of the buyer's own image. */
const canvasImage = () => inOverlay().getByTestId('image-edit-photo') as HTMLImageElement;

/** The live transform, read off the wrapper the canvas writes it onto. */
const selectionTransform = () =>
  inOverlay().getByTestId('image-edit-selection').style.transform ?? '';

function renderPane(
  settings: StorefrontSettings = TOOL_SETTINGS,
  highlightTarget: PreviewHighlightTarget = null,
) {
  render(<StorefrontPreviewPane settings={settings} highlightTarget={highlightTarget} />);
}

/** Opens the popup and puts a valid photo in the row — the pre-edit state. */
function openPopupAndUpload() {
  fireEvent.click(screen.getByRole('button', { name: 'Personalize' }));
  fireEvent.change(screen.getByTestId('personalize-photo-input'), {
    target: { files: [pngFile('first.png')] },
  });
}

/** Presses `Move image right` n times. */
function moveRight(times: number) {
  const button = inOverlay().getByRole('button', { name: 'Move image right' });
  for (let index = 0; index < times; index += 1) fireEvent.click(button);
}

describe('buyer photo edit lifecycle', () => {
  it('fills the row on upload without opening the editor', () => {
    renderPane();

    fireEvent.click(screen.getByRole('button', { name: 'Personalize' }));
    expect(photoButton()).toHaveTextContent('Select photos');

    fireEvent.change(screen.getByTestId('personalize-photo-input'), {
      target: { files: [pngFile('first.png')] },
    });

    /* The row switches to its chosen state, but the editor is behind `Edit` —
       picking a photo must not open it. */
    expect(photoButton()).toHaveTextContent('Edit');
    expect(overlay()).toBeNull();
  });

  it('opens the editor from Edit instead of the file picker', () => {
    const openPicker = vi.spyOn(HTMLInputElement.prototype, 'click');
    renderPane();
    openPopupAndUpload();
    openPicker.mockClear();

    fireEvent.click(photoButton());

    expect(overlay()).toBeInTheDocument();
    expect(openPicker).not.toHaveBeenCalled();
    openPicker.mockRestore();
  });

  /* `Replace` swaps the photo the preview is built from. The transform described
     the photo that just left, so it goes back to the origin rather than placing
     a new image by the old one's pan. */
  /* Replace drops the modal's *uncommitted* draft — that draft described the
     photo being swapped out — but falls back to the panel's placement, not to a
     bare origin. Here the panel is still at the origin, which is what makes the
     two indistinguishable; the test below pins the case where they differ. */
  it('swaps the photo on Replace, drops the draft, and stays open', () => {
    renderPane();
    openPopupAndUpload();
    fireEvent.click(photoButton());

    const firstSrc = canvasImage().src;
    moveRight(2);
    expect(selectionTransform()).toContain(panAfter(2));

    fireEvent.change(inOverlay().getByTestId('edit-image-replace-input'), {
      target: { files: [pngFile('second.png')] },
    });

    expect(canvasImage().src).not.toBe(firstSrc);
    expect(selectionTransform()).toContain(PAN_ORIGIN);
    expect(overlay()).toBeInTheDocument();
  });

  /* The bug this pins: picking a photo used to wipe the popup panel's placement
     back to the origin. The panel's arrangement describes the frame, not the file
     in it, so choosing an image must leave it exactly as the buyer set it. */
  it('keeps the popup panel placement when a photo is chosen', () => {
    renderPane();
    fireEvent.click(screen.getByRole('button', { name: 'Personalize' }));

    /* Arrange the frame first, before any photo exists. */
    const panelToolbar = screen.getByRole('button', { name: 'Move image right' });
    fireEvent.click(panelToolbar);
    fireEvent.click(panelToolbar);
    const arranged = panAfter(2);
    expect(screen.getByTestId('image-edit-selection').style.transform).toContain(arranged);

    fireEvent.change(screen.getByTestId('personalize-photo-input'), {
      target: { files: [pngFile('first.png')] },
    });

    /* Still arranged — the upload must not have reset it. */
    expect(screen.getByTestId('image-edit-selection').style.transform).toContain(arranged);

    /* And the modal opens at that same placement, not at the origin. */
    fireEvent.click(photoButton());
    expect(selectionTransform()).toContain(arranged);
  });

  /* Replacing a photo from inside the modal must likewise leave the panel alone,
     so the frame the buyer arranged survives a swap. */
  it('keeps the popup panel placement when the photo is replaced', () => {
    renderPane();
    openPopupAndUpload();
    fireEvent.click(photoButton());

    moveRight(3);
    fireEvent.click(inOverlay().getByRole('button', { name: 'Save' }));
    const arranged = panAfter(3);
    expect(screen.getByTestId('image-edit-selection').style.transform).toContain(arranged);

    fireEvent.click(photoButton());
    fireEvent.change(inOverlay().getByTestId('edit-image-replace-input'), {
      target: { files: [pngFile('second.png')] },
    });

    /* The draft falls back to the panel's placement, which itself is untouched. */
    expect(selectionTransform()).toContain(arranged);
  });

  it('keeps the transform saved by Save and closes', () => {
    renderPane();
    openPopupAndUpload();
    fireEvent.click(photoButton());

    moveRight(3);
    fireEvent.click(inOverlay().getByRole('button', { name: 'Save' }));

    expect(overlay()).toBeNull();

    /* Reopening restores what was committed, not the origin. */
    fireEvent.click(photoButton());
    expect(selectionTransform()).toContain(panAfter(3));
  });

  /* The chain has two `Save` steps, and neither may skip ahead: the modal's
     commits to the popup panel, and only the popup's own reaches the preview. */
  it('publishes to the preview only on the popup Save, not the modal one', () => {
    renderPane();
    openPopupAndUpload();

    /* An upload alone changes nothing on the product. */
    expect(screen.queryByTestId('preview-saved-photo')).toBeNull();

    fireEvent.click(photoButton());
    moveRight(2);

    /* Nor does an uncommitted drag, which is still only a draft. */
    expect(screen.queryByTestId('preview-saved-photo')).toBeNull();

    fireEvent.click(inOverlay().getByRole('button', { name: 'Save' }));

    /* The modal's Save stops at the popup panel — the preview has not been
       published to yet, so it must still be bare. */
    expect(screen.queryByTestId('preview-saved-photo')).toBeNull();
    expect(screen.getByTestId('image-edit-selection').style.transform).toContain(panAfter(2));

    /* The popup's own Save is the step that reaches the preview. */
    fireEvent.click(screen.getByRole('button', { name: 'Save' }));

    const placed = screen.getAllByTestId('preview-saved-photo');
    expect(placed.length).toBeGreaterThan(0);
    /* At the placement committed through the chain, not at the origin. */
    for (const photo of placed) {
      expect(photo.style.transform).toContain(panAfter(2));
    }
  });

  /* Saving is the buyer finishing with the popup, so it dismisses it — and the
     placement it published stays on the preview behind. */
  it('closes the popup on its Save and leaves the placement applied', () => {
    renderPane();
    openPopupAndUpload();
    fireEvent.click(photoButton());
    moveRight(2);
    fireEvent.click(inOverlay().getByRole('button', { name: 'Save' }));

    fireEvent.click(screen.getByRole('button', { name: 'Save' }));

    expect(screen.queryByTestId('personalize-photo-row')).toBeNull();
    const placed = screen.getByTestId('preview-saved-photo');
    expect(placed.style.transform).toContain(panAfter(2));
  });

  /* The popup panel is what the modal edits, so it has to open at the panel's
     current placement rather than at the origin or at the published value. */
  it('opens the Edit image modal from the popup panel placement', () => {
    renderPane();
    openPopupAndUpload();

    /* Stepped on the popup's own toolbar, before the modal is ever opened. */
    const panelToolbar = screen.getByRole('button', { name: 'Move image right' });
    fireEvent.click(panelToolbar);
    fireEvent.click(panelToolbar);

    fireEvent.click(photoButton());

    expect(selectionTransform()).toContain(panAfter(2));
  });

  /* The popup's own edit panel and the overlay edit the same photo, so a saved
     placement has to reach the panel too — opening it at the origin would
     contradict the preview frame beside it. */
  it('applies the saved placement to the popup edit panel', () => {
    renderPane();
    openPopupAndUpload();
    fireEvent.click(photoButton());

    moveRight(3);
    fireEvent.click(inOverlay().getByRole('button', { name: 'Save' }));

    /* The popup's panel is the canvas still mounted once the overlay closes. */
    const panel = screen.getByTestId('image-edit-selection');
    expect(panel.style.transform).toContain(panAfter(3));
  });

  /* A replaced photo is a different image that has not been placed yet, so the
     preview has to drop back to the empty frame rather than keep showing a URL
     that has just been revoked. */
  it('clears the published photo when the photo is replaced', () => {
    renderPane();
    openPopupAndUpload();
    fireEvent.click(photoButton());
    fireEvent.click(inOverlay().getByRole('button', { name: 'Save' }));
    /* Both steps of the chain, so the photo actually reaches the preview. This
       one also dismisses the popup, so the row has to be reached again below. */
    fireEvent.click(screen.getByRole('button', { name: 'Save' }));
    expect(screen.getAllByTestId('preview-saved-photo').length).toBeGreaterThan(0);

    fireEvent.click(screen.getByRole('button', { name: 'Personalize' }));
    fireEvent.click(photoButton());
    fireEvent.change(inOverlay().getByTestId('edit-image-replace-input'), {
      target: { files: [pngFile('second.png')] },
    });

    expect(screen.queryByTestId('preview-saved-photo')).toBeNull();
  });

  it('discards an uncommitted transform when closed', () => {
    renderPane();
    openPopupAndUpload();
    fireEvent.click(photoButton());

    moveRight(3);
    fireEvent.click(inOverlay().getByRole('button', { name: 'Save' }));

    /* Edit again, move further, then close without saving. */
    fireEvent.click(photoButton());
    moveRight(2);
    fireEvent.click(inOverlay().getByRole('button', { name: 'Close the image editor' }));

    expect(overlay()).toBeNull();

    fireEvent.click(photoButton());
    expect(selectionTransform()).toContain(panAfter(3));
  });

  /* The popup keeps its own editor panel (flow doc §7.3): the overlay is a
     separate surface, so enabling a tool still swaps this column under edit
     while the full-frame overlay stays behind `Edit`. */
  it("keeps the popup's own editor panel when a tool is on", () => {
    renderPane();
    fireEvent.click(screen.getByRole('button', { name: 'Personalize' }));

    expect(screen.getByTestId('image-edit-canvas')).toBeInTheDocument();
    expect(screen.queryByTestId('personalize-modal-artwork')).toBeNull();
    expect(overlay()).toBeNull();
  });

  it('falls back to the plain product shot with no tool on', () => {
    renderPane(DEFAULT_STOREFRONT_SETTINGS);
    fireEvent.click(screen.getByRole('button', { name: 'Personalize' }));

    expect(screen.getByTestId('personalize-modal-artwork')).toBeInTheDocument();
    expect(screen.queryByTestId('image-edit-canvas')).toBeNull();
  });

  /* All tools off still reaches the editor: `Replace` is the only way to change
     a chosen photo, so hiding `Edit` would strand the merchant. */
  it('still opens the editor with every tool off', () => {
    renderPane(DEFAULT_STOREFRONT_SETTINGS);
    openPopupAndUpload();

    fireEvent.click(photoButton());

    expect(overlay()).toBeInTheDocument();
    expect(inOverlay().getByRole('button', { name: 'Replace' })).toBeInTheDocument();
    expect(inOverlay().getByRole('button', { name: 'Save' })).toBeInTheDocument();
    expect(inOverlay().queryByRole('button', { name: 'Move image right' })).toBeNull();
  });

  it('rings the photo row while Preview with upload image is hovered', () => {
    renderPane(TOOL_SETTINGS, PREVIEW_HIGHLIGHT_UPLOAD_ARTWORK);
    fireEvent.click(screen.getByRole('button', { name: 'Personalize' }));

    expect(screen.getByTestId('personalize-photo-row')).toHaveAttribute('data-highlighted', 'true');
  });

  it('rejects a non-image file and keeps the row empty', () => {
    renderPane();
    fireEvent.click(screen.getByRole('button', { name: 'Personalize' }));

    fireEvent.change(screen.getByTestId('personalize-photo-input'), {
      target: { files: [new File(['x'], 'notes.txt', { type: 'text/plain' })] },
    });

    expect(screen.getByRole('alert')).toBeInTheDocument();
    expect(photoButton()).toHaveTextContent('Select photos');
  });
});
