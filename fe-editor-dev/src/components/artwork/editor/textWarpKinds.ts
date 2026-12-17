import { BUILTIN_TEXT_WARP_UI } from '@/components/artwork/editor/textWarps/builtinTextWarpUI';
import {
  createTextWarpUISet,
  type TextWarpUIByType,
} from '@/components/artwork/editor/textWarps/textWarpUI';
import { artworkTextWarps } from '@/lib/artwork/layerSet';

/**
 * The editor's text warp types (Special Text), UI half. A warp plugin adds one line here
 * (its UI) and one in `lib/artwork/layerSet` (its definition, under `textWarps`); the set
 * throws at startup when a warp has no UI.
 */
export const textWarpUI = createTextWarpUISet(artworkTextWarps, {
  ...BUILTIN_TEXT_WARP_UI,
} satisfies TextWarpUIByType);
