# State Management

Last updated: 2026-10-21

## Artwork Editor Store

- `src/stores/artworkEditorStore.ts` — store chính cho artwork editor (canvas, layouts, layers). Hook: `useArtworkEditorStore`.
  - Dùng `withUndoRedo` middleware → expose `canUndo`, `canRedo`, `undo()`, `redo()`, `commitCanvas()` trực tiếp trên store
  - **`ArtworkEditorSnapshot`** — những gì được undo/redo: `layoutItems`, `activeLayoutId`, `selectedLayoutIds`. Selection-only changes KHÔNG tạo undo entry.
  - **Auto-commit**: store tự `subscribe` internal và debounce 100ms commit mỗi khi `layoutItems` thay đổi → **không cần gọi `commitCanvas()` thủ công từ components** (nhưng nhiều component vẫn gọi sau drag/resize để commit ngay lập tức thay vì đợi debounce)
  - Composite store từ slices (xem "Artwork Layer Slices" bên dưới)

### Artwork Pages (`src/stores/artwork/pageSlice.ts`)

Page là entity của server (Page API, id số). Thao tác page gọi API ngay (`useArtworkPageOperations`), KHÔNG nằm trong undo.
- State: `pageMeta` (id/name/sortOrder theo thứ tự hiển thị — UI chỉ subscribe cái này), `activePageId`, `pageContents` (layoutItems của page KHÔNG active; không component nào subscribe), `dirtyPageIds` (phạm vi payload save), `pendingPageOp` (1 request page tại 1 thời điểm → spinner tại row).
- Page active nằm ở `layoutItems`/`nodes` (code canvas không biết tới page). `collectPageLayoutItems(state)` (`core/artwork/pages/artworkPages.ts`) là chỗ duy nhất ghép active + inactive.
- `hydrateDocument(doc)` — load mọi page (server / draft). `hydrate(snapshot)` chỉ nạp nội dung page active.
- `switchPage` — local, không API: cất `layoutItems` vào `pageContents`, nạp page đích, đổi undo stack.
- **Undo theo page**: mỗi page một history; history page không active đỗ ở `pageUndoHistoryRegistry` (ngoài reactive state), swap qua `exportHistory/importHistory`. Purge toàn history (`clearPatternImage`, `resetFontFamily`, `clearArtworkAsset`) phải viết lại cả `pageContents` lẫn registry.
- **Dirty**: commit tạo entry mới (không phải amend) và undo/redo → `markPageDirty(activePageId)`. Amend (text re-measure) KHÔNG đánh dấu dirty.
- Save (`lib/artwork/artworkSaveRequest.ts`): chỉ gửi page dirty, mỗi page đủ list layout + `pageId` + khung (BE xoá layout vắng mặt trong page được gửi). Draft IndexedDB chỉ chứa page dirty.
- Selector hẹp: `usePageCount`, `usePageIds`, `usePageMeta(id)`, `useActivePageId`, `usePendingPageOp`, `useHasDirtyPages` — sửa canvas không re-render UI Pages.

### Artwork Layer Slices

Store artwork editor được compose từ **1 common slice + 3 per-type slices**:

```
useArtworkEditorStore = withUndoRedo(
  createArtworkCommonLayerSlice   // cross-kind: select/move/bounds/transform/CRUD
  + createArtworkTextLayerSlice   // text-only: content/font/fill/stroke/shadow/pattern/warp
  + createArtworkStarMapLayerSlice // starmap-only: config/elementStyle/elementEnabled
  + createArtworkCrosswordLayerSlice // crossword-only: config/text/background/stroke/words/regenerate
  + layout-level state/actions     // addLayout/duplicate/delete/arrange/background...
)
```

#### Common slice (`src/stores/artwork/commonLayerSlice.ts`)
Chứa **tất cả action cross-kind** dùng chung cho mọi loại layer:
- Selection: `selectLayer`, `appendLayerSelection`, `setLayerSelection`
- CRUD: `addLayer(layer)`, `removeLayer`, `duplicateLayer`, `copyLayer`, `pasteLayer`
- Reorder: `reorderLayer`
- Move: `moveLayer`, `moveLayers`, `moveLayerToLayout`
- Bounds/Transform: `updateLayerBounds`, `updateLayerTransform`
- Object placement: `placeObjectLayers`
- Helper: `generateLayerId(prefix)`, `isSelectableArtworkLayer`, `resolveSelectedLayerMode`
- Types: `SelectableArtworkLayer` (union của tất cả layer kinds) — định nghĩa ở `@makeit-pod/core/artwork/layers/types.ts`, import trực tiếp từ file đó

#### Commands (`@makeit-pod/core/artwork/layers/<kind>/commands.ts`, `@makeit-pod/core/artwork/commands/`)
Logic thay đổi dữ liệu là hàm thuần trong core; slice chỉ còn phần store (tìm layer/board trong state, `set`, selection). Undo/redo KHÔNG đổi: action vẫn `set(...)` như cũ nên snapshot/auto-commit giữ nguyên.
- Per-kind: `layers/<kind>/commands.ts` — `(layer, …) => layer` (text, starmap, crossword).
- Cross-kind: `artwork/commands/layerTree.ts` (remove/map/clone trên cây layer, `AnyLayer`, `LayerBoundsPatch`) và `artwork/commands/layerOrder.ts` (reorder, reorderToIndex, moveIntoGroup với luật R-L18/R-L23, moveToRootLevel) — trả `null` khi không hợp lệ; store dùng `updateBoardLayers` để ghi lại.
- Chưa tách: add/remove/group/ungroup/mask/copy/paste/duplicate/move-across-layouts trong `commonLayerSlice`, và layout/page actions trong `artworkEditorStore` (gắn selection/clipboard) — tách dần từng nhóm, có test.

#### Domain model (`@makeit-pod/core/`)
Model artwork nằm trong `@makeit-pod/core/artwork/`: `model/` (layout, document snapshot, layer kind, layer base, scenegraph, layerId), `layers/<kind>/` (schema + guard, definition, defaults, normalize, validate), `pages/` (page meta, document, `collectPageLayoutItems`, `artworkContentKey`, draft merge), `layers/layerSet.ts` (`BUILTIN_LAYERS`, `createLayerSet`; app dùng `artworkLayerSet` ở `src/lib/artwork/layerSet.ts`), `plugin/kinds.ts` (`ArtworkLayerKindMap`, nguồn của `SelectableArtworkLayer`). TS thuần, không import React/Konva/Next/Zustand/store/API client/DOM (Biome override cho core, thêm rule chiều phụ thuộc giữa `shared`/`artwork`/`mockup`/`personalization`). Luôn import trực tiếp từ file định nghĩa; KHÔNG có barrel và KHÔNG re-export từ store/lib/component — store chỉ export state và action.

#### Per-type slices (chỉ chứa action RIÊNG của loại đó)
Star map, crossword và mọi kind mới (layer plugin) KHÔNG có slice: sửa layer bằng command thuần qua `updateLayer(layoutId, layerId, command)`, thêm bằng `addLayer` (xem `docs/artwork-layer-checklist.md`).

| Slice | File | Action riêng |
| --- | --- | --- |
| Text | `src/stores/artwork/textLayerSlice.ts` | `addTextLayer`, `updateTextContent/Font/Layout/Bounds/Fill/Stroke/Shadow/Pattern/Warp`, `resizeTextLayer`. `layout.minSize/maxSize` optional (layer mới không có; `normalizeArtworkTextLayer` giữ nguyên giá trị đã lưu >0, KHÔNG clamp lên 8, `updateTextLayout` spread patch nên truyền `undefined` để xoá bound) |
| Image | `src/stores/artwork/imageLayerSlice.ts` | Không có slice action — chỉ export type + `createDefaultArtworkImageLayer`. `addImageLayer` là wrapper trong store root gọi `addLayer(common)`. |

### Thêm layer kind mới — CHECKLIST (bat buoc)

**Nguyên tắc**: Action cross-kind (bounds/transform/move/select/remove/copy/paste/duplicate/reorder) → dùng common slice. Kind mới là layer plugin (`pnpm gen:layer`): KHÔNG tạo slice riêng, sửa layer bằng command thuần qua `updateLayer`.

**Khi thêm loại layer mới (vd. QRCode, Barcode, Shape...), đọc checklist đầy đủ trong `docs/artwork-layer-checklist.md`.**

### Artwork auxiliary stores
- `src/stores/artwork/objectStore.ts` — `useObjectStore`: Objects library (saved layer bundles, folders)
- `src/stores/artwork/textStyleStore.ts` — `useTextStyleStore`: saved text style presets (`minSize`/`maxSize` optional, `undefined` = Auto; apply style ghi thẳng cả hai lên layer nên style không có bound sẽ xoá bound của layer)
- `src/stores/artwork/colorStyleStore.ts` — `useColorStyleStore`: saved color style presets
- `src/stores/artwork/fontRegistryStore.ts` — `useFontRegistryStore`: registered font entries

## Mockup Editor Store

- `src/stores/mockup/mockupEditorStore.ts` — store chính cho mockup editor (Konva state, tools, print areas). Hook: `useMockupEditorStore`.
  - Dùng `withUndoRedo` middleware → expose `canUndo`, `canRedo`, `undo()`, `redo()`, `reset()`, `commit()`, `commitCanvas()` trực tiếp trên store
  - **`EditorSnapshot`** — những gì được undo/redo: `allPrintAreas`, `allMockupImageTransforms`, `allBackgroundTransforms`, `mockupImageTransform`, `backgroundTransform`. Skew/perspective/warp KHÔNG nằm trong snapshot (dùng store riêng)
  - **Auto-commit**: store tự `subscribe` internal và debounce 100ms commit mỗi khi snapshot fields thay đổi → **không cần gọi `commitCanvas()` thủ công từ components**
  - `_isApplyingUndoRedo` flag ngăn subscribe tự commit lại khi undo/redo đang apply
  - Undo/redo gọi trực tiếp: `useMockupEditorStore.getState().undo()` / `.redo()`
  - `selectedLayerType: LayerType | null` — track loại layer đang selected ('print-area' | 'mockup-image' | 'background')
  - `mockupImageTransform: MockupImageTransform` — **active** transform state cho mockup image (x, y, width, height, rotation, opacity, blendingMode, fillMode). Sentinel `x: -1, y: -1` = auto-center.
  - `allMockupImageTransforms: Record<string, MockupImageTransform>` — per-mockup transform storage, keyed by `activeMockupId`. Saved/loaded on mockup switch in `CenterCanvas.tsx`.
  - `allPrintAreas: Record<string, PrintAreaData[]>` — per-mockup print areas, keyed by mockupId
  - `backgroundTransform: BackgroundTransform` — **active** background state (color, opacity, width, height, mode: 'solid'|'gradient', gradientStart, gradientEnd)
  - `allBackgroundTransforms: Record<string, BackgroundTransform>` — per-mockup background, keyed by `activeMockupId`. Saved/loaded on mockup switch in `CenterCanvas.tsx` (giống pattern `allMockupImageTransforms`). Default khi mockup mới: `#FFFFFF`, opacity 100%, mode `solid`.
  - `openBackgroundColorPicker: number` — timestamp-style trigger; increment để signal `BackgroundPropertiesPanel` auto-open color picker (e.g. khi click background card trong LayersPanel)
  - `printAreaTransform` — transform state (width, height, rotation, opacity, blendingMode) synced bidirectionally giữa PropertiesPanel ↔ Canvas
  - `alignmentAction`, `flipAction`, `rotate90Action` — action signals từ PropertiesPanel, consumed bởi `useKonvaPropertySync`
  - `stageRef: React.RefObject<Konva.Stage> | null` — ref to Konva Stage, used for export and node lookups
  - **Removed**: `triggerUndo`, `triggerRedo` (đã xoá — không còn dùng signal pattern)

## Undo/Redo Middleware

- `src/stores/middleware/withUndoRedo.ts` — Zustand middleware session-scoped undo/redo
  - Interface: `UndoRedoSlice<Snapshot>` — expose `baseline`, `present`, `past`, `future`, `canUndo`, `canRedo`, `reset()`, `commit()`, `undo()`, `redo()`, `clear()`, `replacePresent()`, `exportHistory()`, `importHistory()`
  - `exportHistory()` / `importHistory(h)` — tách/gắn cả history (dùng cho undo theo page của artwork editor)
  - `reset(snap)` — bắt đầu session mới, set baseline + present
  - `commit(snap)` — push present → past, no-op nếu snapshot bằng nhau (dùng `equal` option)
  - `undo()` — pop past, hoặc revert về baseline nếu past rỗng; trả về snapshot mới hoặc null
  - Options: `equal` (custom equality fn), `limit` (giới hạn past stack size)
  - **Dùng cho**: `editorStore` (global canvas undo/redo), `perspectiveSessionStore`, `warpSessionStore`

## Session Stores (transform modes)

- `src/stores/mockup/skewSessionStore.ts` — undo/redo cho Skew mode (tự-viết, không dùng middleware)
  - Snapshot: `{ horizontalSkew, verticalSkew, skewSelectedPresetIndex }`
  - API: `reset()`, `commitFromEditor()`, `undo()`, `redo()`, `clear()`, `canUndoSkew`, `canRedoSkew`
- `src/stores/mockup/perspectiveSessionStore.ts` — undo/redo cho Perspective mode (dùng `withUndoRedo`)
  - Snapshot: `PerspectiveValues` (`xRotate`, `yRotate`, `zRotate`, `fov`)
- `src/stores/mockup/warpSessionStore.ts` — undo/redo cho Warp mode (dùng `withUndoRedo`)
  - Snapshot: full `WarpData` session (`sliders`, `meshHandles`, `anchors`)
  - Warp undo/redo is scoped to the active Warp session only. Mesh/anchor/slider edits should commit into `warpSessionStore` immediately when a user action completes so Ctrl+Z/Ctrl+Shift+Z inside Warp mode always sees the latest step.
  - Warp edits must not enter general editor undo/redo until the user confirms the mode (`Done`) and the resulting `pa.warp` is written back into `allPrintAreas`.
  - Current `WarpData` also carries dynamic grid topology (`sourceMeshHandles`, derived edges/triangles) so inserted mesh guides survive undo/redo and persistence.
- **Lifecycle**: `reset()` được gọi khi enter mode (trong `usePrintAreaToolbar`); `clear()` được gọi khi Done (trong `EditorView.handleDone`)
- **CanvasToolbar** điều phối đúng store theo `panelMode` cho Ctrl+Z/Shift+Ctrl+Z

## Shared Types

- `src/stores/mockup/types.ts` — UI/session types của mockup editor (`LayerType`, `MixedValue<T>`, tab/tool/clipboard, `WarpSessionSnapshot`). Domain types (`MockupImageTransform`, `BackgroundTransform`, `ArtworkPlacement`, `ArtworkFillMode`, `BlendingMode`, `PrintAreaData`, `MaskData`, `Warp*`, skew/perspective) nằm ở `@makeit-pod/core/mockup/model/mockup.ts`; `GradientStop` ở `@makeit-pod/core/shared/color/gradientStop.ts` — import trực tiếp từ các file đó
  - `GradientStop: { color: string; opacity: number }` — gradient stop type dùng cho background gradient (field là `color`, không phải `hex`)

## Other Stores

- `src/stores/mockup/mockupWorkspaceStore.ts` — workspace state
  - `selectedMockups: SelectedMockup[]` — danh sách mockup đã chọn
  - `activeMockupId: string | null` — mockup đang active
  - `mockupCounter: number` — global counter, **không reset**, dùng để đặt tên `"Mockup #{N}"` cho mọi mockup mới (kể cả initial selection và addMode)
  - `incrementMockupCounter()` — tăng counter và return giá trị mới
  - `setActiveMockupId(id)` — switch mockup: triggers reveal animation + `replacedMockupImage` update (dùng cái này, KHÔNG dùng `set({ activeMockupId })` trực tiếp)
  - `deleteMockup(mockupId)` — xóa mockup: **switch active trước** (mockup vẫn còn trong list để animation chạy được), **sau đó mới xóa khỏi list**. Nếu xóa active mockup → auto-switch sang next/prev. UI trigger nằm ở `CenterCanvas.tsx`.
- `src/stores/appStore.ts` — global app state
- `src/stores/useTemporalAppStore.ts` — undo/redo với Zundo (limit 100 states)
- **Removed**: `src/stores/editor/canvasHistoryStore.ts` (đã xoá — replaced by `withUndoRedo` trong mockupEditorStore)
