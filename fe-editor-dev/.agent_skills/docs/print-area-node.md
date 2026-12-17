# PrintAreaNode — Rendering & Transform

Last updated: 2026-11-21

## Files

- `src/components/mockup/editor/nodes/PrintAreaNode.tsx` — container/router cho rectangle vs polygon print area, selection, rect transform target, content sync, and visual groups.
- `src/components/mockup/editor/nodes/PrintAreaPolygonNode.tsx` — polygon-only Konva `Line` branch, including polygon drag and transform-end persistence.
- `src/components/mockup/editor/nodes/usePerspectiveWarpRenderer.ts` — Pixi live perspective renderer lifecycle, source canvas rasterization, and warped `KonvaImage` sync.
- `@makeit-pod/core/mockup/transform/printAreaPerspectiveGeometry.ts` — pure helpers for perspective detection, normalized quads, scaled corners, resize `cornerDelta`, and effective skew preset transforms.

## Structure

- `Rect` — Transformer target, explicit width/height gives Transformer clean bounding box
- Content `Group` — mirrors Rect position/rotation/clip imperatively via `syncContent()`
- Supports 2 branches: **rectangle** (default) and **polygon**. Keep `PrintAreaNode.tsx` as the orchestrator; move shape-specific branches/components out when they grow.
- Perspective rendering should stay in `usePerspectiveWarpRenderer.ts`, not inline in `PrintAreaNode.tsx`. The hook owns `PixiPerspectiveLiveRenderer.create/destroy`, source canvas reuse, texture key invalidation, pending sync, and live pixel ratio.

## Placeholder & States

- Print area chưa có `designImage` vẽ placeholder: nền `#67B3FF` + lưới 10x10 dấu "+" trắng. Painter dùng chung ở `src/lib/editor/printAreaPlaceholder.ts`, component `nodes/PrintAreaPlaceholder.tsx`. Số dấu cố định, cả pattern co giãn theo width/height của print area (không tile).
- Placeholder đi cùng hình ở mọi mode: flat, skew, perspective (chiếu lên quad), warp (bake qua `useWarpState` như artwork). Luôn vẽ `source-over`, không theo blending mode.
- Trạng thái "Uploading…" (spinner + text) giữ riêng, không dùng placeholder.
- Default: không viền, không fill. Hover: viền liền 2px `#1188FF`, không handle, vẽ ở layer `ui` bởi `overlays/PrintAreaHoverOutline.tsx` (ẩn khi drag, bám theo rotation; với print area đã skew/perspective/warp viền theo frame chữ nhật như viền selected). Góc frame dùng chung qua `src/lib/editor/printAreaFrameLayerCorners.ts`.
- Selected: `TransformerManager.tsx` + `src/lib/editor/printAreaHandleStyles.ts` (viền 2px, pill cạnh 32x10, handle góc tròn 12px, nút rotate 24x24 radius 8).
- Skew mode: 4 pill cạnh có glyph `move-horizontal` (`SkewHandleOverlay.tsx`), pill trái/phải xoay 90°.

## Content + Scale

- `Rect` and content `Group` both receive `scaleX`/`scaleY` from data
- `syncContent()` uses `Math.abs(scale)` for dimensions, preserves sign for Group's scale
- `handleTransformEnd()` preserves flip sign (±1) instead of resetting to 1

## Artwork Placement/Fill

- `computeArtworkRect()` tính vị trí & kích thước artwork trong print area
  - Fill (cover): scale phủ kín, crop overflow. Fit (contain): scale vừa vặn, giữ aspect ratio
  - 9-grid anchor: `artworkPlacement` (top-left → bottom-right) quyết định vị trí neo
  - Data flow: `ArtworkPlacementSection` → ghi thẳng `allPrintAreas` (không qua `useKonvaPropertySync`)
  - Applied cả trong JSX render lẫn `syncContent()` imperative sync
- Chi tiết: xem `.agent_skills/artwork-placement-fill.md`

## Perspective Rendering

- `hasPrintAreaPerspective()` is the canonical check for whether perspective rendering is active; it includes non-zero perspective sliders and non-zero `cornerDelta`.
- Use `computePerspectiveCornersFromValues()` / `computePerspectiveCorners()` for projected corner geometry instead of duplicating normalized-quad math in components.
- `getNextPerspectiveAfterResize()` preserves the visual quad across rectangle resize by scaling the stored normalized quad, then storing the delta from the new base projected corners.
- During live transform with design image, `usePerspectiveWarpRenderer()` may render from scaled source dimensions while clipping/group dimensions use live quad dimensions. Avoid adding React state in this path; use refs and `batchDraw()` to keep dragging responsive.

## Polygon Branch

- `PrintAreaPolygonNode.tsx` renders the polygon as a closed Konva `Line` from `data.points`.
- On drag end, it applies the temporary node `x/y` delta into every point, then resets node `x/y` back to `0` and persists `{ points, left: 0, top: 0 }`.
- On transform end, it normalizes rotation against `skewPresetRotate`, stores `scaleY / skewPresetScaleY`, and persists `skewX/skewY` as rounded degrees.

## Opacity

- `data.opacity` (0–100) được convert thành Konva `opacity` prop (0–1) trên cả `Rect` và content `Group`
- Khi opacity = 0: print area invisible trên canvas nhưng Transformer vẫn attach được (vì `visible` prop không bị ảnh hưởng)
- Sync flow: `AppearancesSection` → `printAreaTransform.opacity` → `useKonvaPropertySync` → `allPrintAreas[id].opacity` → `PrintAreaNode`

## Blending Mode

- `globalCompositeOperation` trên content Group
- Map: `'normal'` → `'source-over'`, others pass through as-is
- `'hollow'` mode: content Group hidden entirely; the Rect has no border, so the area only shows through the hover outline / selection chrome

## Mask Rendering

- `MaskOverlay.tsx` converts opaque mask images into alpha masks (`toAlphaMask()`) and can render them with `destination-in`.
- Nhưng với **masked artwork thực tế** (`designImage` + `masks[]`), `PrintAreaNode` nên ưu tiên `MaskedArtworkImage.tsx`.
- `MaskedArtworkImage.tsx` precompose artwork + mask vào `HTMLCanvasElement` trung gian, rồi mới render bằng `KonvaImage`.
- Lý do: live Konva compositing và exported bitmap có thể lệch nhau ở vùng alpha mềm / vùng trắng, gây khác màu hoặc opacity giữa editor và preview/final.
- Print area không còn frame fill hay viền nét đứt ở trạng thái default (kể cả khi đã có `designImage`); không thêm lại lớp fill editor dưới masked artwork vì nó làm pixel bán trong suốt trông tối hơn.
