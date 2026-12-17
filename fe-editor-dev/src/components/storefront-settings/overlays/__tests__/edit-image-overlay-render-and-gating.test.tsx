import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import type { EditImageTools } from '@/components/storefront-settings/preview/EditImageToolbar';
import { PreviewDevice } from '@/enums/storefront-settings.enum';
import EditImageOverlay, { type EditImageOverlayProps } from '../EditImageOverlay';

const ALL_TOOLS: EditImageTools = {
  canMove: true,
  canZoom: true,
  canRotate: true,
};
const NO_TOOLS: EditImageTools = {
  canMove: false,
  canZoom: false,
  canRotate: false,
};

const TOOL_BUTTONS = [
  'Move image left',
  'Move image right',
  'Move image down',
  'Move image up',
  'Zoom image in',
  'Zoom image out',
  'Rotate image left',
  'Rotate image right',
];

function renderOverlay(overrides: Partial<EditImageOverlayProps> = {}) {
  const handlers = {
    updateTransform: vi.fn(),
    onAction: vi.fn(),
    onReplaceFile: vi.fn(),
    onSave: vi.fn(),
    onCancel: vi.fn(),
  };

  render(
    <EditImageOverlay
      isOpen
      device={PreviewDevice.DESKTOP}
      src='blob:photo-1'
      transform={{ offsetX: 0, offsetY: 0, scale: 1, rotation: 0 }}
      tools={ALL_TOOLS}
      {...handlers}
      {...overrides}
    />,
  );

  return handlers;
}

const overlay = () => screen.queryByTestId('edit-image-overlay');

describe('EditImageOverlay', () => {
  it('renders nothing while closed', () => {
    renderOverlay({ isOpen: false });

    expect(overlay()).toBeNull();
  });

  /* With no photo chosen there is nothing to edit, so the overlay stays down
     even if something asks it to open — the canvas must never get a blank src. */
  it('renders nothing without a photo', () => {
    renderOverlay({ src: '' });

    expect(overlay()).toBeNull();
  });

  it('draws the card, canvas and full toolbar when open', () => {
    renderOverlay();

    expect(overlay()).toBeInTheDocument();
    expect(screen.getByText('Edit image')).toBeInTheDocument();
    expect(screen.getByTestId('image-edit-canvas')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Close the image editor' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Replace' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Save' })).toBeInTheDocument();
    for (const label of TOOL_BUTTONS) {
      expect(screen.getByRole('button', { name: label })).toBeInTheDocument();
    }
  });

  it('closes through the close button', () => {
    const { onCancel } = renderOverlay();

    fireEvent.click(screen.getByRole('button', { name: 'Close the image editor' }));

    expect(onCancel).toHaveBeenCalledTimes(1);
  });

  /* Escape discards, like the close button — the overlay holds an uncommitted
     transform, so it owes the merchant a keyboard way out. */
  it('closes on Escape', () => {
    const { onCancel } = renderOverlay();

    fireEvent.keyDown(screen.getByText('Edit image'), { key: 'Escape' });

    expect(onCancel).toHaveBeenCalledTimes(1);
  });

  it('commits through Save', () => {
    const { onSave } = renderOverlay();

    fireEvent.click(screen.getByRole('button', { name: 'Save' }));

    expect(onSave).toHaveBeenCalledTimes(1);
  });

  it('hands a replacement file to its owner', () => {
    const { onReplaceFile } = renderOverlay();
    const file = new File(['x'], 'new.png', { type: 'image/png' });

    fireEvent.change(screen.getByTestId('edit-image-replace-input'), {
      target: { files: [file] },
    });

    expect(onReplaceFile).toHaveBeenCalledWith(file);
  });

  /* The all-off state is a coherent "replace or confirm this photo" step, not a
     dead end: a merchant who offers no transform tools must still be able to
     swap the photo. Paired with the last case in
     `edit-image-toolbar-tool-gating.test.tsx`, which asserts the same from the
     toolbar's own side. */
  it('keeps Replace and Save with every tool off, and drops the affordances', () => {
    renderOverlay({ tools: NO_TOOLS });

    expect(screen.getByRole('button', { name: 'Replace' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Save' })).toBeInTheDocument();
    for (const label of TOOL_BUTTONS) {
      expect(screen.queryByRole('button', { name: label })).toBeNull();
    }
    expect(screen.queryByTestId('image-edit-grip-topLeft')).toBeNull();
    expect(screen.queryByTestId('image-edit-rotate')).toBeNull();
  });

  it('announces a rejected file', () => {
    const message = 'Only PNG and JPG files are supported.';
    renderOverlay({ error: message });

    expect(screen.getByRole('alert')).toHaveTextContent(message);
  });

  /* The overlay must outrank the personalize popup, whose scrim carries
     `z-index: 3` — the row that opens the overlay can be inside that popup, so
     at an equal index the popup would cover the editor. jsdom does not evaluate
     CSS modules, so the value itself is asserted by review against
     `edit-image-overlay.module.css`; this only pins the device hook the mobile
     card override keys off. */
  it('marks the frame device so the mobile card can widen', () => {
    renderOverlay({ device: PreviewDevice.MOBILE });

    expect(overlay()).toHaveAttribute('data-device', PreviewDevice.MOBILE);
  });
});
