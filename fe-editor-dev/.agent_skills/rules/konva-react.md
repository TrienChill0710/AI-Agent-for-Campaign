# Konva / react-konva Rules

Last updated: 2026-06-30

Moi muc la mot lenh ngan: **DO** lam dung, **DON'T** lam sai. Khi co mau hai chieu, doc example DO/DON'T truoc rule prose.

## Apply when

- Sua / tao file import tu `'react-konva'` hoac `'konva'`.
- Typical paths: `src/components/mockup/editor/nodes/`, `src/components/mockup/editor/overlays/`, `src/components/artwork/warpText/`, `src/hooks/editor/*` cham Konva refs.

## 1. Module setup

- **DO** dat `'use client'` o dong dau moi file import `react-konva` hoac `konva`.
- **DON'T** import `react-konva` trong Server Component → build vo voi `window is not defined`.

## 2. Layer split

- **DO** giu dung 2 layer: `main` (clipped) cho content, `ui` (unclipped) cho Transformer / guides / overlays.
- **DO** dat moi node can blending vao CUNG `main` layer.
- **DON'T** them layer thu 3.
- **DON'T** ky vong `globalCompositeOperation` blending qua nhieu layer — moi layer la canvas off-screen rieng.

## 3. Blending composition (Rect + Group sibling)

```tsx
// DO — Rect va Group la sibling tren Layer
<>
  <Rect ref={rectRef} {...frameProps} />
  <Group ref={contentRef} clip={...} globalCompositeOperation={mode}>
    {content}
  </Group>
</>

// DON'T — wrap chung trong parent Group
<Group>
  <Rect />
  <Group globalCompositeOperation={mode}>{content}</Group>
</Group>
// → tao off-screen buffer → `lighten` / `color-burn` ra trang
```

- **DO** dung sibling pattern cho moi interactive node co blending (`MockupImageNode`, `PrintAreaNode`).
- **DO** mirror position cua content Group tu Rect imperative (`onDragMove`, `onTransform`).
- **DON'T** wrap Rect+Group trong parent Group.

## 4. Render trong drag / transform

```tsx
// DO
const ref = useRef<Konva.Image>(null);
const onDragMove = () => {
  ref.current?.x(nextX);
  ref.current?.getLayer()?.batchDraw();
};
const onDragEnd = () => useStore.setState({ x: nextX });

// DON'T
const onDragMove = (e) => useStore.setState({ x: e.target.x() });
//                       ↑ re-render moi frame, spam undo/redo
```

- **DO** mutate node qua ref + `node.getLayer()?.batchDraw()` trong drag/transform/warp loop.
- **DO** commit React state / store o `onDragEnd` / `onTransformEnd` (hoac debounce > 100ms).
- **DON'T** `setState` / `useStore.setState({...})` moi `onDragMove` / `onTransform`.
- **DON'T** goi `layer.draw()` trong loop — dung `batchDraw()` de gop frame.

## 5. Image loading

```tsx
// DO
const [img] = useImage(data.designImage ?? '', 'anonymous');

// DON'T
const [img] = useImage(data.designImage);
// → CORS chan voi external URL, useImage tra ve null im lang → export blank
```

- **DO** truyen `'anonymous'` cho MOI external URL (artwork upload, mockup preview, mask).
- **DO** nullish-coalesce src co the undefined: `useImage(url ?? '', 'anonymous')`.
- **DON'T** quen `'anonymous'` — loi im lang, kho debug.

## 6. Listening flag

- **DO** dat `listening={false}` cho node trang tri (guides, overlay lines, decoration text, mask preview, smart-guide lines).
- **DON'T** de listening default cho node khong can event → tang hit-test cost va event noi sai vao Stage.

## 7. Transformer & selection

- **DO** quan ly Transformer duy nhat o `ui` layer qua `useTransformerSync`. Selection wire qua `useCanvasSelection`.
- **DON'T** render `<Transformer />` inline trong node component.
- **DON'T** tu fix `rotateAnchorAngle` khi node flip (`scaleX * scaleY < 0`) — `useTransformerSync` da xu ly.
- **DON'T** nhan logic multi-select / Cmd+Click vao tung node — `useCanvasSelection` la nguon duy nhat.

## 8. Coordinates

```ts
// DO
const pos = group.getRelativePointerPosition();
const meshPos = mapStageToSourceMesh(pos, finalMesh); // Warp guide insertion

// DON'T
const pos = { x: e.evt.clientX, y: e.evt.clientY }; // toa do DOM, khong phai scene
const pos = stage.getPointerPosition();             // chua tru ANCHOR_PAD
```

- **DO** dung `node.getRelativePointerPosition()` cho scene coords.
- **DO** map qua `finalMesh` hien tai khi insert Warp guide.
- **DON'T** dung `e.evt.clientX/Y` lam scene coords.
- **DON'T** tu tru `ANCHOR_PAD` (48px) neu da co relative pointer.
- **DON'T** dung raw stage coords cho Warp guide → guide sai cell sau khi mesh bien dang.

## 9. Export

- Mockup editor khong con export Stage (tab Preview va `useCanvasExport`/`triggerExport` da bi go).
- **DON'T** goi `stage.toDataURL(...)` trong mockup editor.

## 10. Zoom

- **DO** apply zoom o `CenterCanvas.tsx` qua DOM container size (`scaledDisplaySize`). Fit-scale tu lan toi Stage qua `useCanvasViewport`.
- **DON'T** sua Konva scene `width x height` cho zoom → moi coordinate node bi reinterpret → drift toan canvas.
- **DON'T** them `maxWidth` noi bo vao container do `useCanvasViewport` (xem gotcha trong `docs/canvas-architecture.md`).

## 11. Third-party CSS

- **DO** dat CSS cho `react-colorful` va canvas-adjacent third-party trong `src/app/globals.css`.
- **DON'T** dung `<style jsx global>` — Next.js App Router khong co styled-jsx.

## 12. Cleanup

```ts
// DO
useEffect(() => {
  const handler = (e: Konva.KonvaEventObject<MouseEvent>) => {...};
  node.on('mousedown', handler);
  return () => node.off('mousedown', handler);
}, [node]);
```

- **DO** `node.off(event, handler)` cho moi `node.on(event, handler)` thu cong.
- **DO** `animation.stop()` cho `Konva.Animation`; `cancelAnimationFrame(id)` cho rAF rieng.
- **DON'T** de listener / animation chay sau unmount → leak / cham node da destroy.

## 13. Transform modes (Skew / Perspective / Warp)

- **DO** edit qua session store rieng: `skewSessionStore`, `perspectiveSessionStore`, `warpSessionStore`.
- **DO** commit vao `mockupEditorStore` (general undo/redo) chi khi user bam `Done`.
- **DO** dung transient preview store cho warp drag de overlay + bitmap stay live.
- **DON'T** spam `editorStore` trong drag warp/perspective.
- **DON'T** xen ke session edits vao general undo/redo khi mode dang active.
- Chi tiet: `docs/state-management.md` muc "Session Stores" + `rules/zustand.md`.

## 14. Single-instance canvas hooks

- **DO** mount `useLiveToolbarSync`, `useMockupCanvasReady`, `useTransformModeOverlays`, `useCanvasStoreBridge` DUY NHAT o `KonvaCanvas`.
- **DON'T** duplicate cac hook nay xuong child component. Child can data → doc lai tu store.
- Chi tiet: `docs/canvas-architecture.md` muc "KonvaCanvas component split".

## References

- `docs/canvas-architecture.md` — kien truc canvas chi tiet, gotchas hien thuc
- `docs/component-structure.md` — mapping component editor
- `docs/warp-text-envelope-engine.md` — warp text engine
- `docs/state-management.md` — session stores, editor snapshot
- `docs/do-not-touch.md` — vung nhay cam transform/mask/undo
- `workflows/konva-property-sync.md` — PropertiesPanel ↔ Canvas sync
- `workflows/warp-text-integration.md` — warp text integration
- `workflows/masked-artwork-fidelity.md` — masked artwork fidelity
- `rules/zustand.md` — store rules
- `rules/custom-hooks.md` — hook rules
- [Konva docs](https://konvajs.org/docs/) — `Layer`, `Group`, `Transformer`, `globalCompositeOperation`
- [react-konva docs](https://konvajs.org/docs/react/) — ref, lifecycle, hooks
