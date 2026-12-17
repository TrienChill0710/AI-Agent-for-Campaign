import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest';
import { caretIndexFromPoint } from '@/lib/artwork/textEngine/utils/caretIndexFromPoint';

const originalGetClientRects = Range.prototype.getClientRects;

beforeAll(() => {
  Range.prototype.getClientRects = function (this: Range) {
    const start = this.startOffset;
    const rect = {
      left: start * 10,
      right: (start + 1) * 10,
      top: 0,
      bottom: 10,
    } as DOMRect;
    return [rect] as unknown as DOMRectList;
  };
});

afterAll(() => {
  Range.prototype.getClientRects = originalGetClientRects;
});

afterEach(() => {
  document.body.innerHTML = '';
});

function makeTextarea(value: string) {
  const parent = document.createElement('div');
  const textarea = document.createElement('textarea');
  textarea.value = value;
  parent.appendChild(textarea);
  document.body.appendChild(parent);
  return { parent, textarea };
}

describe('caretIndexFromPoint', () => {
  it('returns 0 for an empty textarea', () => {
    const { textarea } = makeTextarea('');
    expect(caretIndexFromPoint(textarea, 0, 0)).toBe(0);
  });

  it('picks the nearest character boundary in the textarea value', () => {
    const { textarea } = makeTextarea('ab');
    expect(caretIndexFromPoint(textarea, 1, 5)).toBe(0);
    expect(caretIndexFromPoint(textarea, 12, 5)).toBe(1);
    expect(caretIndexFromPoint(textarea, 100, 5)).toBe(2);
  });

  it('measures the override value instead of the textarea value', () => {
    const { textarea } = makeTextarea('ab');
    expect(caretIndexFromPoint(textarea, 44, 5, 'XXab!')).toBe(4);
    expect(caretIndexFromPoint(textarea, 100, 5, 'XXab!')).toBe(5);
  });

  it('returns 0 for an empty override even when the textarea has content', () => {
    const { textarea } = makeTextarea('ab');
    expect(caretIndexFromPoint(textarea, 0, 0, '')).toBe(0);
  });

  it('removes the measuring mirror from the DOM afterwards', () => {
    const { parent, textarea } = makeTextarea('ab');
    caretIndexFromPoint(textarea, 12, 5, 'XXab!');
    expect(parent.childElementCount).toBe(1);
  });
});
