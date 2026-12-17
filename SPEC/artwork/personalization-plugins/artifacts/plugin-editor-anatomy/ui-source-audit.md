# Kiểm toán nguồn UI — Editor shell & Personalize (Dynamic Image)

Mục đích: xác định **UI thật** của Artwork Editor trong `FE-build` để phục dựng artifact `plugin-editor-anatomy` đúng shell (top bar, left rail, tool panel, canvas, property panel, Personalize), bỏ hẳn "UI chân dung tự chế".

- Nguồn đọc: `FE-build` tại commit `1b520125` (nhánh `main`, không sửa gì).
- Ảnh nguồn đối chiếu: `.planning/artwork-editor-verification/evidence/runtime-baseline/two-layout-text.png`, `layout-selected.png`, `new-artwork-editor.png`.
- Dev server FE **không chạy** trên máy này (cổng 3000 thuộc project khác), nên toàn bộ kết luận lấy từ mã nguồn + 3 ảnh runtime nói trên.
- Mọi kích thước dưới đây quy đổi từ Tailwind: `w-17.5` = 70px, `w-15.5` = 62px, `left-23` = 92px, `top-20` = 80px, `h-16` = 64px, `size-6` = 24px (1 đơn vị = 4px).

## 0. Kết luận ngắn — bản hiện tại lệch ở đâu

| # | Hiện trạng artifact | Nguồn thật | Bằng chứng |
|---|---|---|---|
| 1 | Editor là **một card có viền**, header 64px dính liền, grid `80px / 1fr / 320px`, chia cột bằng `border-right` | Editor là **các panel nổi rời** trên nền canvas `#f7f8f9`, không có khung bao, không có đường kẻ chia cột; rail và panel đặt tuyệt đối theo offset 16/80px | `docs/artifacts/plugin-editor-anatomy/build.mjs:20`, `docs/artifacts/plugin-editor-anatomy/style.css:254-300` so với `FE-build/src/components/editor/EditorCanvasHeader.tsx:12-16`, `FE-build/src/components/artwork/editor/shell/leftPanel/ArtworkLeftPanel.tsx:15-18` |
| 2 | Rail trái là danh sách "Tóc / Mũ" tự đặt | Rail trái là **7 tool cố định** Text, Image, Vector, More, Object, Styles, Layer — màu icon + nhãn 10px, chia 3 nhóm bằng `hr` | `FE-build/src/constants/artworkEditor.constants.ts:59-71` |
| 3 | Không có trạng thái Personalize mode | Vào tab Personalize trên một layer media: **ẩn rail trái + tool panel + bottom layout bar**, hiện nút "Back to design" và overlay "Buyer preview" ngay trên canvas | `FE-build/src/views/artwork/ArtworkEditorView.tsx:847-856`, `:869-874`, `:884-897` |
| 4 | Panel phải tự vẽ header có nút X | Panel thật **không có nút X**; chỉ có title 12px semibold + SegmentedTab Design/Personalize | `FE-build/src/components/artwork/editor/panels/shared/PropertyPanelShell.tsx:42-64` |
| 5 | Nút bật/tắt to bản | Toggle thật 28×16, thumb 12px, đường chạy 12px | `FE-build/src/styles/system/Toggle.module.css:17-20`, `:48-51` |
| 6 | Canvas có nền trơn | Canvas có **checkerboard 10px** (`#FFFFFF`/`#EFEFEF`) do Konva vẽ, chỉ khi layout background = transparent | `FE-build/src/lib/artwork/transparencyPattern.ts:18-25`, `:86-95` |

## 1. Bản đồ shell (thứ tự lớp + hình học)

Toàn màn hình: `<main class="h-screen overflow-hidden">` — `FE-build/src/components/editor/EditorCanvasLayout.tsx:12-14`.

| Lớp | Vị trí | Kích thước | z | Component | Bằng chứng |
|---|---|---|---|---|---|
| Canvas body (nền) | `relative flex-1` | toàn màn hình | — | `EditorCanvasBody` | `EditorCanvasLayout.tsx:16-27` |
| Top bar nổi | `absolute left-0 top-0 px-4` | cao **72px**, rộng 100% | 30 | `EditorCanvasHeader floating` | `EditorCanvasHeader.tsx:12-13` |
| Rail trái | `absolute left-4 top-20` | rộng **70px** | 20 | `ArtworkLeftPanel` | `ArtworkLeftPanel.tsx:15-18` |
| Tool panel (Text/Image…) | `absolute left-23 top-20` | rộng **262px** (`panel-width-260`) | 20 | `ArtworkLeftToolPanels` → `AssetPresetPanel` | `ArtworkLeftToolPanels.tsx:22`, `AssetPresetPanel.tsx:56-62`, `styles/editor-utilities.css:9-12` |
| Property panel phải | `absolute right-4 top-20` | rộng **273px**, cao `calc(100vh - 96px)` | 20 | `PropertyPanelShell` | `PropertyPanelShell.tsx:13-16`, `styles/editor-utilities.css:1-3`, `:14-16` |
| Buyer preview (chỉ personal) | overlay trên canvas, kéo được | thẻ trắng + cột chọn 276px | 10 | `MediaBuyerPreviewPanel` → `BuyerPreviewCard` | `buyerPreview/MediaBuyerPreviewPanel.tsx:31-49`, `BuyerPreviewCard.tsx:19-36` |
| Layout toolbar (nổi trên canvas) | giữa trên | cao **48px** | — | `ArtworkLayoutToolbar` | `ArtworkLayoutToolbar.tsx:177` |
| Bottom layout bar | `bottom-24 left-1/2` | rộng tối đa 500px | 30 | `CanvasBottomBar` | `ArtworkEditorView.tsx:879-888` |
| Canvas toolbar | `bottom-5 left-1/2` | cao ~40px (p-2 + 24) | 30 | `CanvasToolbar` | `ArtworkEditorView.tsx:891-905`, `CanvasToolbar.tsx:54-57` |
| "Back to design" | `bottom-17 left-1/2` | `Button size=small` = 32px | 30 | `PersonalizeBackButton` | `PersonalizeBackButton.tsx:7-21`, `Button.module.css:79-81` |

Ghi chú: rail kết thúc ở `x = 16 + 70 = 86`; tool panel bắt đầu ở `92` → khe **6px**. Property panel bắt đầu từ `x = viewport - 16 - 273`.

## 2. Top bar

Cấu trúc `ArtworkTopNavigation` (`FE-build/src/components/artwork/editor/shell/topBar/ArtworkTopNavigation.tsx:88-116`):

1. **Pill tên Artwork** (`EditableCanvasTitle`) — `inline-flex items-center gap-2 rounded-xl border px-2 py-1 max-w-[250px]`.
   - Logo button 32×32, `rounded-lg`, hover nền xám; SVG `logo-mini.svg` vẽ 28×16 (`h-4 w-7`), một nét, màu `#18181B`.
   - Vách chia `h-4 w-px` màu `#e4e4e7`.
   - Tên: `text-xs font-medium` `#18181b`, truncate; click để sửa tại chỗ (Enter lưu, Esc huỷ, rỗng thì quay lại tên cũ).
   - Bằng chứng: `EditableCanvasTitle.tsx:16-20`, `:99-105`, `:139-147`, `FE-build/src/assets/images/logo-mini.svg:1`.
2. **Menu Pages** — pill `rounded-xl border p-3`, icon `Copy` 16 + nhãn `Pages N` (t12-medium).
   - Bằng chứng: `shell/topBar/pages/ArtworkPagesMenu.tsx:49-58`.
3. **Chip kích thước** — hộp `rounded-xl border p-2`, bên trong button `px-2 py-1`, icon `Scaling` 16 màu `#52525b`, nhãn `{W} x {H} (px)` `text-xs font-medium` `#18181b`.
   - Bằng chứng: `ArtworkTopNavigation.tsx:92-104`.
4. **Save** — `Button variant=fill color=primary size=medium` → cao **40px**, nền `#eb2f96`, chữ trắng; nhãn đổi thành `Saving…` khi đang lưu, disabled khi `isSaving || isSaveDisabled`.
   - Bằng chứng: `ArtworkTopNavigation.tsx:105-114`, `styles/system/Button.module.css:61-67`.

Sai lệch đáng chú ý: ảnh runtime `two-layout-text.png` có **icon bút chì** trước tên Artwork, nhưng mã hiện tại **không có** (`EditableCanvasTitle.tsx` không import icon nào). Ảnh đó chụp từ build cũ hơn (`git log` của file: `8d01b0c7 feat: update ui for title canvas`). Khi phục dựng, **theo mã**, không thêm bút chì.

## 3. Rail trái (7 tool)

`FE-build/src/components/artwork/editor/shell/leftPanel/ArtworkLeftPanel.tsx:15-49`:

- Vỏ: `aside absolute left-4 top-20 w-17.5` → khung trong `flex flex-col items-center gap-3 rounded-xl border px-1 py-2` (nền `#ffffff`, viền `#e4e4e7`, bán kính 12px).
- Nhóm: `flex flex-col items-center gap-4`; giữa các nhóm là `<hr class="h-px w-full bg-(--background-neutral-medium)">`.
- Nút: `w-15.5` (**62px**), `flex-col gap-1.5 rounded-xl px-2 py-2`; icon **20px, stroke 1.8**; nhãn `t10-medium` (10px/12px, 500).
- Chọn: `bg-(--background-primary-subtle)` = `#fdeaf4`, icon+nhãn `--content-primary-default` = `#eb2f96`. Không chọn: `#52525b`, hover nền `#f4f4f5`.
- Nhãn + icon (`FE-build/src/constants/artworkEditor.constants.ts:59-71`):

| Nhóm | Nhãn | Icon lucide | Ghi chú trạng thái |
|---|---|---|---|
| 1 | Text | `Type` | mở tool panel Text |
| 1 | Image | `ImagePlus` | mở tool panel Image |
| 1 | Vector | `Flower` | |
| 1 | More | `CirclePlus` | |
| 2 | Object | `Smile` | |
| 2 | Styles | `SwatchBook` | |
| 3 | Layer | `Layers` | |

Bằng chứng ảnh: `runtime-baseline/two-layout-text.png` (Text đang chọn → nền hồng nhạt, chữ hồng) và `layout-selected.png` (không chọn tool nào).

## 4. Tool panel 262px

- Vỏ panel: `panel-width-260` (262px để lòng đúng 260px sau 2 viền) + `rounded-xl border` + `editor-side-panel-height` (đang chọn ảnh) hoặc `editor-side-panel-max-height`.
  - `AssetPresetPanel.tsx:56-62`, `styles/editor-utilities.css:9-16`.
- Header (`PresetPanelHeader`): `flex flex-col gap-3 px-4 pt-5`; hàng tiêu đề `h-6`, title 12px semibold `#52525b`, nút X `size-6 rounded` với icon `X` 16.
  - `PresetPanelHeader.tsx:42-60`.
- Với tool Image, panel ở chế độ thường hiện 2 thẻ preset: **"Add Dynamic Image"** và **"Add Image Placeholder"** (icon là PNG 48×48), header title `Image`.
  - `panels/presets/image/ImagePresetPanel.tsx:19-31`, `:53-98`.
- Khi bấm "Add Dynamic Image" → panel chuyển sang chế độ chọn: title **"Choose image"** (`chooseTitle`), search hiện ra.
  - `AssetPresetPanel.tsx:63-70`, `ImagePresetPanel.tsx:24`, `AssetChooserView.tsx:66-89`.

## 5. Canvas

- Board title: text 12px/16 `font-medium`, đặt ở `left: 64`, `top: 64 - 28/zoom` trong hệ toạ độ board (bù zoom), màu **`#1188ff`** khi là layout đang chọn, **`#52525b`** khi không; có thể sửa tại chỗ.
  - `FE-build/src/components/artwork/editor/canvas/ArtworkBoardTitle.tsx:62-70`, `:103-116`.
- Checkerboard nền trong suốt: ô 10px, xen `#FFFFFF` / `#EFEFEF`.
  - `FE-build/src/lib/artwork/transparencyPattern.ts:18-25`.
- Trong ảnh runtime, vùng canvas dùng `#f7f8f9` (`--background-common-canvas`) — `FE-build/src/styles/tokens.css:230`.

## 6. Property panel phải (273px)

`PropertyPanelShell.tsx:13-64`:

```
aside  panel-width-273  absolute right-4 top-20 z-20
       flex flex-col overflow-hidden rounded-2xl border bg-(--background-common-surface)
       height: calc(100vh - 96px)
├─ div px-4 pb-4 pt-5      → title t12-semibold, màu #52525b
├─ div px-4                → SegmentedTab fullWidth size=small
├─ Divider my-5            → 1px #e4e4e7, cách trên/dưới 20px
└─ div flex-col gap-5 overflow-y-auto pb-4  → nội dung tab
```

- Tab: `Design` | `Personalize` (`FE-build/src/constants/artwork.constants.ts:177-180`), mặc định `design` (`PropertyPanelShell.tsx:32-33`).
- SegmentedTab thật (`styles/system/SegmentedTab.module.css:1-11`, `:48-66`, `:74-90`):
  - danh sách: `gap 8px, padding 4px, radius 12px, background rgb(244,244,245), border 1px`;
  - tab `small`: cao **24px**, padding `4px 12px`, radius 8px, chữ 12px/16 medium;
  - pill tab đang chọn: nền trắng, `box-shadow 0 1px 2px rgba(0,0,0,.06)`, chữ `#18181b`.
- Title theo loại layer (`panels/image/index.tsx:13-17`): `Image` / `Image placeholder` / **`Dynamic image`** (chữ thường "image").
- Nội dung Design của Dynamic Image: mục **Transform** (kèm `px`), rồi mục **Appearances** (Opacity + Blending mode).
  - `panels/image/ImageDesignTab.tsx:37-49`, `panels/shared/index.tsx:110-122` (section: `flex flex-col gap-4 px-4`, title `t12-semibold` + phụ đề `t10-medium`).
- Panel **không có** nút đóng.

## 7. Thanh công cụ dưới canvas

- `CanvasToolbar` (`FE-build/src/components/common/CanvasToolbar.tsx:54-111`): hộp `rounded-xl border p-2` nền trắng, `gap-2`, shadow elevation bottom 100.
  - Nút tool 24×24 (`h-6 w-6`, radius 12), icon 16: `MousePointer` "Select (V)" — **Select/Hand dùng chung kiểu "không chọn = #52525b"**, đang chọn = nền `#fdeaf4` + icon `#eb2f96`.
  - Vách `h-4 w-px` `#e4e4e7`.
  - `Undo2` "Undo (⌘Z)", `Redo2` "Redo (⌘⇧Z)": `h-6 w-6 rounded-full`, disabled `opacity-50`.
  - Zoom: chữ 12px **bold** `#52525b` + `ChevronDown` 16, padding `px-2 py-1`; menu mở lên trên, item "Zoom to fit" + các mức %.
  - `HelpMenu` (icon `CircleHelp`).
  - Bằng chứng: `CanvasToolbar.tsx:17-25`, `:80-110`, `ZoomControl.tsx:51-60`, `:62-80`.
- Layout toolbar nổi phía trên canvas: `ToolbarSurface` = `rounded-2xl bg-surface shadow-elevation` cao 48 px-2; nút `ToolbarButton` icon 20: `FilePlus` "Create new layout", `PencilLine` "Rename layout", swatch + `ChevronDown` "Background color", vách `h-6 w-px`, `Trash` xoá, `Ellipsis` menu.
  - `toolbars/shared/ToolbarSurface.tsx:16-24`, `toolbars/layout/ArtworkLayoutToolbar.tsx:177-231`.

## 8. Personalize mode — trạng thái quan trọng nhất

Điều kiện vào (từ store, không phải nút riêng): `propertyPanelActiveTab === 'personalize'` **và** đang chọn đúng **một** layer media (image dynamic / placeholder / vector dynamic) trên layout không phải canvas.
`FE-build/src/hooks/artwork/editor/useArtworkPersonalizeMode.ts:39-63`.

Khi đang ở Personalize mode (`ArtworkEditorView.tsx:847-874`, `:884-899`):

| Thành phần | Trạng thái |
|---|---|
| Rail trái `ArtworkLeftPanel` | **ẩn** (`{!isPersonalizeMode && …}`) |
| Tool panel `ArtworkLeftToolPanels` | **ẩn** |
| `CanvasBottomBar` (dải layout dưới) | **ẩn** (`hidden`) |
| Undo/Redo | disable (`canUndo && !isPersonalizeMode`) |
| Canvas toolbar dưới | **vẫn hiện** (chỉ undo/redo bị tắt) — `ArtworkEditorView.tsx:893-903` |
| Property panel phải | **giữ nguyên** |
| Nút "Back to design" | hiện, `Button outline neutral small` (32px) nền trắng, ở `bottom-17` (68px) giữa màn hình |
| "Buyer preview" | **tự hiện** khi vào Personalize mode: `MediaBuyerPreviewPanel` mount theo `personalizeMode` (`ArtworkRightPropertyPanels.tsx:63`); overlay nổi trên canvas, kéo được, có nút thông tin. Không có nút bật/tắt trong FE |

Buyer preview (`buyerPreview/BuyerPreviewCard.tsx:19-36`):
- Nhãn `Buyer preview` 12px medium `#52525b` + icon `Info` 12 (tooltip nội dung trong `constants/artworkPersonalize.constants.ts:28-29`).
- Thẻ nội dung: `rounded-2xl bg-white p-4 shadow`, `flex items-start gap-4`.
- Cột lựa chọn: rộng **276px** (`w-69`), `gap-6`, cao tối đa **518px** cuộn dọc (`BuyerPreviewCard.tsx:45-52`, `artworkPersonalize.constants.ts:40`).
- Nội dung dynamic image (`buyerPreview/DynamicMediaBuyerPreview.tsx:45-95`):
  - Stage artwork (`BuyerPreviewLayoutStage`) ở trên;
  - Nếu có **≥ 2** nguồn: lưới nhãn **"Swatch"** (mỗi ô 56×56 `size-14`, p-2, radius 8, chọn = viền 2px `#18181b`, không chọn = viền 1.5px `#e4e4e7`);
  - Rỗng: chữ `No collections selected`;
  - Có nguồn đang chọn: lưới nhãn = **tên collection**, các ảnh 56×56.

## 9. Panel Personalize của Dynamic Image

`panels/image/DynamicImagePersonalizeTab.tsx:8-14` (copy) + `panels/shared/personalize/DynamicMediaPersonalizeTab.tsx:106-129`:

| Phần | Nội dung thật | Kích thước/kiểu |
|---|---|---|
| Header | `Personalize image` + Toggle | tiêu đề 14px semibold `#18181b`; toggle 28×16 |
| Mô tả | `Set up how Buyers can customize this clipart` | 12px regular `#52525b` |
| Nhãn nguồn | `Clipart sources` | 12px semibold `#18181b` |
| Danh sách nguồn | card collection **có sẵn trong library đã gắn với layer**, `gap-3` | xem mục 9.1 |
| Khi toggle tắt | **ẩn toàn bộ** `Clipart sources` | `DynamicMediaPersonalizeTab.tsx:120-129` |
| Chưa có library | empty state: minh hoạ 88px + chữ + nút | `PersonalizeEmptyState.tsx:20-30` |
| Đang tải | 2 skeleton `h-16 rounded-xl` | `CollectionSourcesSection.tsx:39-43` |
| Library rỗng | `No collections in this library yet` 12px medium `#a1a1aa` | `CollectionSourcesSection.tsx:44-47` |

Toggle bật/tắt chuẩn hoá dữ liệu: **cả hai chiều đều reset** `selectedCollections: []` (bật → `allowUpload: true, []`; tắt → `allowUpload: false, []`). Với dynamic image, tắt nghĩa là dùng ảnh thiết kế gốc, không sinh option.
`DynamicMediaPersonalizeTab.tsx:56-66`.

### 9.1 Nguồn là collection có sẵn — KHÔNG có "Add source"

Đây là điểm dễ phục dựng sai nhất (bản prototype cũ có nút Add source):

- `CollectionSourcesSection` chỉ **liệt kê** collection của library đã gắn với layer và cho **tick trực tiếp** từng card; không có nút thêm/bớt nguồn, không có modal thêm nguồn.
  `panels/shared/personalize/DynamicMediaPersonalizeTab.tsx:120-129`, `CollectionSourcesSection.tsx:52-70`.
- Nguồn lấy từ `useCollectionList({ libraryId })` với `limit: 50`, **lọc bỏ collection rỗng** (`itemsCount > 0`), và trả rỗng khi camera đang chạy animation.
  `FE-build/src/hooks/artwork/editor/usePersonalizeSourceCollections.ts:12`, `:39-51`.
- `libraryId` = library gắn trong config của layer (`resolveAssetLibraryId`); `null` → không hiện danh sách nguồn mà hiện empty state.
  `FE-build/src/core/personalization/library.ts:36-38`, `DynamicMediaPersonalizeTab.tsx:87-96`.
- Tick/bỏ tick là **append/remove id** trong `selectedCollections`, giữ thứ tự chọn.
  `FE-build/src/hooks/artwork/editor/useLayerConfigIdList.ts:23-30`.
- Empty state khi `libraryId === null`: minh hoạ + chữ `Choose a clipart from your library to start personalizing.` + nút **`Choose images`** → mở panel chọn ảnh.
  `DynamicImagePersonalizeTab.tsx:8-14`, `DynamicMediaPersonalizeTab.tsx:87-96`, `PersonalizeEmptyState.tsx:20-30`.

Hệ quả cho artifact: luồng chính là **bật/tắt toggle + tick card nguồn**, không phải luồng thêm nguồn.

Card nguồn (`panels/shared/personalize/PersonalizeCollectionCard.tsx:33-72`):

```
div  flex h-16 items-center gap-3 rounded-xl border py-3 pr-2 pl-3   (64px cao)
├─ Checkbox 18×18, radius 6, viền 1.5px #a1a1aa (chọn: nền #eb2f96, dấu Check 12)
├─ CollectionStackThumbnail 60×40  (3 thẻ ảnh xoay 8° / -8° / 0°, shadow 9.8px)
├─ Tên collection: 12px semibold #18181b, truncate (bấm = chọn/bỏ)
└─ IconButton 24 × Eye 16 (#52525b)  → mở popover xem trước
```

- Toàn bộ hàng cũng click được để chọn (click vào chính hàng).
- Stack thumbnail: khung `h-10 w-15` (60×40), ảnh `object-contain p-1`.
  `CollectionStackThumbnail.tsx:4-47`.
- Popover xem trước (`CollectionItemsDropdown.tsx:96-135`): rộng **261px** (`w-65.25`), header `p-4` có tên collection + X, danh sách item `p-2`, mỗi dòng `rounded-lg p-2` gồm tile 60×60 (viền 1.5px, ảnh 45×45) + tên 12px medium; rỗng: `No items in this collection yet`.
- Checkbox/IconButton kích thước: `styles/system/Checkbox.module.css:18-24`, `styles/system/IconButton.module.css:38-41`.

## 10. Panel chọn ảnh (`Choose image`) — chỉ để chọn/thay ảnh gốc

Đây **không** phải nơi thêm nguồn personalize. Đường vào duy nhất trong luồng dynamic image: từ empty state `Choose images` khi layer chưa gắn library, hoặc thao tác thay ảnh của layer (`openAssetChooserForLayer`).
`DynamicMediaPersonalizeTab.tsx:67-72`, `:87-96`, `FE-build/src/lib/artwork/openAssetChooserForLayer.ts`.

Không có modal trung tâm: panel chọn ảnh là **tool panel 262px** (`AssetPresetPanel.tsx:56-77`), với 3 cấp điều hướng (`AssetChooserView.tsx:62-118`):

| Cấp | Tiêu đề | Ô tìm kiếm | Nội dung |
|---|---|---|---|
| root | `Choose image` | `Search all libraries...` | lưới 2 cột thư viện, `px-2.5 py-4`, `gap-x-2 gap-y-4`; rỗng: `Create your first library to get started.` + nút `Go to library` |
| library | `Choose image` (giữ) | `Search in this library...` | các dải collection: tiêu đề 12px semibold + link `View all` 12px medium; mỗi dải là hàng cuộn ngang tile **64×64**, gap 8, 3 tile/lượt; có mũi tên phải khi tràn |
| collection | `Choose image` (giữ) | `Search in this collection...` | lưới 2 cột tile 64×64 (`px-4 py-2.5`, `gap-x-3 gap-y-5`) |

- Header: `PresetPanelHeader` + `Divider`; search `size=small` cao **36px** (`styles/system/SearchField.module.css:38-42`).
- Tile size: `ITEM_TILE_SIZE = 64`, `ITEM_TILE_GAP = 8` (`assetChooser/AssetChooserCards.tsx:32-33`).
- Bằng chứng dải collection: `CollectionStrip.tsx:128-178` (`View all`, nút cuối `size-8` + `ArrowRight` 15.36, overlay mũi tên trái/phải).

## 11. Token màu / typography / bán kính

| Token | Sáng | Tối | Dùng ở |
|---|---|---|---|
| `--background-common-canvas` | `#f7f8f9` | `#18181b` | nền canvas |
| `--background-common-surface` | `#ffffff` | `#212124` | mọi panel |
| `--content-neutral-strong` | `#18181b` | `#f4f4f5` | tiêu đề, tên |
| `--content-neutral-medium` | `#52525b` | `#a1a1aa` | nhãn phụ, icon |
| `--content-neutral-light` | `#a1a1aa` | `#71717a` | placeholder, disabled |
| `--border-neutral-light` | `#e4e4e7` | `#303032` | viền panel/card |
| `--background-primary-subtle` | `#fdeaf4` | `#331029` | nền tool đang chọn |
| `--content-primary-default` | `#eb2f96` | `#f382c0` | icon/chữ nhấn, Save |
| `--background-primary-default` | `#eb2f96` | `#eb2f96` | nền Save/checkbox |
| `--background-neutral-light` | `#f4f4f5` | — | hover |
| `--border-neutral-medium-selected` | `#18181b` | `#18181b` | viền ảnh đang chọn trong buyer preview |

Bằng chứng: `FE-build/src/styles/tokens.css:208-212`, `:230`, `:247-255`, `:305-306`, `:447-448`, `:489-493`, `:511-539`, `:589-604`.

Typography (Inter, fallback hệ thống): `t10-medium` 500 10/12; `t12-regular` 400 12/16; `t12-medium` 500 12/16; `t12-semibold` 600 12/16; `t14-semibold` 600 14/20.
`FE-build/src/styles/tokens.css:362-371`.
Bán kính: `--radius-8: 8px`, `--radius-12: 12px`; panel phải dùng `rounded-2xl` = 16px.

Font thật là **Inter**; artifact offline không có file font → dùng `"Inter", "Helvetica Neue", Arial, sans-serif` và ghi rõ khác biệt.

## 12. Icon (lucide-react v0.577.0, có trong `FE-build/node_modules`)

| Vai trò | Icon | Size | Stroke |
|---|---|---|---|
| Rail: Text / Image / Vector / More / Object / Styles / Layer | `Type`, `ImagePlus`, `Flower`, `CirclePlus`, `Smile`, `SwatchBook`, `Layers` | 20 | 1.8 |
| Chip kích thước | `Scaling` | 16 | mặc định |
| Menu Pages | `Copy` | 16 | mặc định |
| Đóng panel | `X` | 16 | mặc định |
| Canvas tool | `MousePointer`, `Hand` | 16 | mặc định |
| Undo/Redo | `Undo2`, `Redo2` | 16 | mặc định |
| Zoom | `ChevronDown` | 16 | mặc định |
| Trợ giúp | `CircleHelp` | 16 | mặc định |
| Xem trước nguồn | `Eye` | 16 | mặc định |
| Checkbox chọn | `Check`, `Minus` | 12 | mặc định |
| Modal chọn | `Search`, `ChevronLeft`, `ChevronRight`, `ArrowRight` | 16 / 15.36 | mặc định |
| Layout toolbar | `FilePlus`, `PencilLine`, `Trash`, `Ellipsis` hoặc `EllipsisVertical` | 20 | mặc định |
| Thông tin | `Info` | 12 | mặc định |

Nguồn path SVG: `FE-build/node_modules/lucide-react/dist/esm/icons/*.js` (mỗi file export `__iconNode`), giấy phép ISC.

## 13. Ma trận trạng thái (dùng để dựng module)

| Trạng thái | Biểu hiện thị giác | Bằng chứng |
|---|---|---|
| Tool đang mở | nút rail: nền `#fdeaf4`, icon+chữ `#eb2f96`; tool panel hiện tương ứng | `ArtworkLeftPanel.tsx:36-44` |
| Tool đóng | rail bình thường, không panel con | `ArtworkLeftToolPanels.tsx:22` (panel tự mount) |
| Tab Design | pill trắng ở "Design", body Design | `SegmentedTab.module.css:74-90` |
| Tab Personalize (media) | rail + tool panel + bottom bar ẩn, "Back to design" hiện, buyer preview hiện | `ArtworkEditorView.tsx:847-874` |
| Personalize bật | `Clipart sources` hiện, toggle hồng | `DynamicMediaPersonalizeTab.tsx:113-129` |
| Personalize tắt | chỉ còn header + mô tả | như trên |
| Nguồn đã chọn | checkbox nền `#eb2f96`, dấu check trắng | `Checkbox.module.css:59-67` |
| Nguồn chưa chọn | checkbox viền 1.5px `#a1a1aa` | `Checkbox.module.css:18-24` |
| Nguồn bị lọc bỏ | collection rỗng (`itemsCount = 0`) không xuất hiện trong danh sách | `usePersonalizeSourceCollections.ts:39-47` |
| Chưa gắn library | empty state + nút `Choose images` (mở panel chọn ảnh) | `DynamicMediaPersonalizeTab.tsx:87-96` |
| Bật nhưng chưa tick nguồn | vẫn là **draft hợp lệ**, không modal lỗi; chỉ Publish/Option Set bị chặn | `DynamicMediaPersonalizeTab.tsx:56-66` (reset `[]`), `CollectionSourcesSection.tsx:52-70` (không có validate) |
| Đang lưu | Save hiện `Saving…`, disabled | `ArtworkTopNavigation.tsx:109-112` |
| Zoom menu | menu nổi lên trên `min-w-40` | `ZoomControl.tsx:62-80` |

## 14. Asset phù hợp trong `assets/`

117 PNG nền trong suốt: 60 file 100×100, 57 file 200×200, tên `swatch image style (N).png` (N = 10…125). Bố cục theo dải số thứ tự:

| Dải | Nội dung | Dùng cho |
|---|---|---|
| 5–64 | Minh hoạ chó/mèo (clipart thú cưng) | không dùng trong luồng chính |
| 65–79 | Kiểu tóc (blond, swoop, bob…) | **Tóc ngắn** — nguồn chính |
| 80–83 | (kiểm tra khi ghép) | — |
| 84–107 | Đồ uống / ly | không dùng trong luồng chính |
| 108–125 | Kiểu tóc khác (uốn, xoăn, rẽ ngôi) | **Tóc rẽ ngôi** — nguồn phụ (`108` vàng, `109` đen) |

Ảnh đã kiểm: `(65)` tóc vàng, `(66)` tóc đen, `(67)` tóc đỏ, `(68)` tóc xám, `(108)` tóc vàng rẽ ngôi, `(109)` tóc đen rẽ ngôi — PNG nền trong suốt, dùng được cả làm thumbnail lẫn layer Tóc. `(10)`/`(50)` là clipart chó, chỉ để tham chiếu.

Map **chốt** cho tham số `assets` (đã đối chiếu ảnh thật, 5 khoá):

| Khoá | File | Tên hiển thị | Thuộc nguồn | Dùng ở đâu trong UI |
|---|---|---|---|---|
| `hair` | `(65)` | Tóc vàng | ngắn | layer Tóc trên board + thumbnail + item |
| `hairAlt` | `(66)` | Tóc đen | ngắn | stack thumbnail + item |
| `hairShared` | `(68)` | Tóc xám | **ngắn + dài** | minh hoạ ảnh dùng chung giữa hai nguồn |
| `hairLong` | `(108)` | Tóc vàng rẽ ngôi | dài | stack thumbnail + item |
| `hairDark` | `(109)` | Tóc đen rẽ ngôi | dài | item |

Hai collection chốt: `short` = "Tóc ngắn" (`hair`, `hairAlt`, `hairShared`), `long` = "Tóc rẽ ngôi" (`hairLong`, `hairDark`, `hairShared`).
Các dải `5–64` (chó/mèo) và `84–107` (đồ uống) **không dùng** trong luồng chính: đưa clipart khác vào sẽ kéo người xem ra khỏi câu chuyện Dynamic Image tóc.

Kích thước dùng trong artifact: stack thumbnail 60×40 (mini card ~30px), tile popover 60×60 (ảnh 48px), buyer preview 56×56 (ảnh 40px), layer Tóc trên board 240×180. Dùng bản 200×200 cho board, 100×100 cho thumbnail.

## 15. Ảnh nguồn (đối chiếu, không phải asset sản phẩm)

| Ảnh | Nội dung | Ghi chú |
|---|---|---|
| `.planning/artwork-editor-verification/evidence/runtime-baseline/two-layout-text.png` | Editor đầy đủ: top bar, rail, tool panel Text, canvas có checkerboard + layer text đang chọn, panel phải tab Design | Có icon bút chì ở title (build cũ) — không theo |
| `…/layout-selected.png` | Editor trống + layout toolbar "Create new layout / Rename layout / Background color" | Xác nhận layout toolbar và trạng thái không chọn tool |
| `…/new-artwork-editor.png` | Editor trống, chỉ rail + canvas | Xác nhận nền canvas và khoảng cách panel |
| `git show 8380ba0:docs/artifacts/plugin-editor-anatomy/shots/layers-desktop.png` | Bản "exploded stack" 5 lớp trước đây | Chỉ tham chiếu **bố cục exploded**, phần UI bên trong là wireframe tự vẽ, phải thay bằng shell thật |
| `git show 8380ba0:docs/artifacts/plugin-editor-anatomy/anatomy.css` (dòng 34, 42, 60, 69) | Hình học exploded: `.anatomy-viewport`, `.exploded-drawing` cao 1060, `.stack-world`, `.anatomy-plane` (620×166, `rotateX(28deg) rotateZ(-9deg)`, lệch 15px/lớp theo `--spread`) | Giữ nguyên ngôn ngữ "bóc lớp" này |

## 16. Giới hạn phục dựng (không thể đúng 100% trong HTML tĩnh)

| Hạng mục | Thực tế | Cách xử lý trong artifact |
|---|---|---|
| Checkerboard | Konva vẽ canvas pattern 10px, bù theo zoom | `repeating-conic-gradient` 10px, hai màu đúng `#fff`/`#efefef` |
| Pill tab trượt | `motion` layout animation | transition CSS 150ms, không cần spring |
| Board title bù zoom | toạ độ chia theo `zoom` | đặt tĩnh ở offset tương đương zoom 100% |
| Canvas thật | Konva stage, zoom 1324% trong ảnh | khung tĩnh, zoom hiển thị "100%" (ghi rõ là mô phỏng) |
| Font | Inter | fallback `Helvetica Neue/Arial`; ghi chú trong README |
| Dải layout dưới (Swiper) | Swiper + thumbnail 64px | không cần cho luồng Plugin; có thể bỏ |

## 17. Module đã dựng: `editor-ui.mjs` + `editor-ui.css`

### API — chỉ renderer

```js
import { editorMarkup, editorUiPreserveFocus, EDITOR_UI_INITIAL, EDITOR_UI_SOURCES, EDITOR_UI_ITEM_NAMES } from "./editor-ui.mjs";

root.innerHTML = editorMarkup(assets, state);   // assets = {hair, hairAlt, hairShared, hairLong, hairDark} (dataURL)
```

Module **không** chuyển trạng thái: parent sở hữu `editor-model.mjs` và gọi `editorMarkup` trực tiếp với state đó. Chỉ có một helper DOM:

```js
editorUiPreserveFocus(root, () => { root.innerHTML = editorMarkup(assets, state); });
```

`EDITOR_UI_INITIAL` (giá trị renderer đọc, không phải state nghiệp vụ):

```js
{
  tab: "personalize",       // 'design' | 'personalize'
  panelOpen: true,          // property panel 273px + selected
  presetOpen: false,        // tool panel 262px trái
  preset: "image",          // tool đang mở: image | text | vector | more | object | styles | layer
  panelView: "presets",     // 'presets' | 'chooser'
  selected: "dynamic-image",// null/false → ẩn property panel
  enabled: true,
  sourceIds: ["short"],
  opacity: 100,
  buyerPreview: false,      // chỉ field này quyết định overlay buyer preview
  demoPreviewToggle: false, // true → hiện nút demo "Buyer preview" (FE không có nút này)
  previewSource: null,      // id nguồn đang mở popover
  buyerAsset: "",           // ảnh buyer đang thử; rỗng thì sân khấu trống
  activeSource: "",         // nguồn đang xem trong buyer preview
  lastValidGraphic: null,   // ảnh đã áp gần nhất → ảnh trên board
  assetKey: "hair",         // fallback khi chưa có lastValidGraphic
  validationState: "valid", // 'invalid' → buyer preview không vẽ ảnh
  saved: false,             // Saved trong top bar
  unbound: false,           // true → empty state "Choose images"
  undo: [],                 // chỉ đọc để bật/tắt nút Undo
}
```

### Hành động (`data-ui-action`) — renderer chỉ phát ra, parent quyết định

| Action | Payload | Ý nghĩa |
|---|---|---|
| `tab-design` / `tab-personalize` | — | đổi tab trong property panel |
| `toggle-personalize` | — | công tắc Personalize image (model tự reset `sourceIds`) |
| `choose-source` | `data-source-id` | tick/bỏ tick collection; **cả hàng là vùng bấm** |
| `open-preview` / `close-preview` | `data-source-id` | popover 261px của nút mắt |
| `buyer-source` | `data-ui-payload` | đổi nguồn đang xem trong buyer preview (Swatch); parent cập nhật `activeSource` và xoá `buyerAsset` không còn hợp lệ |
| `buyer-asset` | `data-ui-payload` (khoá asset) | **chỉ** đổi ảnh trong buyer preview, không đổi layer Tóc |
| `open-preset` | `data-ui-payload` luôn là `"image"` | mở tool panel Image (`presetOpen`). **Chỉ** nút Image phát action này |
| `close-preset` | — | đóng **tool panel trái**; không đụng property panel |
| `deselect` | — | bấm vùng trống trên board → bỏ chọn lớp (property panel ẩn). FE: `ArtworkBoardBackground` gọi `setActiveLayoutId` để xoá layer đang chọn; property panel **không** có nút X nên đây là đường duy nhất |
| `opacity` | giá trị input | 0–100 |
| `save` | — | parent đặt `saved` khi xong; renderer chỉ hiện `Save` / `Saving…` / `Saved` |
| `undo` | — | lùi 1 bước; nút tắt khi `undo.length === 0` **hoặc** đang ở Personalize (FE: `canUndo && !isPersonalizeMode`) |
| `toggle-buyer-preview` | — | chỉ xuất hiện khi `demoPreviewToggle: true` (control demo, không phải UI của FE) |
| `add-source` | — | chỉ ở empty state `unbound`; mở panel `Choose image` |

Không còn `close-panel` / `open-panel` / `save-done` / `add-source`-như-flow: việc chuyển trạng thái nằm ở model parent.

### Quy tắc buyer preview (sau audit model)

1. Overlay chỉ render khi `state.buyerPreview` — không tự bật.
2. `buyerAsset` rỗng → sân khấu **trống**; không mượn ảnh thiết kế hay ảnh đầu tiên.
3. **1 nguồn** đã tick → nguồn đó là nguồn đang xem (implicit), ẩn hàng Swatch, hiện thẳng danh sách ảnh.
4. **Nhiều nguồn** → chỉ dùng `state.activeSource` (hoặc nguồn chứa `buyerAsset`). Không có hai thứ đó thì **không chọn nguồn nào**: hàng Swatch vẫn hiện, danh sách ảnh **rỗng**. Không fallback `sources[0]`.
5. `validationState === "invalid"` → không vẽ ảnh dù `buyerAsset` còn giá trị; stage có `data-ui-blocked="true"`. Danh sách option vẫn lấy từ **nguồn draft** đang tick.
6. Ảnh trên board lấy `lastValidGraphic.assetKey || assetKey || "hair"` và gắn vào `#ui-board[data-ui-asset]` — không hardcode `hair`.

### Control ngoài phạm vi → disable thật

Các nút không thuộc luồng Dynamic Image (rail Text/Vector/More/Object/Styles/Layer, align, W/H/R, lock ratio, ảnh preset trong `Choose image`, hand/zoom/help, Pages, size chip, logo, tiêu đề, layout toolbar) được render `disabled aria-disabled="true"` và **không** mang `data-ui-action`. Người xem không bấm được rồi lặng im; trình duyệt cũng không phát sự kiện.

### ID ổn định

`ui-shell`, `ui-topbar`, `ui-rail`, `ui-tool-panel`, `ui-canvas`, `ui-board`, `ui-property-panel`, `ui-tab-design`, `ui-tab-personalize`, `ui-personalize-toggle`, `ui-sources`, `ui-source-short`, `ui-source-long`, `ui-buyer-preview`, `ui-preview-toggle`, `ui-preview-modal`, `ui-save`, `ui-save-status`, `ui-opacity`, `ui-canvas-toolbar`, `ui-layout-toolbar`, `ui-back-to-design`.
(`ui-undo` không tồn tại: nút undo nằm trong `ui-canvas-toolbar` với `data-ui-action="undo"`.)

### Tương thích state của `editor-model.mjs`

`editorMarkup` đọc trực tiếp state model, không cần adapter:

| Field model | Cách dùng |
|---|---|
| `tab`, `panelOpen`, `selected`, `enabled`, `sourceIds`, `opacity` | dùng nguyên |
| `panelOpen` + `selected` | quyết định property panel; `panelOpen` **không** dùng cho tool panel |
| `buyerPreview` | duy nhất quyết định overlay buyer preview |
| `buyerAsset` | ảnh buyer đang thử; `""` → sân khấu trống, không mượn ảnh thiết kế |
| `previewSource` (`''` khi đóng) | mở đúng popover |
| `saved` | nhãn nút Save; view-only không làm đổi giá trị này |
| `undo` | `undo.length` bật/tắt nút Undo |
| `libraryId: null` | empty state `Choose images` |
| `modalOpen: true` | tool panel chế độ `Choose image` |

Đã chạy 41 kiểm tra trên trang dựng từ `editor-model.mjs` + `editorMarkup` (không qua reducer của renderer) — đều đạt.

### Khác biệt có chủ đích so với FE

| Điểm | FE | Module | Lý do |
|---|---|---|---|
| Vào Personalize mode | tự động khi tab Personalize + đúng 1 layer media | cùng điều kiện nhưng state do parent điều khiển | không có store |
| Buyer preview | tự hiện khi vào personalize mode | chỉ hiện khi `state.buyerPreview`; nút bật là control demo tuỳ chọn (`demoPreviewToggle: true`) | model parent quyết định; renderer không tự bật |
| Buyer preview khi chưa chọn ảnh | ẩn layer Tóc trong stage | sân khấu **trống**, tuyệt đối không mượn ảnh thiết kế | giữ đúng nghĩa "chưa có lựa chọn hợp lệ" |
| Nhiều nguồn, chưa chọn nguồn đang xem | FE tự lấy nguồn đầu để hiện danh sách | danh sách **rỗng** cho tới khi có `activeSource` | không đoán ý người xem; parent chỉ định rõ |
| Editor là panel nổi | trên canvas vô hạn | khung cố định 1440×720 | artifact đặt trong trang tài liệu |
| Checkerboard | Konva canvas 10px | `repeating-conic-gradient` 20px (ô 10px) | giữ đúng kích thước ô |
| Font | Inter | Inter → Helvetica/Arial | không nhúng font |
| Nền thumbnail ở theme tối | surface tối | `--ui-thumb: #f4f4f5` | ảnh tóc tối trên nền tối gần như vô hình |

### Kiểm chứng đã chạy

- Đo trong Chrome ở 1440×720: top bar **72px**, rail **70px**, property panel **273×624**, card nguồn **64px**, board 420×420 — khớp `ui-source-audit` và `runtime-baseline`.
- 49 kiểm tra tự động trên trang dựng từ **`editor-model.mjs` + `editorMarkup`** (parent chuyển trạng thái, renderer chỉ vẽ): tab, rail 70, tool panel 262 (mở/đóng bằng `open-preset` / `close-preset`), property 273, `panelOpen` vs `presetOpen` độc lập, `deselect` trên nền board (và click layer không deselect), buyer preview mở/đóng, **stage trống khi `buyerAsset` rỗng**, `buyer-asset` không đổi ảnh Artwork, `Saved` theo `state.saved` và không bị view-only đổi, undo theo `undo.length` + tắt trong Personalize, popover + Escape, không lỗi console.
- 19 kiểm tra ở 390×844 (xem mục 18).
- Ảnh đối chiếu: `two-layout-text.png` (cùng bố cục, cùng token màu `#f7f8f9 / #e4e4e7 / #eb2f96 / #f4f4f5`).
- Ở 390×844: board **342px** (lề 24px hai bên), property panel **390px**, card nguồn **68px**, checkbox **22px**, công tắc **36×20**, không tràn ngang, chữ tiêu đề **15px**.
- 19 kiểm tra ở 390 đều đạt: shell 390, board 342, panel fullwidth, ẩn rail/canvas toolbar, không tràn ngang, chữ 15px, buyer preview 1 nguồn implicit, 2 nguồn chưa chỉ định → list rỗng, `buyer-source` chọn nguồn, chọn ảnh buyer không đổi Artwork, slider bàn phím giữ focus, `deselect`, không lỗi console.

## 18. Responsive 390 — panel đọc được, canvas còn ngữ cảnh

Nguyên tắc: **không scale cả khối** (chữ 10–14px nhân 0.3 là không đọc được). Desktop giữ nguyên absolute floating layout; dưới 720px shell chuyển sang **flow dọc**.

| Vùng | Desktop | 390 |
|---|---|---|
| `.ui-shell` | 1440×720 cố định | rộng 100%, cao tự do, `flex-direction: column` |
| Top bar | 72px, Pages + size chip + Save | cao tự do (~64px), ẩn Pages và size chip, giữ tiêu đề + Save |
| Rail 70px + tool panel 262px | nổi tuyệt đối | ẩn (công cụ khác không phải trọng tâm ở 390) |
| Canvas | board 420 nổi giữa | board `--ui-board: 342px`, `aspect-ratio: 1`, lề 24px; Tóc và vùng chọn dùng % nên co theo board |
| Canvas toolbar + layout toolbar | 48px nổi đáy | ẩn |
| Personalize mode | “Back to design” + overlay nổi 250 + 276px | hai nút thành hàng dọc dưới board; buyer preview thành card full-width |
| Property panel | 273px nổi phải, cao `calc(100vh - 96px)` | full-width, cao tự do, đặt **dưới** canvas, bỏ bo góc/viền hai bên |
| Popover `Choose image` | 261px nổi | `position: fixed` sát đáy, rộng theo màn hình |

Chi tiết đáng giữ:

- Board dùng `aspect-ratio: 1` + `max-width: 100%`; lớp Tóc và vùng chọn ở `%` (`21.43% / 16.67% / 57.14% / 42.86%`) nên không cần JS đo lại.
- Vùng chạm tối thiểu: checkbox **22px**, công tắc **36×20**, nút mắt **32px**, slider thumb **20px**, hàng nguồn **68px** và **cả hàng là vùng bấm** (`data-ui-action="choose-source"` trên `.ui-card`, nút mắt bên trong vẫn thắng nhờ `closest()`).
- Slider giữ `step="1"`; parent phải render lại qua `editorUiPreserveFocus` để bấm phím ← → liên tiếp không mất focus.
- Toàn bộ `data-node`, `data-ui-action`, `id` **không đổi** giữa hai breakpoint → cùng một bộ listener, không cần listener thứ hai cho mobile.
- Với stack 4 lớp của parent: ở 390 chỉ cần **bỏ perspective/rotate** và giữ 4 lớp lệch nhau theo trục dọc; shell bên trong đã tự xếp dọc nên không bị cắt.

> Chưa làm: bàn phím ảo che panel (dùng `scrollIntoView` ở parent nếu cần), xoay ngang 844×390 (vẫn rơi vào layout 720px → xếp dọc, chấp nhận được).

### Ghi chú nghiệp vụ cần giữ khi ghép vào trang

- Cấu hình `enabled` mà chưa chọn nguồn **vẫn được coi là draft hợp lệ**: không hiện modal lỗi trong Editor. Chỉ bước Publish / Option Set mới bị chặn. Artifact không được vẽ lỗi đỏ cho trạng thái này.
- `buyerAsset` trong buyer preview **không** phải Option Set của storefront: đây chỉ là đầu vào thử để xem ảnh Tóc đổi ra sao trong bố cục Seller đã đặt. Trang không có dữ liệu lựa chọn mua thật.
