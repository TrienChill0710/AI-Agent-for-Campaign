import { describe, expect, it } from 'vitest';
import {
  ZOOM_LADDER_PERCENT,
  ladderPositionOfPercent,
  ladderZoomPercentAt,
  stepZoomPercent,
} from '@/lib/artwork/zoomLadder';

describe('zoomLadder', () => {
  it('maps every rung to its integer position and back', () => {
    ZOOM_LADDER_PERCENT.forEach((rung, index) => {
      expect(ladderPositionOfPercent(rung)).toBeCloseTo(index);
      expect(ladderZoomPercentAt(index)).toBeCloseTo(rung);
    });
  });

  it('interpolates between rungs in log space', () => {
    // Halfway between the 1000 and 1200 rungs → their geometric mean.
    expect(ladderZoomPercentAt(15.5)).toBeCloseTo(Math.sqrt(1000 * 1200));
  });

  it('clamps to the ladder ends when extrapolating outside', () => {
    expect(ladderZoomPercentAt(-2)).toBeCloseTo(ZOOM_LADDER_PERCENT[0]);
    expect(ladderZoomPercentAt(100)).toBeCloseTo(
      ZOOM_LADDER_PERCENT[ZOOM_LADDER_PERCENT.length - 1],
    );
  });

  it('steps to the next/previous rung from a rung or an in-between value', () => {
    expect(stepZoomPercent(1000, 1)).toBeCloseTo(1200);
    expect(stepZoomPercent(1000, -1)).toBeCloseTo(800);
    // 1196 sits just below the 1200 rung → snaps to 1200, then steps down.
    expect(stepZoomPercent(1196, -1)).toBeCloseTo(1000);
    expect(stepZoomPercent(25, -1)).toBeCloseTo(25); // bottom of the ladder
    expect(stepZoomPercent(4000, 1)).toBeCloseTo(4000); // top of the ladder
  });
});
