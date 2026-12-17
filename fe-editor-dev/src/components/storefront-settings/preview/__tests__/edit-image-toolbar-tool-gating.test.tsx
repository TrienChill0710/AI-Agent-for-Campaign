import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import EditImageToolbar, { type EditImageTools } from '../EditImageToolbar';

const ALL_TOOLS: EditImageTools = { canMove: true, canZoom: true, canRotate: true };

function renderToolbar(tools: EditImageTools = ALL_TOOLS) {
  render(
    <EditImageToolbar tools={tools} onAction={vi.fn()} onReplace={vi.fn()} onSave={vi.fn()} />,
  );
}

const MOVE_BUTTONS = ['Move image left', 'Move image right', 'Move image down', 'Move image up'];
const ZOOM_BUTTONS = ['Zoom image in', 'Zoom image out'];
const ROTATE_BUTTONS = ['Rotate image left', 'Rotate image right'];

const queryAll = (labels: string[]) =>
  labels.map((label) => screen.queryByRole('button', { name: label }));

describe('EditImageToolbar tool gating', () => {
  it('draws all eight transform buttons with every tool on', () => {
    renderToolbar();

    for (const button of queryAll([...MOVE_BUTTONS, ...ZOOM_BUTTONS, ...ROTATE_BUTTONS])) {
      expect(button).toBeInTheDocument();
    }
  });

  /* A buyer is never shown a control the storefront will not honour, so the
     buttons are dropped rather than disabled. */
  it('drops the zoom pair while Allow zoom is off', () => {
    renderToolbar({ ...ALL_TOOLS, canZoom: false });

    for (const button of queryAll(ZOOM_BUTTONS)) expect(button).toBeNull();
    // The other two groups are untouched.
    for (const button of queryAll([...MOVE_BUTTONS, ...ROTATE_BUTTONS])) {
      expect(button).toBeInTheDocument();
    }
  });

  it('drops the rotate pair while Allow rotate is off', () => {
    renderToolbar({ ...ALL_TOOLS, canRotate: false });

    for (const button of queryAll(ROTATE_BUTTONS)) expect(button).toBeNull();
    for (const button of queryAll([...MOVE_BUTTONS, ...ZOOM_BUTTONS])) {
      expect(button).toBeInTheDocument();
    }
  });

  it('drops the four arrows while Allow move is off', () => {
    renderToolbar({ ...ALL_TOOLS, canMove: false });

    for (const button of queryAll(MOVE_BUTTONS)) expect(button).toBeNull();
    for (const button of queryAll([...ZOOM_BUTTONS, ...ROTATE_BUTTONS])) {
      expect(button).toBeInTheDocument();
    }
  });

  /* Replace and Save are not image tools — they belong to the `Edit image`
     overlay itself and stay reachable however the merchant has set the group.

     Load-bearing, not incidental: it is what lets the overlay still open with
     every tool off, as a "replace or confirm this photo" step. Without it a
     merchant who offers no transforms would have no way to change a chosen
     photo at all. `edit-image-overlay-render-and-gating.test.tsx` asserts the
     same contract from the overlay's side. */
  it('keeps Replace and Save when every tool is off', () => {
    renderToolbar({ canMove: false, canZoom: false, canRotate: false });

    expect(screen.getByRole('button', { name: 'Replace' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Save' })).toBeInTheDocument();
    for (const button of queryAll([...MOVE_BUTTONS, ...ZOOM_BUTTONS, ...ROTATE_BUTTONS])) {
      expect(button).toBeNull();
    }
  });
});
