# Figma Analysis: Perspective — Print Area 3D Transformation

## Metadata

- **Figma Link:** [Create Mockup — Perspective Section](https://www.figma.com/design/7XDSh4JU2qckzxElXhd7Hv/Create-Mockup?node-id=2332-45745&m=dev)
- **Feature:** Perspective — Print Area 3D Transformation (Mockup Editor)
- **Date:** 2026-03-19
- **Analyzed by:** BA
- **MCP Tools Used:** `get_design_context`, `get_metadata`, `get_screenshot`

---

## Screens Identified

| # | Screen Name | Purpose | Figma Frame |
|---|-------------|---------|-------------|
| 1 | **Mockup Editor — Default State (Toolbar Visible)** | Hiển thị trạng thái editor mặc định khi user đã select print area. Bao gồm: Top Nav (tên mockup + Editor/Preview tabs + Save button), Left Sidebar (Print area / Image / Minimize + Layers panel), Canvas area (mockup image + print area selected), Toolbar floating trên canvas (Test with artwork, Skew, **Persepective**, Warp, Add mask + Copy + More options), Right Properties Panel (Alignment, Transform: W/H/Rotation, Appearances: Opacity + Blending mode, Artwork placement, Artwork fill), Bottom Float Toolbar (Pointer/Hand + Undo/Redo + Zoom 100% + Help), Mockup Wrap (thumbnail + Add button). | Frame `1` |
| 2 | **Perspective Editing Mode — Full Screen** | Trạng thái **dedicated perspective editing** khi user đã click vào "Perspective" trên toolbar. Bao gồm: (1) Top Nav: `Perspective` title + nút **Done**, (2) Left sidebar ẩn — toàn bộ workspace dành cho canvas, (3) **Right Panel** với 4 sliders (X Rotate, Y Rotate, Z Rotate, FoV) + Reset button, (4) Print area hiển thị **4 corner handles**, (5) **Tooltip/Onboarding popup**: "Perspective helps you adjust your design to match the angle of the mockup." + Video area + View tutorial / Got It buttons, (6) Bottom Float Toolbar chỉ có Undo/Redo + Zoom + Help — không có Pointer/Hand tools. | Frame `2` |

### Quan sát quan trọng về Screen Transition

> ⚠️ **Perspective là một "mode" riêng biệt** — không phải chỉ mở thêm panel bên phải. Khi user vào Perspective mode:
> - Top nav: title → "Perspective", button → "Done"
> - Left sidebar ẩn đi
> - Canvas mở rộng hết phần không gian trống
> - Floating toolbar và Mockup wrap ẩn đi
> - Bottom toolbar giản lược còn Undo/Redo + Zoom + Help

> ✅ **Luồng chung với Skew / Warp** — Cả 3 tools (Skew, Perspective, Warp) dùng cùng kiến trúc "dedicated editing mode". Các hành vi sau **đã được confirm chung** từ ANALYSIS-skew.md:
> - **Auto-apply real-time**: Mỗi thao tác (kéo slider, click ±, drag handle) → canvas preview cập nhật ngay, không cần nhấn Apply riêng
> - **Done = final apply + exit**: Click Done → lưu giá trị vào mockup data → navigate về Screen 1
> - **Done là cách duy nhất thoát** (ngoài browser back)
> - **Browser back → popup xác nhận rời trang** (cùng design với Save Mockup & Leave Page Confirmation edge case #6/#7)
> - **Tooltip hiển thị MỖI LẦN** vào mode — không phải chỉ first time
> - **Reset disabled** khi tất cả giá trị = default
> - **Undo/Redo greyed** khi history stack rỗng
> - **Conflict policy (Skew/Perspective/Warp)**: Chỉ 1 tool active tại 1 thời điểm — **REPLACE** (không stack). Nếu đã có transform từ tool khác → hiện **popup warning** khi user click tool mới: "Replace current adjustments?" / "Applying this will reset your existing [tool] settings." User confirm Apply → xoá vĩnh viễn config cũ ngay lập tức + vào tool mới. User cancel → đóng popup, ở lại editor. Ref [Transform Conflict Warning](../transform-tools/product-spec.md)
> - **Error toast khi Done fail**: *"Failed to apply perspective. Please try again."* — dùng chung error toast system (ref Save Mockup & Leave Page Confirmation)
> - **Stepper value text không nhập trực tiếp** — chỉ điều chỉnh qua slider drag hoặc ± buttons

---

## UI Components & Functional Elements

> *(Chi tiết kích thước pixel, bảng màu, font chữ, bo góc và đổ bóng tham chiếu trực tiếp trong file Figma.)*

| Component | Type | Behavior & Structure | Data Required |
|-----------|------|----------------------|---------------|
| **Top Nav — Perspective Mode** | Header Bar (dedicated mode) | Hiển thị tiêu đề "Perspective" và nút hành động chính **"Done"**. | Mode title, action callback |
| **Top Nav — Editor Mode** | Header Bar | Logo + inline editable title (mặc định tên Mockup) + pen icon. Tab switcher (Editor / Preview) + nút "Save". | Mockup name, tab state |
| **Panel Properties — Perspective** | Right Side Panel | Gồm tiêu đề "Perspective", nút text **"Reset"**, và 4 nhóm thanh trượt. Không có nút Close (X) — user thoát bằng nút **Done**. | 4 slider values |
| **X Rotate Slider** | Slider + Stepper | Label "X Rotate", stepper `[−] 0° [+]` và thanh trượt (mặc định `0°`, tâm ở giữa). | xRotate (degrees) |
| **Y Rotate Slider** | Slider + Stepper | Cấu trúc tương tự X Rotate, label "Y Rotate", mặc định `0°`. | yRotate (degrees) |
| **Z Rotate Slider** | Slider + Stepper | Cấu trúc tương tự, label "Z Rotate", mặc định `0°`. | zRotate (degrees) |
| **FoV Slider** | Slider + Stepper | Label "FoV" (viết tắt, không phải "Field of View"). Default `0` (**unitless**, không có đơn vị `°`). Range: `0` → `90` (0 = flat, 90 = strong perspective). Thumb bắt đầu từ đầu trái (khác X/Y/Z ở giữa). | fov (unitless, range 0–90) |
| **StepperBtnGroup** | Button Group | Gồm nút giảm `[−]`, ô hiển thị giá trị (chỉ đọc, không nhập trực tiếp), và nút tăng `[+]`. Nút tương ứng disabled khi chạm ngưỡng min/max. | Numeric value + unit |
| **Reset Button** | Text Button | Nút text "Reset" nằm cùng hàng với tiêu đề "Perspective". Nhấn để đưa tất cả sliders về giá trị mặc định (`0`). | N/A — reset tất cả sliders về default |
| **Tooltip / Onboarding** | Overlay Card | Gồm tiêu đề "Perspective", vùng video minh họa, mô tả *"Perspective helps you adjust your design to match the angle of the mockup."*, và 2 nút: "View tutorial" + "Got It". | Tutorial video URL, dismissal state |
| **Canvas** | Image Display Area | Hiển thị ảnh mockup và vùng in; tự động mở rộng khi ẩn Left Sidebar trong Perspective mode. | Mockup image |
| **Print Area** | Overlay on Canvas | Trong Editor mode: hiển thị đủ 8 handles (4 góc + 4 cạnh). Trong Perspective mode: chỉ hiển thị **4 corner handles** ở 4 góc để kéo biến dạng phối cảnh. | Position, size, transform values |
| **Toolbar** | Floating Bar (top of canvas) | Gồm: Test with artwork, Skew, **Perspective**, Warp, Add mask, Copy, More options (⋮). **Chỉ hiển thị ở Editor mode** — ẩn khi vào Perspective mode. | Active tool state |
| **Bottom Float Toolbar** | Bottom Bar | Editor mode: Pointer + Hand + Undo + Redo + Zoom (100% ▾) + Help. Perspective mode: **giản lược** chỉ còn Undo + Redo + Zoom + Help (**không có Pointer/Hand**). | Undo/redo history, zoom level |
| **Left Sidebar** | Side Navigation | Print area / Image / Minimize + Layer panel. **Ẩn đi** khi vào Perspective mode. | Layers data |
| **Mockup Wrap** | Thumbnail Strip | Danh sách thumbnail mockup + nút Add (`+`). **Chỉ hiển thị ở Editor mode** — ẩn khi vào Perspective mode. | Mockup variants |

---

## Interaction States

### Screen 1: Mockup Editor — Default State

| Element | Default | Hover | Active | Disabled | Error | Empty | Loading |
|---------|---------|-------|--------|----------|-------|-------|---------|
| Toolbar — "Persepective" button | ✅ (text + icon) | ❌ (not shown) | ❌ (not shown) | N/A | N/A | N/A | N/A |
| Toolbar — Other items (Skew, Warp, etc.) | ✅ | ❌ | ❌ | N/A | N/A | N/A | N/A |
| Save button | ✅ | ❌ | ❌ | ❌ (not shown) | N/A | N/A | N/A |
| Print Area (selected) | ✅ (dashed border + handles) | N/A | ✅ (drag) | N/A | N/A | N/A | N/A |
| Pointer tool (bottom) | ✅ (selected) | N/A | ✅ | N/A | N/A | N/A | N/A |
| Undo/Redo (bottom) | ✅ | ❌ | N/A | ❌ (not shown — khi history rỗng) | N/A | N/A | N/A |
| Layer cards | ✅ (3 layers visible) | ❌ | ❌ | N/A | N/A | N/A | N/A |
| Right panel properties fields | ✅ (W, H, 0°) | ❌ | N/A | N/A | N/A | N/A | N/A |

### Screen 2: Perspective Editing Mode

| Element | Default | Hover | Active | Disabled | Error | Empty | Loading |
|---------|---------|-------|--------|----------|-------|-------|---------|
| X Rotate Slider | ✅ (`0°`, thumb ở giữa — range âm/dương) | ❌ (not shown) | ❌ (drag not shown) | N/A | N/A | N/A | N/A |
| Y Rotate Slider | ✅ (`0°`, thumb ở giữa — range âm/dương) | ❌ | ❌ | N/A | N/A | N/A | N/A |
| Z Rotate Slider | ✅ (`0°`, thumb ở giữa — range âm/dương) | ❌ | ❌ | N/A | N/A | N/A | N/A |
| FoV Slider | ✅ (`0`, thumb **ở đầu trái** — range 0 → max) | ❌ | ❌ | N/A | N/A | N/A | N/A |
| Minus (−) Button (for each slider) | ✅ | ❌ | ❌ | ❌ (khi ở min — not shown) | N/A | N/A | N/A |
| Plus (+) Button (for each slider) | ✅ | ❌ | ❌ | ❌ (khi ở max — not shown) | N/A | N/A | N/A |
| Reset Button | ✅ (active khi có thay đổi) | ✅ | N/A | ✅ (disabled khi tất cả sliders = default, no click) | N/A | N/A | N/A |
| Done Button | ✅ | ✅ | N/A | N/A (**✅ Confirmed: Done luôn enabled**) | N/A | N/A | N/A |
| Corner Handles (4 circles) | ✅ | ❌ (hover: cursor đổi — cần Designer define) | ✅ (drag = perspective transform, không phải resize) | N/A | N/A | N/A | N/A |
| Onboarding Tooltip | ✅ (visible **mỗi lần** vào Perspective mode — không phải chỉ first time) | N/A | N/A | N/A | N/A | N/A | N/A |
| "View tutorial" Button | ✅ (outlined) | ✅ | ✅ | N/A | N/A | N/A | N/A |
| "Got It" Button | ✅ (primary) | ✅ | ✅ | N/A | N/A | N/A | N/A |
| Undo/Redo (bottom) | ✅ | ✅ | N/A | ✅ (disabled khi history stack rỗng) | N/A | N/A | N/A |

---

## Data Requirements

| Component/Screen | Data Field | Source | Required? | Validation |
|-----------------|------------|--------|-----------|------------|
| Perspective Panel | `xRotate` | User input (slider / ± button / corner drag) | Yes | Integer, đơn vị degree (°). **Range: `-45°` → `+45°`**. Default: `0°`. Step: `1°`. |
| Perspective Panel | `yRotate` | User input (slider / ± button / corner drag) | Yes | Integer, degree (°). **Range: `-45°` → `+45°`**. Default: `0°`. Step: `1°`. |
| Perspective Panel | `zRotate` | User input (slider / ± button) | Yes | Integer, degree (°). **Range: `-180°` → `+180°`** (xoay 2D, không gây distortion). Default: `0°`. Step: `1°`. |
| Perspective Panel | `fov` (Field of View) | User input (slider / ± button) | Yes | Integer, **unitless** (không dùng đơn vị `°`). **Range: `0` → `90`** (0 = flat, 90 = strong perspective). Default: `0`. Step: `1`. Thumb slider bắt đầu từ đầu trái (không phải giữa). |
| Perspective Panel | `isPerspectiveMode` | System (khi user click Perspective trên toolbar) | Yes | Boolean — controls Screen 1 ↔ Screen 2 transition |
| Perspective Panel | `perspectiveApplyState` | System | Yes | Enum: `idle` (all=0), `preview` (đang chỉnh — real-time apply), `applied` (Done đã click). **Auto-apply real-time** khi kéo slider/handle |
| Onboarding Tooltip | `showOnboarding` | State (per session) | Yes | ✅ **Confirmed chung với Skew**: Hiển thị **mỗi lần** vào Perspective mode. Dismiss khi click "Got It". Không có persistence flag. |
| Onboarding Tooltip | `tutorialVideoUrl` | Static asset / CMS | No | URL string — video hướng dẫn perspective. 📋 TBD — xem PENDING |
| Top Nav (Editor) | `mockupName` | User input (inline edit) | Yes | String — editable inline. Default: "Mockup #1" |
| Top Nav (Editor) | `activeTab` | System | Yes | Enum: `editor`, `preview` |
| Canvas | `mockupImage` | System (uploaded) | Yes | Image file |
| Canvas | `canvasSize` | System | Yes | Không gian hiển thị mở rộng tối đa khi ẩn left sidebar |
| Canvas | `canvasZoomLevel` | System | Yes | Number (%). Default: `100%`. Displayed in bottom toolbar dropdown. |
| Print Area | `printAreaPosition` | User interaction | Yes | `{ x, y, width, height }` in canvas coordinates |
| Print Area | `cornerHandles` | System (computed from perspective values) | Yes | 4 corner positions: `[topLeft, topRight, bottomLeft, bottomRight]` — each `{x, y}`. **Trong Perspective mode: drag corner = perspective transform, không phải resize** |
| Print Area | `handlePerspectiveMode` | System | Yes | Khi trong Perspective screen, 4 corner handles → trigger perspective drag thay vì resize. Kết quả ánh xạ sang X/Y/Z/FoV values |
| Bottom Toolbar | `undoStack` / `redoStack` | System (history) | Yes | Stack lịch sử thao tác. Nút Undo/Redo ở trạng thái disabled khi stack rỗng. |
| Stepper | `stepperType` | Computed | Yes | `min` (giá trị ở min — minus disabled), `normal` (giá trị giữa range — cả 2 active), `max` (giá trị ở max — plus disabled) |
| Mockup Wrap | `mockupVariants[]` | System | Yes (Screen 1) | Array of mockup thumbnails. **Mỗi mockup có 1 perspective riêng biệt** (tương tự Skew logic) |

---

## Flow Transitions

```
[Screen 1: Mockup Editor — Default State]
       │
       ├── User clicks Print Area on Canvas → Print Area becomes selected
       │       │
       │       └── Toolbar appears (Test with artwork | Skew | Persepective | Warp | Add mask | Copy | ⋮)
       │                   │
       │                   ├── User clicks "Persepective" on Toolbar
       │                   │       │
       │                   │       └──▶ [Screen 2: Perspective Editing Mode]
       │                   │            │
       │                   │            ├── Layout changes:
       │                   │            │   ├── Top Nav → "Perspective" title + "Done" button
       │                   │            │   ├── Left sidebar → hidden
       │                   │            │   ├── Canvas → expanded (mở rộng không gian thao tác)
       │                   │            │   ├── Toolbar → hidden
       │                   │            │   ├── Mockup wrap → hidden
       │                   │            │   └── Bottom toolbar → simplified (Undo/Redo + Zoom + Help only)
       │                   │            │
       │                   │            ├── Onboarding tooltip appears (MỖI LẦN vào Perspective mode — không persist):
       │                   │            │   ├── "View tutorial" → [📋 TBD — URL chưa xác định]
       │                   │            │   └── "Got It" → dismisses tooltip (chỉ trong session này)
       │                   │            │
       │                   │            ├── Right Panel: panel-properties/perspective
       │                   │            │   ├── Adjust X Rotate slider / ± / direct input
       │                   │            │   ├── Adjust Y Rotate slider / ± / direct input
       │                   │            │   ├── Adjust Z Rotate slider / ± / direct input
       │                   │            │   ├── Adjust FoV slider / ± / direct input
       │                   │            │   ├── Canvas shows 3D preview real-time
       │                   │            │   └── Corner handles update position
       │                   │            │
       │                   │            ├── Canvas interaction:
       │                   │            │   └── Drag 4 corner handles → sliders update accordingly
       │                   │            │
       │                   │            ├── [Trigger 1] Adjust X/Y/Z Rotate slider (drag)
       │                   │            │   ├── AUTO-APPLY real-time → Canvas 3D preview cập nhật ngay
       │                   │            │   ├── Stepper value đồng bộ
       │                   │            │   └── Corner handles cập nhật vị trí tương ứng
       │                   │            │
       │                   │            ├── [Trigger 2] Adjust FoV slider (drag)
       │                   │            │   └── AUTO-APPLY real-time → Canvas preview cập nhật
       │                   │            │
       │                   │            ├── [Trigger 3] Click nút [±] (stepper)
       │                   │            │   ├── Tăng/giảm 1° mỗi click
       │                   │            │   ├── AUTO-APPLY real-time → Canvas preview + slider thumb đồng bộ
       │                   │            │   └── Stepper type=min/max khi đạt giới hạn (icon disabled)
       │                   │            │
       │                   │            ├── [Trigger 4] Drag corner handles trên canvas
       │                   │            │   ├── 4 corner handles → trigger perspective transform (không phải resize)
       │                   │            │   ├── AUTO-APPLY real-time → Sliders đồng bộ giá trị
       │                   │            │   └── Canvas preview cập nhật khi drag
       │                   │            │
       │                   │            ├── Click "Reset" → all sliders → default (0°, 0°, 0°, 0°)
       │                   │            │   └── Reset disabled khi tất cả đã = default
       │                   │            │
       │                   │            └── Click "Done" (top right)
       │                   │                    ├── FINAL APPLY: lưu giá trị hiện tại vào mockup data
       │                   │                    └──▶ [Screen 1: Return to Default Editor, all panels restored]
       │
       ├── [Thoát khác] Browser back button (khi đang ở Perspective screen)
       │       └──▶ Hiển thị popup xác nhận rời trang
       │               ├── Confirm rời → Navigate về Screen 1 (perspective changes discarded)
       │               └── Tiếp tục edit → Đóng popup, giữ Perspective screen
       │               ► Ref: Save Mockup & Leave Page Confirmation edge case #6/#7 — cùng popup
       │
       ├── User clicks "Skew" / "Warp" (Screen 1)
       │       └──▶ ⚠️ Nếu đã có Perspective transform → show warning popup trước khi switch tool
       │               ├── Confirm Apply → apply tool mới + xóa Perspective transform cũ
       │               └── Cancel → ở lại editor, giữ nguyên Perspective
       │
       ├── User clicks "Add mask" / "Test with artwork" (Screen 1)
       │       └──▶ Respective tools — **KHÔNG bị ảnh hưởng** bởi Perspective transform, không cần warning popup
       │
       ├── Click panel sections — Screen 1 (Alignment, Transform, etc.)
       │       └──▶ Edit print area properties
       │
       └── Click "Save" (Top Right) — Screen 1
               └──▶ Save mockup (ref Save Mockup & Leave Page Confirmation)

```

---

## Edge Cases from Design

### 🔵 General — Áp dụng chung cho Skew / Perspective / Warp

| # | Observation | Status | AC / Story Implication |
|---|------------|--------|------------------------|
| G1 | **Dedicated screen mode** — Click "Perspective" → navigate sang màn hình riêng biệt: top-nav chỉ có "Perspective" + "Done", left-side-bar ẩn, floating toolbar ẩn, mockup-wrap ẩn, canvas mở rộng, bottom toolbar simplified (Undo/Redo/Zoom/Help only) | ✅ Confirmed | AC: Cùng pattern với Skew/Warp |
| G2 | **Done = final apply + return to editor — luôn enabled** — Click Done → lưu giá trị perspective vào mockup data → navigate về Screen 1. Thay đổi được auto-apply real-time trong mode, Done confirm và thoát. Done always enabled. | ✅ Confirmed | AC: (1) Done = final apply (2) Navigate về Canvas Editor (3) Done always enabled |
| G3 | **Reset trong panel — disabled khi về default** — "Reset" là text link cạnh "Perspective" label trong panel (không phải cạnh "Done" trên top-nav). Disabled khi tất cả sliders = default (0, 0, 0, 0). | ✅ Confirmed | AC: Reset đặt tại góc trên bên phải phần panel |
| G4 | **Onboarding tooltip hiển thị MỖI LẦN vào Perspective mode** — Không persist | ✅ Confirmed | AC: Mỗi khi navigate vào Perspective mode, tooltip xuất hiện. Dismiss = "Got It". Không lưu trạng thái |
| G5 | **Auto-apply real-time** — Mỗi thao tác (slider drag, ± click, corner handle drag) → canvas preview cập nhật ngay | ✅ Confirmed | AC: Không cần confirm riêng. Canvas reflects changes live |
| G6 | **Browser back → popup xác nhận rời trang** — Popup cùng design [Save Mockup & Leave Page Confirmation](../transform-tools/product-spec.md) EC#6/#7 | ✅ Confirmed | AC: "Rời trang" → về Screen 1, changes discarded. "Tiếp tục edit" → ở lại |
| G7 | **Done là cách duy nhất thoát có chủ ý** — Không có nút Close (X) hay Cancel | ✅ Confirmed | AC: 2 cách thoát: (A) Done → apply + về editor; (B) Browser back → popup confirm |
| G8 | **Undo/Redo disabled khi history rỗng** | ✅ Confirmed | AC: Nút Undo/Redo ở trạng thái vô hiệu hóa khi stack rỗng |
| G9 | **Error toast khi apply fail** | ✅ Confirmed | AC: Toast tự đóng sau vài giây. Message: *"Failed to apply perspective. Please try again."* — ref [Save Mockup & Leave Page Confirmation](../transform-tools/product-spec.md) |
| G10 | **Mockup wrap ẩn trong tool mode — không thể switch mockup khi đang chỉnh transform.** Mỗi mockup variant lưu perspective data riêng biệt. Muốn setup cho mockup khác → Done (lưu hiện tại) → về editor → switch mockup → mở Perspective lại. | ✅ Confirmed | AC: (1) Mockup wrap hidden trong tool mode (2) Perspective data per-mockup (3) Không thể batch-apply cho nhiều mockups |
| G11 | **Conflict Skew / Perspective / Warp = REPLACE** — Đã có Warp/Skew → popup warning khi user click Perspective. | ✅ Confirmed | AC: Confirm Apply → xoá vĩnh viễn config cũ ngay lập tức + vào Perspective. Cancel → đóng popup, ở lại editor. Ref [Transform Conflict Warning](../transform-tools/product-spec.md) |
| G12 | **Loading/transition animation Screen 1 → Screen 2 chưa define** | 📋 Pending | Designer define: fade, slide, hay instant? |
| G13 | **Stepper value text không nhập trực tiếp** | ✅ Confirmed | AC: Click ô giá trị = no action. Chỉ slider/± thay đổi giá trị |
| G14 | **Mỗi print area có perspective data riêng — tool chỉ áp cho 1 print area tại 1 thời điểm** | ✅ Confirmed | AC: Done → switch print area → mở tool lại nếu cần |

### 🟣 Specific — Perspective

| # | Observation | Status | AC / Story Implication |
|---|------------|--------|------------------------|
| P1 | **4 corner handles only — không có edge handles** — Perspective mode ẩn edge handles (pill), chỉ hiển thị 4 corner circles. Drag corner = trigger perspective transform (không phải resize). | ✅ Confirmed | AC: Edge handles ẩn trong Perspective mode. 4 corner drag = perspective transform |
| P2 | **Slider ranges đã được xác định** — X/Y Rotate: `-45° → +45°`, Z Rotate: `-180° → +180°`, FoV: `0 → 90` (unitless, không có ° symbol). X/Y/Z thumb ở giữa (range âm/dương), FoV thumb ở đầu trái (range 0 → max). | ✅ Confirmed | AC: Bỏ ° symbol cho FoV stepper. Stepper ± disabled khi đạt giới hạn mỗi slider |
| P3 | **Corner handle drag ↔ sliders sync** — Khi drag 1 corner, hệ thống tính ngược ra giá trị slider tương ứng (homography). | ✅ Confirmed | AC: Drag corner → sliders cập nhật. Slider drag → corner handles cập nhật vị trí |
| P4 | **Không có Presets** — Panel chỉ có 4 sliders, không có preset shortcuts. | 📋 Pending | Cần PO confirm: presets có trong scope không? Bổ sung phase sau? |
| P5 | **Escape key behavior chưa define** — Không thiết kế Escape behavior (tương tự Skew) | 📋 Pending | Cần define: Escape = exit + discard? Hay không phản ứng? |
| P6 | **Tooltip position** — Đặt cạnh ranh giới giữa canvas và right panel, có mũi tên trỏ hướng liên kết | 📋 Pending | Cần kiểm tra responsive behavior khi màn hình hẹp |
| P7 | **Handles visual trong Perspective mode** — Khác biệt giữa trạng thái Perspective với Skew/Default | 📋 Pending | Cần Designer define: visual difference theo Figma |
| P8 | **"Persepective" typo trong Figma** — Toolbar text viết sai (thừa `e`) | ✅ Confirmed | Dev sửa thành "Perspective" khi implement |
---

## Open Questions

| # | Question | Impact | Priority |
|---|----------|--------|----------|
| OQ-1 | **Presets có trong scope không?** Panel hiện tại chỉ có 4 sliders. Đây là thiết kế cuối hay bổ sung presets sau? | Scope | 🟡 Important |
| OQ-2 | **Escape key behavior**: Nhấn Escape trong Perspective mode → exit + discard? Hay không phản ứng? (Tương tự Skew — chưa define) | Keyboard UX | 🟡 Important |
| OQ-3 | **Transition animation Screen 1 → Screen 2**: Fade, slide, hay instant? | Designer define | 📋 Pending |
| OQ-4 | **Handles visual trong Perspective mode**: Cách hiển thị điểm kéo có khác với Skew không? | Designer define | 🟡 Important |

---

## Screenshots Captured

| # | Screen | Screenshot | Notes |
|---|--------|------------|-------|
| 1 | Mockup Editor — Default State (Screen 1) | Captured via `get_screenshot` | Toolbar visible with "Persepective" button. Print area selected with full handles (corners + edges). Right panel shows general properties (Alignment, Transform, Appearances, Artwork placement/fill). Left sidebar with Layers panel visible. |
| 2 | Perspective Editing Mode (Screen 2) | Captured via `get_screenshot` | Dedicated perspective mode. Top nav changed to "Perspective" + "Done". Right panel shows perspective sliders (X Rotate, Y Rotate, Z Rotate, FoV) with Reset. Onboarding tooltip visible with video placeholder + "View tutorial" / "Got It" buttons. Print area has 4 corner handles only (no edge handles). Left sidebar and toolbar hidden. Bottom toolbar simplified. |


