import { describe, expect, it } from 'vitest';
import { createDefaultWarpData } from '@makeit-pod/core/mockup/warp/createDefaultWarpData';
import type { PrintAreaData } from '@makeit-pod/core/mockup/model/mockup';
import { createDefaultPrintArea } from '@/types/editor.types';
import {
  hasPrintAreaWarp,
  resolvePrintAreaEffectMode,
} from '@makeit-pod/core/mockup/transform/printAreaEffectMode';

const basePrintArea = (): PrintAreaData => createDefaultPrintArea('pa-1', 500, 500);

describe('resolvePrintAreaEffectMode', () => {
  it('trả plain khi không có effect nào', () => {
    expect(resolvePrintAreaEffectMode(basePrintArea())).toBe('plain');
  });

  it('trả plain khi print area null', () => {
    expect(resolvePrintAreaEffectMode(null)).toBe('plain');
  });

  it('trả perspective khi có slider perspective khác 0', () => {
    const printArea: PrintAreaData = {
      ...basePrintArea(),
      perspective: { xRotate: 15, yRotate: 0, zRotate: 0, fov: 45 },
    };
    expect(resolvePrintAreaEffectMode(printArea)).toBe('perspective');
  });

  it('trả warp khi có mesh đã dựng', () => {
    const printArea: PrintAreaData = {
      ...basePrintArea(),
      warp: createDefaultWarpData(150, 150),
    };
    expect(resolvePrintAreaEffectMode(printArea)).toBe('warp');
  });

  it('warp thắng perspective vì hai mode loại trừ nhau ở tầng UI', () => {
    const printArea: PrintAreaData = {
      ...basePrintArea(),
      warp: createDefaultWarpData(150, 150),
      perspective: { xRotate: 15, yRotate: 0, zRotate: 0, fov: 45 },
    };
    expect(resolvePrintAreaEffectMode(printArea)).toBe('warp');
  });
});

describe('hasPrintAreaWarp', () => {
  it('false khi warp undefined', () => {
    expect(hasPrintAreaWarp(basePrintArea())).toBe(false);
  });

  it('false khi warp có object nhưng mesh rỗng', () => {
    expect(
      hasPrintAreaWarp({
        warp: {
          sliders: { strength: 0, horizontal: 0, vertical: 0 },
          meshHandles: [],
          anchors: [],
        },
      }),
    ).toBe(false);
  });

  it('true khi mesh có handle', () => {
    expect(hasPrintAreaWarp({ warp: createDefaultWarpData(100, 100) })).toBe(true);
  });
});
