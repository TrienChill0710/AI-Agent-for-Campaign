'use client';

import { createContext } from 'react';
import type { Point } from '@makeit-pod/core/shared/geometry/point';

/**
 * US-12H: mask content clip cho child đang drill-down trong mask group.
 * `ArtworkLayerFrame` đọc context này và vẽ thêm mask path vào `contentClipFunc`
 * — content bị cắt theo shape mask, còn chrome (selection frame) nằm ở outer
 * group của frame nên KHÔNG bị clip.
 *
 * `outline` là toạ độ BOX của mask group (0..width / 0..height). `x/y/rotation/
 * width/height` là vị trí của mask layer bên trong board — dùng để map outline
 * sang layer space trước khi transform ngược về local space của content group
 * (vì clipFunc vẽ trong local space đã bị xoay theo layer).
 */
export type MaskContentClipValue = {
  outline: Point[];
  /** Mask layer placement inside the board — dùng để map BOX coords → layer space. */
  x: number;
  y: number;
  rotation: number;
  width: number;
  height: number;
};

export const MaskContentClipContext = createContext<MaskContentClipValue | null>(null);
