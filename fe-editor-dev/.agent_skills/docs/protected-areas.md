# Protected Areas

Last updated: 2026-06-30

Liet ke behavior core khong duoc pha vo khi khong co yeu cau ro. Neu bat buoc sua: ghi ro ly do, impact, va checklist test trong PR.

## Vung cam

### 1. Center-based transform math

**File**: `src/hooks/editor/useKonvaPropertySync.ts`, `@makeit-pod/core/shared/geometry/transformUtils.ts`

Rotation (panel input + rotate90) va flip (horizontal/vertical) tinh lai `left`/`top` de giu visual center on dinh. Neu sua cong thuc nay:
- Print area va mockup image se nhay vi tri khi rotate/flip.
- Undo/redo se tra vi tri sai.

**Chi tiet**: `workflows/konva-property-sync.md` muc "Center-based Transforms" + "World-space Flip Math".

### 2. Undo/redo via `withUndoRedo`

**File**: `src/stores/middleware/withUndoRedo.ts`, `src/stores/mockup/mockupEditorStore.ts` (dòng 430-476: auto-commit subscribe)

`EditorSnapshot` gom: `allPrintAreas`, `allMockupImageTransforms`, `allBackgroundTransforms`, `mockupImageTransform`, `backgroundTransform`. Skew/perspective/warp KHONG nam trong snapshot (dung session store rieng).

Neu sua:
- Them field vao snapshot → undo/redo se keo theo field do, co the gay lag neu field thay doi lien tuc (vd drag).
- Doi auto-commit debounce (100ms) → undo/redo co the boc nhieu step hoac mat step.

**Chi tiet**: `docs/state-management.md` muc "Editor Store" + "Undo/Redo Middleware".

### 3. Masked artwork fidelity flow

**File**: `src/components/mockup/editor/nodes/MaskedArtworkImage.tsx`, `src/components/mockup/editor/nodes/PrintAreaNode.tsx`, `src/hooks/editor/useCanvasExport.ts`

Masked artwork phai precompose `artwork + mask` vao canvas trung gian truoc khi render len Konva. Neu quay lai live sibling compositing (`KonvaImage + MaskOverlay destination-in`):
- Editor va preview/export se khac mau o vung alpha mem / vung trang.
- Opacity o chi tiet nho (chan, toc, meo mask) se lech.

**Chi tiet**: `workflows/masked-artwork-fidelity.md`.

### 4. Warp 3-layer state

**File**: `src/stores/mockup/mockupEditorStore.ts` (warp fields), `src/stores/mockup/warpSessionStore.ts`, `@makeit-pod/core/mockup/model/mockup.ts` (`PrintAreaData.warp`)

Warp co 3 lop state phan biet ro:
1. `mockupEditorStore` — state dang edit hien tai (warpValues, warpMeshHandles, warpAnchors...)
2. `useWarpSessionStore` — undo/redo rieng cho Warp mode
3. `PrintAreaData.warp` — persisted tren print area

Neu sua:
- Khong sua truc tiep `pa.warp` trong luc user dang drag mesh/anchor.
- Khong xen ke session edits vao general undo/redo khi mode dang active.
- Khong bo `normalizeWarpData()` trong flow chinh → mesh topology cu se hong.

**Chi tiet**: `docs/warp-architecture.md` muc "State va session flow" + "Nguyen tac an toan khi mo rong tinh nang".

### 5. Canvas layer structure (2 layer: `main` + `ui`)

**File**: `src/components/mockup/editor/canvas/KonvaCanvas.tsx`, `MockupContentLayer.tsx`, `MockupInteractionLayer.tsx`

Moi node can blending (`MockupImageNode`, `PrintAreaNode`) phai nam trong CUNG `main` Layer. `globalCompositeOperation` blending khong hoat dong qua nhieu Layer (moi Layer la canvas off-screen rieng).

Neu sua:
- Them Layer thu 3 → blending vo, export sai.
- Doi `main` Layer sang khong clip → artwork vuot khung canvas.
- Wrap Rect+Group trong parent Group → off-screen buffer → `lighten`/`color-burn` ra trang.

**Chi tiet**: `docs/canvas-architecture.md` muc "Canvas Layer Structure" + `rules/konva-react.md` muc 2-3.

## Checklist khi bat buoc sua vung cam

1. Ghi ro ly do trong PR description (task yeu cau ro rang, hoac fix bug co user report).
2. Doc file docs/workflow lien quan truoc khi sua.
3. Note impact: field nao, store nao, component nao bi anh huong.
4. Chay `pnpm test` va `pnpm typecheck`.
5. Verify manual: undo/redo, save/reload.
6. Neu lien quan warp: thu day du flow (enter warp → edit → Done → reload → resize print area).