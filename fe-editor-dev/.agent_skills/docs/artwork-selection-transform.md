# Artwork Editor — Selection, Transform, Chrome, Group/Object

Last updated: 2026-07-09

Tài liệu này mô tả **tầng tương tác** của artwork editor: chọn layer, hiển thị property panel, chrome (khung chọn có corner/edge/rotate), resize, rotate, toolbar, và tính năng group/object (drill-in child). Mục đích: khi thêm layer kind mới hoặc fix bug, biết ngay đụng file nào, đừng đoán.

Bổ sung cho:
- `docs/state-management.md` — store + slices + undo/redo
- `docs/component-structure.md` — mapping component tổng quát
- `docs/artwork-layer-checklist.md` — checklist thêm layer kind mới (phần store)

---

## 1. Mô hình toạ độ (đọc trước khi sửa transform)

Có 4 không gian toạ độ, luôn ý thức đang ở không gian nào:

1. **Stage/pointer** — pixel màn hình. `stage.getPointerPosition()`. Bị ảnh hưởng camera (pan/zoom) — camera áp **trực tiếp trên `Konva.Stage`**: `x/y = camera.x/y`, `scaleX/scaleY = camera.zoom` (xem `ArtworkCanvasStage`).
2. **Board-local** — toạ độ trong 1 layout (`ArtworkLayoutItem`). Layer top-level lưu `xCoordinate/yCoordinate` ở đây.
3. **Frame-local** — bên trong 1 object/group đã xoay: gốc = frame của object, đã trừ rotation của object.
4. **Children-local** — toạ độ con bên trong object (chồng thêm mỗi cấp nesting).

**Quy tắc vàng**: để map pointer vào không gian local của 1 node Konva bất kể nesting/rotation, dùng:
```ts
node.getAbsoluteTransform().copy().invert().point(pointer)
```
Cách này gộp mọi transform tổ tiên + camera → không tự cộng tay từng cấp (dễ sai). Ví dụ: `ArtworkObjectCanvasItem.handleDblClick`, `ArtworkMultiSelectionChrome.capturePointerTransform`.

---

## 2. Mô hình layer

- Union chính: `ArtworkPersistedLayer` (`core/artwork/model/layout.ts`) = `SelectableArtworkLayer | ArtworkNonTextLayer` (DTO thô).
- Union tương tác được: `SelectableArtworkLayer` (`core/artwork/layers/types.ts`) = text | starmap | crossword | image | object | vector. Guard: `isSelectableArtworkLayer`.
- **Layer kind** (`ArtworkLayerKind`): `'text' | 'image' | 'starmap' | 'crossword' | 'object'`. Lấy bằng `getArtworkLayerKind(layer)` (`src/lib/artwork/layerSet.ts`, binding của `artworkLayerSet.kindOf`).
- Mọi selectable layer có chung field bounds: `xCoordinate`, `yCoordinate`, `width`, `height`, `rotation`, `opacity`.

### Object vs Group (`stores/artwork/objectLayerSlice.ts`)
- `ArtworkObjectLayer` (`type === 'OBJECT'`) chứa `layers: SelectableArtworkLayer[]` (nested, đệ quy được).
- Phân biệt bằng `objectRole`:
  - `'group'` — group tạm do user gộp (Figma-style). **Cho phép drill-in child** (mục 8).
  - `'object'` — object từ thư viện (library). Không drill-in; chọn là chọn cả khối.
- Helper:
  - `isArtworkObjectLayer(layer)`
  - `flattenLeaves(layers)` (`core/artwork/engines/scene/tree.ts`) — duyệt phẳng toàn bộ con (mọi cấp).
  - `findNodeContext(layers, id)` (`engines/scene/tree.ts`) → `{ layer, ancestors[] }` (ancestors outermost-first). **Nền tảng của mọi resolution đệ quy** cho selection/panel/transform.
  - `findNode(layers, id)` — chỉ trả layer. Cờ `hidden`/`locked` của chính layer: `isNodeHidden`, `isNodeLocked`, `isNodeInteractive` (`engines/scene/visibility.ts`).

Store mutation đệ quy **không đồng nhất** — phải biết op nào đệ quy, op nào chỉ top-level:
- **Đệ quy**: `moveLayer`, `moveLayers`, `updateLayerBounds`, `updateLayerTransform`, các update text (qua `mapSelectableLayers`/`mapTextLayers`); `removeLayer` (xoá sâu qua `removeSelectableLayerDeep`, tự prune group rỗng); `copyLayer` (tìm sâu); `duplicateLayer` (child nested được duplicate vào đúng parent); scan layout trong `appendLayerSelection`.
- **Chỉ top-level**: `reorderLayer`, `moveLayerToLayout`, `convertLayersToObject`, `ungroupObjectLayer`. Gọi với id của child nested → **silent no-op**. Tầng hook đã chặn: `useArtworkCreateObject.draft` trả `null` nếu selection chứa layer nested (nên Group/Ungroup/Create object chỉ hoạt động trên layer top-level).

---

## 3. Pipeline render canvas (`ArtworkCanvasStage.tsx`)

- 1 `Konva.Stage` duy nhất, mỗi layout là 1 `Group` con. Mỗi group: `ArtworkBoardBackground` + các layer + chrome của active layout.
- `renderLayer(layout, layer, ancestorRotation = 0)` — switch theo `layer.type`:
  - `TEXT` → `ArtworkTextCanvasItem`
  - `STARMAP` → `ArtworkStarMapCanvasItem`
  - `CROSSWORD` → `ArtworkCrosswordCanvasItem`
  - `IMAGE` → `ArtworkImageCanvasItem`
  - `OBJECT` → `ArtworkObjectCanvasItem`
- `ancestorRotation` được thread xuống text/starmap/crossword item để hiển thị **rotation hiệu dụng** (mục 6).

### Canvas item — cấu trúc chung
Mỗi `Artwork<Kind>CanvasItem`:
- Nhận `layoutId`, `layer`, `isSelected`, `isMultiSelected`, callbacks (`onSelect`, drag handlers…).
- Render nội dung + (nếu selected đơn) render chrome tương ứng.
- **Chrome dùng chung theo nhóm**:
  - text / starmap / crossword / image → `ArtworkTextSelectionChrome` (khung 1-layer, có edge/corner/rotate). (Tên "Text" là lịch sử; nó là khung 1-layer generic.)
  - object/group (chọn cả khối) → `ArtworkMultiSelectionChrome` variant `object`.
  - multi-select nhiều layer → `ArtworkMultiSelectionChrome` variant `multi` (render ở `ArtworkCanvasStage`, không thuộc item nào).

### Object children render
`ArtworkObjectCanvasItem` render con bằng `renderObjectChild` (đệ quy). Export `renderArtworkObjectChild(layoutId, child)` để `ArtworkCanvasStage` dùng cho overlay drill-in (mục 8).
- Pivot xoay của object = **tâm frame lưu sẵn** `(layer.width/2, layer.height/2)`, KHÔNG phải tâm content-bounds phái sinh. Lý do: tâm content-bounds dịch khi sửa 1 child → kéo mọi thứ trôi.
- Cấu trúc "group xoay quanh tâm frame" nằm ở component dùng chung **`ArtworkObjectRotatedFrame`** (export từ `ArtworkObjectCanvasItem.tsx`) — dùng ở cả item chính, `renderObjectChild` (object lồng nhau) và `wrapFrame` của overlay drill-in. Sửa pivot/flip thì sửa 1 chỗ này.

---

## 4. Selection → Property panel routing

Panel phải nào hiện được quyết định **thuần từ selection**, không có state riêng (trừ 1 cờ `textPanelDismissed`).

- Store selector: `selectActivePropertyPanel(state)` → `'text' | 'image' | 'starmap' | 'crossword' | 'multi' | null` (`artworkEditorStore.ts`).
- `ArtworkRightPropertyPanels.tsx` đọc selector này và render panel tương ứng.
- Cách tính:
  - `resolveSelectedPropertyLayers(state)` — với mỗi selected id, `findNodeContext`; nếu là object → **flatten** con ra (nên chọn 1 object = tính theo các layer bên trong nó).
  - `getSelectedPropertyLayerKinds` → tập kind.
  - **1 kind + 1 layer** → panel của kind đó (text mặc định open trừ khi `textPanelDismissed`).
  - **1 kind + nhiều layer** → panel của kind đó (bản multi của kind).
  - **Nhiều kind** → `'multi'` (`MultiSelectionPropertyPanel`).

> Hệ quả quan trọng: chọn 1 object/group có nội dung **hỗn hợp** (vd ảnh + chữ) → route sang panel `'multi'`. Đây là lý do các fix rotation phải làm ở CẢ panel đơn-kind lẫn `MultiSelectionPropertyPanel`.

### Multi-selection panel (kiến trúc — xem thêm memory "Artwork multi-selection panels")
- Mixed kind → chỉ hiện Transform section.
- Giá trị khác nhau giữa layer → hiển thị "Mixed" (`aggregate` + `MIXED` symbol, `components/artwork/editor/panels/shared/mixed.ts`).
- Ghi giá trị → broadcast tới mọi layer đang chọn (`forEachSelectionTarget`, `resolveBroadcastIds`).

### Rule: property vs geometry khi selection có object/group
Hai cách resolve selection, KHÔNG được lẫn lộn (lẫn = panel hiển thị N layer nhưng chỉ ghi 1):
- **Property** (font, màu, stroke, shadow, style crossword/starmap, chọn tab multi) → `useArtworkPropertySelection()` = flatten ĐỆ QUY xuống leaf layer, mọi cấp nesting. Khớp đúng `resolveSelectedPropertyLayers` (thứ quyết định route panel), nên cái panel aggregate và cái panel broadcast luôn cùng tập layer. Store update text/starmap/crossword đã đệ quy theo id nên ghi được layer nested.
- **Geometry** (W/H, flip, rotation, chrome gesture) → `useArtworkMultiSelection({ includeObjectChildren: true })` = chỉ direct children. Group lồng nhau scale/mirror như MỘT khối; flatten ra leaf sẽ flip/scale từng chữ rời rạc → sai.

---

## 5. Chrome (khung chọn: corner / edge / rotate)

Hai component, cùng ý tưởng nhưng khác phạm vi:

### `ArtworkTextSelectionChrome.tsx` — khung 1 layer
Dùng chung cho text/starmap/crossword/image. Có 8 anchor (4 corner + 4 edge) + rotate handle (`RotateHandle.tsx`).
- Prop `deltaRotation?` — rotation **world** (own + ancestor) dùng để un-rotate pointer khi kéo; còn `rotation` (local) dùng cho offset anchor cố định. Hai giá trị KHÁC nhau khi layer nằm trong parent đã xoay (mục 6).
- Cursor cũng tính theo `deltaRotation`.

### `ArtworkMultiSelectionChrome.tsx` — khung khối (multi hoặc object)
- Prop `variant: 'multi' | 'object'`.
  - `multi` — khung bao nhiều layer top-level; rotation của khung là state riêng (`setMultiSelectionBoxRotation`).
  - `object` — khung của 1 object/group; rotation = `objectRootLayer.rotation`; pivot = tâm frame object `(width/2, height/2)`.
- Prop chính: `layers`, `variant`, `chromeColor`, `pointerCoordinateOffset` (offset frame→board), `objectRootLayer`.
- **Pivot** (`pivotOf`): object → tâm frame object; multi → tâm box.
- **Pointer-frame correctness**: `capturePointerTransform()` freeze nghịch đảo absolute-transform của parent khung tại lúc bắt đầu gesture → mọi drag/rotate tính đúng dù object nằm dưới parent đã xoay nhiều cấp. `getBoardPointer(event, transform, offset)` ưu tiên transform này.
- **Corner-resize variant `object`** (`handleResizeDrag`): ghi store **mỗi tick**, luôn TUYỆT ĐỐI từ snapshot đầu gesture (`objectRootLayerStart`) — không cộng dồn. Mỗi tick: 2 pivot khác nhau — `pivot` (góc đối diện ĐÃ xoay, chiếu pointer lấy `scale`) và `pivotLocal` (góc KHÔNG xoay, để tính `frameShift = pivotLocal·(1−scale)`); root ghi `x/y/w/h` world-preserving (x/y bù qua `rotatePoint(tâm mới, tâm cũ, θ)` để góc đối diện đứng yên) qua `applyLayerBounds` → `applyObjectBounds` (mục 6) — children (kể cả font size) scale theo ngay trong gesture, Figma-style. Vì mỗi tick đã là trạng thái thật, `endGesture` chỉ `commitCanvas()` — không có bước bake, không snap. Children được rebase về gốc frame mỗi tick nên box chrome chỉ scale quanh gốc (`setBox({x·s, y·s, w·s, h·s})`). LƯU Ý: `capturePointerTransform()` freeze tại đầu gesture nên pointer mapping vẫn đúng dù root x/y đổi mỗi tick (parent Konva di chuyển dưới chrome). Cách cũ (scale visual Konva node + bake lúc thả) đã bỏ — text/crossword chỉ scale bitmap mờ trong gesture rồi nhảy lúc thả.
- **Corner-resize variant `multi`**: 2 pass mỗi tick — scale mọi layer (KHÔNG round; `writeBounds` tự round khi ghi store) rồi dựng lại padded box và **translate cả selection để góc đối diện anchor ghim đúng vị trí đầu gesture**. Lý do: text frame padding là hằng số, scale raw bounds quanh pivot làm góc padded box trôi `pad·(s−1)` mỗi tick.
- Màu chrome: group = `PA_HANDLE_BRAND`, library object = `ARTWORK_OBJECT_CHROME_GREEN`.

---

## 6. Rotate — rotation hiệu dụng (effective) vs local

Vấn đề cốt lõi: 1 child nằm trong group đã xoay thì góc **hiển thị** (world) ≠ góc **lưu** (local).

- **Effective rotation** = `layer.rotation` + tổng rotation của các object-ancestor.
  Helper: `sumAncestorRotation(ancestors)` (`core/artwork/engines/scene/worldTransform.ts`).
- Nơi phải áp effective rotation:
  - Hiển thị trên canvas: thread `ancestorRotation` qua `renderLayer` → item → chrome `deltaRotation`.
  - Property panel (mỗi panel tự tính, vì mỗi kind route panel khác nhau):
    - `ArtworkLayerTransformSection.tsx` (starmap/crossword/image dạng đơn)
    - `TextPropertyPanel/TransformSection.tsx` (text)
    - `MultiSelectionPropertyPanel/ArtworkTransformSection.tsx` (object nội dung hỗn hợp / multi)
  - Công thức chung mỗi panel:
    - **Đọc/hiển thị**: `normalizeRotationDeg(layer.rotation + ancestorRotation)`
    - **Ghi**: gọi store với `value - ancestorRotation` (trả về local để không cộng dồn).
- Với multi-select layer top-level thật (không nested): ancestor rotation = 0 → hành vi y như trước.
- Chrome tách `rotation` (local, cho offset anchor cố định) và `deltaRotation`/world (cho un-rotate pointer + cursor). **Đừng gộp hai giá trị này.**
- **Selection = đúng 1 object/group** (Figma-style): panel ghi rotation vào **object root** (chỉ `{rotation}`, không bù x/y — render tự xoay quanh tâm frame), KHÔNG broadcast vào children. Cả 3 nơi đã có nhánh này: `ArtworkLayerTransformSection` (guard `isArtworkObjectLayer`), `MultiSelectionPropertyPanel/ArtworkTransformSection` (`objectRootContext`), và các panel text/starmap/crossword delegate qua `useSelectedArtworkTransformLayer` (resolve object root khi chọn 1 object).
- **W/H khi chọn 1 object/group** cũng theo root: hiển thị frame w/h của root; ghi phải đi qua `applyLayerBounds` (route sang `applyObjectBounds`). KHÔNG gọi `updateLayerBounds` trực tiếp cho object resize — frame đổi mà children không scale, rồi auto-fit ở commit sẽ snap frame ngược lại (nhập như không có tác dụng).
- **`applyObjectBounds` (exact-fit; phần tính ở `core/artwork/commands/objectResize.ts` — `scaleObjectChildren`/`solveObjectChildScale`, library object scale tuyến tính qua `core/artwork/layers/object/scaleObjectChildrenLinearly.ts`; resize text trực tiếp theo warp là `planTextBoxResize` ở `core/artwork/layers/text/resize.ts`; `lib/artwork/applyLayerBounds.ts` chỉ còn ghi kết quả vào store)**: text frame padding là HẰNG SỐ (không scale theo box), nên scale child theo tỉ lệ frame thô sẽ cho content bounds ≠ frame gõ → auto-fit ở commit sửa lại số (bug 300→307 cũ). `solveObjectChildScale` giải lặp tỉ lệ scale sao cho padded content bounds == đúng `[0,W]×[0,H]` (mô phỏng bằng `getArtworkLayersContentBounds`, translate min về (0,0)); child giữ toạ độ FLOAT (không round trung gian — panel hiển thị round qua `LabeledNumberInput` `integerOnly`), chỉ frame root là số nguyên → số user gõ giữ nguyên qua commit. Nested group solve đệ quy. Trục KHÔNG đổi (`sx0/sy0 ≈ 1`) bị ghim identity — resize 1 trục không được nudge trục kia. **Typography của text con KHÔNG BAO GIỜ bị resize đụng vào** (`font.size`, `layout.minSize/maxSize`), áp cho CẢ `objectRole: 'group'` LẪN `'object'` (library) — `applyObjectBounds` cố ý không đọc `objectRole`, một rule duy nhất cho mọi phép resize; giống hệt multi-select (`useMultiSelectionGesture.writeBounds` chỉ ghi w/h/x/y). Resize chỉ đổi BOX; `scale-text` tự co giãn chữ theo box mới, chỉ bị chặn bởi `minSize`/`maxSize` khi user có đặt (mặc định cả hai trống = không giới hạn, base font = `maxSize ?? font.size`; có `maxSize` thì phóng group to chữ chỉ lớn tới đó rồi dừng), `fit-width` giữ font size và wrap lại. Ngoại lệ duy nhất: circle warp — hình học của nó nằm ở radius + font size nên `getCircleWarpResize` vẫn bake font size. **Layout mode của text con KHÔNG bao giờ bị đổi** — chỉ 2 mode (`fit-width` / `scale-text`) và mode là do user chọn ở panel, resize chỉ đổi box (xem `core/artwork/engines/text/types.ts`). Text con ghi bằng `resizeTextLayer` (1 write coalesced); circle warp bake `getCircleWarpResize` ngay trong tree mô phỏng.
- **Scale-text sizing (`core/artwork/engines/text/layout.ts`)**: `resolveScaleTextSizing` — base font = `maxSize ?? font.size`, `maxScale = Infinity` khi không có `maxSize`, floor per-layer qua `minFontSize` (`textLayerMinFontSize`: normal text = `MIN_PLAIN_TEXT_FONT_SIZE` 1, special text = `MIN_TEXT_FONT_SIZE` 8 — special KHÔNG đổi). Height fit = `boxHeight / lineCount / fontSize` (font được lớn tới hết chiều cao dòng, không phụ thuộc line-height); `layout.lineHeight` = `null` là Auto = line height tự nhiên của font (hhea ascender+descender+lineGap, `fontAutoLineHeightPercent`, giống Figma/Kittl; đọc sync qua `fontEngine.peekLoadedFont` → `getAutoLineHeightPercent`), số là PHẦN TRĂM của font size giống `letterSpacing` (`resolveLineHeightPx`), được phép < 100 nên spacing luôn co giãn theo font hiệu dụng; `scaleTextLineHeightPx` = `min(resolve(lineHeight), max(boxHeight/lineCount, fontHiệuDụng))` — chỉ co khi box thấp hơn `lines × lineHeight`.. `metrics.lineHeightPx` trả theo BASE size (spacing / fontScale) nên mọi consumer (`measuredContentHeight`, caret/selection geometry, `ArtworkTextRenderNode` halfLeading, `geometryUtils`) vẫn nhân `× line.fontScale` như cũ. Toggle scale-text ở panel CHỈ đổi `mode` (+`scaleTextModeBounds`), KHÔNG ghi height — box giữ nguyên, chữ tự fit. Textarea khi edit lấy `fontSize/lineHeightPx` từ `getScaleTextEditMetrics`, hàm này gọi engine ở đúng `mode: 'scale-text'` với `boxWidth/boxHeight` thật rồi đọc `lines[0].fontScale` + `metrics.lineHeightPx` (đừng tính tay lại — nhánh wrap ở min size có số dòng khác layout tự nhiên, tính tay sẽ lệch caret).
- **Gõ W/H cho object/group**: input dùng `commitOnBlur` (`LabeledNumberInput`) — keystroke KHÔNG apply gì, chỉ blur/Enter (và arrow-step) mới gọi `onChange`, nên không có giá trị trung gian ("45" trên đường gõ "450") nào chạm store/canvas. Kèm theo, cả 2 panel chụp snapshot root lúc focus (`dimensionBaseRef` / `objectDimensionBaseRef`) — arrow-step scale từ snapshot (tuyệt đối, không cộng dồn), và `commitCanvas` (→ auto-fit) chỉ chạy ở blur.

---

## 7. Resize / Transform

- Bounds helpers (`core/artwork/queries/selectionBounds.ts`):
  - `getArtworkLayerFrameBounds`, `getArtworkLayersContentBounds` — box bao.
  - `getArtworkObjectLocalContentBounds` — content bounds trong object (children-local).
  - `orientedBox`, `axisAlignedBounds`, `layerCorners`, `rotatePoint`, `scaleAbout`, `boxCenter`.
- Patch builders:
  - `buildSelectionAlignmentPatches`, `buildLayerAlignmentPatch` — align.
  - `buildSelectionDeltaRotationPatches`, `buildSelectionAbsoluteRotationPatches` — rotate (delta vs tuyệt đối).
  - `createSelectionTransformSnapshot` — freeze trạng thái đầu gesture.
- Ghi vào store: `updateLayerBounds(layoutId, layerId, patch)` / `updateLayerTransform(...)` (common slice, đã đệ quy vào child).
- **Object resize**: resize object → con scale theo qua `applyObjectBounds` (exact-fit + typography, mục 6); pivot xoay giữ tâm frame ổn định để sửa 1 child không trôi các child khác.

---

## 8. Group / Object — drill-in child (Figma-style)

Tính năng: đang chọn group → double-click child để chọn child mà **không ungroup**; sau khi vào group, single-click chuyển giữa các child; chỉ cần double-click lại khi click ra ngoài hoặc chọn top-level layer khác. Chỉ áp dụng `objectRole === 'group'`, drill 1 cấp mỗi lần.

### State: `useArtworkGroupEditContext.ts`
Không có field store riêng cho "đang trong group" — **suy ra từ ancestry** của `primarySelectedLayerId`:
```ts
type ArtworkGroupEditContext = {
  isChildSelection: boolean;        // đang chọn 1 child nằm trong group?
  enteredGroup: ArtworkObjectLayer | null;
  enteredGroupLayoutId: string | null;
  ancestors: ArtworkObjectLayer[];  // outermost-first
  selectedChildId: string | null;
};
```

### Enter child
- `ArtworkObjectCanvasItem.handleDblClick`: chỉ khi `objectRole === 'group'`. Map pointer → children-local bằng invert absolute-transform, `findArtworkObjectChildAtLocalPoint(layer, localPoint)` → `onEnterChild(childId, kind)`.
- `ArtworkCanvasStage` (case OBJECT) wire `hideChildren` + `onEnterChild`; `onEnterChild` gọi selection store để chọn child id (store mutation đã đệ quy nên chọn được id nested).

### Overlay tương tác khi đã vào group
- `ArtworkCanvasStage.renderEnteredGroupOverlay(layout)`: khi `isChildSelection` và đúng layout + có ancestors, render lại con của group **trên** (interactive), object gốc set `hideChildren` để khỏi vẽ 2 lần (`isEnteredAncestor`).
- Child được render qua `renderArtworkObjectChild`, và child đang chọn hiện chrome đầy đủ (corner/edge/drag/rotate) như layer thường.
- `overlayAncestorRotation = sumAncestorRotation(ancestors)` để rotate/hiển thị đúng.

### Exit / Escape
- `useArtworkKeyboardShortcuts.onEscape` (trả bool, chạy trước các phím khác).
- `ArtworkEditorView.onEscape`: pop 1 cấp (select lại `enteredGroup`), nếu không còn thì `clearSelection`.

### Tạo group / object / ungroup
- Hook: `useArtworkCreateObject.ts`.
  - `canGroupSelection = draft !== null && layers.length > 1`.
  - `canUngroupSelection = draft !== null && selectedGroup !== null` (`selectedGroup` = chọn đúng 1 layer `objectRole === 'group'`).
  - `groupSelection()` → `convertLayersToObject(..., 'group')`.
  - `ungroupSelection()` → `ungroupObjectLayer(boardId, groupId)`.
  - `createFromSelection(name)` → tạo library object từ selection (hoặc từ group đang chọn) qua `useObjectStore.createObject` + `convertLayersToObject(..., 'object')`.
- Store: `convertLayersToObject`, `ungroupObjectLayer`, `placeObjectLayers` (common slice).

---

## 9. Toolbar nổi (Create object / Group / Ungroup)

- Component: `ObjectPanel/CreateObjectToolbar.tsx`. Render trong `ArtworkChromeLayer.tsx`.
- **Điều kiện hiện** (`ArtworkChromeLayer`):
  ```ts
  const showObjectToolbar = canGroupSelection || canUngroupSelection;
  // + hasLayerSelection && showObjectToolbar && createObjectAnchor
  //   && !isLayerDragging && !isPlaceholderLayer && !isDynamicLayer
  ```
  → Chỉ hiện khi **≥2 layer** (Group) hoặc **đang chọn 1 group** (Ungroup). Chọn 1 layer thường / 1 library object đơn → ẩn.
- Nút Group đổi nhãn/hành vi theo `canUngroupSelection`: `'Ungroup'` vs `'Group'`.
- Anchor vị trí: `useArtworkCreateObject.anchor` (tâm-trên của bounds selection, trừ `TOOLBAR_GAP`).
- Không còn cờ `canCreateObject` — đã bỏ (dead sau khi thêm luật visibility): khi toolbar hiện thì Create object luôn khả dụng.
- Toolbar ảnh (placeholder/dynamic) là nhánh riêng: `ImageLayerToolbarRenderer` (không liên quan object toolbar).

---

## 10. Sửa text (kể cả text nested)

- Editing real-time cần resolve layout chứa layer **đệ quy** — nếu chỉ tìm top-level sẽ trả `EMPTY_BOARD` và không update khi gõ:
  - `useArtworkActiveLayout.findLayoutContainingLayer` (đệ quy qua `layerTreeContainsId`).
  - `artworkTextEditHelpers.findEditingTextLayer/InLayouts` (đệ quy).
  - `useArtworkTextEditing.handleTextareaChange` resolve owner-layout bằng bản đệ quy.
- Textarea HTML (lớp edit) đặt theo **board-space**: `toBoardSpaceTextLayer` map text nested → tâm + rotation tổ hợp. Xem thêm memory "Canvas/textarea baseline alignment" cho canh baseline.
- Text trong group: **2 bước** — double-click 1 để vào group (chọn child text), double-click 2 mới vào edit.

---

## 11. Công thức: thêm 1 layer kind mới cần đụng gì ở tầng tương tác

(Phần store xem `docs/artwork-layer-checklist.md`. Đây là phần render/selection/chrome.)

1. **Canvas item**: `Artwork<Kind>CanvasItem.tsx` — render nội dung; nếu selected đơn thì render `ArtworkTextSelectionChrome` (khung 1-layer generic), nhận `ancestorRotation` và truyền `deltaRotation={(layer.rotation ?? 0) + ancestorRotation}`.
2. **Đăng ký render**: thêm `case '<TYPE>'` trong `ArtworkCanvasStage.renderLayer`, thread `ancestorRotation`.
3. **Object child render**: thêm nhánh trong `ArtworkObjectCanvasItem.renderObjectChild` để layer mới hiển thị được khi nằm trong object/group.
4. **Selection resolution**: thường không cần sửa (đã generic qua `findNodeContext` + `flattenLeaves`). Chỉ kiểm tra `useSelectedArtworkLayerOfKind` nếu cần panel resolve nested.
5. **Property panel**: `getPropertyLayerKind` + thêm nhánh trong `selectActivePropertyPanel` nếu có panel riêng; nếu không sẽ rơi vào `'multi'`.
6. **Transform section**: đảm bảo rotation hiệu dụng đúng (mục 6) nếu tạo panel Transform riêng.
7. **Hit-test drill-in**: nếu layer mới có thể nằm trong group, không cần code thêm — `findArtworkObjectChildAtLocalPoint` dựa trên bounds chung.

---

## 12. Invariants / cạm bẫy (đừng phá)

- **Pivot object = tâm frame lưu sẵn** `(width/2, height/2)`, không phải tâm content-bounds. Đổi cái này = child trôi khi sửa lẫn nhau.
- **Frame của group luôn ôm sát content** (Figma-style): `commitCanvas()` chạy `normalizeArtworkGroupFrames` (`core/artwork/commands/groupFrames.ts`) — sau mỗi lần sửa child (move/resize/rotate/delete/text), frame group được fit lại theo content bounds, bảo toàn vị trí world của children (`fitArtworkGroupFrameToContent`). Nhờ đó tâm frame ≡ tâm box nhìn thấy → pivot rotate luôn ở giữa. Chỉ áp dụng `objectRole === 'group'`; library object giữ frame cố định. KHÔNG normalize giữa gesture (sẽ đánh nhau với drag đang chạy) — chỉ ở commit.
- **Đừng tự cộng tay transform từng cấp** cho pointer — luôn dùng invert absolute-transform.
- **rotation local vs world**: panel ghi phải trừ `ancestorRotation`; chrome tách `rotation` (offset) vs `deltaRotation` (un-rotate).
- Chọn 1 object hỗn hợp kind → panel `'multi'`, KHÔNG phải panel của 1 kind. Fix transform/rotation phải nhớ file `MultiSelectionPropertyPanel/ArtworkTransformSection.tsx`.
- Store mutation vẫn còn op top-level-only: `reorderLayer`, `moveLayerToLayout`, `convertLayersToObject`, `ungroupObjectLayer` (mục 2) — gọi với id nested sẽ silent no-op; guard ở tầng hook trước khi gọi.
- **Mọi pivot xoay của object phải là tâm frame** `(width/2, height/2)`: render (`ArtworkObjectRotatedFrame`), bake khi ungroup (`ungroupObjectLayer`), map toạ độ tổ tiên (`applyAncestorTransform`), chrome (`pivotOf`). Thêm chỗ mới dùng pivot → dùng đúng công thức này, không dùng tâm content-bounds.
- "Đang trong group" là **derived từ ancestry**, không có field store. Đừng thêm field trạng thái song song.
- **Drag child trong group + normalize = bẫy react-konva**: `normalizeArtworkGroupFrames` rebase toạ độ local của children về gốc frame mới, nên sau commit toạ độ local của layer vừa kéo có thể **trùng y giá trị trước khi kéo** (điển hình: child nằm ở góc min của group). React-konva diff prop `x/y` không đổi → KHÔNG reset node đang bị kéo, trong khi frame cha đã dịch → delta bị áp 2 lần (layer "nhảy" đúng bằng quãng kéo). Fix: sau `commitCanvas()` trong drag-end, đọc lại toạ độ đã commit từ store và `event.target.position(...)` imperative (xem `ArtworkObjectCanvasItem.handleDragEnd`, `useArtworkTextItemDrag.handleDragEnd`). Thêm drag-end mới cho layer nested → phải làm bước sync này.
- `resolveCrossLayoutDrop` nhận toạ độ **board-local** — layer nested lưu toạ độ parent-frame-local, gọi trực tiếp sẽ resolve sai layout (và `moveLayerToLayout` top-level-only sẽ silent no-op). Guard `isNested` trước khi gọi (xem `ArtworkObjectCanvasItem.handleDragEnd`, `ArtworkCanvasStage.handleTextMove`).
- **Auto-commit debounce vs gesture đang chạy**: store có auto-commit 100ms sau mỗi thay đổi `layoutItems` (`artworkEditorStore.ts`). Gesture ghi store **mỗi tick** (chrome move/resize/rotate) mà user dừng chuột >100ms giữa chừng (vẫn giữ phím) → auto-commit chạy `commitCanvas()` → normalize rebase toạ độ nested giữa gesture → snapshot đầu gesture (`objectRootLayerStart`…) thành stale → tick kế tiếp áp delta chồng lên frame cha đã dịch (layer nested "nhảy" đúng quãng kéo; chỉ xảy ra khi kéo trái/lên vì chỉ hướng đó dịch min-corner của frame cha). Guard: `canvasGestureState.active` (`lib/artwork/canvasGestureState.ts`) — set/clear trong begin/end gesture của cả 2 chrome; subscription auto-commit skip khi flag bật (gesture end tự `commitCanvas()`). Thêm gesture mới ghi store per-tick → PHẢI set flag này.
- Camera nằm trên `Konva.Stage` (`x/y` + `scale = zoom`). Pointer→board phải qua absolute-transform để nuốt camera.
- **Stage scale, `draggable` của layer và `opacity` của content group đặt imperative — KHÔNG truyền prop**: `ArtworkCanvasStage` đặt `position`/`scale` của stage từ store (`applyStageCamera`); `ArtworkLayerFrame` đặt `draggable` qua `useSelectOnlyDraggable` (tắt khi canvas select-only: Personalize / shared-layer pick) và `opacity` của content group qua `usePersonalizeDimOpacity` (mờ khi Personalize mode làm việc với layer khác, `selectIsLayerDimmed`). Lý do: đổi mode không được render lại (và bake lại cache) mọi layer. Thêm lại prop `scaleX/scaleY`, `draggable` hay `opacity` ở các node này → react-konva ghi đè giá trị imperative khi re-render (test `ArtworkLayerFrame.personalize.test.tsx` chặn 2 prop sau).
- **Layer chỉ subscribe cờ select-only khi thực sự vẽ khác đi** (`useIsSelectOnlyWhen`): frame chỉ khi đang chọn đơn (ẩn handle), text item khi selected / hover / circle / distort. Thêm overlay mới phụ thuộc `isSelectOnly` → mở rộng điều kiện đó, nếu không overlay sẽ không ẩn trong Personalize.
- **Zoom cho nội dung canvas là zoom "settled"** (`useSettledCameraZoom`): đứng yên trong lúc camera animation (Personalize focus) và bắt kịp 1 lần khi xong — layer bake lại 1 lần thay vì mỗi frame. Transform stage/chrome vẫn theo camera live. Component mới vẽ nội dung theo zoom → dùng hook này, không subscribe `camera.zoom`.

---

## Bản đồ file nhanh

| Chủ đề | File chính |
| --- | --- |
| Render stage / thread ancestorRotation | `components/artwork/editor/canvas/ArtworkCanvasStage.tsx` |
| Canvas item per-kind | `Artwork{Text,Image,StarMap,Crossword,Object}CanvasItem.tsx` |
| Chrome 1-layer | `ArtworkTextSelectionChrome.tsx` + `RotateHandle.tsx` |
| Chrome khối (multi/object) | `ArtworkMultiSelectionChrome.tsx` |
| Toolbar object/group | `ObjectPanel/CreateObjectToolbar.tsx` + `ArtworkChromeLayer.tsx` |
| Panel routing | `selectActivePropertyPanel` (`artworkEditorStore.ts`) + `ArtworkRightPropertyPanels.tsx` |
| Transform sections | `ArtworkLayerTransformSection.tsx`, `TextPropertyPanel/TransformSection.tsx`, `MultiSelectionPropertyPanel/ArtworkTransformSection.tsx` |
| Group edit context | `hooks/.../useArtworkGroupEditContext.ts` |
| Tạo/gộp/ungroup object | `hooks/.../useArtworkCreateObject.ts` + `commonLayerSlice.ts` |
| Toán transform/bounds/rotate | Bounds: `core/artwork/queries/selectionBounds.ts`; align/rotate patch: `core/artwork/commands/selectionTransform.ts`; transform qua object lồng nhau: `core/artwork/engines/scene/worldTransform.ts`; hình học: `core/shared/geometry/{point,bounds,keepProportions}.ts` |
| Object model + resolution đệ quy | `stores/artwork/objectLayerSlice.ts` |
| Multi-select aggregate/broadcast | "Mixed": `components/artwork/editor/panels/shared/mixed.ts`; broadcast/select all: `core/artwork/queries/selection.ts` |
| Text editing (nested) | `useArtworkTextEditing.ts`, `useArtworkActiveLayout.ts`, `artworkTextEditHelpers.ts` |
