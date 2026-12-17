# Canvas Architecture

Last updated: 2026-06-30

## Canvas Engine

- **Konva**: hooks trong `src/hooks/editor/` — canvas architecture hiện tại

## Konva Hooks

- `useKonvaPropertySync.ts` — bridge PropertiesPanel → Canvas (xem chi tiết: `.agent_skills/workflows/konva-property-sync.md`)
- `useMockupSelect.ts` — hook for mockup selection used by CenterCanvas. Saves/loads per-mockup transforms and undo sessions, updates active mockup.
- `useTransformEngine.ts` — resize/rotate/skew
- `usePerspectiveMode.ts` — 3D perspective transform
- `useSkewMode.ts` — skew transform
- `usePolygonDrawing.ts` — vẽ polygon
- `usePolygonEditing.ts` — chỉnh sửa polygon
- `usePrintAreaLifecycle.ts` — state machine cho print area
- `usePrintAreaToolbar.ts` — toolbar cho print area
- `useMockupImageToolbar.ts` — toolbar cho mockup image
- `useLayerKeyboardShortcuts.ts` — keyboard shortcuts cho layer selection và layer ordering: Cmd+A (select all), Esc (deselect), ⌘]/⌘[ (Bring Forward/Send Backward), ⌘⌥]/⌘⌥[ (Bring to Front/Send to Back), ⌘⌥H (toggle visibility), ⌘⌥L (toggle lock)
- `useMockupImageKeyboard.ts` — arrow key movement cho mockup image khi được select: ↑↓←→ (1px), Shift+↑↓←→ (10px). Chỉ hoạt động khi `selectedNodeId === MOCKUP_IMAGE_NODE_ID`. Tự động focus Stage container để nhận keyboard events.
- `useTransformerSync.ts` — sync Konva Transformer nodes với selected print areas; tự fix `rotateAnchorAngle` khi node bị flip (scaleX\*scaleY < 0)
- `useMultiSelectProperties.ts` — compute mixed/common properties khi multi-select layers (MixedValue<T> pattern)
- `useRecentColors.ts` — localStorage FIFO 16 màu recently used cho ColorPickerModal. Export: `colors: string[]`, `addColor(hex)`. Key: `makeit_recent_colors`.
- `useMaskOperations.ts` — react-query logic cho mask: `useInfiniteQuery` (shapes list, pagination), `useMutation` (image upload qua `/api/upload/image` với PNG/JPG/WEBP, PSD upload qua `/api/upload/psd`), `masksControllerCreate` + `invalidateQueries` sau create. Export: `shapes`, `shapesLoading`, `fetchNextPage`, `hasNextPage`, `isFetchingNextPage`, `imageUploading`, `psdUploading`, `selectedPrintArea`, `handleShapeApply`, `handleFileUpload`.
- `useCanvasViewport.ts` — owns canvas DOM measurement: `containerRef`, `stageBleedRef`, `ResizeObserver`, fit `scale`, `ANCHOR_PAD`, and derived Stage dimensions. Keep the measured container at `width: 100%`; do not reintroduce an internal max-width cap.
- `useCanvasStoreBridge.ts` — writes `stageRef` and background canvas dimensions into `useMockupEditorStore`; keep this as the single bridge for refs/dimensions used by export and panels.
- `useCanvasSelection.ts` — centralizes print-area selection, Cmd/Ctrl multi-select, mockup image selection, and stage empty-click deselection. Transform modes should not force `rightPanelMode` back to properties.
- `useCanvasContextMenu.ts` — owns canvas right-click menu position and selected-layer menu state; only opens when a layer is selected.
- `useLiveToolbarSync.ts` — owns selected layer toolbar ref/style and rAF live updates. It converts local canvas coordinates into viewport `position: fixed` coordinates using `containerRef.getBoundingClientRect()` because the toolbar is portaled to `document.body`.
- `usePrintAreaInteractions.ts` — owns print-area add/drag/transform handlers, smart-guide snap composition, out-of-view checks, and proportional warp data scaling when a persisted warped print area is resized outside Warp mode.
- `useMockupImageInteractions.ts` — owns mockup image drag/transform handlers plus alignment actions for the selected mockup image.
- `usePrintAreaTransformLayoutKey.ts` — computes the Transformer layout key for single and multi-select, including skew preset fields that affect visible geometry.
- `useSnapGuideState.ts` — guide overlay state shared by the artwork and mockup editors (Alt disables snap, per-axis hold/hysteresis, one guide render per frame); `useSmartGuides.ts` (mockup) and `useArtworkSmartGuides.ts` build on it and on `@makeit-pod/core/shared/geometry/snap`. Both render through `ArtworkSmartGuideLines`.
- `useTransformModeOverlays.ts` — owns Skew/Perspective/Warp mode booleans, overlay visibility, and rAF overlay refresh calls. Keep a single instance in `KonvaCanvas`.

## Gotcha: CSS cho third-party libs

`<style jsx global>` **không hoạt động** trong Next.js App Router (không có styled-jsx). Custom styles cho react-colorful và các third-party libs phải đặt trong `src/app/globals.css`. Ví dụ: `.color-picker-custom`, `.color-picker-eyedropper`.

## Canvas Layer Structure (bottom → top)

All interactive nodes share a single `main` Layer so `globalCompositeOperation` (blending mode) works correctly — Konva renders each Layer on a separate off-screen canvas, so blending between nodes on different Layers is not possible.

1. `main` — BackgroundNode (solid color **or linear gradient** fill, non-interactive) + MockupImageNode (Rect + content Group siblings, `globalCompositeOperation` on content Group) + PrintAreaNodes (interactive, selectable, Cmd+Click multi-select). `selectedNodeId` = `MOCKUP_IMAGE_NODE_ID` when mockup image selected → Transformer attaches. **Clipped** to logical scene (`clipX/Y/Width/Height = 0,0,width,height`) so images dragged beyond canvas boundary are hidden.
   - **Note**: `CenterCanvas.tsx` bọc `KonvaCanvasLoader` trong một div có `bg-white` và `shadow-sm` để đảm bảo khu vực canvas luôn có màu nền trắng (fallback) và đổ bóng nhẹ, tách biệt với background xám của editor.
2. `ui` — TransformerManager, polygon drawing guides. **Not clipped** — Transformer anchors/border can extend into the padding area.

### Canvas zoom layout

- `zoomLevel` lives in `useMockupEditorStore` and is applied by `canvas/CenterCanvas.tsx`, not by directly changing Konva logical coordinates.
- Zoom UI is owned by `src/components/mockup/editor/ZoomControl.tsx`. Do not inline the zoom dropdown in `CanvasToolbar.tsx`; `CanvasToolbar` should render `<ZoomControl />` so menu styling, z-index, click-outside behavior, and zoom actions stay in one place.
- The zoom dropdown must stay above the mockup strip and use an explicit white menu background (`bg-[#fff]`). Current layering: `CenterCanvas` wraps `CanvasToolbar` with `z-60`, while `ZoomControl` menu uses `z-70`.
- `canvas/CenterCanvas.tsx` computes `scaledDisplaySize = displaySize * (zoomLevel / 100)` and sets that as the concrete canvas wrapper `width`. Do not use only `maxWidth` here: when the center editor column is narrower than the scaled canvas, `w-full + maxWidth` collapses to the parent width and zoom appears to update only the label.
- The scaled canvas wrapper is inside an `overflow-auto` container so zoom levels above 100% can scroll instead of being clipped by side panels.
- `canvas/KonvaCanvas.tsx`'s measured `containerRef` must remain `width: 100%` without `maxWidth: width`. Reintroducing an internal `maxWidth` caps the Stage at the logical canvas size (for example 800px), while the outer white wrapper keeps growing; at high zoom this makes mockup image / print areas disappear or look clipped in one half of the canvas.
- Keep the Konva scene coordinate space (`width x height`) unchanged. Zoom should change the measured DOM container size, letting the existing fit scale (`min(containerSize.width / width, containerSize.height / height)`) update Stage scale, toolbar positioning, Transformer, guides, and overlays together.

### KonvaCanvas component split

- `canvas/KonvaCanvas.tsx` is the orchestration component. Keep store/hook wiring there when it coordinates multiple canvas regions, but keep large JSX blocks in focused child components.
- `canvas/MockupStageViewport.tsx` owns the bleed wrapper, Konva `<Stage>`, main/interaction layers, and Pixi perspective overlay.
- `canvas/MockupContentLayer.tsx` owns the `main` layer content: `BackgroundNode`, `MockupImageNode`, and `PrintAreaLayerContent`.
- `canvas/MockupInteractionLayer.tsx` owns the `ui` layer: `TransformerManager`, skew/perspective/warp overlays, and smart guides.
- `FloatingCanvasToolbar.tsx` owns the selected print-area floating toolbar and reads safe shared state/actions directly from hooks/store to avoid prop drilling.
- `canvas/MockupCanvasContextMenu.tsx` owns the canvas right-click menu and reads toolbar/layer actions directly once the menu is actually open.
- Hook rule: child components may read from Zustand/custom hooks when the state is shared editor state. Do not duplicate hooks with local state/refs such as `useMockupCanvasReady`, `useLiveToolbarSync`, or transform overlay hooks; keep those single-instance in `KonvaCanvas`.

### Anchor padding pattern

The Stage is `ANCHOR_PAD` larger than the logical scene on each side (`48px` from `useCanvasViewport.ts`). A wrapper `<div>` with `inset: -ANCHOR_PAD` bleeds out from the container, and the Stage uses `x/y = ANCHOR_PAD` to offset the scene inward. This ensures:

- Transformer anchors at canvas edges are always visible (rendered in the padding area on the unclipped `ui` Layer)
- Image content is clipped to the original boundary (via `main` Layer clip)
- Image size stays identical before and after selection (scale is unchanged)

### MockupImageNode structure (Rect + Group siblings)

Same pattern as PrintAreaNode — two sibling nodes on the Layer (NOT wrapped in a parent Group):

- **Rect** — Transformer target, draggable, invisible. Defines the frame. ID = `MOCKUP_IMAGE_NODE_ID`. Handles `onDragMove` and `onTransform` to sync live toolbar position.
- **Group** — content overlay with clip + `globalCompositeOperation`. Position synced imperatively from Rect via `syncContent()` (onDragMove, onTransform, onTransformEnd). Supports rendering masked artwork via `MaskedArtworkImage.tsx` when masks are applied.

**Why siblings?** Wrapping in a parent Group creates an off-screen canvas buffer → blending happens inside that buffer (against transparent) instead of against actual canvas pixels below → modes like lighten, color-burn produce wrong results (white).

### Mockup image alignment

Alignment cho mockup image được xử lý trong `useMockupImageInteractions.ts` (không qua `useKonvaPropertySync` vì hook đó chỉ handle print areas). Effect lắng nghe `alignmentAction` + kiểm tra `selectedLayerType === 'mockup-image'`, cập nhật `mockupImageTransform.x/y`. Timestamp dedup giống pattern print area.

### Transform mode layout gotcha

- Perspective-style transform modes should keep the same logical scene and the same vertical layout footprint as normal editor mode.
- Do not change Konva scene size just to make a mode feel larger; that reinterprets existing node coordinates and makes the whole mockup/print area drift.
- If a transform mode hides the mockup thumbnail strip under the canvas, do not unmount the strip. Keep the same DOM block mounted and hide it visually (`opacity-0 pointer-events-none`) so its height remains in layout. Otherwise the centered canvas shifts vertically when entering the mode.
- Tutorial/onboarding for transform modes is also coordinated centrally in `EditorView`: `Skew`, `Perspective`, and `Warp` all use the same `localStorage`-backed pattern there. Do not add per-mode ephemeral tutorial state inside transform hooks unless there is a strong reason.

### Warp bitmap update gotcha

- Warp currently renders artwork into an offscreen canvas and then passes that bitmap into `Konva.Image`.
- If a warped print area has masks, precompose `artwork + mask` into that offscreen source canvas before calling `renderWarpMeshToCanvas()`. Otherwise masks appear to save/apply in state but are visually ignored by the warped bitmap path.
- If the offscreen canvas changes during drag, do not assume React prop updates are enough for Konva to repaint the bitmap immediately.
- Preferred pattern: keep a ref to the `Konva.Image`, call `image(nextCanvas)` imperatively, then `getLayer()?.batchDraw()`.
- Also avoid reusing the same output canvas object if Konva appears to keep a stale reference during live drag; creating a fresh output canvas per redraw is safer for realtime warp updates.
- Warp drag should not spam `editorStore` on every `dragMove`. Current pattern: update a transient preview store during drag so overlay + warped bitmap stay live, then persist to `editorStore` only once after `dragEnd` with a `500ms` debounce.
- Warp drag should not spam the global editor snapshot on every `dragMove`. Current pattern: update a transient preview store during drag, then persist the finalized warp session step immediately on drag end. That keeps Warp undo/redo responsive without polluting the general canvas history until `Done`.
- Because `useWarpState()` now prefers transient preview data over `editorStore`, both `PrintAreaWarpOverlay` and `PrintAreaWarpNode` stay visually in sync during drag without forcing the whole editor store to churn each frame.
- Warp mesh validation should be permissive enough for knot crossing. Do not require each 3x3 cell to remain a convex quad during drag; that makes knots feel locked to their nearby 4-cell neighborhood and triggers `Invalid warp shape` too early.
- Current rule of thumb: only reject when a render triangle becomes effectively degenerate (near-zero area). Cell inversion / knot overlap by itself is allowed.
- Warp bitmap rendering now uses the mesh bbox instead of a fixed `printArea.width x printArea.height` canvas. This keeps overflowed artwork visible while editing when knots move outside the original print-area frame.
- Important mode split: overflow visibility is allowed only in active Warp mode. Outside Warp mode, persisted warp content must still be clipped back to the print-area border on the main canvas.
- Warp mesh is no longer limited to the legacy fixed 4x4 visual grid. In Warp mode, double click inserts a new vertical guide and horizontal guide through the clicked source location, producing a denser rectilinear grid with new knots at all guide intersections.
- For guide insertion, never use raw stage coordinates as source-grid coordinates. In `react-konva`, resolve the click through the current displayed mesh (`finalMesh`) back into source-grid space first; otherwise new guides appear in the wrong cell after prior warp edits.
- Persisted `pa.warp` should still render through `PrintAreaWarpNode` outside Warp mode; otherwise Done/Save looks like it did not apply.
- If a persisted warped print area is resized outside Warp mode, scale `warp.meshHandles` and `warp.anchors` proportionally with the new width/height. Keeping local warp data at the old size makes the Transformer/frame larger than the warped content.
- Warp anchor handles now use a local segment-chain influence model. Moving one handle should only affect the mesh points on that handle's row/column chain from the selected anchor, not unrelated neighboring control points.
- The visible warp overlay boundary is pinned to the print-area frame for editing clarity. Keep the internal mesh deformable, but do not derive the visible outer border from the deformed `finalMesh` unless the product requirement changes.
- Warp overlay guides in `react-konva` should render as curved row/column polylines with `tension` by default. Drawing them as independent 2-point edge segments makes the mesh look angular even if `lineJoin='round'` / `lineCap='round'` are set.

### Blending mode gotcha

MockupImage blends with **BackgroundNode** (usually white). Blending modes like `lighten`, `color-burn` with white background produce white — this is mathematically correct canvas compositing behavior, not a bug. PrintAreaNode blends with the mockup image below it (rich colors), so the effect is visible.

### Mask rendering gotcha

- For masked artwork, do **not** rely on live Konva sibling compositing (`artwork` + `MaskOverlay destination-in`) if the goal is to match final preview/export closely.
- That live path can drift from exported bitmap output in semi-transparent regions: white areas and soft edges may look darker/lighter, and opacity can differ in details like thin legs.
- Current fix: `PrintAreaNode` uses `MaskedArtworkImage.tsx` to precompose `artwork + mask` into an intermediate canvas, then renders that bitmap in editor. This makes editor rendering much closer to preview/final export.
- `MaskOverlay.tsx` still exists as the low-level alpha-mask utility and for placeholder/no-artwork mask visualization, but masked design rendering should prefer the precomposed path.
- Also: when a print area already has `designImage`, editor-only print area fill must stay transparent. Otherwise semi-transparent masked pixels blend with the blue editor affordance and appear darker than preview/final.

## Image loading

- **Always use `'anonymous'` crossOrigin in `useImage()`** — external image URLs (uploaded artwork, mockup previews) need `useImage(url, 'anonymous')`. Without it, CORS blocks the fetch and `useImage` returns null silently. Both `MockupImageNode` and `PrintAreaNode` must use this.

## Artwork Editor — Single-Stage Architecture

Unlike the mockup editor (which uses one Konva Stage per board), the artwork editor uses a **single Konva Stage** with layout Groups. This enables cross-layout drag (moving a layer from one board to another).

### 3-layer DOM (`ArtworkEditorView.tsx`)

```
EditorCanvasBody (viewportRef, pan/zoom/marquee handlers)
├── div [z0] — canvas-layer → ArtworkCanvasStage (1 Konva.Stage)
├── div [z1, pointer-events:none] — chrome-layer → ArtworkBoardCard[], overlays, toolbar
└── z10 — ui-layer → LeftPanel, PresetPanels, PropertyPanels
```

### Key components

- `ArtworkCanvasStage.tsx` — single `Konva.Stage` (scale=1, zoom via CSS transform). Renders all layouts as `Konva.Group` children. Each group contains `ArtworkBoardBackground` (Konva Rect) + layers + `ArtworkMultiSelectionChrome`.
- `ArtworkBoardBackground.tsx` — Konva Rect replacing the old HTML `<button data-board>`. Handles board click/drag/context-menu via Konva events. `hitFunc` ensures full-rect hit area even for transparent boards.
- `useArtworkCanvasStage.ts` — orchestrator hook. Owns `stageRef`, composes `useArtworkTextEditing` + `useArtworkMeshWarp` (both receive `allLayouts` for cross-layout search), `useArtworkLayerDrag`, `useArtworkActiveLayout`.

### Cross-layout drop

The drop rule (which board a layer lands on: >50% overlap, active-board/z tie-break, canvas fallback; drop box from the visual bounds) is pure in `@makeit-pod/core/artwork/commands/layoutDrop.ts` (`pickDropLayout`, `layerDropAabb`, `resolveDragFloatTarget`, `boardLocalToWorld`/`worldToBoardLocal`). `resolveCrossLayoutDrop()` in `src/lib/artwork/resolveDragTargetLayout.ts` runs it and moves the layer in the store. Called by text/starmap/crossword canvas items on drag-end, and by `handleLayerDrop` for multi-selection co-drag.

### Coordinate system

- Stage `scaleX/scaleY = 1` always. Zoom is CSS transform on canvas-layer + chrome-layer.
- Layer `xCoordinate/yCoordinate` = board-local (relative to parent layout Group).
- `boardLocalToWorld` / `worldToBoardLocal` helpers (`core/artwork/commands/layoutDrop.ts`) available but most call sites inline `x + layout.xCoordinate`.
