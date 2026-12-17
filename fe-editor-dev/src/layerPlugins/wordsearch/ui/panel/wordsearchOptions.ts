import { enumTileOptions } from '@/components/artwork/editor/panels/shared/tilePicker/enumTileOptions';
import {
  WsCellStyle,
  WsHighlight,
  WsShape,
} from '@makeit-pod/core/artwork/layers/wordsearch/engine/wordsearch.enum';

/** Display names of enum values the Figma pickers name differently from `kebab-case`. */
const LABELS: Partial<Record<string, string>> = {
  [WsCellStyle.OPEN]: 'Open',
  [WsHighlight.PILL_OUTLINE]: 'Outline',
  [WsHighlight.PILL_FILLED]: 'Filled',
  [WsHighlight.NONE]: 'None',
};

/** Enum declaration order is the picker order: Square first, Open first, Outline first. */
export const WS_SHAPE_OPTIONS = enumTileOptions(Object.values(WsShape), LABELS);
export const WS_STYLE_OPTIONS = enumTileOptions(Object.values(WsCellStyle), LABELS);
export const WS_HIGHLIGHT_OPTIONS = enumTileOptions(
  // Pill outline is the default, so it leads the list.
  [
    WsHighlight.PILL_OUTLINE,
    ...Object.values(WsHighlight).filter((v) => v !== WsHighlight.PILL_OUTLINE),
  ],
  LABELS,
);
