import { act, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { WordcloudConfig } from '@makeit-pod/core/artwork/layers/wordcloud/engine/types';
import { WcShape } from '@makeit-pod/core/artwork/layers/wordcloud/engine/wordcloud.enum';
import WordcloudShapeSection from '../ui/panel/WordcloudShapeSection';
import { addUploadedShape, clearUploadedShapes } from '../ui/panel/uploadedShapesSession';
import { WC_TEMPLATE_SHAPE_LABEL } from '../ui/panel/wordcloud-panel-options';

vi.mock('@/components/editor/panels/PanelPopover', () => ({
  PanelPopover: ({ isOpen, children }: { isOpen: boolean; children: React.ReactNode }) =>
    isOpen ? children : null,
}));
vi.mock('@/components/artwork/editor/modals/WarpShapeUploadModal', () => ({
  default: ({ isOpen }: { isOpen: boolean }) => (isOpen ? <div>upload modal</div> : null),
}));

const TRIANGLE = { name: 'tri.svg', path: 'M 0.5 0 L 1 1 L 0 1 Z' };
const onChange = vi.fn();

function renderSection(
  config: Pick<WordcloudConfig, 'shape' | 'customShape'> = {
    shape: WcShape.SQUARE,
    customShape: null,
  },
) {
  return render(
    <WordcloudShapeSection
      config={config}
      onChange={onChange}
      picker={{ storageKey: 'k', isPickerOpen: true, onPickerOpenChange: () => {} }}
    />,
  );
}

beforeEach(() => onChange.mockClear());
afterEach(() => clearUploadedShapes());

describe('WordcloudShapeSection', () => {
  it('names a shape only a template sets instead of showing its raw value', () => {
    renderSection({ shape: WcShape.HEAD, customShape: null });
    const name = `Shape style: ${WC_TEMPLATE_SHAPE_LABEL}`;
    expect(screen.getByRole('button', { name })).toBeTruthy();
  });

  it('shows "Uploaded patterns" empty, and the upload button opens the upload dialog', () => {
    renderSection();
    expect(screen.getAllByText('Uploaded patterns').length).toBeGreaterThan(0);
    expect(screen.getByText('Shapes you upload appear here.')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Upload shape' }));
    expect(screen.getByText('upload modal')).toBeTruthy();
  });

  it('applies a session upload with its outline; a preset shape clears it', () => {
    renderSection();
    act(() => addUploadedShape(TRIANGLE));
    fireEvent.click(screen.getByRole('button', { name: 'tri.svg' }));
    expect(onChange).toHaveBeenLastCalledWith({ shape: WcShape.UPLOADED, customShape: TRIANGLE });
    fireEvent.click(screen.getByRole('button', { name: 'Heart' }));
    expect(onChange).toHaveBeenLastCalledWith({ shape: WcShape.HEART, customShape: null });
  });

  it("lists the layer's own upload, selected, and names it in the field", () => {
    renderSection({ shape: WcShape.UPLOADED, customShape: TRIANGLE } as never);
    expect(screen.getByRole('button', { name: 'tri.svg' }).getAttribute('aria-pressed')).toBe(
      'true',
    );
    expect(screen.getByRole('button', { name: 'Shape style: tri.svg' })).toBeTruthy();
  });
});
