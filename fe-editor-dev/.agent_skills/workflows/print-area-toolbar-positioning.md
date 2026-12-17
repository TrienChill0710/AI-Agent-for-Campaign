# PrintAreaToolbar — Realtime Positioning

Last updated: 2026-05-15

Floating toolbar above selected PrintArea (`KonvaCanvas.tsx`) must follow the PA in realtime during drag and transform — not wait for `dragEnd` / `transformEnd`.

## Files

- `src/lib/editor/printAreaToolbarPosition.ts` — pure `computePrintAreaToolbarStyle(geometry, scale, containerHeight?)`, returns local canvas `{ left, top, transform }`. Computes AA-BB from rotated + scaled corners. Prefer-top logic: flips below only if top space < 20px.
- `src/hooks/editor/useLiveToolbarSync.ts` — converts local canvas toolbar coordinates to viewport `position: fixed` coordinates using `containerRef.current.getBoundingClientRect()`. Live rAF updates also write fixed viewport coordinates directly to the DOM node.
- `src/components/mockup/editor/FloatingCanvasToolbar.tsx` — renders the toolbar through `createPortal(..., document.body)` so it escapes canvas/mockup wrapper clipping. The portal root must keep `data-preserve-selection` and stop `onPointerDown` propagation so toolbar clicks do not clear selection in `CenterCanvas`.
- `src/components/mockup/editor/canvas/KonvaCanvas.tsx` — owns the single `useLiveToolbarSync` instance and passes `containerRef` into it.
- `src/components/mockup/editor/nodes/PrintAreaNode.tsx`, `nodes/PrintAreaWarpNode.tsx` — emit `onDragMove(id, node)` and `onTransform(id, node)` callbacks.

## Two-path positioning

1. **Initial / steady state** — React renders `toolbarStyle` from `selectedPrintArea` store values. `useLiveToolbarSync` first computes local canvas coordinates, then offsets by the canvas container rect and returns `position: fixed`. Handles selection change, zoom change, prop edits from side panel.
2. **Live drag/transform** — `scheduleLiveToolbarSync(id, node)` reads live Konva attrs (`node.x/y/width/height/rotation/scaleX/scaleY`), recomputes, offsets by container rect, writes directly to `toolbarRef.current.style.{left,top,transform}`. No React re-render.

## rAF coalescing pattern

```ts
const toolbarRef = useRef<HTMLDivElement>(null);
const rafRef = useRef<number | null>(null);
const pendingNodeRef = useRef<Konva.Node | null>(null);
const pendingDataRef = useRef<PrintAreaData | null>(null);

// Stash latest node+data; one rAF per frame reads them and applies.
// If a frame is already scheduled, skip — the pending rAF will pick up the latest refs.
const schedule = (id, node) => {
  if (id !== selectedNodeId) return;
  pendingNodeRef.current = node;
  pendingDataRef.current = data;
  if (rafRef.current !== null) return;
  rafRef.current = requestAnimationFrame(apply);
};
```

**Why refs, not closures over `node`:** the rAF runs later; capturing `node` at schedule time is fine since Konva mutates `node` in place — but the `data` lookup must be resolved at schedule time, because the next frame's rAF could otherwise see stale `printAreas` after a React re-render skip.

## skewPreset reversal

The helper expects **base** rotation/scaleY. During live drag:
- `node.rotation()` = `effRot = rotation + skewPresetRotate`
- `node.scaleY()` = `effSY = scaleY * skewPresetScaleY`

Before passing into `computePrintAreaToolbarStyle`, reverse:
```ts
rotation: node.rotation() - (data.skewPresetRotate ?? 0),
scaleY:   node.scaleY() / (data.skewPresetScaleY ?? 1),
```

This matches the store-based steady-state path, which uses `pa.rotation` / `pa.scaleY` (base values only).

## Why not debounce

Debounce delays updates until input pauses — for a drag handler that means the toolbar would jump only when the user stops moving. rAF gives max one update per paint (~16ms), aligned with compositor, no jank, no wasted work.

## Why direct DOM, not React state

React re-render per drag tick would re-compute `toolbarStyle`, re-render PrintAreaToolbar (and all its useMemo/child renders), and tear/rebuild tooltips. Direct `el.style.left = ...` skips reconciliation entirely — the toolbar content is stable, only position changes.

## Why portal + fixed positioning

`CenterCanvas` and the scaled canvas wrapper use `overflow-auto` / `overflow-hidden` in several places. If the floating toolbar stays inside the canvas DOM subtree, it can be clipped when it needs to appear outside the canvas bounds. Render it via portal to `document.body` and convert local canvas coordinates to viewport coordinates. Do not switch back to `position: absolute` inside `KonvaCanvas` unless the surrounding overflow rules change.

## Wiring

- `PrintAreaNode`: `onDragMove={handleDragMove}` (calls `onDragMove` prop + `syncContent`), `onTransform={handleTransform}` (calls `syncContent` + `onTransform` prop).
- `PrintAreaWarpNode`: same pattern, `onTransform` prop added alongside existing `onDragMove`.
- `KonvaCanvas`: `handlePrintAreaDragMove` composes smart guide movement + `scheduleLiveToolbarSync`.
