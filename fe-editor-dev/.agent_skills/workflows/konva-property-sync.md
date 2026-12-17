# useKonvaPropertySync — Sync Architecture

Last updated: 2026-06-30

Hook bridges PropertiesPanel store signals → `allPrintAreas` mutations for Konva.

## Key Design Decisions
- **No `printAreas` in effect deps** — PA data is read imperatively via `useMockupEditorStore.getState()` to avoid circular deps
- **Timestamp/counter dedup** — alignment, flip, rotate90 actions each use refs to prevent re-firing
- **`skipNextSyncRef` flag** — prevents echo writes when transform is set programmatically (selection sync, canvas-side transforms)

## Sync Flows
1. Selection change → populate `printAreaTransform` from selected PA
2. `printAreaTransform` changes → patch PA (width, height, rotation with center-based position adjustment, opacity, blendingMode)
3. Alignment action → update PA position (left/top)
4. Flip action → **world-space flip**: negates scaleX/scaleY AND rotation so "flip horizontal" always mirrors left-right ON SCREEN regardless of rotation angle
5. Rotate 90° → center-based rotation with position adjustment

**Note:** `useKonvaPropertySync` chỉ xử lý alignment cho **print areas**. Mockup image alignment được xử lý riêng trong `KonvaCanvas.tsx` — effect lắng nghe `alignmentAction` khi `selectedLayerType === 'mockup-image'` và cập nhật `mockupImageTransform.x/y` trong `useMockupEditorStore`.

## Center-based Transforms
All rotation changes (from panel input, rotate90 action) adjust `left`/`top` to keep the visual center stable:
```
newLeft = left + (cos(θ_old) - cos(θ_new)) × lCx - (sin(θ_old) - sin(θ_new)) × lCy
newTop  = top  + (sin(θ_old) - sin(θ_new)) × lCx + (cos(θ_old) - cos(θ_new)) × lCy
where lCx = width × scaleX / 2, lCy = height × scaleY / 2
```

## World-space Flip Math
- Horizontal: `scaleX *= -1`, `rotation → -rotation`, adjust `left` (top unchanged)
- Vertical: `scaleY *= -1`, `rotation → -rotation`, adjust `top` (left unchanged)
- Double-flip returns to original state ✓

## Circular Update Prevention
- Timestamp dedup, skip flags, imperative reads để tránh infinite loops giữa store ↔ canvas
- **Konva flip gotcha**: khi `scaleX*scaleY < 0`, Transformer rotation anchor bị đảo → `useTransformerSync` tự fix bằng `rotateAnchorAngle(180)`
