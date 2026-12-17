import { fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it } from 'vitest';
import type { PrintAreaData } from '@makeit-pod/core/mockup/model/mockup';
import { MultiSelectPropertiesPanel } from '@/components/mockup/editor/panels/MultiSelectPropertiesPanel';
import { DEFAULT_MOCKUP_KEY } from '@/constants/editor.constants';
import { useMockupEditorStore } from '@/stores/mockup';
import { createDefaultPrintArea } from '@/types/editor.types';

function pa(overrides: Partial<PrintAreaData> & { id: string }): PrintAreaData {
  return { ...createDefaultPrintArea(overrides.id, 500, 500), ...overrides };
}

const areas = () => useMockupEditorStore.getState().allPrintAreas[DEFAULT_MOCKUP_KEY] ?? [];
const pick = (key: 'width' | 'height' | 'rotation') => areas().map((area) => area[key]);

/** The W, H and R fields, in that order. */
const transformFields = () => screen.getAllByRole('textbox').slice(0, 3);

beforeEach(() => {
  const selected = [
    pa({ id: 'a', width: 100, height: 40, rotation: 0 }),
    pa({ id: 'b', width: 200, height: 80, rotation: 30 }),
  ];
  useMockupEditorStore.setState({
    allPrintAreas: { [DEFAULT_MOCKUP_KEY]: selected },
    selectedPrintAreaId: 'a',
    selectedPrintAreaIds: ['a', 'b'],
    isPrintAreaSelected: true,
    selectedLayerType: 'print-area',
    selectedNodeId: 'a',
  });
});

describe('MultiSelectPropertiesPanel — mixed transform values', () => {
  it('shows mixed W, H and R as Mixed instead of 0', () => {
    render(<MultiSelectPropertiesPanel />);
    for (const field of transformFields()) {
      expect(field).toHaveValue('');
      expect(field).toHaveAttribute('placeholder', 'Mixed');
    }
  });

  it('leaves every print area as it is when a mixed field is focused and left', () => {
    render(<MultiSelectPropertiesPanel />);
    for (const field of transformFields()) {
      fireEvent.focus(field);
      fireEvent.blur(field);
    }
    expect(pick('width')).toEqual([100, 200]);
    expect(pick('height')).toEqual([40, 80]);
    expect(pick('rotation')).toEqual([0, 30]);
  });

  it('applies a typed width to every selected print area', () => {
    render(<MultiSelectPropertiesPanel />);
    const [width] = transformFields();
    fireEvent.change(width, { target: { value: '150' } });
    fireEvent.blur(width);
    expect(pick('width')).toEqual([150, 150]);
  });
});
