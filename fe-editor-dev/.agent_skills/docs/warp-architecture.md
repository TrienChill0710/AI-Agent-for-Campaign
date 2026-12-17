# Warp Architecture

Last updated: 2026-06-30

Tai lieu nay la diem vao chinh khi can sua, debug, hoac mo rong tinh nang Warp.

## Muc tieu cua Warp

- Cho phep bien dang artwork trong print area bang luoi mesh + anchor handles.
- Giu editor responsive trong luc drag, nhung chi persist vao editor state/session o nhung diem can thiet.
- Cho phep persisted warp render dung ca trong Warp mode va ngoai Warp mode.
- Giu fidelity giua editor, preview, va payload save o muc co the chap nhan duoc.

## Mental Model

Warp khong phai la 1 transform don le nhu skew/perspective.

No gom 3 lop du lieu:

1. `sliders`
   - `strength`, `horizontal`, `vertical`
   - Dung de tao mesh co so, de backend nhan metadata warp, va de UI panel reset/chinh nhanh
2. `mesh`
   - `meshHandles`, `sourceMeshHandles`, `meshTriangles`, `meshEdges`
   - Day la hinh hoc thuc te de render warp bitmap
3. `anchors`
   - Cac anchor va bezier handles de uon mesh cuc bo

Gia tri cuoi cung de render la:

- `normalizedWarp` -> mesh co so + topology day du
- `finalMesh = applyAnchorInfluenceToMesh(...)`
- `renderWarpMeshToCanvas(sourceCanvas, sourceMesh, finalMesh, triangles, ...)`

## Kieu du lieu chinh

File: `@makeit-pod/core/mockup/model/mockup.ts` (import truc tiep tu file nay)

- `WarpValues`
- `WarpPoint`
- `WarpTriangle`
- `WarpEdge`
- `WarpAnchor`
- `WarpData`

`PrintAreaData.warp` trong `@makeit-pod/core/mockup/model/mockup.ts` la noi persist warp theo tung print area.

## Cac file can biet

### Hooks

- `src/hooks/editor/warp/useWarpState.ts`
  - Hook nen doc dau tien
  - Chiu trach nhiem chon print area dang edit, normalize warp data, tinh `finalMesh`, va render warp bitmap
- `src/hooks/editor/warp/useWarpCanvasActions.ts`
  - Xu ly drag mesh handle, anchor handle, them anchor, chen guide moi
  - Co valid/reject drag va commit session
- `src/hooks/editor/warp/useWarpPanelControls.ts`
  - Slider controls, reset, `canReset`, commit session
- `src/hooks/editor/warp/useWarpModeController.tsx`
  - Enter Warp mode, conflict modal voi skew/perspective, Done/commit ve `pa.warp`, navigation guard
- `src/hooks/editor/warp/useWarpDragPreview.ts`
  - Preview store tam thoi trong luc drag

### Components

- `src/components/mockup/editor/nodes/PrintAreaWarpNode.tsx`
  - Node render artwork da warp tren canvas
  - Dung ca trong Warp mode va ngoai Warp mode cho persisted warp
- `src/components/mockup/editor/overlays/PrintAreaWarpOverlay.tsx`
  - Mesh lines, knot handles, anchor handles, rejected-drag feedback

### Warp utilities

- `@makeit-pod/core/mockup/warp/normalizeWarpData.ts`
- `@makeit-pod/core/mockup/warp/createDefaultWarpData.ts`
- `@makeit-pod/core/mockup/warp/buildWarpMeshFromSliders.ts`
- `@makeit-pod/core/mockup/warp/approximateWarpSlidersFromMesh.ts`
- `@makeit-pod/core/mockup/warp/insertWarpGridGuides.ts`
- `@makeit-pod/core/mockup/warp/isValidWarpMesh.ts`
- `src/lib/editor/warp/renderWarpMeshToCanvas.ts`
- `@makeit-pod/core/mockup/warp/persistence.ts`

## State va session flow

Warp co 3 lop state can phan biet ro:

1. `mockupEditorStore`
   - Chua state dang edit hien tai: `warpValues`, `warpMeshHandles`, `warpSourceMeshHandles`, `warpMeshTriangles`, `warpMeshEdges`, `warpAnchors`
2. `useWarpSessionStore`
   - Chua `baseline`, `present`, lich su undo/redo rieng cho Warp mode
3. `PrintAreaData.warp`
   - Du lieu persisted tren print area, dung de render lai sau khi Done / save / load lai mockup

Rule quan trong:

- Khong sua truc tiep `pa.warp` trong luc user dang drag mesh/anchor
- Khi vao Warp mode: clone `pa.warp` -> nap vao `mockupEditorStore` + reset `useWarpSessionStore`
- Khi user bam `Done`: moi ghi session `present` tro lai `pa.warp`

## Enter Warp mode

Flow o `useWarpModeController.tsx`:

1. User chon Warp
2. Neu print area dang co skew/perspective -> mo conflict modal
3. `cloneWarpData(printArea)`
4. Set `rightPanelMode = EditMode.WARP`
5. Nap warp state vao `mockupEditorStore`
6. Reset `useWarpSessionStore` voi snapshot vua clone

Neu sua flow vao Warp mode, phai giu du 2 viec:

- `mockupEditorStore` va `useWarpSessionStore` phai cung mot snapshot ban dau
- Khong duoc mat `pa.warp` cu khi chi moi vao mode

## Render flow

### 1. Tinh mesh hien tai

Trong `useWarpState.ts`:

- `normalizeWarpData(width, height, rawWarp)` dam bao:
  - luon co `sourceMeshHandles`
  - luon co `meshTriangles`, `meshEdges`
  - topologies cu 4x4 va luoi chen guide moi deu duoc support
- `applyAnchorInfluenceToMesh(...)` tao `finalMesh`

### 2. Tao source canvas

Trong `useWarpRenderedCanvas()`:

- artwork goc duoc ve vao `sourceCanvas`
- layout van dung `layoutPrintAreaDesignImageInScaledGroup(...)`
- neu print area co `masks[]`, source canvas phai precompose `artwork + masks` truoc khi warp
- neu dang preview mask (`previewMask`) tren print area dang chon, preview mask cung phai di qua source canvas nay

Day la rule rat quan trong:

- PrintArea thuong dung `MaskedArtworkImage.tsx`
- Warp khong dung component do truc tiep
- Warp phai precompose mask ben trong `useWarpRenderedCanvas()` roi moi warp bitmap

Neu bo qua buoc nay, mask van ton tai trong state nhung nhin tren warp se giong nhu "khong add duoc".

### 3. Warp bitmap

`renderWarpMeshToCanvas()`:

- nhan `sourceCanvas`
- dung `meshTriangles` de ve tung triangle vao output canvas
- tra ve `{ canvas, x, y, width, height }`

`PrintAreaWarpNode.tsx` sau do sync output vao `Konva.Image` bang imperative ref:

- `image(...)`
- `x/y/width/height`
- `getLayer()?.batchDraw()`

Khong nen dua hoan toan vao prop update cua React cho phan nay.

## Overlay edit flow

`PrintAreaWarpOverlay.tsx` render:

- outer boundary
- mesh guide lines
- mesh knot handles
- anchor center
- anchor bezier handles
- feedback `Invalid warp shape`

`useWarpCanvasActions.ts` xu ly tuong tac:

- drag mesh knot
- drag anchor handle
- click knot de tao/chon anchor
- double click de chen 1 cap guide moi di qua diem click

Rule quan trong:

- Corner knots van clickable nhung khong nen cho phep outer frame bi vo logic da shipped
- Trong drag move, uu tien `setWarpDragPreview(...)`
- Khi drag end moi persist lai vao `editorStore`/session
- Reject shape chi khi mesh that su invalid theo `isValidWarpMesh`, khong siet qua muc

## Slider flow

`useWarpPanelControls.ts`:

- slider khong thay mesh mot cach reset tu dau
- no tinh `prevBase` va `nextBase`, roi offset mesh hien tai tu base cu sang base moi
- muc dich: giu tay chinh mesh thu cong va slider cung song song duoc

Neu sua slider logic, phai giu tinh chat nay. Neu khong, moi lan doi slider se de mesh da edit bang tay bi giat hoac reset.

## Persist va save API

Co 2 lop persist:

### Persist trong editor

Khi `Done` o Warp mode:

- session `present` duoc ghi ve `PrintAreaData.warp`

### Persist len backend

Trong `useSaveMockup.ts`:

- neu `pa.warp` ton tai -> `type` cua print area la `warp`
- payload top-level phai gui them:
  - `horizontal`
  - `vertical`
  - `strength`
- chi tiet warp day du van nam trong `moreInfo.warp`

Neu quen 3 field top-level nay, backend se tra `422` voi loi kieu:

- `Warp type requires strength, horizontal and vertical`

## Load lai tu backend

Khi load mockup:

- `parsePrintAreaMoreInfo()` doc `moreInfo.warp`
- `PrintAreaData.warp` duoc khoi phuc tu du lieu nay
- warp render ngoai Warp mode phai di qua `PrintAreaWarpNode`

Neu save xong ma reload khong thay warp, can kiem tra:

1. `moreInfo.warp` co duoc gui len khong
2. query loader co parse lai `moreInfo.warp` khong
3. canvas co render branch `PrintAreaWarpNode` cho print area persisted khong

## Overflow vs clip

`PrintAreaWarpNode.tsx` co `allowOverflow`:

- Trong active Warp mode: co the cho overflow de user thay noi dung vuot khung trong luc edit
- Ngoai Warp mode: phai clip lai vao print area frame

Day la hanh vi shipped. Neu doi rule nay, preview/editor se thay doi ro rang.

## Undo/redo

- Warp co session store rieng
- `commitSession()` duoc goi sau cac action persist hop le
- Khong dung undo/redo chung cua editor de thay the Warp session history

Khi sua action moi trong Warp mode, phai tu hoi:

- Action nay chi la preview tam thoi?
- Hay la mot moc can `commitSession()`?

## Mask trong Warp

Rule hien tai:

- Mask tren warp duoc apply tren source canvas, roi moi warp
- Preview mask trong Add Mask panel cung phai di qua flow do
- Khong dung live `MaskOverlay` sibling ben trong `PrintAreaWarpNode`

Neu co mismatch editor/preview/final voi warp + mask, check thu tu sau:

1. `renderedMasks` co dung print area dang chon khong
2. source canvas co apply `destination-in` truoc khi goi `renderWarpMeshToCanvas()` khong
3. `toAlphaMask()` co lam mat chi tiet mask khong
4. output canvas co dang duoc sync vao `Konva.Image` bang imperative ref khong

## Cac failure mode thuong gap

### 1. Warp thay doi trong mode nhung bam Done xong mat

Kiem tra:

- `useWarpSessionStore.present`
- `handleDone()` co ghi ve `pa.warp` khong

### 2. Save thanh cong nhung backend 422

Kiem tra:

- `type = 'warp'` da co `horizontal/vertical/strength` chua
- cac field integer da round chua

### 3. Mask add duoc tren print area thuong nhung khong duoc tren warp

Nguyen nhan pho bien:

- chi add mask vao state, nhung warp source canvas khong precompose mask

### 4. Drag mesh bi reject qua som

Kiem tra:

- `isValidWarpMesh()` co dang bi siet qua muc khong
- co vo tinh quay lai convex-cell validation cu khong

### 5. Resize print area xong warped content lech khung

Kiem tra:

- `pa.warp.meshHandles`
- `sourceMeshHandles`
- logic scale warp data theo width/height moi

## Nguyen tac an toan khi mo rong tinh nang

1. Khong pha 3 lop state: `editorStore` / `useWarpSessionStore` / `pa.warp`
2. Khong bo `normalizeWarpData()` trong cac flow chinh
3. Khong dua live drag vao global editor history moi frame
4. Khong doi render path masked warp thanh sibling compositing shortcut
5. Khong bo imperative sync cua `Konva.Image` khi output canvas thay doi
6. Neu them du lieu moi vao `WarpData`, cap nhat dong bo:
   - clone/reset flow
   - save/load persistence
   - session snapshot
   - type docs nay

## Checklist truoc khi merge thay doi lien quan Warp

1. Vao Warp mode voi print area chua co warp -> edit -> Done -> reload lai
2. Warp voi print area da co mask
3. Preview mask hover trong Add Mask panel khi dang o warp print area
4. Save mockup len API va GET lai xem du lieu warp con day du
5. Resize / drag / rotate print area da persisted warp
6. Thu voi guide moi duoc chen bang double click
7. Thu undo/redo trong Warp mode

## Doc tiep theo

- `.agent_skills/docs/canvas-architecture.md`
- `.agent_skills/docs/component-structure.md`
- `.agent_skills/workflows/masked-artwork-fidelity.md`
