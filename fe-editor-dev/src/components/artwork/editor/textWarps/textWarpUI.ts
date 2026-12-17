import type { ComponentType, SVGProps } from 'react';
import type { TextWarpType } from '@makeit-pod/core/artwork/layers/text/warp/engine/types';
import type { BUILTIN_TEXT_WARPS } from '@makeit-pod/core/artwork/layers/text/warp/registry';
import type { TextWarpSet } from '@makeit-pod/core/artwork/layers/text/warp/types';

/**
 * How a warped text is typed into:
 * - `box`: a visible textarea inside the frame while the warped drawing is hidden
 *   (distort, wave, wrap; the default for an envelope-frame warp);
 * - `live`: a hidden textarea whose text reaches the layer on each keystroke, so the
 *   warped drawing stays and updates (circle; the default for a payload-frame warp).
 */
export type TextWarpEditModel = 'box' | 'live';

/**
 * The editor half of a text warp type (Special Text): its button, its panel and how it is
 * edited. Core's definition (in `artworkTextWarps`) is the data half; both are keyed by the
 * same type. Frame, resize and drawing come from the definition, not from here.
 */
export interface ArtworkTextWarpUI<K extends TextWarpType = TextWarpType> {
  type: K;
  /** The Special Text button. */
  label: string;
  Icon: ComponentType<SVGProps<SVGSVGElement>>;
  /** The warp's own controls in the Design tab; none = only the shared sections. */
  EffectSection?: ComponentType;
  /** How the shared Design sections show for this warp. */
  panel?: {
    /** StyleSection variant; `font-only` when omitted. */
    style?: 'full' | 'typography' | 'font-only';
    /** Whether the Pattern section is offered; `true` when omitted. */
    withPattern?: boolean;
  };
  /** Defaults by the definition's frame model, see {@link TextWarpEditModel}. */
  editModel?: TextWarpEditModel;
}

/** The warp types core ships (`BUILTIN_TEXT_WARPS`), whose UI `BUILTIN_TEXT_WARP_UI` provides. */
export type BuiltinTextWarpType = keyof typeof BUILTIN_TEXT_WARPS;

/** UI for the built-in warps only; a warp plugin's UI comes from its plugin. */
export type BuiltinTextWarpUIByType = { [K in BuiltinTextWarpType]: ArtworkTextWarpUI<K> };

/**
 * The UI of every warp type. Built-in warps are required here; a warp plugin's UI is
 * optional in the type because a plugin's `TextWarpPayloadMap` entry is global (a test
 * fixture declares one too), and `createTextWarpUISet` requires it at startup instead.
 */
export type TextWarpUIByType = BuiltinTextWarpUIByType & {
  [K in Exclude<TextWarpType, BuiltinTextWarpType>]?: ArtworkTextWarpUI<K>;
};

/**
 * Checks a warp UI set against the warp set it draws: one UI per warp type, under its own
 * type. Throws at startup rather than leaving a Special Text that cannot be added or edited.
 */
export function createTextWarpUISet(
  warps: TextWarpSet,
  uiByType: TextWarpUIByType,
): TextWarpUIByType {
  for (const [key, ui] of Object.entries(uiByType) as [string, ArtworkTextWarpUI | undefined][]) {
    if (!ui) continue;
    if (ui.type !== key) throw new Error(`Text warp UI under "${key}" is for warp "${ui.type}"`);
    if (!warps.has(key)) throw new Error(`Text warp UI "${key}" has no warp in the warp set`);
  }
  for (const type of warps.types) {
    if (!(uiByType as Record<string, unknown>)[type]) {
      throw new Error(`Text warp "${type}" has no UI`);
    }
  }
  return uiByType;
}
