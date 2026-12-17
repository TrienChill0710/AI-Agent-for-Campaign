# Print Area Effect Pipeline (shared render layer)

Last updated: 2026-08-04

Lop render dung chung cho effect cua print area (warp mesh / perspective quad),
duoc chia se giua **mockup editor** va **campaign create step 3**.

## Vi sao co lop nay

Truoc do 3 noi lam cung mot chuoi 4 buoc va chep lai nhau:

```
1. dung source canvas co bang print area   <- CHI BUOC NAY KHAC NHAU
2. chay engine (warp mesh / perspective quad)
3. day ket qua vao Konva.Image (imperative + batchDraw)
4. lifecycle: rAF, cancel, renderer create/destroy, texture key
```

Buoc 2-4 gio nam o lop shared. Buoc 1 van do tung call site tu lo.

## Files

### Pure libs — `src/lib/editor/printAreaEffect/`

| File | Trach nhiem |
| --- | --- |
| `printAreaEffectMode.ts` | `resolvePrintAreaEffectMode()` — plain / warp / perspective. Warp thang perspective. |
| `perspectiveSourceSizing.ts` | Chinh sach kich thuoc source canvas (bucket 64, min edge 24, cap 4096), texture key, pixel ratio khi render quad |
| `printAreaSourceCanvas.ts` | Cap phat canvas: `ensureCanvasBackingSize()`, `prepareLogicalSourceCanvas()` |
| `renderWarpedArtwork.ts` | Boc `renderWarpMeshToCanvas()`. `buildFinalWarpMesh()` (cho call site chi co warp data tho) nam o `core/mockup/warp/buildFinalWarpMesh.ts` |

### Hook — `src/hooks/editor/printAreaEffect/`

| File | Trach nhiem |
| --- | --- |
| `usePerspectiveRenderer.ts` | Vong doi `PixiPerspectiveLiveRenderer`: create async, destroy, pending re-render, texture key |

## Rule bat buoc

1. **Lop nay khong duoc import store.** Chi import `type`. Campaign dung lop nay
   nen neu keo store vao thi modal campaign se dinh luon session/undo-redo cua
   Warp mode — dung cai ma campaign khong can va khong duoc phep co.

2. **Khong hop nhat execution model cua 2 call site editor.**
   - `usePerspectiveWarpRenderer` chay **imperative**: `PrintAreaNode.syncContent()`
     goi moi tick drag/transform. Dua duong nay qua React state se lam drag giat
     (xem `docs/print-area-node.md`).
   - `useWarpRenderedCanvas` chay theo **React effect + rAF**.

   Lop shared chi gom cac manh pure + lifecycle, khong ep 2 ben ve chung 1 model.

3. **Effect o campaign la view-only.** Data effect den tu print area cua mockup,
   user khong chinh duoc. Campaign chi duoc cham tang *render*, khong duoc dung
   `useWarpState` / `useWarpSessionStore` / `useWarpCanvasActions` / warp overlay.

## Hai invariant khong nhin ra tu code — dung xoa nham

### 1. `prepareLogicalSourceCanvas()` phai reset context state

`ensureCanvasBackingSize()` chi gan `canvas.width` khi kich thuoc **doi**, de tranh
realloc buffer moi frame. Nhung gan `canvas.width` (ke ca cung gia tri) la thu duy
nhat reset 2D context state theo spec HTML — bo qua no thi context **khong** tu reset
giua cac lan render.

Nhanh warp precompose mask bang `globalCompositeOperation = 'destination-in'` roi moi
tra ve `'source-over'`. Neu `drawImage(maskImage)` nem loi o giua (canvas tainted /
mask decode fail), exception roi vao `catch` -> chi hien toast, app chay tiep, nhung
composite op **dinh lai `destination-in`** va lam hong moi lan render sau.

Vi vay `prepareLogicalSourceCanvas()` reset `globalCompositeOperation` + `globalAlpha`
tuong minh. **Khong duoc xoa** 2 dong do, chung khong phai code thua.

Code cu (truoc khi tach lop nay) gan `canvas.width` vo dieu kien moi lan chay nen tu
khoi — bug ton tai nhung bi che hoan toan. Đây la ly do dong reset ton tai.

### 2. Rect tuong tac cua campaign bind vao transform **da commit**

Trong `CampaignPrintAreaNode`, `<Rect>` lam target cua Transformer bind vao `transform`
(da commit), **khong** phai `effectiveTransform` (live).

Ly do: trong luc kéo/resize, Konva moi la chu so huu `x/y/scale` cua node do.
`react-konva` chi ghi lai attr khi gia tri prop **doi**, nen props dung yen suot
gesture la dieu kien de node khong bi:
- snap ve vi tri cu (khi drag), va
- nhan doi scale (khi resize — vi width da nhan scale roi ma scale chua reset).

Commit xong (`onDragEnd` / `onTransformEnd`) moi normalize node ve scale 1 va ghi state.
Neu ai do "sua cho nhat quan" thanh `effectiveTransform`, ca 2 bug tren quay lai ngay.

## Call sites

| Call site | Buoc 1 (dung source canvas) |
| --- | --- |
| `useWarpRenderedCanvas` (editor, warp) | `layoutPrintAreaDesignImageInScaledGroup()` (`core/placement/printAreaArtworkRect.ts`) 9-grid + precompose mask (`destination-in`) |
| `usePerspectiveWarpRenderer` (editor, perspective) | `computeArtworkRect()` 9-grid + raster scale |
| `useCampaignArtworkEffect` (campaign) | `drawArtworkToPrintAreaCanvas()` — transform tu do cua artwork |

## Khi them effect kind moi vao `PrintAreaData`

Phai cap nhat **ca 2 phia**, neu khong campaign se im lang render sai:

1. `resolvePrintAreaEffectMode()` — them nhanh moi
2. `useCampaignArtworkEffect` — them nhanh render tuong ung
3. Node phia editor tuong ung

## Checklist truoc khi merge thay doi o lop nay

1. `npx vitest run src/lib/editor/printAreaEffect` — test khoa cong thuc sizing
2. Editor: vao Warp mode -> edit -> Done -> reload
3. Editor: warp + mask (kiem tra mask khong bi bo qua tren warped bitmap)
4. Editor: print area co perspective, drag + resize (kiem tra khong mo, khong giat)
5. Campaign step 3: mockup co perspective va mockup co warp
