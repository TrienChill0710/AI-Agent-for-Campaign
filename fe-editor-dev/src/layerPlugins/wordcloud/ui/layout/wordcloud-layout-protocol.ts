import type {
  LayoutInput,
  LayoutResult,
} from '@makeit-pod/core/artwork/layers/wordcloud/engine/layout-wordcloud';
import type { Pt } from '@makeit-pod/core/artwork/layers/wordcloud/engine/scanline-raster';
import type { WcLayoutMessage } from '../wordcloud-ui.enum';

/**
 * Editor ⇄ layout worker messages. Outlines travel as plain number arrays (structured
 * clone), not Float32 buffers: the worker must see exactly the coordinates the main-thread
 * bake sees, or the two could lay out differently.
 */
export interface WcLayoutRequest {
  type: WcLayoutMessage.LAYOUT;
  id: number;
  input: LayoutInput;
  inputsHash: string;
  outlines: [string, Pt[][] | null][];
}

export type WcLayoutReply =
  | { type: WcLayoutMessage.RESULT; id: number; result: LayoutResult }
  | { type: WcLayoutMessage.ERROR; id: number; message: string };
