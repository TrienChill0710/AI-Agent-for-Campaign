import {
  PATTERN_TILE_SIZE,
  type PatternTileInk,
  type PatternTileStyle,
  patternTileNodes,
} from '@makeit-pod/core/artwork/engines/pattern/tiles';
import { paintPlacedSpec } from '@makeit-pod/core/painter/paintPlacedSpec';
import type { RenderContext2D } from '@makeit-pod/core/painter/types';
import { placeOnBoard } from '@makeit-pod/core/renderSpec/schema/placed';
import { RENDER_SPEC_VERSION } from '@makeit-pod/core/renderSpec/schema/spec';
import { createCanvas, getCanvasContext } from '@/lib/artwork/textEngine/utils/canvas';

/**
 * One texture pattern tile (`PATTERN_TILE_SIZE` px square) painted from the shapes baking
 * uses (`engines/pattern/tiles`), for the editor to repeat with `createPattern`.
 */
export function paintPatternTile(style: PatternTileStyle, ink: PatternTileInk): HTMLCanvasElement {
  const tile = createCanvas(PATTERN_TILE_SIZE, PATTERN_TILE_SIZE);
  const ctx: RenderContext2D = getCanvasContext(tile);
  paintPlacedSpec(
    ctx,
    placeOnBoard(
      {
        version: RENDER_SPEC_VERSION,
        board: { width: PATTERN_TILE_SIZE, height: PATTERN_TILE_SIZE },
        assets: {},
        nodes: patternTileNodes(style, ink),
      },
      { dpi: 72 },
    ),
    { assets: { image: () => null } },
  );
  return tile;
}
