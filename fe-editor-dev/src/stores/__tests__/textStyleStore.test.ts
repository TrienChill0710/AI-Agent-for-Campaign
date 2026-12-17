import { describe, expect, it } from 'vitest';
import { textStyleDescriptor, type TextStyle } from '@/stores/artwork/textStyleStore';

function style(overrides: Partial<TextStyle>): TextStyle {
  return {
    id: 'ts',
    name: 'Body',
    family: 'Inter',
    weight: 400,
    layoutMode: 'fit-width-box',
    size: 12,
    lineHeight: 12,
    letterSpacing: 0,
    align: 'center',
    ...overrides,
  };
}

describe('textStyleDescriptor', () => {
  it('shows size/line-height outside scale-text', () => {
    expect(textStyleDescriptor(style({ size: 14, lineHeight: 18 }))).toBe('14/18');
  });

  it('shows Auto for unset scale-text bounds', () => {
    expect(textStyleDescriptor(style({ layoutMode: 'scale-text' }))).toBe('Mn Auto / Mx Auto');
  });

  it('shows explicit scale-text bounds', () => {
    expect(textStyleDescriptor(style({ layoutMode: 'scale-text', minSize: 8, maxSize: 12 }))).toBe(
      'Mn 8 / Mx 12',
    );
    expect(textStyleDescriptor(style({ layoutMode: 'scale-text', maxSize: 30 }))).toBe(
      'Mn Auto / Mx 30',
    );
  });
});
