# Figma Analysis: Test with Artwork

## Metadata

- **Figma Link:** [Test with artwork — Section](https://www.figma.com/design/eUy5whM14s9MxMGbVCdcKS/Untitled?node-id=23-7379&m=dev)
- **Feature:** Test with artwork (Upload & apply artwork lên print area)
- **Date:** 2026-03-19
- **Analyzed by:** BA
- **MCP Tools Used:** `get_design_context`, `get_metadata`, `get_screenshot`

---

## Screens Identified

| # | Screen Name | Purpose | Figma Frame |
|---|-------------|---------|-------------|
| 1 | **Screen 1 — Editor với Print Area (chưa có artwork)** | Trạng thái mặc định của editor khi print area đã được tạo. Toolbar hiển thị button "Test with artwork". Properties panel bên phải hiển thị section "Artwork placement" với mô tả hướng dẫn và grid alignment 3×3. Bottom: Carousel hiển thị mockup thumbnails | Frame Screen 1 |
| 2 | **Screen 2 — Upload Artwork (File Picker)** | Popup chọn ảnh từ local — tương tự các luồng upload ảnh khác trong hệ thống (ref [Preview Test Artwork](../live-test-preview/product-spec.md) Screen 10.1, [Upload Mockup Image](../live-test-preview/product-spec.md)). System mở **OS File Picker**. User chọn artwork file (PNG/JPG, max 5MB) → click Open. Không có UI nội bộ bên trong popup — hoàn toàn dùng native file picker OS | Frame Screen 2 |
| 3 | **Screen 3 — Editor với Artwork đã áp dụng** | Trạng thái sau khi artwork đã được upload và áp dụng lên print area. Artwork image hiển thị bên trong vùng print area trên canvas. Properties panel giữ nguyên cấu trúc. Bottom: **Carousel hiển thị mockup với artwork tương ứng** — mỗi mockup thumbnail trên carousel hiển thị preview artwork đã được apply lên canvas mockup tương ứng | Frame Screen 14 |

> **Flow Arrows (Annotations):**
> - Flow Figma Frame (Flow/01.Straight): Từ Screen 1 → Screen 2 (user click "Test with artwork" → mở OS File Picker)
> - Flow Figma Frame (Flow/01.Straight): Từ Screen 2 → Screen 3 (user chọn artwork file → artwork áp dụng lên canvas)

---

## UI Components

> ⚠️ **Lưu ý:** Các component sau chỉ liệt kê những phần **đặc trưng cho feature Test with artwork**. Các component chung của editor (Properties Panel — Alignment, Transform, Appearances, Artwork placement, Artwork fill, toolbar actions, layer panel) đã được mô tả chi tiết tại [Configure Print Area](../live-test-preview/product-spec.md). Các component toolbar states (hover, active) đã được mô tả tại [ANALYSIS-skew](./ANALYSIS-skew.md).

| Component | Type | States | Data Required |
|-----------|------|--------|---------------|
| **Toolbar — "Test with artwork" button** | toolbar-button (one-shot action) | default → click mở File Picker. **Không phải toggle mode** — không cần active/selected state | — |
| **Canvas — Print Area (empty)** | print-area (dashed border) | selected (hiển thị các điểm kéo theo thiết kế Figma): hiển thị icon + text "Your print area" | print_area_width, print_area_height, position (x, y) |
| **Canvas — Print Area (with artwork)** | print-area (dashed border) | selected: artwork image hiển thị bên trong vùng dashed border. Artwork auto-placed theo alignment 9-grid và fill mode | artwork_image_url, print_area dimensions |
| **Artwork Image overlay** | image (rounded-rectangle, 149×149 in 150×150 print area) | visible (artwork applied) | artwork_image_url, artwork_original_width, artwork_original_height |
| **OS File Picker (Screen 2)** | native-modal (OS-level) | open → select file → close. Backdrop blur tối mờ | accept filter: PNG, JPG. Max 5MB |
| **Carousel — Mockup Strip (bottom)** | selection-mockup-list | default, scroll. **Khi artwork applied**: thumbnail hiển thị preview mockup + artwork tương ứng trên canvas | mockup_image_url[], artwork_preview_url[] |
| **Carousel — Selected Mockup** | selection-mockup | selected (viền chọn theo thiết kế Figma), default, hover | mockup_image_url |
| **Carousel — Add button (+)** | button | default, hover, press | — |

---

## Interaction States

### Screen 1 → Screen 2 → Screen 3 Flow

| Element | Screen 1 (Empty) | Screen 2 (File Picker) | Screen 3 (Artwork Applied) |
|---------|-----------------|----------------------|---------------------------|
| Toolbar "Test with artwork" | ✅ Visible, clickable | N/A (File Picker overlay) | ✅ Visible, clickable (click lại → mở File Picker để **replace** artwork) |
| Canvas — Print Area | ✅ Selected (blue border + handles), empty state (icon + text) | N/A (behind overlay) | ✅ Selected, artwork image visible bên trong |
| OS File Picker | N/A | ✅ Visible (native OS modal) | N/A |
| Carousel (bottom) | ✅ Hiển thị mockup thumbnails (chưa có artwork) | N/A | ✅ **Thumbnails cập nhật**: hiển thị mockup + artwork preview |
| Properties Panel | ✅ Ref [Configure Print Area](../live-test-preview/product-spec.md) | N/A | ✅ Giữ nguyên cấu trúc — ref [Configure Print Area](../live-test-preview/product-spec.md) |

> **Các interaction states chi tiết cho Properties Panel (Alignment, Transform, Appearances, Artwork placement, Artwork fill, Blending mode):** Đã được mô tả đầy đủ tại [Configure Print Area](../live-test-preview/product-spec.md).
>
> **Các toolbar button states (hover, active, disabled):** Đã được mô tả tại [ANALYSIS-skew](./ANALYSIS-skew.md) — áp dụng chung cho tất cả toolbar buttons.

---

## Data Requirements

> ⚠️ Chỉ liệt kê data requirements **đặc trưng cho feature Test with artwork**. Các data requirements cho Properties Panel (W, H, Rotation, Opacity, Blending mode, Alignment, Artwork fill) đã định nghĩa tại [Configure Print Area](../live-test-preview/product-spec.md).

| Component/Screen | Data Field | Source | Required? | Validation |
|-----------------|------------|--------|-----------|------------|
| Upload (Screen 2) | `artwork_file` | User upload via OS File Picker | Yes | PNG/JPG, max 5MB. Ref [Preview Test Artwork](../live-test-preview/product-spec.md) |
| Artwork Image | `artwork_image_url` | Upload API response | Yes (khi có artwork) | Valid image URL |
| Artwork Image | `artwork_original_width` | Upload API response / metadata | Yes | > 0, integer (px) |
| Artwork Image | `artwork_original_height` | Upload API response / metadata | Yes | > 0, integer (px) |
| Artwork Placement — Alignment | `artwork_alignment` | Local state | Yes | Enum: 9 positions (top-left → bottom-right). Default: center. Ref [Configure Print Area](../live-test-preview/product-spec.md) |
| Artwork Placement — Fill mode | `artwork_fill_mode` | Local state | Yes | Enum: **Fill, Fit** (chỉ 2 options). Default: **Fill**. Ref [Configure Print Area](../live-test-preview/product-spec.md) |
| Carousel | `mockup_artwork_previews[]` | System (composite render) | Yes (khi artwork applied) | Array of mockup + artwork composite thumbnails |
| Canvas | `mockup_base_image_url` | API — Mockup record | Yes | Valid image URL |
| Properties Panel | *(Tất cả properties)* | — | — | Ref [Configure Print Area](../live-test-preview/product-spec.md) — áp dụng cho print area = áp dụng cho artwork bên trong |

---

## Flow Transitions

```
[Screen 1: Editor + Print Area (empty)] ──(click "Test with artwork" trên toolbar)──▶ [Screen 2: OS File Picker]
                                                                                           │
                                                                                           ├──(chọn file hợp lệ + Open)──▶ [Screen 3: Editor + Artwork Applied]
                                                                                           │                                       │
                                                                                           │                                       ├── Carousel cập nhật: thumbnail hiển thị mockup + artwork preview
                                                                                           │                                       │
                                                                                           │                                       └── Click "Test with artwork" lại → [Screen 2] (replace artwork mới)
                                                                                           │
                                                                                           ├──(chọn file > 5MB)──▶ Toast error → Giữ nguyên Screen 1
                                                                                           │
                                                                                           ├──(chọn file sai format)──▶ Toast error → Giữ nguyên Screen 1
                                                                                           │
                                                                                           └──(Cancel / Close File Picker)──▶ [Screen 1] (no change)
```

**Chú thích behavior khi print area đã có artwork:**
- User click vào **print area đã có artwork** + ấn "Test with artwork" → mở File Picker → chọn file mới → **replace** artwork cũ bằng artwork mới
- Artwork mới được apply theo Artwork fill mode (Fill/Fit) và Alignment 9-grid hiện tại

**Cross-reference flows:**
- Từ Screen 3 → user có thể switch tab sang **Preview** (ref [Preview Test Artwork](../live-test-preview/product-spec.md), Screen 12.1) để xem final preview
- Từ Screen 1 → nếu chưa có print area → canvas hiển thị **empty state overlay** — ref [Add Print Area](../live-test-preview/product-spec.md)
- Multi-print-area: user click vào **print area nào** thì "Test with artwork" áp dụng artwork cho **print area đó**

---

## Edge Cases from Design

| # | Observation | Impact | Story Implication |
|---|------------|--------|-------------------|
| 1 | **Toolbar button states** — "Test with artwork" không cần active/selected state vì hoạt động như **one-shot action** (click → File Picker → apply → done), không phải toggle mode | ✅ Confirmed | Đồng ý: button chỉ trigger action, không giữ state. Khi artwork đã apply → click lại = **replace** artwork |
| 2 | **Artwork image size vs print area** — Artwork fill chỉ có **2 options: Fill (default) và Fit** | ✅ Confirmed | Fill/Fit behavior đã define tại [Configure Print Area](../live-test-preview/product-spec.md) — Fill: crop phần thừa, Fit: letterbox/pillarbox. |
| 3 | **Properties Panel áp dụng cho print area = áp dụng cho artwork** — Artwork nằm trong print area, do đó Opacity/Blending mode/Transform trên Properties Panel áp dụng cho print area đồng nghĩa áp dụng cho artwork bên trong | ✅ Confirmed | Không cần phân biệt "apply cho print area hay artwork" — cùng một entity |
| 4 | **Missing loading state** — Không có loading/processing state khi artwork đang upload hoặc render lên canvas | ⚠️ Medium | Cần: spinner/skeleton trên canvas khi processing artwork upload + render |
| 5 | **Carousel cập nhật khi artwork applied** — Carousel (bottom mockup strip) cần cập nhật thumbnail để hiển thị mockup + artwork preview composite | ⚠️ Medium | Mỗi mockup thumbnail trong carousel hiển thị artwork đã apply lên vị trí print area tương ứng |
| 6 | **Multi-print-area behavior** — User click vào print area nào thì "Test with artwork" áp dụng artwork cho print area đó. Nếu print area đã có artwork → click "Test with artwork" → **replace** artwork mới | ✅ Confirmed | Mỗi print area có artwork riêng. Không apply cross-print-area |
| 7 | **Layer panel khi artwork applied** — Screen 1 và Screen 3 đều hiển thị cùng 3 layers (Print Area, image, background). Artwork là **property/child** của Print Area layer, không phải layer riêng biệt | ✅ Confirmed | Artwork = **property/child** của Print Area layer. Lý do: (1) Artwork fill/alignment là thuộc tính của print area, (2) Các ứng dụng POD tương tự (Teeinblue, Customily, Zakeke) đều treat artwork như **content bên trong print area**. (3) Khi delete print area → artwork cũng bị xóa. (4) Tránh user vô tình drag artwork ra khỏi print area |
| 8 | **Typo "Persepective"** — Toolbar button label nên là "Perspective" | ℹ️ Typo | Flag cho Designer sửa typo trong Figma design |
| 9 | **Toast error messages** — Các error messages (file sai format, file quá 5MB, upload fail) đã được define trong docs, **không cần bổ sung trong design Figma**. Ref: [Preview Test Artwork](../live-test-preview/product-spec.md) (edge case #3, #5, #6) | ✅ Confirmed | Toast messages: chỉ cần docs, design không cần mockup riêng |

---

## Screenshots Captured

| # | Screen | Notes |
|---|--------|-------|
| 1 | Screen 1 — Editor + Print Area | Design context extracted via `get_design_context`. Toolbar visible, Properties panel, Carousel |
| 2 | Screen 2 — OS File Picker | Tương tự Preview Test Artwork Screen 10.1. OS native file picker, không có custom UI |
| 3 | Screen 3 — Artwork Applied | Design context extracted via `get_design_context`. Artwork 149×149 inside print area 150×150. Carousel cập nhật |

> ⚠️ **MCP Limitation:** Screenshots không capture được do node accessibility. Analysis dựa trên `get_design_context` code output và `get_metadata` XML. Xem trực tiếp [Figma link](https://www.figma.com/design/eUy5whM14s9MxMGbVCdcKS/Untitled?node-id=23-7379&m=dev) để verify visual.

---

## 💡 Đề xuất cho Product Team

### A. Upload Artwork — OS File Picker (phương án 2) ✅ Confirmed

Popup Screen 2 trigger trực tiếp **OS native file picker** — đồng bộ trên toàn bộ tính năng upload ảnh trong hệ thống:
- Ref [Preview Test Artwork](../live-test-preview/product-spec.md) Screen 10.1 — cùng pattern
- Ref [Upload Mockup Image](../live-test-preview/product-spec.md) — upload mockup image
- Accept filter: PNG, JPG. Max 5MB
- Không cần custom UI nội bộ → giảm effort dev, UX nhất quán

### B. "Test with artwork" Button Behavior ✅ Confirmed

Button hoạt động như **one-shot action**:
- Click → mở OS File Picker → chọn file → apply artwork → done
- Khi artwork đã apply → click lại "Test with artwork" → mở File Picker để **replace** artwork mới
- Button không cần active/selected state (không phải toggle mode)

### C. Artwork Layer — Property of Print Area (đề xuất)

- Artwork nên là **property/child** của Print Area layer, không phải layer riêng biệt
- Khi delete print area → artwork cũng bị xóa
- Research các ứng dụng POD tương tự (Teeinblue, Customily, Zakeke) đều xử lý artwork như content bên trong print area
- Chi tiết: xem Edge Case #7

---

## Open Questions — Cần feedback từ Product/Design

| # | Question | Liên quan |
|---|----------|-----------|
| 1 | Loading state khi artwork đang upload + render: spinner trên canvas? skeleton? progress bar? | Screen 2 → 3 transition |
| 2 | Carousel thumbnail: cần API composite render (mockup + artwork) hay client-side overlay? | Performance, data |
| 3 | Artwork data (artwork_image_url, alignment, fill mode) được lưu kèm mockup khi Save hay chỉ là preview tạm thời (session only)? | Data model, [Save Mockup & Leave Page Confirmation](../live-test-preview/product-spec.md) |
| 4 | Confirm: artwork là **property/child** của Print Area layer hay layer riêng? (Đề xuất: property → xem EC #7) | Layer panel behavior |

---

## Knowledge Pointers

| Doc ID | Relevance |
|--------|-----------|
| [Configure Print Area](../live-test-preview/product-spec.md) | Properties Panel đầy đủ (Alignment, Transform, Appearances, Artwork placement, Artwork fill, Blending mode, toolbar actions). Áp dụng cho print area = áp dụng cho artwork |
| [Preview Test Artwork](../live-test-preview/product-spec.md) | Preview mode, artwork upload flow (Screen 10.1 — OS File Picker), quality check, artwork rendered states, error toast messages |
| [Replace & Edit Artwork Placement](../live-test-preview/product-spec.md) | Replace image, Edit artwork placement flow |
| [ANALYSIS-skew](./ANALYSIS-skew.md) | Toolbar button states (hover, active), dedicated screen pattern, général edge cases (G1-G14) áp dụng chung |
| [Add Print Area](../live-test-preview/product-spec.md) | Add print area — prerequisite cho Test with artwork |
| [ANALYSIS-left-side-bar](./ANALYSIS-left-side-bar.md) | Left sidebar, layer panel components |
| [Multi-Print Area Preview](../live-test-preview/product-spec.md) | Multi-print-area preview behavior |
| [Save Mockup & Leave Page Confirmation](../live-test-preview/product-spec.md) | Save mockup — artwork data persistence |
