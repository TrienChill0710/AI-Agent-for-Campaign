# Figma Analysis: Skew Tool — Mockup Editor

## Metadata

- **Figma Link:** [Create Mockup — Skew Section](https://www.figma.com/design/7XDSh4JU2qckzxElXhd7Hv/Create-Mockup?node-id=1763-54509&m=dev)
- **Skew Panel Detail:** [Create Mockup — Skew Panel Detail](https://www.figma.com/design/7XDSh4JU2qckzxElXhd7Hv/Create-Mockup?node-id=1760-35276&m=dev)
- **Feature:** Skew — Print Area Transformation
- **Date:** 2026-03-19
- **Analyzed by:** BA
- **MCP Tools Used:** `get_design_context`, `get_screenshot`, `get_metadata`
- **Prior Research:** `test-ba/figma-analysis-skew-flow-1.md`, `test-ba/skew-4-triggers-analysis.md`, `test-ba/edge-cases-skew-flow-1.md`, `test-ba/design-handoff-skew-edge-cases.md`

### 📋 Pending Items

> Tất cả pending items liên quan Skew được track tại **[Product Specification](../transform-tools/product-spec.md)** (item #10, #11, #12)

---

## Screens Identified

| # | Screen Name | Purpose | Figma Frame |
|---|-------------|---------|-------------|
| 1 | **Mockup Editor — Toolbar Active + General Panel** | Hiển thị trạng thái editor khi print area được chọn: toolbar nổi hiển thị trên canvas với các tool (Test with artwork, Skew, Perspective, Warp, Add mask), panel-properties bên phải hiển thị `general-action` (Alignment, Transform, Appearances, Artwork placement, Artwork fill), left-side-bar (Print Area, Image, Minimize) + Layers panel. Đây là trạng thái **trước** khi user click "Skew" trên toolbar. | Frame `1` |
| 2 | **Skew Dedicated Screen — Skew Panel + Onboarding Tooltip** | Hiển thị màn hình **riêng biệt** cho Skew mode: top-nav đổi thành title "Skew" với nút "Done" (thay vì "Save"), canvas mở rộng không gian hiển thị, Skew panel bên phải (Horizontal/Vertical sliders + 6 Presets + Reset). Tooltip/onboarding "Skew helps you adjust your print area to fit the shape of the mockup" xuất hiện bên cạnh panel ở **mỗi lần** mở Skew. **Không có left-side-bar, toolbar, hay mockup-wrap** — chỉ focus vào thao tác Skew. | Frame `2` |

---

## UI Components & Functional Elements

> *(Chi tiết kích thước pixel, bảng màu, font chữ, bo góc và đổ bóng tham chiếu trực tiếp trong file Figma.)*

### Screen 1: Mockup Editor — Toolbar Active + General Panel

| Component | Type | States | Data Required |
|-----------|------|--------|---------------|
| **Top Nav** | Header Bar | default | Logo, title-field editable (mặc định tên Mockup), Tab (Editor / Preview), Save button |
| **Left Side Bar** | Side Navigation | default (3 items) | Icons: Print area, Image, Minimize |
| **Layer Panel** | Layer List (trong left-side-bar) | default | 3 layers: Print Area (selected), Mockup Image (icon preview), Background (mặc định trong suốt) |
| **Toolbar** | Floating Bar (on canvas) | default — xuất hiện khi print area selected | 5 tools + actions: Test with artwork, **Skew**, Perspective, Warp, Add mask &#124; Copy, More options (⋮) |
| **Panel Properties — General Action** | Side Panel (Right) | type=`print-area` | Sections: Alignment (6 buttons), Transform (W/H numeric fields, Rotation °, link icon, rotate quick-action, flip H/V), Appearances (Opacity slider 100%, Blending mode dropdown: Normal), Artwork placement (3x3 grid), Artwork fill (dropdown: Fill) |
| **Canvas** | Image Display Area | `hasPrintArea=true` | Product mockup image trên canvas |
| **Print Area** | Overlay Element | `showBorder=true` (selected) | Đường viền chọn kèm 8 handles (4 edge handles + 4 corner handles) |
| **Bottom Float Toolbar** | Floating Bar (bottom center) | default | Pointer (selected), Hand, Undo, Redo, Zoom dropdown (100% ▾), Help |
| **Mockup Wrap** | Thumbnail Strip | default | Danh sách thumbnail các Mockup + Add button (+) |
| **Numeric Field (W/H)** | Input Field | default | Width & Height, icon W/H |
| **Color Field** | Input Field | default | Color picker, hex code, Opacity (%) |
| **Alignment Buttons** | Icon Button Grid (6) | default, hover | 6 tùy chọn căn lề (trái, giữa ngang, phải, trên, giữa dọc, dưới) |

### Screen 2: Skew Dedicated Screen

| Component | Type | States | Data Required |
|-----------|------|--------|---------------|
| **Top Nav — Skew Mode** | Header Bar | default | Title text: "Skew", nút "Done" — **KHÔNG CÓ** tab Editor/Preview, Logo, title-field editable |
| **Panel Properties — Skew** | Side Panel (Right) | default | Skew title + **Reset link** ở góc trên bên phải phần panel, Horizontal slider (0°), Vertical slider (0°), "Preset" label, 6 Presets (lưới 3×2). |
| **Horizontal Skew Slider** | Slider + Stepper | default (`0°`), stepper type=`normal` | Label: "Horizontal", Stepper: [−] [0°] [+]. **X rotate: min −45°, max +45°, step 1°** |
| **Vertical Skew Slider** | Slider + Stepper | default (`0°`), stepper type=`normal` | Label: "Vertical", Stepper: [−] [0°] [+]. **Y rotate: min −45°, max +45°, step 1°** |
| **Stepper Button Group** | Button Group | type=`normal` (0° — both active), type=`min` (−45° — minus disabled), type=`max` (+45° — plus disabled), state=`normal`/`hover` | [−] button, ô hiển thị giá trị (chỉ đọc), [+] button |
| **Slider Component** | Custom Slider | thumb ở center (0°), draggable | Thanh trượt cho phép kéo qua lại quanh mốc 0° |
| **Preset Grid** | Selection Grid (3×2) | `normal`, `selected`, `hover` | 6 preset icons: (1) Flat front, (2) Slight left, (3) Slight right, (4) Strong left, (5) Flat lay, (6) Back view |
| **Tooltip / Onboarding** | Tooltip Card | hiển thị **mỗi lần** mở Skew screen | Title: "Skew", Video hướng dẫn, Description: "Skew helps you adjust your print area to fit the shape of the mockup", Buttons: "View tutorial", "Got It". |
| **Canvas** | Image Display Area | expanded mode | Mở rộng không gian hiển thị tối đa do ẩn left sidebar |
| **Print Area (Skew Mode)** | Overlay Element | selected | 8 handles (4 corner dots + 4 mid-edge actions). **AC: Khi trong Skew mode, user kéo 4 điểm góc hoặc điểm giữa cạnh để làm nghiêng (skew) — không phải resize** |
| **Bottom Float Toolbar (Skew mode)** | Floating Bar | default | **Không có** Pointer, Hand tools. Chỉ có: Undo, Redo, Zoom (100% ▾), Help |
| **Reset Link** | Text Button | default, hover, disabled | Text: "Reset" (disabled khi H=0° V=0°). **Vị trí: bên phải title "Skew" trong panel, không phải trên top-nav** |

---

## Interaction States

### Screen 1: Mockup Editor — Toolbar Active

| Element | Default | Hover | Active/Selected | Disabled | Error | Loading |
|---------|---------|-------|-----------------|----------|-------|---------|
| Toolbar — "Skew" item | ✅ | ✅ | ✅ (cần define active state khi đang trong Skew screen) | ❌ | N/A | N/A |
| Toolbar — các items khác | ✅ | ✅ | ✅ | ❌ | N/A | N/A |
| Save button | ✅ | ✅ | N/A | ✅ (ref [Save Mockup & Leave Page Confirmation](../transform-tools/product-spec.md)) | N/A | N/A |
| Layer cards | ✅ | ✅ | ✅ (highlighted) | N/A | N/A | N/A |
| Alignment buttons | ✅ | ✅ | ✅ | N/A | N/A | N/A |
| Numeric fields (W/H) | ✅ | ✅ | ✅ (focus/edit state) | N/A | ✅ | N/A |
| Opacity slider | ✅ (100%) | N/A | ✅ (draggable) | N/A | N/A | N/A |
| Blending mode dropdown | ✅ ("Normal") | ✅ | ✅ (expanded state — cần Designer) | N/A | N/A | N/A |
| Artwork fill dropdown | ✅ ("Fill") | ✅ | ✅ (expanded state — cần Designer) | N/A | N/A | N/A |
| Undo/Redo (float toolbar) | ✅ | ✅ | N/A | ✅ (disabled khi stack rỗng) | N/A | N/A |

### Screen 2: Skew Dedicated Screen

| Element | Default | Hover | Active/Selected | Disabled | Error | Loading |
|---------|---------|-------|-----------------|----------|-------|---------|
| Horizontal Skew Slider | ✅ (`0°`, thumb center) | N/A | ✅ (draggable — canvas real-time preview) | N/A | N/A | N/A |
| Vertical Skew Slider | ✅ (`0°`, thumb center) | N/A | ✅ (draggable — canvas real-time preview) | N/A | N/A | N/A |
| Stepper [−] button | ✅ | ✅ | N/A | ✅ (`type=min` khi H/V = −45°, disabled) | N/A | N/A |
| Stepper [+] button | ✅ | ✅ | N/A | ✅ (`type=max` khi H/V = +45°, disabled) | N/A | N/A |
| Stepper value text | ✅ ("0°") | N/A | ❌ (click-to-edit: chỉ hiển thị giá trị — không nhập số trực tiếp) | N/A | N/A | N/A |
| Preset buttons (6) | ✅ (`normal`) | ✅ (`hover`) | ✅ (`selected`) | N/A | N/A | N/A |
| Preset tooltip (hover) | ✅ (hiện tên preset khi hover) | N/A | N/A | N/A | N/A | N/A |
| Reset link | ✅ (active) | ✅ | N/A | ✅ (disabled khi H=0° V=0°) | N/A | N/A |
| Done button | ✅ | ✅ | N/A | N/A | N/A | N/A |
| Tooltip — "Got It" | ✅ | ✅ | N/A | N/A | N/A | N/A |
| Tooltip — "View tutorial" | ✅ | ✅ | N/A | N/A | N/A | N/A |
| Canvas print area handles | ✅ | ✅ (cursor đổi — cần define) | N/A | N/A | N/A | N/A |
| Undo/Redo (float toolbar) | ✅ | ✅ | N/A | ✅ (disabled khi stack rỗng) | N/A | N/A |

---

## Data Requirements

| Component/Screen | Data Field | Source | Required? | Validation |
|-----------------|------------|--------|-----------|------------|
| Skew Panel | `horizontalSkew` | User input (slider / ± / preset / canvas handle drag) | Yes | **X rotate.** Range: **−45° → +45°**, default: `0°`, step: `1°`. Đơn vị: degree (°) |
| Skew Panel | `verticalSkew` | User input (slider / ± / preset / canvas handle drag) | Yes | **Y rotate.** Range: **−45° → +45°**, default: `0°`, step: `1°`. Đơn vị: degree (°) |
| Skew Panel | `selectedPreset` | User selection (1 của 6 presets) | No | Enum: preset index 1–6. Deselect khi slider ≠ preset value. Null khi không chọn. |
| Skew Panel | `presetTransforms[]` | System config | Yes | 6 presets (confirmed): (1) **Flat front** H:0° V:0°; (2) **Slight left** H:−15° V:0°; (3) **Slight right** H:+15° V:0°; (4) **Strong left** H:−24° V:0°; (5) **Flat lay** H:−15° V:0°; (6) **Back view** H:−15° V:0°. **Lưu ý:** Preset #2/#5/#6 cùng H slider value (−15°) nhưng khác góc phối cảnh nội bộ tạo hiệu ứng hình ảnh khác nhau. |
| Skew Panel | `skewApplyState` | System | Yes | Enum: `idle` (H=0,V=0), `preview` (đang chỉnh — real-time apply), `applied` (Done đã click). **Auto-apply real-time** khi kéo slider/handle/chọn preset |
| Top Nav (Screen 1) | `mockupTitle` | User input (inline edit) | Yes | String, editable inline |
| Top Nav (Screen 2) | `screenTitle` | System | No | Fixed text: "Skew" |
| General Panel | `printAreaWidth` | User input / system | Yes | Integer, mặc định theo vùng in khởi tạo |
| General Panel | `printAreaHeight` | User input / system | Yes | Integer, mặc định theo vùng in khởi tạo |
| General Panel | `rotation` | User input | No | Integer, unit: degree (°). Default: `0°` |
| General Panel | `opacity` | User input (slider) | Yes | Integer, range: 0–100, unit: %. Default: `100` |
| General Panel | `blendingMode` | User selection (dropdown) | No | Enum: Normal, Multiply, Screen, etc. Default: `Normal` |
| General Panel | `artworkPlacement` | User selection (3x3 grid) | No | Enum: 9 positions. Default: `center-center` |
| General Panel | `artworkFill` | User selection (dropdown) | No | Enum: Fill, Fit. Default: `Fill` |
| Canvas | `mockupImage` | System (uploaded/selected) | Yes | Image file |
| Canvas | `canvasSize` | System | Yes | Mở rộng không gian hiển thị khi ẩn left panel |
| Layers Panel | `layers[]` | System | Yes | Print Area, Mockup Image, Background |
| Mockup Wrap | `mockupVariants[]` | System | Yes (Screen 1) | Danh sách mockup trong phiên. **Mỗi mockup có 1 skew riêng biệt** |
| Tooltip / Onboarding | `showOnboarding` | State (per session) | Yes | Hiển thị **mỗi lần** mở Skew screen. Dismiss khi click "Got It". |
| Stepper Button | `stepperType` | Computed | Yes | `normal` (0° — cả 2 nút active), `min` (H/V = −45° — minus disabled), `max` (H/V = +45° — plus disabled) |
| Combined limit | `combinedLimit` | Computed | Yes | **Warn only — không chặn.** Tính `\|H\| + \|V\|`. Zone normal (<50°): không indicator. Zone warning (50–59°): slider chuyển trạng thái cảnh báo vàng. Zone over (≥60°): slider chuyển trạng thái cảnh báo đỏ + toast 1 lần. Slider **vẫn di chuyển** ở mọi zone |
| Handle drag | `handleSkewMode` | System | Yes | Khi trong Skew screen, 4 corner dots và 4 edge handles → trigger skew thay vì resize. Kết quả ánh xạ sang `horizontalSkew` / `verticalSkew` |

---

## Flow Transitions

```
[Screen 1: Mockup Editor — Print Area Selected]
       │
       ├── Click "Skew" trên Toolbar
       │       └──▶ [Screen 2: Skew Dedicated Screen]
       │                   │
       │                   ├── Tooltip/Onboarding hiển thị (MỖI LẦN vào Skew)
       │                   │       ├── Click "Got It" → Dismiss tooltip, chuyển sang thao tác Skew
       │                   │       └── Click "View tutorial" → [📋 TBD — Link video sẽ bổ sung sau]
       │                   │
       │                   ├── [Trigger 1] Chỉnh Horizontal/Vertical slider (drag)
       │                   │       ├── AUTO-APPLY real-time → Canvas preview cập nhật ngay
       │                   │       ├── Stepper value đồng bộ
       │                   │       └── Nếu giá trị khớp 1 preset → auto-select preset đó
       │                   │
       │                   ├── [Trigger 2] Click nút [±] (stepper)
       │                   │       ├── Tăng/giảm 1° mỗi click
       │                   │       ├── AUTO-APPLY real-time → Canvas preview + slider thumb đồng bộ
       │                   │       └── Stepper type=min/max khi đạt -45°/+45° (icon disabled)
       │                   │
       │                   ├── [Trigger 3] Click vào Preset (1 trong 6)
       │                   │       ├── Auto-fill H/V slider values từ preset transform
       │                   │       ├── AUTO-APPLY real-time → Canvas preview
       │                   │       ├── Preset đổi sang state=selected (border pink)
       │                   │       └── Preset khác deselect
       │                   │
       │                   ├── [Trigger 4] Drag handle trên print area (canvas)
       │                   │       ├── 4 corner dots và 4 edge actions → trigger SKEW drag (không phải resize)
       │                   │       ├── AUTO-APPLY real-time → Slider H/V đồng bộ giá trị
       │                   │       └── Canvas preview cập nhật khi drag
       │                   │
       │                   ├── Click "Reset" (link trong Skew panel)
       │                   │       ├── H = 0°, V = 0°, deselect all presets
       │                   │       ├── Canvas revert về skew ban đầu
       │                   │       └── Reset link disabled khi H=0° V=0°
       │                   │
       │                   └── Click "Done" (top-right)
       │                           ├── FINAL APPLY: lưu giá trị H/V hiện tại vào mockup data
       │                           └──▶ [Screen 1: Mockup Editor — Trở về với skew đã được apply]
       │
       ├── [Thoát khác] Browser back button (khi đang ở Skew screen)
       │       └──▶ Hiển thị popup xác nhận rời trang
       │               ├── Confirm rời → Navigate về Screen 1 (skew changes discarded)
       │               └── Tiếp tục edit → Đóng popup, giữ Skew screen
       │               ► Ref: [Save Mockup & Leave Page Confirmation](../transform-tools/product-spec.md) edge case #6/#7 — cùng popup
       │
       ├── Click "Perspective" / "Warp" (Screen 1) — cùng nhóm Shape Transform
       │       └──▶ Respective tools (⚠️ Nếu đã có Skew data → hiện popup conflict warning. Confirmed: REPLACE — xem Q8)
       │
       ├── Click "Test with artwork" / "Add mask" (Screen 1) — tools độc lập, không liên quan Skew
       │       └──▶ Respective tools (không có conflict)
       │
       ├── Click panel sections — Screen 1 (Alignment, Transform, etc.)
       │       └──▶ Edit print area properties
       │
       ├── Click layer items (Left Panel) — Screen 1
       │       └──▶ Select/deselect layers
       │
       └── Click "Save" (Top Right) — Screen 1
               └──▶ Save mockup (ref Save Mockup & Leave Page Confirmation)
```

---

## Edge Cases from Design

### 🔵 General — Áp dụng chung cho Skew / Perspective / Warp

| # | Observation | Status | AC / Story Implication |
|---|------------|--------|------------------------|
| G1 | **Dedicated screen mode** — Click tool trên toolbar → navigate sang màn hình riêng biệt: top-nav chỉ có title + "Done", left-side-bar ẩn, floating toolbar ẩn, mockup-wrap ẩn, canvas mở rộng, bottom toolbar simplified (Undo/Redo/Zoom/Help only) | ✅ Confirmed | AC: Tất cả 3 tools đều chuyển sang dedicated screen cùng pattern. Cần define transition animation (📋 Pending) |
| G2 | **Done = final apply + return to editor — luôn enabled** — Thay đổi auto-apply real-time trong mode. Click "Done" = final apply vào mockup data + navigate về editor. Done luôn clickable kể cả khi chưa thay đổi gì. | ✅ Confirmed | AC: (1) Done = final apply (2) Navigate về Canvas Editor (3) Done always enabled |
| G3 | **Reset trong panel — disabled khi về default** — "Reset" là text link cạnh title trong panel (không phải cạnh "Done" trên top-nav). Disabled khi tất cả giá trị = default. | ✅ Confirmed | AC: Reset đặt tại góc trên bên phải panel section |
| G4 | **Onboarding tooltip hiển thị MỖI LẦN vào tool mode** — Không persist, không có flag first-time-only. | ✅ Confirmed | AC: Mỗi khi navigate vào tool mode, tooltip xuất hiện. Dismiss = "Got It". Không lưu trạng thái |
| G5 | **Auto-apply real-time** — Mỗi thao tác (slider drag, ± click, preset/handle) → canvas preview cập nhật ngay | ✅ Confirmed | AC: Không cần confirm riêng. Canvas reflects changes live |
| G6 | **Browser back → popup xác nhận rời trang** — Popup cùng design [Save Mockup & Leave Page Confirmation](../transform-tools/product-spec.md) EC#6/#7: "Rời trang" (discard) vs "Tiếp tục edit" | ✅ Confirmed | AC: Áp dụng cho đóng tab / navigate URL |
| G7 | **Done là cách duy nhất thoát có chủ ý** — Không có nút Close (X) hay Cancel | ✅ Confirmed | AC: 2 cách thoát: (A) Done → apply + về editor; (B) Browser back → popup confirm |
| G8 | **Undo/Redo disabled khi history rỗng** | ✅ Confirmed | AC: Undo/Redo vô hiệu hóa khi stack rỗng |
| G9 | **Error toast khi apply fail** | ✅ Confirmed | AC: Toast tự đóng sau vài giây. Message: *"Failed to apply skew. Please try again."* — ref [Save Mockup & Leave Page Confirmation](../transform-tools/product-spec.md) |
| G10 | **Mockup wrap ẩn trong tool mode — không thể switch mockup khi đang chỉnh transform.** Mỗi mockup variant lưu transform data riêng biệt (skew mockup 1 ≠ skew mockup 2). Muốn setup cho mockup khác → Done (lưu hiện tại) → về editor → switch mockup → mở tool lại. | ✅ Confirmed | AC: (1) Mockup wrap hidden trong tool mode (2) Transform data per-mockup (3) Không thể batch-apply cho nhiều mockups |
| G11 | **Conflict Skew / Perspective / Warp = REPLACE** — Nếu đã có transform của tool khác → popup warning khi vào tool mới | ✅ Confirmed (Q8) | AC: Confirm Apply → xoá vĩnh viễn config cũ ngay lập tức + vào tool mới. Cancel → đóng popup, ở lại editor. Popup text: "Replace current adjustments?" / "Applying this will reset your existing [tool] settings." Ref [Transform Conflict Warning](../transform-tools/product-spec.md) |
| G12 | **Loading/transition animation Screen 1 → Screen 2 chưa define** | 📋 Pending | Designer define: fade, slide, hay instant? |
| G13 | **Stepper value text không nhập trực tiếp** | ✅ Confirmed | AC: Click ô giá trị = no action. Chỉ slider/± thay đổi giá trị |
| G14 | **Mỗi print area có transform data riêng — tool chỉ áp cho 1 print area tại 1 thời điểm** | ✅ Confirmed | AC: Done → switch print area → mở tool lại nếu cần |

### 🟣 Specific — Skew

| # | Observation | Status | AC / Story Implication |
|---|------------|--------|------------------------|
| S1 | **Canvas handles trong Skew mode → skew drag (không phải resize)** — 4 corner dots + 4 mid-edge actions trigger SKEW, không phải RESIZE | ✅ Confirmed | AC: Drag behavior = skew. Kết quả ánh xạ sang H/V slider values |
| S2 | **Canvas tự căn chỉnh theo không gian còn lại khi mở Right Panel** | ✅ Confirmed | Vùng Canvas tự co giãn theo kích thước cửa sổ và panel bên phải |
| S3 | **Handles visual trong Skew mode** | 📋 Pending | Cần Designer confirm visual khác biệt vs default/selected state |
| S4 | **Stepper min/max ±45° — disabled icon. Step: 1°** | ✅ Confirmed | `type=min` (-45°): minus disabled. `type=max` (+45°): plus disabled |
| S5 | **Combined limit H + V — warn only, không chặn** | ✅ Confirmed | Zone 1 (<50°): normal. Zone 2 (50-59°): trạng thái cảnh báo vàng. Zone 3 (≥60°): trạng thái cảnh báo đỏ + toast 1 lần. **Slider vẫn di chuyển.** |
| S6 | **Preset selected state — đánh dấu nổi bật trên ô được chọn** | ✅ Confirmed | AC: Click preset → trạng thái `selected`. Deselect khi user adjust slider thủ công |
| S7 | **Preset icons không có text label — cần tooltip hover** | ✅ Confirmed | AC: Hover → tooltip tên: Flat front, Slight left, Slight right, Strong left, Flat lay, Back view |
| S8 | **Preset transforms phức tạp hơn H/V slider** — Các tham số phối cảnh là nội bộ, không hiển thị lên slider | ✅ Confirmed | AC: Slider chỉ hiển thị H/V degree |
| S9 | **"View tutorial" destination chưa xác định** | 📋 Pending | Bổ sung URL sau khi video sẵn sàng |
---

## Screenshots Captured

| # | Screen | Notes |
|---|--------|-------|
| 1 | Frame 1 — Mockup Editor, Toolbar Active | Left: Side-bar + Layers panel. Center: T-shirt canvas với print area selected. Top: Toolbar (Test with artwork, Skew, Perspective, Warp, Add mask, Copy, ⋮). Right: Panel properties — general-action. Bottom: Float toolbar (Pointer selected, Hand, Undo, Redo, 100%, Help). Bottom-center: Mockup-wrap (thumbnail + add button). |
| 2 | Frame 2 — Skew Dedicated Screen | Top: "Skew" title + "Done". Center: T-shirt canvas mở rộng với print area + handles. Right: Skew panel — "Skew" / "Reset", Horizontal slider 0°, Vertical slider 0°, 6 Preset icons. Left-center: Tooltip/Onboarding + video placeholder + "View tutorial" + "Got It". Bottom: Undo, Redo, 100%, Help. |

---

## Annotations & Notes từ Figma

| # | Annotation/Note | Location | Nội dung |
|---|----------------|----------|----------|
| 1 | **Flow transition arrow** | Between Frame 1 → Frame 2 | Navigate thẳng từ editor → Skew screen (không branching) |
| 2 | **Tooltip description text** | Frame 2, tooltip component | "Skew helps you adjust your print area to fit the shape of the mockup" |
| 3 | **Video placeholder trong tooltip** | Frame 2, tooltip | Vùng xem video hướng dẫn trong tooltip (nội dung video TBD) |
| 4 | **Reset button trong panel** | Frame 2 | "Reset" hiển thị dạng text link trong phần tiêu đề của Skew panel |
| 5 | **Panel properties switching** | Frame 1 & Frame 2 | Chỉ 1 panel hiển thị cùng lúc — Skew panel visible khi ở Skew mode, general-action visible khi ở editor mode |
| 6 | **Handles state trong Skew mode** | Component definition | Visual handles trong Skew mode khác với trạng thái chọn mặc định (chi tiết xem Figma) |

---

## Open Questions (còn lại — cần Designer xác nhận)

| # | Câu hỏi | Loại | Priority |
|---|---------|------|----------|
| Q1 | **Transition animation Screen 1 → Screen 2?** Fade, slide, hay instant? | Designer | 📋 Pending (Checklist) |
| Q2 | **Handles visual trong Skew mode** — Khác biệt với trạng thái default như thế nào? (tham chiếu Figma) | Designer | Medium |
| Q3 | **Preset tooltip names** — ✅ **Confirmed:** Flat front, Slight left, Slight right, Strong left, Flat lay, Back view | — | — |
| Q4 | **Màu trạng thái cảnh báo (vàng/đỏ) của slider khi vượt ngưỡng** | Designer | Low |
| Q5 | **Trạng thái disabled của nút Reset link** | Designer | Low |

| Q7 | **Preset #2/#5/#6 cùng H slider value (-15°)** — ✅ **Confirmed:** Slight left, Flat lay, Back view đều có H=-15° V=0° trên slider, khác biệt hiệu ứng biến dạng thực tế trên canvas. | — | — |
| Q8 | **Skew + Warp + Perspective conflict** — Confirmed: **REPLACE** (không cộng dồn). Nếu mockup đã có Warp/Perspective → hiện popup warning khi user click Skew: "Replace current adjustments?" / "Applying this will reset your existing [tool] settings." User confirm Apply → xoá vĩnh viễn config cũ ngay lập tức + vào Skew screen. User cancel → đóng popup, ở lại editor. Ref [Transform Conflict Warning](../transform-tools/product-spec.md) | ✅ Confirmed | — |
