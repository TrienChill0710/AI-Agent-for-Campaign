import type {
  ArtworkTextWarp,
  TextWarpType,
} from '@makeit-pod/core/artwork/layers/text/warp/engine/types';
import { textWarpUI } from '@/components/artwork/editor/textWarpKinds';
import type { TextWarpEditModel } from '@/components/artwork/editor/textWarps/textWarpUI';
import { artworkTextWarps } from '@/lib/artwork/layerSet';

/** How a text layer is typed into: plain text, or one of the warp edit models. */
export type TextEditModel = 'plain' | TextWarpEditModel;

/**
 * The edit model of a warp type: its UI's own choice, else by the definition's frame
 * model (payload frame → `live`, envelope frame → `box`).
 */
export function editModelOf(type: ArtworkTextWarp['type']): TextEditModel {
  if (type === 'none') return 'plain';
  const chosen = textWarpUI[type as TextWarpType]?.editModel;
  if (chosen) return chosen;
  return artworkTextWarps.get(type)?.frameSize ? 'live' : 'box';
}
