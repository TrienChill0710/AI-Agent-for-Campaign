# Component Structure

Last updated: 2026-11-18

## Coding Conventions

- **Extract hooks**: useEffect, useCallback có logic riêng hoặc tái sử dụng được → tách ra custom hook riêng trong `src/hooks/`. Không để logic phức tạp (mutations, subscriptions, navigation guards, ...) inline trong component. Component chỉ chứa UI rendering.
- **Store over props**: ưu tiên đọc từ Zustand store hoặc custom hook thay vì truyền props từ cha xuống con. Chỉ dùng props cho data mà parent sở hữu (local state như `activeTab`, layout control). Shared state (save disabled, active mockup, print areas, ...) → đọc trực tiếp từ store hoặc custom hook.

## Editor UI (`src/components/mockup/editor/`)

- `canvas/KonvaCanvas.tsx` — main canvas orchestration only. It wires store/hooks, refs, viewport metrics, selection, smart guides, transform modes, and live toolbar sync. Large render sections are split into `MockupStageViewport`, `MockupContentLayer`, `MockupInteractionLayer`, `FloatingCanvasToolbar`, and `MockupCanvasContextMenu`.
- `canvas/CanvasLoadingOverlay.tsx` — isolated loading overlay for the canvas; keep canvas readiness/loading visuals here instead of mixing them back into `KonvaCanvas` render blocks.
- `canvas/MockupStageViewport.tsx` — stage viewport wrapper with anchor bleed, `<Stage>`, main content layer, UI interaction layer, and `PixiPerspectiveOverlay`.
- `canvas/MockupContentLayer.tsx` — Konva `main` layer: `BackgroundNode`, `MockupImageNode`, and `PrintAreaLayerContent`. Keeps the logical scene clipped to canvas bounds.
- `canvas/MockupInteractionLayer.tsx` — Konva `ui` layer: `TransformerManager`, skew/perspective/warp overlays, and smart guide lines.
- `canvas/PrintAreaLayerContent.tsx` — print-area render router for normal, skew, perspective, active warp, and persisted warp nodes.
- `canvas/MockupCanvasContextMenu.tsx` — canvas context menu wrapper. Keep action hooks in the opened inner component so toolbar/context action hooks do not run while the menu is closed.
- `canvas/CenterCanvas.tsx` — owns canvas wrapper, bottom toolbar, mockup strip. Applies editor zoom by setting the concrete canvas wrapper `width` from `zoomLevel`; the inner `KonvaCanvas` measured container must be allowed to fill that wrapper (no internal `maxWidth` cap). Important transform-mode layout rule: when a mode like Warp/Perspective wants to hide the mockup strip, keep the strip DOM mounted and hide it visually with `opacity-0 pointer-events-none` instead of conditional unmount. Removing the strip collapses its height and shifts the canvas vertically because the parent uses `flex-col` + centered layout. Keep the bottom `CanvasToolbar` wrapper above the mockup strip (`z-60`) so zoom menu/dropdowns are not hidden behind thumbnails.
- `FloatingCanvasToolbar.tsx` — floating print-area toolbar. Uses a portal + `position: fixed` style from `useLiveToolbarSync` so it is not clipped by canvas wrappers. Add `data-preserve-selection` and stop pointer-down propagation so toolbar clicks do not clear selection.
- `ZoomControl.tsx` — single owner of zoom dropdown UI/actions. `CanvasToolbar.tsx` should render `<ZoomControl />` instead of inlining the menu. Menu should stay above the mockup strip (`z-70`) and use explicit white background (`bg-[#fff]`).
- `nodes/MockupImageNode.tsx` — interactive mockup image node. Uses **Rect + content Group siblings pattern** (same as PrintAreaNode) so `globalCompositeOperation` blends directly against canvas pixels below, not in an isolated off-screen buffer. Supports rendering with `MaskedArtworkImage` if masks are applied. Position synced imperatively via `syncContent()`. Exports `MOCKUP_IMAGE_NODE_ID` constant.
- `nodes/BackgroundNode.tsx` — background color/gradient fill (reads from `backgroundTransform` store). Khi `mode === 'gradient'`: dùng Konva `fillLinearGradientColorStops` (left→right). Khi `mode === 'solid'`: dùng `fill` + `opacity`.
- `nodes/PrintAreaNode.tsx` — print area node orchestrator (click/Cmd+Click select, drag, transform, rectangle target, flip-aware content rendering, artwork placement/fill). Polygon branch lives in `nodes/PrintAreaPolygonNode.tsx`; perspective live rendering lifecycle lives in `nodes/usePerspectiveWarpRenderer.ts`; pure perspective math lives in `@makeit-pod/core/mockup/transform/printAreaPerspectiveGeometry.ts`. Important mask rule: when `designImage` + mask are both present, render masked artwork via `MaskedArtworkImage.tsx` (precomposed bitmap) instead of raw `KonvaImage` + live `destination-in`, to keep editor close to preview/export.
- `nodes/PrintAreaPolygonNode.tsx` — closed Konva `Line` renderer for `data.shape === 'polygon'`; owns polygon drag delta application and polygon transform-end persistence.
- `nodes/usePerspectiveWarpRenderer.ts` — hook for print-area perspective image rendering. Owns `PixiPerspectiveLiveRenderer` create/destroy, source canvas reuse, pending sync, texture invalidation, and imperative warped image updates.
- `nodes/MaskedArtworkImage.tsx` — precomposes `designImage + masks[]` into an intermediate canvas before drawing to Konva. Used by both `PrintAreaNode` and `MockupImageNode`.
- `overlays/TransformerManager.tsx` — Konva Transformer wrapper (single + multi-select, auto-fix rotation anchor for flipped nodes). Attaches to both print areas AND mockup image node.
- `layout/RightPanel.tsx` — routes to correct properties panel based on `selectedLayerType`.
- `nodes/PrintAreaWarpNode.tsx` — Warp render branch for selected print area. Also used outside Warp mode for persisted `pa.warp`. Important rules: (1) when the warped bitmap is produced from an offscreen canvas, sync the `Konva.Image` imperatively via ref + `image(...)` + `layer.batchDraw()` when the canvas changes; (2) if this node is reused outside Warp mode, it must keep the same Rect + content Group transform behavior as `PrintAreaNode` so selection/drag/resize/rotate still work.
- `nodes/PrintAreaWarpNode.tsx` also owns the overflow-vs-clip split: in active Warp mode it may render warped artwork outside the print-area frame so users can see overflow while dragging, but outside Warp mode it must clip persisted warp content back to the print-area border.
- `PrintAreaWarpOverlay.tsx` (trong `overlays/`) + `useWarpCanvasActions.ts` — Warp drag path. Important rules: (1) drag preview is live, but writes to `editorStore` are deferred until `dragEnd + 500ms`; during drag they publish to a transient preview store instead. This avoids store-wide rerenders while keeping mesh/anchor UI responsive. (2) Mesh knots and anchor controls are allowed to cross/overlap each other during drag; do not reintroduce strict convex-cell validation in this path. (3) Double click in Warp mode inserts a new row/column guide pair through the clicked source location, not a freeform triangle split. (4) Single click on a knot reveals only that knot's anchor point and bezier handles. (5) Corner mesh knots stay clickable for anchor selection, but are not directly draggable so the visible outer frame stays stable.
- `MockupImageToolbar.tsx` — toolbar for mockup image layer (Replace image, Skew, Perspective, Warp, Mask actions).
- `MockupImageNode.tsx` — In active Warp mode, the mockup image itself must be non-draggable/non-transformable. Warp interaction should target only the warp grid and print-area content; allowing mockup-image movement during Warp causes accidental scene edits.
- `EditorView.tsx` + `TutorialPopover.tsx` — shared transform onboarding entry point. Current project pattern: onboarding visibility is owned in `EditorView`, persisted via `localStorage`, and passed down to `RightPanel` as `showTutorial/onDismissTutorial`. Transform-mode hooks like Warp should not keep their own tutorial-dismiss state anymore.
- `EditorView.tsx` layout rule: active Warp mode hides the right properties panel entirely so the canvas gets the full editing width. Skew/Perspective still keep the right panel mounted.

## Editor Hooks (`src/hooks/editor/`)

- `useCanvasViewport.ts` — canvas container measurement, fit scale, anchor padding, Stage dimensions. Use this instead of measuring DOM directly in `KonvaCanvas`.
- `useCanvasStoreBridge.ts` — writes canvas refs/dimensions into editor store for export and background panels. Keep ref bridge cleanup here.
- `useCanvasSelection.ts` — print-area/mockup-image selection, multi-select, and empty Stage deselect behavior.
- `useCanvasContextMenu.ts` — right-click menu position, selected-layer state, and zoom-to action for canvas context menu.
- `useLiveToolbarSync.ts` — floating toolbar style/ref and rAF live position sync. Requires `containerRef` so local canvas coordinates can become fixed viewport coordinates.
- `usePrintAreaInteractions.ts` — add/drag/transform handlers for print areas, including smart-guide snap and persisted-warp resize scaling.
- `useMockupImageInteractions.ts` — drag/transform/alignment handlers for selected mockup image.
- `useTransformModeOverlays.ts` — Skew/Perspective/Warp overlay state and overlay refresh scheduling.
- `usePrintAreaTransformLayoutKey.ts` — layout key for Transformer refresh in single/multi-select.
- `useSnapGuideState.ts` — shared smart-guide state (Alt modifier, snap hold, rAF-throttled guides) used by `useSmartGuides.ts` and `useArtworkSmartGuides.ts`.

## Properties Panels (`src/components/mockup/editor/panels/`)

- `PropertiesPanel.tsx` — print area properties (alignment, transform, appearances, artwork placement/fill)
- `MockupImagePropertiesPanel.tsx` — mockup image properties (alignment, transform, appearances, image fill)
- `MockupImageTransformSection.tsx` — mockup image transform inputs (W/H independent, no lock aspect ratio, rotation, flip, rotate90)
- `MultiSelectPropertiesPanel.tsx` — multi-select properties (common props with MixedValue support)
- `BackgroundPropertiesPanel.tsx` — background properties (color picker, opacity, read-only W/H). Props: `color`, `opacity`, `width`, `height`, `mode`, `gradientStart`, `gradientEnd`, `autoOpenColorPicker`, `onColorChange`, `onOpacityChange`, `onGradientChange`, `onModeChange`. Khi `autoOpenColorPicker=true` (triggered bởi `openBackgroundColorPicker` store signal) → tự động mở ColorPickerModal khi mount.
  - `ColorPickerModal.tsx` — standalone popup với Solid/Gradient tabs. Solid: react-colorful RGBA picker + hex input + opacity + eyedropper. Gradient: 2-stop linear preview + per-stop ColorField + ColorArea khi stop đang active. Recently used: dynamic từ `useRecentColors` hook (localStorage), ẩn khi trống. Props: `onGradientChange(gradient: {start, end})`, `onModeChange(mode)`. **GradientStop field là `color` (không phải `hex`).** CSS styles nằm trong `src/app/globals.css` (class `.color-picker-custom`).
- `ImageFillSection.tsx` — image fill mode control (Fill/Fit)
- `ArtworkPlacementSection.tsx` — artwork 9-grid placement + fill mode (Fill/Fit) for print areas
- `AppearancesSection.tsx` — opacity slider + blending mode dropdown
- `LayersPanel.tsx` — layer panel with selection for all layer types, live `backgroundTransform` display. **Full height** (h-full + flex-1 list). PrintAreaRow có right-click context menu (via `onContextMenu` → `setMenuOpen(true)`) + grip button dropdown. Background row có right-click context menu với `isBackgroundLayer=true` (tất cả actions disabled). Truyền `isTopLayer={isFirst}` / `isBottomLayer={isLast}` vào ContextMenu (không dùng undefined callback). **Click background card → set `openBackgroundColorPicker: Date.now()` để trigger auto-open color picker.** Khi print area có masks → hiển thị expandable "Mask" group với children masks bên dưới.
- `AddMaskPanel.tsx` — panel chọn mask shape, chỉ chứa UI rendering. Toàn bộ react-query logic (query, mutation, invalidation) nằm trong `useMaskOperations` hook (`src/hooks/editor/useMaskOperations.ts`). Hỗ trợ 3 tab: Shape (API infinite scroll), Image (upload qua `/api/upload/image`, nhận PNG/JPG/WEBP), PSD File (upload qua `/api/upload/psd`, backend auto-convert sang WebP). Apply → replace mask hiện tại của `PrintAreaData.masks[]` (1 print area chỉ có 1 mask) → tự switch về LayersPanel. Close → switch về LayersPanel.
- `MaskShapeCard.tsx` — card hiển thị 1 mask shape: hover overlay + Apply button, highlight khi mask đã active trên print area đang chọn.

## Toolbar Components (`src/components/mockup/editor/toolbar/`)

- `ContextMenu.tsx` — shared context menu dùng cho: KonvaCanvas right-click, PrintAreaToolbar dropdown, LayersPanel grip + right-click. Props: clipboard/layer state, `position?: {x,y}` (fixed position khi right-click, hoặc relative dropdown). Groups: (1) Clipboard & Manage, (2) Layer Ordering — "Bring to Front"/"Bring Forward" **ẩn hẳn** khi `isTopLayer`, "Send Backward"/"Send to Back" **ẩn hẳn** khi `isBottomLayer`; section bị ẩn hoàn toàn nếu empty, (3) Visibility & Lock, (4) View Controls (Fit to screen + Zoom presets — chỉ render khi có callback). Render dùng `sections.filter(s => s.items.length > 0)` để tránh divider thừa. `isBackgroundLayer=true` disables tất cả except Copy/Paste/Duplicate.

## Mockup Create Modal (`src/components/mockup/create/`, `src/components/modal/CreateMockupModal.tsx`)

- `ModalFooter.tsx` — footer của Create Mockup modal. Chứa Swiper carousel preview các items đã chọn + "Add to editor" button.
  - **canScroll pattern**: `canScroll = !(isBeginning && isEnd)` — ẩn cả 2 nav buttons khi tất cả items vừa khung; khi có đủ items để scroll thì hiện cả 2, `disabled={isBeginning}` / `disabled={isEnd}`.
  - **-ml-6 conditional**: inner carousel div dùng `-ml-6` khi `!isBeginning` để mở rộng sang trái, hợp với button nằm ngoài padding boundary.
  - **Trash overlay pattern**: hover vào thumbnail → full `inset-0` overlay `bg-black/50` + icon `Trash` trắng căn giữa (`opacity-0 group-hover:opacity-100`). Khác với CenterCanvas dùng small button góc trên phải.
  - **onRemoveItem prop**: callback `(id: string) => void` — `CreateMockupModal` pass handler phân loại theo source: local upload (toggle `selected: false` trong store), template (xóa khỏi `selectedTemplateIds`), API uploaded (xóa khỏi `selectedUploadedIds`).
- `CategorySidebar.tsx` — sidebar chọn category mockup
- `MockupGrid.tsx` — grid hiển thị mockup templates theo category
- `MockupFilters.tsx` — filter controls cho MockupGrid

## Artwork Listing (`src/views/artwork/ArtworkView.tsx`)

The artwork grid (browse/folders/bulk actions) is built on the same assets shared primitives as the library grids, not on bespoke card/toolbar components. The editor's own "Manage objects" modal (`src/components/artwork/editor/panels/presets/object/`) is out of scope and still uses the older primitives (`MoveToFolderPanelBase.tsx`) — do not migrate it as a side effect of touching listing code.

- `ArtworkCard.tsx` — renders through `AssetCard` + `AssetCardMedia` + `AssetCardFooter` + `CardActionsMenu`, like an assets-library card, but keeps the artwork listing's original look by passing the pre-refactor `artwork.module.css` classes through the primitives' optional style props: `styles.artworkPreview`/`artworkPreviewSelected` on the media (1px framed gradient tile, `isFramed={false}`), `CARD_MENU_TRIGGER + styles.artworkMenuButton` / `contextMenuList` / `contextMenuMenuItem` on `CardActionsMenu` (`triggerClassName` replaces the trigger, so the exported default is prepended to keep the hover reveal), `typography={{ title: 't14-semibold', subtitle: 't12-regular' }}` on the footer, and `field` (regular text, no placeholder, 48px save segment) on the rename prop from `useArtworkRename`. The per-card move popover (`useCardMovePopover` + `MoveToLibraryModal`, `scope='folder'` from dev's `MoveScope`, plus `onAddLibrary` for "Add new folder") anchors to the "…" button via `CardActionsMenu`'s `triggerRef` with `placement='left bottom'`, and `isTriggerPinned` keeps that button visible while it is open. The component is `memo`'d with a comparator that ignores callback identity (the hook recreates them each render) and compares only what the card shows.
- `ArtworkGrid.tsx` — grid wrapper + "Back to top" button + `data-item-key` attribute on each cell; the duplicate-highlight animation (`useDuplicateHighlight`) targets elements by that `data-item-key`, so keep it on the grid cell wrapper, not on `ArtworkCard` itself. The cell carries `rounded-3xl` so the highlight ring follows the card's corners.
- `useArtworkViewState.ts` closes the bulk move panel whenever the selection empties (the shared `useAssetBulkSelection` leaves `bulkMove.isOpen` alone), matching the pre-refactor listing.
- Item keys are `getArtworkItemKey(item)` = `"<TYPE>:<id>"` (`FOLDER:7`, `ARTWORK:7`): folder and artwork ids come from different tables and can collide, so React keys, `data-item-key`, selection, rename, open-menu state and every `allItems.find` go through the typed key. Only API calls and `projectCountsByFolderId` / move targets use the bare numeric id (`String(folder.id)`); `useArtworkCollectionState` resolves keys back to items (`findItemByKey` / `findArtworkIds`) before calling the SDK.
- Bulk selection/move/delete go through the generic `useAssetBulkSelection<string>()` + `AssetSelectionFooter<string>` (same primitives as the assets library, parameterized to the string item keys above).
- Inside a folder, `useArtworkCollectionState.moveFolderOptions` leaves the folder being browsed out (both the bulk panel and each card's popover read it); `currentFolder` still resolves from the unfiltered folder list.
- Inside a folder the app header (`TopNavigation`) is hidden: `useArtworkViewState` flips `useSidebarStore.topNavigationVisible` off while `folderId` is set (same pattern as `NewCampaignPage`) and restores it on leave, so `FolderViewHeader` (`pt-6 gap-6 pb-3 px-6`: system `Breadcrumbs` with 16px chevron and 8px gaps on both sides via `[&_li]:gap-2!`, then the toolbar) is the page's top block, matching Figma `top-nav/ screen`.
- Folder cards draw `@/assets/images/artwork/folder.svg` scaled to the tile (`absolute inset-0 h-full w-full`) and pass `viewBox='0 0 216 166'` explicitly: SVGO's default `removeViewBox` strips the viewBox from SVGs that also carry `width`/`height`, which otherwise leaves the drawing at its natural 216×166 inside a bigger tile. Keep this per-usage rather than a project-wide SVGR config.
- `useArtworkItemActions.ts` — single owner of item mutations (delete/duplicate/move/removeFromFolder), wired through `useConfirmDelete`. `useArtworkViewState.ts` composes it with UI-only selection state (open menu id, rename, bulk selection) and is the only place `ArtworkView.tsx` reads from — the view itself must have no inline handlers or derived data (same rule as the artwork editor view below).
- "Add new folder" is reachable from both the floating bulk-selection panel and each card's own move popover; `useArtworkViewState.ts`'s `openCreateFolderModal(onCreated?)` records which caller opened it so the newly created folder is selected back in that same place instead of only the bulk panel.

## Artwork Editor View (`src/views/artwork/ArtworkEditorView.tsx`)

Canvas-based multi-layout editor (Figma-like board grid). View chỉ orchestrate store subscriptions + JSX; toàn bộ logic memo/callback đã tách ra hook.

### Sub-components (`src/components/artwork/editor/`)

- `ArtworkCanvasStage.tsx` — single Konva Stage rendering all layouts as Group children. Each group: `ArtworkBoardBackground` + layers + `ArtworkMultiSelectionChrome` (active layout only). Stage scale=1, zoom via CSS.
- `ArtworkBoardBackground.tsx` — Konva Rect replacing old HTML board surface. Handles click/drag/context-menu. `hitFunc` for full-rect hit area. Parent = layout Group (not Layer).
- `ArtworkBoardCard.tsx` — HTML chrome overlay (`pointer-events: none`). Renders hover zones, title, edge controls, selection chrome, textarea, warp toolbar. Title drag via `useArtworkLayoutDrag`.
- `ArtworkBoardTitle.tsx` — editable title (`pointer-events-auto`). Double-click → input. Commit via `sanitizeLayoutTitle`.
- `ArtworkTopNavigation.tsx` — floating header with `EditableCanvasTitle`, size info, Save button.
- `ArtworkLeftPanel.tsx` — vertical tool panel. `[data-panel]` for marquee skip.
- `NewLayoutOnboarding.tsx` — tooltip bubble beside first board, guides edge-button flow.
- `ArtworkCanvasToolbar.tsx`, `ArtworkLayoutToolbar.tsx`, `ArtworkMultiLayoutToolbar.tsx`, `ArtworkLayoutMoreMenu.tsx`, `ArtworkZoomControl.tsx`, `EdgeDot.tsx` — existing toolbars + atoms.

### Hooks (`src/hooks/artwork/`)

- `useArtworkLayout.ts` — pan/zoom camera + viewport event handlers (`onPointerDown/Move/Up`). Owner of `viewportRef`, `camera`, `setCamera`, `isPanning`, plus `fitRect` / `screenToWorld` / `worldToScreen` utilities.
- `useAddNewLayout.ts` — create-layout flow + camera animation (`addNewLayout`, `focusLayout`, `focusLayouts`).
- `useArtworkCanvasToolbar.ts` — zoom percent + zoom-to-fit logic.
- `useArtworkKeyboardShortcuts.ts` — Cmd+Z / Cmd+Shift+Z / Cmd+D / Delete bindings.
- `useArtworkSafeLayouts.ts` — memoize `layoutItems` with normalized title (`Layout #N` fallback).
- `useArtworkBoardDerivations.ts` — memo `activeBoard`, `selectedBoards`, `hasMultiSelection`, `toolbarAnchor` from safeLayoutItems + activeId + selectedIds.
- `useMarqueeSelection.ts` — drag-to-box-select. Skip when target is `HTMLCanvasElement` (Konva shape hit-test via `stage.getIntersection`), `[data-board]`, `[data-panel]`, or `isDisabled`. Returns `selectionRect` + pointer handlers for viewport.
- `useArtworkLayoutPreview.ts` — dashed preview rect on edge button hover. `previewLayout(board, dir)` checks `getBlockedDirections`; `clearLayoutPreview()` resets state.
- `useArtworkLayoutActions.ts` — wraps **"store action → `commitCanvas` → focusLayout"** pattern for `handleCreateLayout` / `handleDelete/Arrange/Duplicate` / `handleUndo/Redo`.
- `useArtworkLayoutOnboarding.ts` — manages `isVisible` + `onboardingLayoutId` + derived `onboardingBoard`. Auto-hides when `safeLayoutItems.length !== 1`.
- `useArtworkCanvasStage.ts` — orchestrator hook for single-Stage. Owns `stageRef`, composes `useArtworkTextEditing` + `useArtworkMeshWarp` (both receive `allLayouts`), `useArtworkLayerDrag`, `useArtworkActiveLayout`. Returns `handleLayerDrop` for cross-layout drops.
- `useArtworkActiveLayout.ts` — finds layout containing primary selected layer across all layouts.

### Personalize mode (image/vector layers)

- Mode = `propertyPanelActiveTab === 'personalize'` + a single selected dynamic/placeholder image or vector layer; resolved by `selectPersonalizeMode` / `useArtworkPersonalizeMode` (`src/hooks/artwork/editor/useArtworkPersonalizeMode.ts`). `selectLayer` keeps the `personalize` tab when switching layers so the canvas click / layer switcher stay in the mode; `Back to design` (`PersonalizeBackButton`) sets the tab back to `design`.
- While active, `ArtworkEditorView` renders only the selected layout (`usePersonalizeVisibleLayouts`), hides the left tool rail/panels, bottom layout strip, board edge controls, layout/object/media toolbars, disables marquee + board clicks, and dims other layers to 40% (`ArtworkBoardGroup dimUnselectedLayers`). `PersonalizeLayerSwitcher` (prev/next + dropdown, icons from `layerTypeIcons.tsx`) floats above the board via `FloatingToolbarShell`.
- Right panel tabs live in `panels/image/*PersonalizeTab.tsx` and `panels/vector/*PersonalizeTab.tsx`, built from `panels/shared/personalize/*` (header toggle, toggle rows with `InfoBubble` hint, collection cards with the eye dropdown, option cards, empty state). Sources come from the layer's chosen library (`config.library.id` via `resolveAssetLibraryId`, colors via `config.fillLibrary.libraryId`), picks are stored in `config.selectedCollections` / `config.colorCollections`; placeholders store `allowUpload`, `applyEffects`/`photoEffects`, `applyTools`/`photoTool`, `allowAdjustColor`.
- Buyer preview (`panels/shared/buyerPreview/`) renders the layout in its own read-only Konva `Stage` (`BuyerPreviewLayoutStage`, `createBuyerPreviewCanvasCtx`, `LayerPreviewContext` keeps hover chrome off) with the selected layer's `src`/`fill` swapped locally — nothing is written to the store. `MediaBuyerPreviewPanel` positions the card and `ArtworkRightPropertyPanels` draws the connector to it.

### Coding rules (artwork editor scope)

- View tuyệt đối không inline `useMemo`/`useCallback` cho derivation hoặc action — thêm hoặc mở rộng hook tương ứng. Pattern "commit + focus" phải đi qua `useArtworkLayoutActions`.
- Component con không tự subscribe store; nhận data + callback qua props từ view. Ngoại lệ: `ArtworkTopNavigation` (đọc store cho title) và toolbar components tự đọc bg config nếu cần.
- Element nào không muốn bị marquee selection bắt → đặt `data-board` (board hit-area) hoặc `data-panel` (UI panel).

## Assets Library (`/assets/*`)

Clipart, vector, font, pattern, color va character dung chung mot bo primitive. Vector/font/pattern render qua view config-driven; clipart/color/character giu view rieng nhung dung cung card, selection va delete confirm.

### Views

- `src/views/assets/{AssetLibrariesView,AssetLibraryView,AssetCollectionView}.tsx` — three levels (libraries → collections → items) driven by a `FolderTreeAsset` config (`src/constants/folderTreeAssets.constant.ts`, type in `src/interfaces/folderTreeAsset.interface.ts`). A new folder-tree asset type is a config entry plus its hooks, not a new view. Tests drive them with `src/views/assets/__tests__/fakeFolderTreeAsset.ts`.
- Own views: `src/views/library/*` (clipart; info panel is store-driven via `clipartStore`), `src/views/color/*`, `src/views/character/*`.

### Shared primitives (`src/components/assets/`, `src/hooks/assets/`)

- `AssetGrid.tsx` — every asset grid: `columns='card'` for folders and collections, `'item'` for items; it owns the 20/8px gaps and the column templates from `assets.constant.ts`. Do not lay a grid out inline.
- `AssetCard.tsx` — every grid card is `AssetCard` + `AssetCardMedia` + `AssetCardFooter`. The title is the card's primary control: `href` → Next `<Link prefetch={false}>`, `onPress` → `<button>`, neither → plain text (items with no page of their own). Clicks elsewhere on the card are forwarded to the title unless they come from a nested control or a portal; in selection mode the card toggles instead. Media aspects are named (`folder` 202/179, `collection` 202/172, `square`); never inline `aspectRatio`.
- `useCardMovePopover.ts` — the per-card Move popover (open, picked target, anchor ref; closes only when `onMove` resolves `true`). Pass `move: CardMove` to a card; Move is hidden when absent.
- `useAssetBulkSelection.ts` + `AssetSelectionFooter.tsx` — a grid's picks (`cardSelection(id)` for each card, `exit()` to leave) and the upload list + selection toolbar + floating move panel under it. The footer leaves the selection once a move lands; pass `onRemoved: selection.exit` to deletes so a confirmed bulk delete leaves too.
- `useConfirmDelete.tsx` — every delete dialog. `description` may be rich (bold name) and `usage` shows where the asset is used (clipart). Do not call `useDeleteModal().handleOpen` from asset screens.
- `AssetInfoPanel*` — the detail column. Thumbnail props are one `thumbnail` object; the pencil only shows when `thumbnail.onSave` exists. State lives in `useAssetInfoPanel.ts`.
- `AssetPageFrame.tsx` — page shell: sr-only `<h1>` from the breadcrumb trail, search/sort/view/actions row, footer and aside slots. `AssetUploadActions.tsx` is the Info + Add toolbar for upload screens.

### Coding rules (assets scope)

- Menu rows without an `onAction` are dropped by `CardActionsMenu`, so pass `undefined` rather than a no-op to hide an action (e.g. Change thumbnail without a save handler).
- Card controls stay reachable by keyboard: no `invisible` on hover-revealed controls (use opacity + `group-focus-within`), and icon-only controls use `IconButton` with `aria-label`.

## Plugins Page (`/plugins`, `src/views/plugins/PluginsView.tsx`)

Spec: `tasks/spec-plugins-page.md`. Hai tab: Installed (plugin cua shop) va My requests; nut Upload version / Request a plugin mo dialog tren ca hai tab.

| File | Vai tro |
|---|---|
| `src/components/plugins/PluginList.tsx`, `PluginCard.tsx`, `PluginIcon.tsx` | Tab Installed: loading/loi+Retry/rong/luoi. Card mo `PluginVersionsDialog` (version moi nhat truoc, chi doc). |
| `src/components/plugins/UploadPluginVersionModal.tsx`, `PluginFileField.tsx` | Upload version: chon manifest/bundle/icon (kiem duoi + kich thuoc bang `validateUploadFile` voi kind `plugin_bundle`/`plugin_icon`), roi `checkPluginUpload` (`src/lib/plugins/`) truoc khi stage. Dong dialog = abort upload. |
| `src/components/plugins/PluginRequestModal.tsx`, `ReferenceImagesField.tsx` | Form request (react-hook-form + `Form*Input`), toi da 5 anh tham khao. |
| `src/components/plugins/PluginRequestList.tsx`, `PluginRequestDetail.tsx`, `PluginRequestStatusBadge.tsx` | Tab My requests + chi tiet chi doc. |
| `src/lib/services/runtimePlugin.service.ts` | List/versions/upload + `uploadErrorMessage` (400/403/409/413). Hook: `src/hooks/plugins/`. |
| `src/lib/services/pluginRequest.service.ts` | `PluginRequestApi`. Backend CHUA co endpoint: `localPluginRequestApi` luu localStorage theo shop, khong upload anh. Khi co API thi chi doi `pluginRequestApi`. |

- `PluginsView` tang `key` cua dialog Upload/Request moi lan mo: moi lan mo la mot instance moi, nen dialog KHONG tu reset state khi dong (reset luc dong lam form trong tron trong luc dialog mo dan). Dong dialog upload van abort request dang chay.
- Hai mutation dung `mutationKey` co `'no-message'`: dialog tu hien ket qua, khong de toast chung cua `RootProvider` hien trung.
- Trang nay chi quan ly plugin; nap plugin vao editor van la `src/lib/artwork/runtimePlugins/` (xem `runtime-layer-plugins.md`).

## Artwork Panel Shared Pieces (`src/components/artwork/editor/panels/shared/`)

Dung chung cho QR, Crossword, Word Search (tach tu QR/Crossword). Khong viet lai picker, tag input hay hang mau trong plugin.

| File | Vai tro |
|---|---|
| `tilePicker/StyleTilePicker.tsx` (default) | Popover "Choose ..." dock ben trai panel: Recently used, "View all", va danh sach day du (caller dat `title`/`allTitle`). Props chinh: `storageKey`, `options`, `renderTile`. Chon style thi ap dung va giu picker mo. |
| `tilePicker/TilePickerParts.tsx` | Cac mau nho: `TilePickerHeader`, `TilePickerTitle`, `TilePickerSectionHeader` (co "View all"), `TilePickerTileGrid` (`large` = luoi 2 cot), kieu `PickerTile`. |
| `tilePicker/TilePickerTrigger.tsx` (default) | Field mo picker dock, cung style voi Select trigger trong panel. |
| `WordTagInput.tsx` (default) | Input dang tag: chip xoa duoc, o nhap, dong loi/goi y. Chi trinh bay: caller giu state, validate va handler key/paste/composition. |
| `SolidColorPickerField.tsx` (default) | Hang mau solid (swatch, hex, opacity), mo panel "Choose color" chi solid. |

### Hook: `src/hooks/editor/useRecentChoices.ts`

- `useRecentChoices<T>(storageKey, isValid, keyOf)` tra ve `{ recent, push }`.
- Luu localStorage theo trinh duyet, moi nhat truoc, toi da 12, khu trung theo `keyOf`. Muc khong qua `isValid` khi tai (format cu, style da xoa) bi bo. Mirror `useRecentColors`.
- Dung boi `StyleTilePicker` va `useRecentQrcodeIcons` (QR).

## Other Component Directories

- `src/components/system/` — design system (30+ components dùng chung). Accessibility rule for React Aria wrappers: `Select` / `Slider` phải luôn có accessible name qua visible `label`, hoặc explicit `aria-label` / `aria-labelledby` khi UI đặt text label ở ngoài wrapper. Shared wrappers currently provide fallback `aria-label`, nhưng call site nên truyền explicit name cho các control không render `Label` bên trong.
- `src/components/common/` — shared components
  - `LabeledNumberInput.tsx` — number input with local string state; clearing the field defaults to `min` or 1 on blur, or stays empty and calls `onClear` when `allowEmpty` is set (dùng cho field optional như Min/Max size của scale-text, hiển thị `placeholder='Auto'` khi `value={null}`)
- `src/components/sidebar/` — sidebar panels
- `src/components/modal/` — modal dialogs
