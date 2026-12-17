# Figma Analysis: Add Mask Tool

## Metadata

- **Figma Link:** [Add mask section](https://www.figma.com/design/7XDSh4JU2qckzxElXhd7Hv/Create-Mockup?node-id=1756-34871&m=dev)
- **Feature:** Add Mask (Mockup Editor — Print Area Masking)
- **Date:** 2026-03-19
- **Analyzed by:** BA
- **MCP Tools Used:** `get_design_context`, `get_metadata`, `get_screenshot`

---

## Screens Identified

| # | Screen Name | Purpose | Figma Frame |
|---|-------------|---------|-------------|
| 1 | Initial State — Layer Panel (Print Area selected) | Hiển thị trạng thái ban đầu khi user chọn Print Area trên canvas. Toolbar chứa button "Add mask". Layer panel hiển thị danh sách layers bao gồm Print Area, Mockup Image, Background. | Frame `1` |
| 2 | Mask Type Panel — Shape Tab | Mở panel "Mask type" bên trái thay thế layer panel. Tab "Shape" active, hiển thị grid 2×3 các mask shape có sẵn. Hover lên shape hiển thị overlay với nút "Apply". | Frame `2` |
| 3 | After Mask Applied — Layer Panel Updated | Sau khi apply mask shape: Layer panel cập nhật hiển thị "Mask group" chứa print area + eclipse (shape đã apply). Toolbar thay đổi "Add mask" → "Release mask". | Frame `3` |
| 4 (2.1) | Mask Type Panel — Image Tab | Tab "Image" active. Hiển thị empty state với icon upload image, text hướng dẫn "Upload an image to use as a mask", và nút "Upload" (dark/primary). | Frame `2.1` |
| 5 (3.1) | Image Upload — File Picker Dialog | Sau khi bấm Upload ở Image tab: mở OS file picker overlay (native dialog) để chọn file ảnh (PNG). Các panel properties (add-mask bên trái, general bên phải) vẫn hiện bên dưới overlay. | Frame `3.1` |
| 6 (2.2) | Mask Type Panel — PSD File Tab | Tab "PSD File" active. Hiển thị empty state với icon PSD (Photoshop logo), text "Upload an image to use as a mask", và nút "Upload". | Frame `2.2` |
| 7 (3.2) | PSD Upload — File Picker Dialog | Sau khi bấm Upload ở PSD File tab: mở OS file picker overlay tương tự Screen 5. | Frame `3.2` |

---

## UI Components & Functional Elements

> *(Chi tiết kích thước pixel, bảng màu, font chữ, bo góc và đổ bóng tham chiếu trực tiếp trong file Figma.)*

| Component | Type | Behavior & States | Data Required |
|-----------|------|-------------------|---------------|
| **Toolbar — "Add mask" button** | Toolbar button | default (visible khi Print Area selected, chưa có mask) | Print Area selection state; mask existence flag |
| **Toolbar — "Release mask" button** | Toolbar button | default (visible khi đã có mask applied) | Mask group existence |
| **Mask Type Panel** | Side Panel (left) | 3 tabs: `Shape`, `Image`, `PSD File` | Active tab state |
| **Tab — Shape / Image / PSD File** | Tab control (3 tabs) | active / inactive | Current selected tab |
| **Close button (×)** | Icon button | default | Đóng panel Mask Type |
| **Mask Shape Grid Item** | Thumbnail card | `default`, `hover` (hiển thị overlay + nút "Apply") | Mask shape image asset, mask shape ID |
| **"Apply" button (on shape hover)** | Action button | visible on hover only | Selected mask shape ID |
| **Upload Image / PSD Icon & Hint** | Empty state illustration | static (`"Upload an image to use as a mask"`) | N/A |
| **"Upload" button** | Action button | default | N/A — triggers OS file picker |
| **Layer Card — "Mask group"** | Layer group card (expandable) | expanded (hiển thị children: Print area, Eclipse), collapsed (ẩn children) | Mask group data, children layers |
| **Layer Card — "Print area" & "Eclipse"** | Nested layer cards | default | Layer data / Mask layer data |
| **Layer Card — "image-name" & "Background"** | Layer cards | default (`Background` mặc định trong suốt) | Image layer / Background data |
| **File Picker (native OS)** | System overlay dialog | open | Accepted file types filter |
| **Right Panel — General Properties** | Side Panel | `type: print-area` | Transform (W/H/Rotation), Alignment, Appearances (Opacity slider, Blending mode dropdown), Artwork placement (9-point grid), Artwork fill dropdown |
| **Mockup wrap** | Thumbnail Strip | default (shows mockup thumbnail + "+" add button) | Mockup thumbnail, mockup count |
| **Bottom float toolbar** | Floating Toolbar | default (mouse pointer, hand, undo, redo, zoom dropdown, help) | Zoom level, undo/redo state |

---

## Interaction States

### Screen 1 — Initial State (Print Area Selected)

| Element | Default | Hover | Active | Disabled | Error | Empty | Loading |
|---------|---------|-------|--------|----------|-------|-------|---------|
| "Add mask" toolbar button | ✅ | ❌ | ❌ | ❌ | N/A | N/A | N/A |
| Layer Panel | ✅ | N/A | N/A | N/A | N/A | N/A | N/A |
| Print Area layer card | ✅ (selected — pink border) | ❌ | ❌ | N/A | N/A | N/A | N/A |
| Right Properties Panel | ✅ | N/A | N/A | N/A | N/A | N/A | N/A |

### Screen 2 — Mask Type Panel (Shape Tab)

| Element | Default | Hover | Active | Disabled | Error | Empty | Loading |
|---------|---------|-------|--------|----------|-------|-------|---------|
| Tab "Shape" | ✅ (active) | ❌ | ❌ | ❌ | N/A | N/A | N/A |
| Tab "Image" | ✅ (inactive) | ❌ | ❌ | N/A | N/A | N/A | N/A |
| Tab "PSD File" | ✅ (inactive) | ❌ | ❌ | N/A | N/A | N/A | N/A |
| Mask Shape Item | ✅ | ✅ (overlay + Apply) | ❌ | ❌ | N/A | N/A | ❌ |
| Close (×) button | ✅ | ❌ | ❌ | N/A | N/A | N/A | N/A |

### Screen 3 — After Mask Applied

| Element | Default | Hover | Active | Disabled | Error | Empty | Loading |
|---------|---------|-------|--------|----------|-------|-------|---------|
| "Release mask" toolbar button | ✅ | ❌ | ❌ | ❌ | N/A | N/A | N/A |
| Mask group layer card | ✅ (expanded) | ❌ | ❌ | N/A | N/A | N/A | N/A |
| "Print area" nested card | ✅ | ❌ | ❌ | N/A | N/A | N/A | N/A |
| "Eclipse" nested card | ✅ | ❌ | ❌ | N/A | N/A | N/A | N/A |

### Screen 4 (2.1) — Image Tab

| Element | Default | Hover | Active | Disabled | Error | Empty | Loading |
|---------|---------|-------|--------|----------|-------|-------|---------|
| Tab "Image" | ✅ (active) | N/A | N/A | N/A | N/A | N/A | N/A |
| Upload icon/text | ✅ (empty state) | N/A | N/A | N/A | N/A | ✅ | N/A |
| "Upload" button | ✅ | ❌ | ❌ | ❌ | N/A | N/A | ❌ |

### Screen 6 (2.2) — PSD File Tab

| Element | Default | Hover | Active | Disabled | Error | Empty | Loading |
|---------|---------|-------|--------|----------|-------|-------|---------|
| Tab "PSD File" | ✅ (active) | N/A | N/A | N/A | N/A | N/A | N/A |
| PSD icon/text | ✅ (empty state) | N/A | N/A | N/A | N/A | ✅ | N/A |
| "Upload" button | ✅ | ❌ | ❌ | ❌ | N/A | N/A | ❌ |

---

## Data Requirements

| Component/Screen | Data Field | Source | Required? | Validation |
|-----------------|------------|--------|-----------|------------|
| Mask Type Panel | `activeTab` | Local UI state | Yes | Enum: `shape` \| `image` \| `psd` |
| Mask Shape Grid | `maskShapes[]` | API / Static assets | Yes | Array of mask shape images (6 items visible in design), mỗi item cần `id`, `imageUrl`, `name` |
| Mask Shape Item | `maskShapeId` | User selection (hover → Apply) | Yes | Valid mask shape identifier |
| Image Upload | `uploadedFile` | OS file picker (image types: PNG, JPG, etc.) | Yes | File type validation (image/*), max file size (TBD) |
| PSD Upload | `uploadedFile` | OS file picker (PSD type) | Yes | File type validation (.psd), max file size (TBD) |
| Layer Panel — Mask Group | `maskGroup` object | API response after mask apply | Yes | Contains parent group + children (print area + mask shape) |
| Layer Card | `layer.name`, `layer.type`, `layer.icon`, `layer.visibility` | Layer data model | Yes | Non-empty name, valid type |
| Toolbar state | `hasMask` boolean | Derived from layer data | Yes | Determines "Add mask" vs "Release mask" button |
| Right Panel — Transform | `width`, `height`, `rotation` | Print Area properties | Yes | Numeric (px), Rotation: 0–360° |
| Right Panel — Opacity | `opacity` (0–100%) | Layer property | Yes | Range 0–100, slider + numeric input |
| Right Panel — Blending mode | `blendingMode` | Dropdown selection | Yes | Enum: Normal, Multiply, Screen, etc. |
| Right Panel — Artwork placement | `placement` (3×3 grid position) | User selection | Yes | 9 positions (top-left to bottom-right), center default |
| Right Panel — Artwork fill | `artworkFill` | Dropdown selection | Yes | Enum: Fill, Fit, Stretch, etc. |

---

## Flow Transitions

### Overview (Mermaid Diagram)

```mermaid
flowchart TD
    S1["**Screen 1**\nInitial State\nPrint Area selected"]
    S2["**Screen 2**\nMask Type Panel\nShape Tab active"]
    S3["**Screen 3**\nMask Applied\nMask group in layers"]
    S4["**Screen 4**\nImage Tab\nEmpty state"]
    S5["**Screen 5**\nFile Picker\nImage upload"]
    S6["**Screen 6**\nPSD File Tab\nEmpty state"]
    S7["**Screen 7**\nFile Picker\nPSD upload"]
    NA["Không khả dụng\nAdd mask disabled"]

    S1 -->|"Click Add mask"| S2
    S1 -->|"Print Area chưa chọn"| NA

    S2 -->|"Hover shape → Apply"| S3
    S2 -->|"Click × close"| S1
    S2 -->|"Click tab Image"| S4
    S2 -->|"Click tab PSD File"| S6

    S3 -->|"Click Release mask"| S1

    S4 -->|"Click Upload"| S5
    S5 -->|"Open file"| S3
    S5 -->|"Cancel"| S4

    S6 -->|"Click Upload"| S7
    S7 -->|"Open file"| S3
    S7 -->|"Cancel"| S6

    style S1 fill:#f0f9ff,stroke:#60a5fa
    style S2 fill:#fdf4ff,stroke:#c084fc
    style S3 fill:#f0fdf4,stroke:#4ade80
    style S4 fill:#fdf4ff,stroke:#c084fc
    style S5 fill:#fff7ed,stroke:#fb923c
    style S6 fill:#fdf4ff,stroke:#c084fc
    style S7 fill:#fff7ed,stroke:#fb923c
    style NA fill:#fef2f2,stroke:#f87171
```

### Flow A — Shape Mask

| # | From | Action | To | Notes |
|---|------|--------|----|-------|
| A1 | Screen 1: Initial (Print Area selected) | Click **"Add mask"** trên toolbar | Screen 2: Mask Type — Shape Tab | Shape tab mặc định |
| A2 | Screen 2: Shape Tab | Hover shape → click **"Apply"** | Screen 3: Mask Applied | Layer panel cập nhật: Mask group |
| A3 | Screen 3: Mask Applied | Click **"Release mask"** trên toolbar | Screen 1: Initial | Mask group bị xóa, Print Area trở lại độc lập |

### Flow B — Image Mask

| # | From | Action | To | Notes |
|---|------|--------|----|-------|
| B1 | Screen 1: Initial (Print Area selected) | Click **"Add mask"** trên toolbar | Screen 2: Mask Type — Shape Tab | Shape tab mặc định |
| B2 | Screen 2: Shape Tab | Click tab **"Image"** | Screen 4: Image Tab — Empty State | — |
| B3 | Screen 4: Image Tab | Click **"Upload"** | Screen 5: OS File Picker | Native dialog mở |
| B4 | Screen 5: File Picker | Chọn file → click **"Open"** | Screen 3: Mask Applied* | Layer name: "image-name" thay vì "Eclipse" |
| B4b | Screen 5: File Picker | Click **"Cancel"** | Screen 4: Image Tab | Quay lại tab Image |

### Flow C — PSD File Mask

| # | From | Action | To | Notes |
|---|------|--------|----|-------|
| C1 | Screen 1: Initial (Print Area selected) | Click **"Add mask"** trên toolbar | Screen 2: Mask Type — Shape Tab | Shape tab mặc định |
| C2 | Screen 2: Shape Tab | Click tab **"PSD File"** | Screen 6: PSD Tab — Empty State | — |
| C3 | Screen 6: PSD Tab | Click **"Upload"** | Screen 7: OS File Picker | Native dialog mở |
| C4 | Screen 7: File Picker | Chọn file → click **"Open"** | Screen 3: Mask Applied* | Cấu trúc Mask group tương tự Flow A |
| C4b | Screen 7: File Picker | Click **"Cancel"** | Screen 6: PSD Tab | Quay lại tab PSD File |

### Flow D — Đóng Panel / Không khả dụng

| # | From | Action | To | Notes |
|---|------|--------|----|-------|
| D1 | Screen 2/4/6: Mask Type Panel | Click **"×"** (close) | Screen 1: Initial | Quay về layer panel, không apply gì |
| D2 | Screen 1: Initial | Print Area **chưa được chọn** | — | "Add mask" không khả dụng (disabled/ẩn) |

> **Note (*):** Screen 3 khi apply mask bằng Image/PSD hiển thị layer name khác ("image-name" thay vì "Eclipse"), nhưng cấu trúc Mask group tương tự Flow A.

---

## Edge Cases from Design

| # | Observation | Status | Decision / Proposal |
|---|------------|--------|---------------------|
| 1 | **Hover state cho Tab items** — chỉ có active (bg white) và inactive. | ⬜ Open | Cần xác nhận với Designer: tab hover có style riêng không? Hay chỉ cursor pointer? |
| 2 | **Hover/Active state cho Close (×) button** chưa được show | ✅ Confirmed | Có hover style — tham khảo [MI-System design](https://www.figma.com/design/9LVRqcPv8bjdhb17s9J3Zi/MI-System?node-id=145-29696&m=dev). Dev cần reuse component button-icon với hover state từ design system. |
| 3 | **Hover state cho "Upload" button** chưa có | ⬜ Open | Cần xác nhận hover effect (lighter bg? shadow?). Tái sử dụng button hover pattern tương tự các component upload khác trong project. |
| 4 | **Loading state khi upload file** (Image/PSD) | ⬜ Open | Cần thiết kế: progress bar, spinner, hoặc loading overlay trong panel. Story cần AC cho loading state. |
| 5 | **Error state khi upload file thất bại** chưa được thiết kế | ✅ Confirmed | Tái sử dụng error state từ các US đã có liên quan đến add image (chỉ cần ref lại, không thiết kế mới). Dev & Designer cần identify component error message đang dùng và apply tương tự. |
| 6 | **File size limit** cho Image và PSD upload | ✅ Confirmed | **Image mask: 5MB** (tương tự các US khác). **PSD file:** Đề xuất **50MB** — tham khảo Canva (300MB) nhưng PSD cho POD context thường 10–60MB, 50MB là balance giữa UX và server cost. Cần confirm với Dev team. |
| 7 | **Accepted file formats** cụ thể | ✅ Confirmed | **Image tab:** PNG, JPG only (tương tự các US khác — tái sử dụng). **PSD tab:** `.psd` only. File picker filter phải set đúng accept. ⚠️ **Note để tái sử dụng:** PNG/JPG 5MB là standard cho toàn bộ image upload trong editor — áp dụng nhất quán cho các docs sau. |
| 8 | **State sau khi đã có mask, mở lại "Add mask"** | ✅ Confirmed | **1 print area = 1 mask.** Khi đã có mask, click "Add mask" lại → panel mở bình thường → apply mask mới → **mask cũ bị auto-release, mask mới thay thế**. Không tạo thêm mask song song. Mask cũ chỉ bị release khi user Apply (nếu user cancel → mask cũ giữ nguyên). |
| 9 | **"Release mask" behavior** — confirm hay direct? | ✅ Confirmed | **Release trực tiếp, không có confirmation dialog** — Figma và Canva đều release không hỏi confirm, dựa vào Undo (⌘Z) để khôi phục. Toast notification: **"Mask released"** (không có Undo action trong toast). |
| 10 | **Mask shape grid scrolling** — 6 shapes hiện tại | ✅ Confirmed | **Infinite scroll** — khi scroll xuống sẽ load thêm shapes. Hiện tại **chưa có search hoặc filter**. Grid load lazily khi scroll. |
| 11 | **Canvas preview khi hover mask shape** | ✅ Confirmed | **Có preview realtime trên canvas khi hover shape** (xác nhận từ Figma: print-area làm nổi bật đường viền khi Mask Type panel mở). Hover shape → canvas show preview mask shape overlay trên print area. |
| 12 | **Disabled state cho "Add mask"** | ✅ Confirmed | **"Add mask" luôn enable** (không disabled theo điều kiện). Button luôn hiển thị và clickable khi toolbar visible. |
| 13 | **Mask group expand/collapse behavior** | ✅ Confirmed | **Có arrow `chevron-up`** (xác nhận từ Figma: `button-icon` với `chevron-up` icon ở bên trái header Mask group card). Click arrow → toggle expand/collapse. Default state: expanded sau khi apply mask. |
| 14 | **Undo/Redo cho mask actions** | ✅ Confirmed | **Có undo/redo** — Apply mask và Release mask đều nằm trong undo stack. ⌘Z sau Apply mask → release mask + layer rollback. ⌘Z sau Release mask → re-apply mask. |
| 15 | **Image mask sau khi upload** — panel chuyển thành gì? | ✅ Confirmed | Sau khi upload Image thành công → thêm **"Mask group"** chứa "Print Area" + **"Mask Image"** trong layer panel. Nếu đã có mask → mask cũ bị auto-release trước. Select layer → focus trên canvas. Panel add-mask đóng lại (quay về layer panel). |
| 16 | **PSD mask sau khi upload** — hành vi sau upload | ✅ Confirmed | Tương tự #15 — thêm **"Mask group"** chứa "Print Area" + **"Mask PSD"**. Select layer → focus trên canvas. Panel add-mask đóng lại. |
| 17 | **Multiple mockups** — mask apply cho mockup nào? | ✅ Confirmed | Mask apply cho **print area đang select** trên mockup hiện tại (không apply all). Mỗi print area có tối đa 1 mask. 1 mockup có thể có nhiều mask nếu có nhiều print area. |
| 18 | **Layer tree change khi release mask** | ✅ Confirmed | **Screen 3 Mask group → Release → trở về như Screen 1**: Print Area trở lại thành layer độc lập, không còn nằm trong Mask group. Mask group bị xóa hoàn toàn khỏi layer panel. AC phải cover layer structure rollback này. |
| 19 | **Right panel (Properties) khi Mask group active** | ⬜ Open | **Đề xuất dựa trên research (Figma/Sketch/AI Illustrator pattern):** Transform, Opacity, Alignment apply cho **toàn bộ Mask group** (move/scale/rotate cả group). Để edit Mask shape riêng → click vào layer child bên trong Mask group. Cần confirm với Designer/Dev để align implementation. |
| 20 | **Keyboard shortcuts** | ✅ Confirmed | **Hiện tại không có keyboard shortcut** cho Add mask / Release mask. |
| 21 | **Empty state nếu không có mask shapes (Shape tab)** | ✅ Confirmed via analysis | **Hiểu đúng:** Nếu Shape Tab trống (API = 0 shapes) thì không có layer mask nào trong design, chỉ là grid không hiển thị item. **Đề xuất:** Thêm empty state giống Image/PSD tab (icon + text "No shapes available" + nếu muốn có button "Request shape"). Hiện tại design chưa cover case này → cần design empty state cho Shape grid. |
| 22 | **Drag & drop upload** cho Image/PSD tab | ✅ Confirmed | **Hiện tại không support drag & drop**. Chỉ hỗ trợ upload qua button. |
| 23 | **Toolbar changes giữa Screen 1 → Screen 3** | ⬜ Open | Đã xác nhận từ Figma: nút "Add mask" đổi thành "Release mask" ở cùng vị trí trong toolbar; các nút lân cận cần tự điều chỉnh vị trí gọn gàng khi nhãn dài hơn. |

---

## Screenshots Captured

| # | Screen | Screenshot | Notes |
|---|--------|------------|-------|
| 1 | Screen 1 — Initial State | Captured via `get_screenshot` | Layer panel: Print Area (selected, pink border), Mockup Image, Background. Toolbar: "Add mask" button visible. Right panel: Alignment + Transform + Appearances + Artwork placement + Artwork fill. |
| 2 | Screen 2 — Shape Tab | Captured via `get_screenshot` | Mask type panel: Shape tab active. 6 mask shapes in 2-column grid. First shape shows hover state with "Apply" overlay button. |
| 3 | Screen 3 — Mask Applied | Captured via `get_screenshot` | Layer panel: "Mask group" (expanded) → Print area + Eclipse. Toolbar: "Release mask" replaces "Add mask". Canvas: circle mask overlay on print area. |
| 4 | Screen 4 (2.1) — Image Tab | Captured via `get_screenshot` | Image tab active. Empty state: upload icon (line art), text "Upload an image to use as a mask", "Upload" button. |
| 5 | Screen 5 (3.1) — Image File Picker | Captured via `get_screenshot` | OS file picker overlay (macOS style). Shows Desktop with PNG files. Buttons: "Show Options", "Cancel", "Open". |
| 6 | Screen 6 (2.2) — PSD File Tab | Captured via `get_screenshot` | PSD File tab active. Empty state: PSD icon (Photoshop blue logo), same text and "Upload" button as Image tab. |
| 7 | Screen 7 (3.2) — PSD File Picker | Captured via `get_screenshot` | Tương tự Screen 5 nhưng triggered từ PSD tab. OS file picker overlay. |
| 8 | Full Flow Overview | Captured via `get_screenshot` | Bird's-eye view toàn bộ "Add mask" section với flow connectors giữa các screens. |

---

## Behavioral & Structural Details

> *(Chi tiết kích thước pixel, bảng màu, typography, bo góc và tokens giao diện tham chiếu trực tiếp trong file Figma.)*

### 1. Mask Type Panel
- Bảng điều khiển bên trái thay thế Layer Panel khi nhấn `Add mask`, gồm tiêu đề `"Mask type"`, nút đóng `×`, và 3 tab: **Shape**, **Image**, **PSD File**.

### 2. Shape Tab Content
- Hiển thị lưới 2 cột các hình dạng mặt nạ có sẵn (hỗ trợ cuộn khi danh sách dài).
- Khi hover vào từng hình sẽ hiện lớp phủ kèm nút **`"Apply"`** và preview mặt nạ theo thời gian thực trên Canvas.

### 3. Image Tab Content (Empty State)
- Hiển thị biểu tượng tải ảnh, dòng hướng dẫn `"Upload an image to use as a mask"` và nút **`"Upload"`** để mở trình chọn tệp hệ điều hành (chấp nhận `.png`, `.jpg` `≤ 5MB`).

### 4. PSD File Tab Content (Empty State)
- Tương tự tab Image với biểu tượng Photoshop PSD và nút **`"Upload"`** để tải tệp `.psd` (`≤ 50MB`).

### 5. Layer Panel Changes After Mask Applied

**Before (Screen 1):**
```
Layers:
├── Print Area
├── Mockup Image
└── Background (mặc định trong suốt)
```

**After (Screen 3):**
```
Layers:
├── Mask group (expandable, selected)
│   ├── Print area (nested)
│   └── Eclipse (nested)
├── image-name
└── Background (mặc định trong suốt)
```

**Key observations:**
- Mask group card có biểu tượng mũi tên để mở rộng/thu gọn danh sách lớp con thụt lề bên trong.

### 6. Toolbar Changes

**Before mask (Screen 1):**
```
[Test with artwork] [Skew] [Perspective] [Warp] [Add mask] [divider] [copy] [more]
```

**After mask (Screen 3):**
```
[Test with artwork] [Skew] [Perspective] [Warp] [Release mask] [divider] [copy] [more]
```
- Nút `"Add mask"` đổi sang `"Release mask"` tại cùng vị trí trên thanh công cụ nổi.

### 7. File Picker Overlay (Screens 5 & 7)
- Hộp thoại chọn tệp gốc của hệ điều hành hiển thị đè lên giao diện chỉnh sửa (các panel bên dưới tạm thời không tương tác trong khi chọn tệp).

---

## BA Proposals & Recommendations

### 🔴 Critical (Must Clarify Before Development)

1. **File upload validation rules** — Define max file size và accepted formats cho Image mask (PNG/JPG/SVG/WEBP?) và PSD file (.psd only?). Cần error messages tương ứng.

2. **Post-upload behavior** — Sau khi upload Image/PSD thành công, panel hiển thị gì? Cần design cho:
   - Upload success state (preview image? apply confirmation?)
   - Upload failure state (error message, retry option)
   - Upload progress state (loading indicator)

3. ~~**Mask replacement behavior**~~ ✅ **Resolved:** Khi đã có mask, user click "Add mask" lại → **auto-release mask cũ + apply mask mới** (chỉ release khi Apply, không phải khi mở panel). Quy tắc: 1 print area = 1 mask = 1 mask group.

### 🟡 Important (Should Define Before Development)

4. **Mask shape data source** — 6 shapes hiện tại: là static/built-in? Hay dynamic từ API? Có thể add thêm custom shapes không?

5. **"Release mask" confirmation** — Nên có confirmation dialog ("Are you sure?") hay release trực tiếp? Mask data bị xóa hoàn toàn hay có thể undo?

6. **Undo/Redo scope** — Confirm: Apply mask và Release mask nằm trong undo/redo stack? Ctrl+Z sau Apply → auto release?

7. ~~**Mask scope per print area**~~ ✅ **Resolved:** Mask apply cho **print area đang select** (không phải mockup level). Mỗi print area có tối đa 1 mask. 1 mockup có thể có nhiều mask nếu có nhiều print area.

8. **Image/PSD mask behavior on canvas** — Sau khi upload image/PSD, mask shape trên canvas trông như thế nào? (Shape tab → eclipse circle rõ ràng, nhưng custom image mask → ?)

### 🟢 Nice to Have (Suggestions)

9. **Drag & drop upload** — Hỗ trợ kéo thả file vào vùng empty state của Image/PSD tab ngoài button Upload.

10. **Search/filter mask shapes** — Nếu list shapes nhiều hơn 6, cần search hoặc categorize.

11. **Mask shape preview on canvas** — Hover shape → preview trên canvas (không cần Apply) giúp user chọn nhanh hơn.

12. **Recent uploads section** — Trong Image/PSD tab, hiển thị các file đã upload gần đây để re-use.

13. **Keyboard shortcuts** — `M` hoặc `Ctrl+M` cho Add mask, `Shift+M` cho Release mask.

14. **Tooltip cho mask shapes** — Hover lâu hơn → tooltip hiển thị tên shape (Eclipse, Rectangle, Triangle, etc.).

15. **Right-click context menu** — Right-click Print Area layer → "Add mask" option trong context menu.

16. **Mask opacity/transform** — Sau khi apply mask, user có thể điều chỉnh mask opacity/size/position riêng biệt với print area không? (Figma chưa show nhưng có thể cần).

---

## Design Gaps Summary

| Category | Gap | Severity |
|----------|-----|----------|
| Interaction States | Hover states missing cho: Tab items, Close button, Upload button, toolbar buttons | Medium |
| Loading States | File upload loading indicator completèment absent | High |
| Error States | Upload error (invalid format, too large, network) not designed | High |
| Empty States | Shape tab empty state (no shapes available) not shown | Low |
| Transition States | Post-upload success state (Image/PSD) not designed | High |
| Edge Cases | Mask replacement flow khi đã có mask | High |
| Edge Cases | "Release mask" confirmation/undo unclear | Medium |
| Accessibility | Keyboard navigation & shortcuts not defined | Low |
| Responsive | Panel behavior on smaller screens not addressed | Low |
