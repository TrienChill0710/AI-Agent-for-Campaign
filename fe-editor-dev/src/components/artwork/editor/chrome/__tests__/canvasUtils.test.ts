import { describe, expect, it } from 'vitest';
import type { KonvaEventObject } from 'konva/lib/Node';
import type { Stage } from 'konva/lib/Stage';
import {
  handleCursor,
  handleCursorReset,
  resetStageCursor,
} from '@/components/artwork/editor/chrome/canvasUtils';

function createStage() {
  const container = document.createElement('div');
  const stage = { container: () => container } as unknown as Stage;
  return { stage, container };
}

function createEvent(stage: Stage | null) {
  return { target: { getStage: () => stage } } as unknown as KonvaEventObject<MouseEvent>;
}

describe('resetStageCursor', () => {
  it('clears the inline cursor so the parent cursor shows through', () => {
    const { stage, container } = createStage();
    container.style.cursor = 'move';

    resetStageCursor(stage);

    expect(container.style.cursor).toBe('');
  });

  it('ignores a missing stage', () => {
    expect(() => resetStageCursor(null)).not.toThrow();
    expect(() => resetStageCursor(undefined)).not.toThrow();
  });
});

describe('handleCursorReset', () => {
  it('clears the cursor set by handleCursor', () => {
    const { stage, container } = createStage();
    handleCursor('crosshair')(createEvent(stage));
    expect(container.style.cursor).toBe('crosshair');

    handleCursorReset(createEvent(stage));

    expect(container.style.cursor).toBe('');
  });

  it('ignores events with no stage', () => {
    expect(() => handleCursorReset(createEvent(null))).not.toThrow();
  });
});
