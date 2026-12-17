import { EditMode } from '@/enums/global.enum';

export const TRANSFORM_MODES: EditMode[] = [EditMode.PERSPECTIVE, EditMode.SKEW, EditMode.WARP];

export const TRANSFORM_TITLES: Record<string, string> = {
  [EditMode.PERSPECTIVE]: 'Perspective',
  [EditMode.SKEW]: 'Skew',
  [EditMode.WARP]: 'Warp',
};
