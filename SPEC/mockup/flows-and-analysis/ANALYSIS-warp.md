# Figma Analysis: Warp Tool

## Metadata

- **Figma Link:** [Warp Section](https://www.figma.com/design/7XDSh4JU2qckzxElXhd7Hv/Create-Mockup?node-id=2065-12758&m=dev)
- **Feature:** Warp — Print Area Mesh Deformation (Mockup Editor)
- **Date:** 2026-03-19
- **Analyzed by:** BA
- **MCP Tools Used:** `get_design_context`, `get_metadata`, `get_screenshot`
- **Prior Research:** `ecb1eecf-5441-4266-bfc3-f1e9dd8ce6c5` (Analyzing Warp Business Logic)

### 📋 Pending Items

> Tất cả pending items liên quan Warp được track tại **[PENDING-sprint-general.md](../transform-tools/product-spec.md)**

---

## Screens Identified

| # | Screen Name | Purpose | Figma Frame |
|---|-------------|---------|-------------|
| 1 | **Mockup Editor — Toolbar Active + General Panel** | Hiển thị trạng thái editor khi print area được chọn: toolbar nổi hiển thị trên canvas với các tool (Test with artwork, Skew, Perspective, **Warp**, Add mask), panel-properties bên phải hiển thị `general-action` (Alignment, Transform, Appearances, Artwork placement, Artwork fill), left-side-bar + Layers panel. Đây là trạng thái **trước** khi user click "Warp" trên toolbar. | Frame `1` |
| 2 | **Warp Mode — Onboarding + Mesh Grid 3×3** | Sau khi click "Warp" trên toolbar: top-nav đổi thành title "**Warp**" + nút "**Done**" (thay vì "Save"), canvas mở rộng không gian hiển thị, left-sidebar ẩn, toolbar ẩn. Mesh grid **3×3** xuất hiện trên print area (dạng control points). Panel phải chuyển sang bảng thuộc tính **Warp** với 3 sliders (Strength, Horizontal, Vertical). Tooltip/Onboarding xuất hiện (mỗi lần vào Warp). | Frame `2` |
| 3 | **Warp Mode — Full Mesh Grid 5×5** | Trạng thái Warp đang được tương tác / preset lớn hơn: mesh grid **5×5** đầy đủ, các control point handles trên print area. Warp panel vẫn hiển thị. Không còn onboarding tooltip. Đây là trạng thái khi user đã tương tác hoặc chọn mesh lớn hơn. | Frame `3` |

### Quan sát quan trọng về Screen Transition (Đã confirmed từ Skew/Perspective)

> ⚠️ **Warp là một "mode" riêng biệt** — không phải chỉ mở thêm panel bên phải. Khi user vào Warp mode:
> - Top nav: title → "Warp", button → "Done"
> - Left sidebar **ẩn** đi hoàn toàn
> - Canvas **mở rộng** chiếm phần không gian trống
> - Floating toolbar và Mockup wrap **ẩn** đi
> - Bottom toolbar **giản lược** còn Undo/Redo + Zoom + Help (không có Pointer/Hand tools)

---

## UI Components & Functional Elements

> *(Chi tiết kích thước pixel, bảng màu, font chữ, bo góc và đổ bóng tham chiếu trực tiếp trong file Figma.)*

### Screen 1: Mockup Editor — Toolbar Active + General Panel

_(Layout giống Screen 1 của Skew và Perspective — cùng Editor Context)_

| Component | Type | States | Data Required |
|-----------|------|--------|---------------|
| **Top Nav** | Header Bar | default | Logo, title-field editable, Tab (Editor / Preview), Save button |
| **Left Side Bar** | Side Navigation | default (3 items) | Icons: Print area, Image, Minimize |
| **Layer Panel** | Layer List (trong left-side-bar) | default | 3 layers: Print Area (selected), Mockup Image (icon preview), Background |
| **Toolbar** | Floating Bar (on canvas) | default — xuất hiện khi print area selected | 5 tools: Test with artwork, Skew, Perspective, **Warp**, Add mask &#124; Copy, More options (⋮) |
| **Panel Properties — General Action** | Side Panel (Right) | type=`print-area` | Alignment (6 buttons), Transform (W/H, Rotation), Appearances (Opacity, Blending mode), Artwork placement (3x3 grid), Artwork fill (dropdown) |
| **Canvas** | Image Display Area | `hasPrintArea=true` | Product mockup image trên canvas |
| **Print Area** | Overlay Element | `showBorder=true` (selected) | Đường viền chọn kèm 8 handles (4 góc + 4 cạnh) |
| **Bottom Float Toolbar** | Floating Bar (bottom center) | default | Pointer (selected), Hand, Undo, Redo, Zoom dropdown (100% ▾), Help |
| **Mockup Wrap** | Thumbnail Strip | default | Danh sách thumbnail mockup + Add button (+) |

### Screen 2 & 3: Warp Dedicated Mode

| Component | Type | States | Data Required |
|-----------|------|--------|---------------|
| **Top Nav — Warp Mode** | Header Bar | default | Title: "Warp", nút **"Done"** — **KHÔNG CÓ** tab Editor/Preview, logo, title-field editable |
| **Panel Properties — Warp** | Side Panel (Right) | default | Title "Warp" + **Reset** text link ở góc trên bên phải panel, 3 sliders (Strength, Horizontal, Vertical) |
| **Strength Slider** | Slider + StepperBtnGroup | default (`0°`), stepper type=`normal` | Label: "Strength", Stepper: [−] [0°] [+]. Range: ±45°, step 1° |
| **Horizontal Slider** | Slider + StepperBtnGroup | default (`0°`), stepper type=`normal` | Label: "Horizontal", Stepper: [−] [0°] [+] |
| **Vertical Slider** | Slider + StepperBtnGroup | default (`0°`), stepper type=`normal` | Label: "Vertical", Stepper: [−] [0°] [+] |
| **StepperBtnGroup** | Button Group | type=`normal`/`min`/`max`, state=`normal`/`hover` | [−] button, value text, [+] button. Disabled tương ứng khi đạt min/max |
| **Slider Component** | Custom Slider | default, draggable | Thanh trượt cho phép kéo quanh mốc `0°` |
| **Reset Link** | Text Button | default (active), disabled (khi tất cả = 0°) | Text: "Reset". **Vị trí: bên phải title "Warp" trong panel, không phải top-nav** |
| **Mesh Grid — Print Area** | Canvas overlay | 3×3 (Screen 2), 5×5 (Screen 3) | Control point handles (draggable), grid lines |
| **Mesh Handle (control point)** | Interaction element | default, hover(?), active/drag(?) | Control point handle tròn kéo được trực tiếp trên lưới. Position data (x, y) |
| **Tooltip / Onboarding** | Tooltip Card | visible (mỗi lần vào Warp mode), dismissed | Title: "Warp", Video area, Description text, Buttons: "View tutorial" + "Got It". |
| **Canvas (Warp mode)** | Image Display Area | expanded mode | Mở rộng không gian hiển thị khi ẩn left sidebar |
| **Print Area (Warp mode)** | Overlay Element | Warp active state | Mesh grid hiển thị đè lên vùng in |
| **Bottom Float Toolbar (Warp mode)** | Floating Bar | simplified | **KHÔNG CÓ** Pointer, Hand tools. Chỉ có: Undo, Redo, Zoom (100% ▾), Help |

---

## Interaction States

### Screen 1: Mockup Editor — Toolbar Active

_(Giống Screen 1 Skew/Perspective — xem ANALYSIS-skew.md để tham chiếu đầy đủ)_

| Element | Default | Hover | Active/Selected | Disabled | Error | Loading |
|---------|---------|-------|-----------------|----------|-------|---------|
| Toolbar — "Warp" item | ✅ | ✅ | ✅ (cần define active state khi đang ở Warp mode) | ❌ | N/A | N/A |
| Toolbar — các items khác | ✅ | ✅ | ✅ | ❌ | N/A | N/A |
| Save button | ✅ | ✅ | N/A | ✅ (ref [Save Mockup & Leave Page Confirmation](../transform-tools/product-spec.md)) | N/A | N/A |
| Layer cards | ✅ | ✅ | ✅ (highlighted) | N/A | N/A | N/A |
| Undo/Redo (float toolbar) | ✅ | ✅ | N/A | ✅ (disabled khi stack rỗng) | N/A | N/A |

### Screen 2 & 3: Warp Dedicated Mode

| Element | Default | Hover | Active/Selected | Disabled | Error | Loading |
|---------|---------|-------|-----------------|----------|-------|---------|
| Strength Slider | ✅ (`0°`, thumb center) | N/A | ✅ (draggable — canvas real-time preview) | N/A | N/A | N/A |
| Horizontal Slider | ✅ (`0°`, thumb center) | N/A | ✅ (draggable — canvas real-time preview) | N/A | N/A | N/A |
| Vertical Slider | ✅ (`0°`, thumb center) | N/A | ✅ (draggable — canvas real-time preview) | N/A | N/A | N/A |
| Stepper [−] button | ✅ | ✅ | N/A | ✅ (`type=min` khi slider đạt min, disabled) | N/A | N/A |
| Stepper [+] button | ✅ | ✅ | N/A | ✅ (`type=max` khi slider đạt max, disabled) | N/A | N/A |
| Stepper value text | ✅ ("0°") | N/A | ❌ (click-to-edit: không nhập trực tiếp) | N/A | N/A | N/A |
| Reset link | ✅ (active) | ✅ | N/A | ✅ (disabled khi tất cả sliders = 0°) | N/A | N/A |
| Done button | ✅ | ✅ | N/A | N/A | N/A | N/A |
| Mesh Handles | ✅ | ❌ (cần define) | ❌ (drag state cần define) | N/A | N/A | N/A |
| Mesh Grid lines | ✅ | N/A | N/A | N/A | N/A | N/A |
| Tooltip — "Got It" | ✅ | ✅ | N/A | N/A | N/A | N/A |
| Tooltip — "View tutorial" | ✅ (outlined) | ✅ | N/A | N/A | N/A | N/A |
| Undo/Redo (float toolbar) | ✅ | ✅ | N/A | ✅ (disabled khi stack rỗng) | N/A | N/A |

---

## Data Requirements

| Component/Screen | Data Field | Source | Required? | Validation |
|-----------------|------------|--------|-----------|------------|
| Warp Panel | `strength` | User input (slider / ± / canvas interaction) | Yes | Integer, đơn vị `°`. Default: `0°`. Range ±45°, step 1° |
| Warp Panel | `horizontalWarp` | User input (slider / ±) | Yes | Integer, đơn vị `°`. Default: `0°`. Range ±45°, step 1° |
| Warp Panel | `verticalWarp` | User input (slider / ±) | Yes | Integer, đơn vị `°`. Default: `0°`. Range ±45°, step 1° |
| Warp Panel | `meshGridSize` | User selection / System | Yes | Design hiển thị 3×3 (Screen 2) và 5×5 (Screen 3) |
| Canvas | `meshControlPoints[]` | Computed từ meshGridSize + user drag | Yes | Mảng tọa độ `{x, y}` cho mỗi handle |
| Warp Panel | `warpApplyState` | System | Yes | Enum: `idle` (tất cả = 0, mesh = default), `preview` (đang chỉnh — real-time apply), `applied` (Done đã click) |
| Tooltip / Onboarding | `showOnboarding` | State (per session, không persist) | Yes | Hiển thị **mỗi lần** vào Warp mode (tương tự Skew). Dismiss khi click "Got It" |
| Stepper Button | `stepperType` | Computed | Yes | `normal` (0° — cả 2 nút active), `min` (đạt min — minus disabled), `max` (đạt max — plus disabled) |
| Top Nav (Screen 1) | `mockupTitle` | User input (inline edit) | Yes | String, editable inline |
| Canvas | `canvasSize` | System | Yes | Mở rộng không gian hiển thị khi ẩn left sidebar |
| Layers Panel | `layers[]` | System | Yes | Array: `{ id, name, type, visibility, order }` |
| Mockup Wrap | `mockupVariants[]` | System | Yes (Screen 1) | Array of mockup thumbnails. **Mỗi mockup có warp riêng biệt** |
| Bottom Toolbar | `undoStack` / `redoStack` | System (history) | Yes | Stack-based. Disabled khi rỗng |

---

## Flow Transitions

```
[Screen 1: Mockup Editor — Print Area Selected]
       │
       ├── Click "Warp" trên Toolbar
       │       └──▶ [Screen 2: Warp Dedicated Mode]
       │                   │
       │                   ├── Layout changes:
       │                   │   ├── Top Nav → "Warp" title + "Done" button
       │                   │   ├── Left sidebar → ẩn
       │                   │   ├── Canvas → mở rộng không gian thao tác
       │                   │   ├── Toolbar (floating) → ẩn
       │                   │   ├── Mockup wrap → ẩn
       │                   │   └── Bottom toolbar → simplified (Undo/Redo + Zoom + Help only)
       │                   │
       │                   ├── Tooltip/Onboarding hiển thị (MỖI LẦN vào Warp)
       │                   │       ├── Click "Got It" → Dismiss tooltip
       │                   │       └── Click "View tutorial" → [📋 TBD — xem PENDING]
       │                   │
       │                   ├── [Trigger 1] Chỉnh Strength/Horizontal/Vertical slider (drag)
       │                   │       ├── AUTO-APPLY real-time → Canvas preview cập nhật ngay
       │                   │       ├── Stepper value đồng bộ
       │                   │       └── Mesh deformation thay đổi theo slider values
       │                   │
       │                   ├── [Trigger 2] Click nút [±] (stepper)
       │                   │       ├── Tăng/giảm 1° mỗi click
       │                   │       ├── AUTO-APPLY real-time → Canvas preview + slider thumb đồng bộ
       │                   │       └── Stepper type=min/max khi đạt giới hạn (icon disabled)
       │                   │
       │                   ├── [Trigger 3] Drag mesh grid handle trên canvas (bất kỳ handle trong 3×3 grid)
                   │       ├── Drag handle → vùng grid xung quanh distort real-time
                   │       ├── Các handles khác giữ nguyên vị trí cho đến khi được drag
                   │       ├── AUTO-APPLY real-time → Slider values đồng bộ (bidirectional)
                   │       └── Grid overlay distort theo real-time
                   │
                   ├── [Trigger 4] Double-click bên trong print area (mesh)
                   │       ├── Tạo anchor point mới tại vị trí click
                   │       ├── Anchor sinh ra 4 bezier handles dạng chữ thập (↑↓←→)
                   │       ├── Drag anchor = local distort (grid xung quanh biến dạng)
                   │       ├── Drag bezier của anchor = uốn cong grid lines cục bộ
                   │       ├── Anchor = local override — slider values KHÔNG thay đổi
                   │       └── Không giới hạn số anchors (khuyến nghị ≤ 5)
                   │
                   ├── Click "Reset" (link trong Warp panel)
                   │       ├── Tất cả sliders về 0°
                   │       ├── Corner handles + bezier handles về vị trí mặc định
                   │       ├── **Xóa tất cả custom anchor points**
                   │       ├── Canvas revert, grid overlay về rectangular
                   │       └── Reset disabled khi tất cả = default (sliders 0° + không có anchor)
       │                   │
       │                   └── Click "Done" (top-right)
       │                           ├── FINAL APPLY: lưu giá trị warp + mesh data vào mockup
       │                           └──▶ [Screen 1: Mockup Editor — Trở về với warp đã apply]
       │
       ├── [Thoát khác] Browser back button (khi đang ở Warp screen)
       │       └──▶ Hiển thị popup xác nhận rời trang (ref [Save Mockup & Leave Page Confirmation](../transform-tools/product-spec.md) EC #6/#7)
       │               ├── Confirm rời → Navigate về Screen 1 (warp changes discarded)
       │               └── Tiếp tục edit → Đóng popup, giữ Warp screen
       │
       ├── Click "Skew" / "Perspective" (Screen 1) — cùng nhóm Shape Transform
       │       └──▶ Respective tools (⚠️ Cần confirm: nếu đã có Warp data → hiện popup conflict warning trước khi switch?)
       │
       ├── Click "Test with artwork" / "Add mask" (Screen 1) — tools độc lập, không liên quan Warp
       │       └──▶ Respective tools (không có conflict)
       │
       └── Click "Save" (Top Right) — Screen 1
               └──▶ Save mockup (ref [Save Mockup & Leave Page Confirmation](../transform-tools/product-spec.md))
```

---

## Canvas Interaction Rules (Warp-specific)

> **Nguồn:** Kết hợp giữa Figma design (panel + visualization + mesh grid) và video demo reference ([warp-demo.mov](../demo-transform-tools/warp-demo.mov), [warp-double-click-demo.mov](../demo-transform-tools/warp-double-click-demo.mov)).
> - **Panel (Properties):** Giữ nguyên theo Figma — 3 sliders (Strength, Horizontal, Vertical) + Reset
> - **Canvas interaction (default):** Mesh grid 3×3 với control point handles tại mỗi intersection (theo Figma Screen 2)
> - **Canvas interaction (double-click):** Tạo anchor point mới với 4 bezier handles chữ thập (theo video reference)
> - **Visualization:** Follow Figma design — handle style, colors, grid overlay theo `BorderElement state=warp/perspective`

### Default State — Mesh Grid 3×3 Interactive

Khi user vào Warp mode, print area hiển thị **mesh grid 3×3 với 16 control point handles** (4 corners + 12 edge/interior points) tại mỗi grid intersection:

> **Visual Reference:** ![Warp Mesh Grid](../demo-transform-tools/warp-point-bezier-demo.png)
> - ● **Blue circles** = Control point handles tại mỗi grid intersection (drag để warp)
> - **Grid lines** = Nối giữa các handles, distort real-time khi drag
> - Tất cả 16 handles đều **interactive/draggable**

```
     ● ──── ● ──── ● ──── ●       3×3 mesh grid = 4×4 handles = 16 control points
     |        |        |        |
     ● ──── ● ──── ● ──── ●       ● = Control point handle (circle, draggable)
     |        |        |        |       ─ = Grid line (distort theo handles)
     ● ──── ● ──── ● ──── ●
     |        |        |        |
     ● ──── ● ──── ● ──── ●

4 corners (góc) + 8 edge handles (cạnh) + 4 interior handles (trong lưới)
```

### Interaction Rules

| # | Trigger | Behavior | Sync với Panel |
|---|---------|----------|----------------|
| R1 | **Drag mesh handle (bất kỳ handle trong grid 3×3)** | Di chuyển handle → vùng grid xung quanh distort real-time. Các handles khác giữ nguyên vị trí cho đến khi được drag | Sliders cập nhật giá trị tương ứng |
| R2 | **Double-click bên trong mesh** | Tạo **anchor point mới** tại vị trí click + **4 bezier handles dạng chữ thập** (↑↓←→). Anchor cho phép distort vùng cục bộ | Sliders không thay đổi — anchor là local override |
| R3 | **Drag anchor point (đã tạo)** | Di chuyển "tâm cục bộ" → grid xung quanh biến dạng theo | Sliders không thay đổi |
| R4 | **Drag bezier của anchor** | Uốn cong grid lines đi qua anchor point. 4 handles điều khiển 4 hướng độc lập | Sliders không thay đổi |
| R5 | **Slider drag / ± click** | Apply global transform (Strength, H Bend, V Bend) lên toàn bộ mesh — bao gồm cả mesh handles và custom anchors | Canvas handles cập nhật vị trí theo |
| R6 | **Reset** | Xóa tất cả custom anchors + mesh handles về vị trí mặc định (3×3 grid vuông) + sliders về 0 | All reset |
| R7 | **Undo (⌘Z)** | Undo từng thao tác: undo drag handle, undo add anchor, undo slider change | Bidirectional |

### Double-Click Add Anchor — Chi tiết

```
Trước double-click:               Sau double-click (thêm anchor A1):

    ● ──────────── ●                ● ──────────── ●
    |              |                |              |
    |              |                |    ◇         |
    |              |         →      |  ◇-●-◇      |    ← A1: anchor + 4 handles
    |              |                |    ◇         |
    |              |                |              |
    ● ──────────── ●                ● ──────────── ●
```

**Rules cho anchor points:**

| # | Rule | Mô tả |
|---|------|--------|
| A1 | **Vị trí** | Double-click chỉ hoạt động **bên trong vùng mesh** (print area) |
| A2 | **Số lượng** | Tối đa **5 anchors** — soft limit (chỉ warning, không chặn). Toast warning khi thêm anchor thứ 6: *"Too many anchor points may reduce visual quality."* |
| A3 | **Handle hướng** | Mỗi anchor sinh ra 4 bezier handles dạng chữ thập (up/down/left/right) |
| A4 | **Xóa anchor** | ✅ **Confirmed: chỉ qua Undo (⌘Z).** Không có right-click menu hay double-click lại. User muốn xóa anchor → ⌘Z lần lượt |
| A5 | **Anchor vs Sliders** | Sliders = **global transform**, anchors = **local override**. Khi slider thay đổi → anchors vẫn giữ offset tương đối |
| A6 | **Reset behavior** | Reset xóa hết custom anchors + trả sliders về 0 |

### Visualization — Follow Figma Design

| Element | Theo Figma Design |
|---------|------------------|
| **Corner handles** | 4 điểm neo ở 4 góc theo thiết kế Figma |
| **Bezier handles** | Tay nắm đường cong của điểm neo theo thiết kế Figma |
| **Grid overlay** | Lưới biến dạng trên vùng in theo thiết kế Figma. **⚠️ Grid chỉ để quan sát trực quan, KHÔNG tương tác kéo trực tiếp** |
| **Anchor points (double-click)** | ✅ **Confirmed:** Hiển thị đồng nhất với điểm điều khiển lưới trong [Figma Screen 3](https://www.figma.com/design/7XDSh4JU2qckzxElXhd7Hv/Create-Mockup?node-id=2388-37921&m=dev) |
| **Colors, borders, opacity** | Tham chiếu trực tiếp trong file Figma |

#### Grid Lines = Visual Feedback (giữa các mesh handles)

Với phương án mesh grid 3×3 interactive + double-click anchor, grid lines nối giữa các handles **đóng vai trò visual feedback** cho user:

| Aspect | Chi tiết |
|--------|---------|
| **Vai trò** | Feedback trực quan để user đánh giá mức độ biến dạng — grid lines cong/nén = vùng bị warp mạnh |
| **Interactive?** | ❌ Grid lines **không interactive** — user tương tác qua **mesh handles** (16 control points) và **anchor points**. Grid lines tự động distort theo |
| **Density** | Xác định bởi mesh grid 3×3 (4×4 cells). Không cần UI selector |
| **Distort behavior** | Grid lines tự động biến dạng real-time khi user drag handles, thay đổi slider, hoặc drag anchors |
| **Lợi ích 1** | Thấy rõ **vùng ảnh hưởng** khi drag anchor — grid lines xung quanh anchor cong theo |
| **Lợi ích 2** | Phát hiện **distortion quá mức** — grid lines bị nén/kéo quá → cảnh báo vùng có thể bị vỡ khi in |
| **Screen 2 vs Screen 3** | Screen 2 = 3×3 (Figma), Screen 3 = 5×5 (do thêm anchors → grid density tăng tự động hoặc do Figma minh họa state phức tạp hơn) |

---

## Edge Cases from Design

### 🔵 General — Áp dụng chung cho Skew / Perspective / Warp

| # | Observation | Status | AC / Story Implication |
|---|------------|--------|------------------------|
| G1 | **Dedicated screen mode** — Click "Warp" trên toolbar → navigate sang màn hình riêng biệt: top-nav chỉ có "Warp" + "Done", left-side-bar ẩn, floating toolbar ẩn, mockup-wrap ẩn, canvas mở rộng, bottom toolbar simplified (Undo/Redo/Zoom/Help only) | ✅ Confirmed | AC: Cùng pattern với Skew/Perspective. Cần define transition animation (📋 Pending) |
| G2 | **Done = final apply + return to editor — luôn enabled** — Thay đổi auto-apply real-time. Click "Done" = final apply vào mockup data + navigate về editor. Done always enabled. | ✅ Confirmed | AC: (1) Done = final apply warp data (2) Navigate về Canvas Editor (3) Done always enabled |
| G3 | **Reset trong panel — disabled khi về default** — "Reset" là text link cạnh "Warp" label trong panel (không phải cạnh "Done" trên top-nav). Disabled khi tất cả sliders = 0° và mesh = default. | ✅ Confirmed | AC: Reset đặt ở góc trên bên phải của Warp panel section |
| G4 | **Onboarding tooltip hiển thị MỖI LẦN vào Warp mode** — Không persist, không có flag first-time-only | ✅ Confirmed | AC: Mỗi khi navigate Screen 1 → Screen 2, tooltip xuất hiện. Dismiss = "Got It". Không lưu |
| G5 | **Auto-apply real-time** — Mỗi thao tác (slider drag, ± click, mesh handle drag) → canvas preview cập nhật ngay | ✅ Confirmed | AC: Không cần confirm riêng. Canvas reflects changes live |
| G6 | **Browser back → popup xác nhận rời trang** — Popup cùng design [Save Mockup & Leave Page Confirmation](../transform-tools/product-spec.md) EC#6/#7 | ✅ Confirmed | AC: "Rời trang" → về Screen 1, changes discarded. "Tiếp tục edit" → ở lại |
| G7 | **Done là cách duy nhất thoát có chủ ý** — Không có nút Close (X) hay Cancel | ✅ Confirmed | AC: 2 cách thoát: (A) Done → apply + về editor; (B) Browser back → popup confirm |
| G8 | **Undo/Redo disabled khi history rỗng** | ✅ Confirmed | AC: Undo/Redo vô hiệu hóa khi stack rỗng |
| G9 | **Error toast khi apply fail** | ✅ Confirmed | AC: Toast tự đóng sau vài giây. Message: *"Failed to apply warp. Please try again."* — ref [Save Mockup & Leave Page Confirmation](../transform-tools/product-spec.md) |
| G10 | **Mockup wrap ẩn trong tool mode — không thể switch mockup khi đang chỉnh transform.** Mỗi mockup variant lưu warp data riêng biệt. Muốn setup cho mockup khác → Done (lưu hiện tại) → về editor → switch mockup → mở Warp lại. | ✅ Confirmed | AC: (1) Mockup wrap hidden trong tool mode (2) Warp data per-mockup (3) Không thể batch-apply cho nhiều mockups |
| G11 | **Conflict Skew / Perspective / Warp = REPLACE** — Nếu đã có transform của tool khác → popup warning khi vào Warp. Tương tự Skew và Perspective. Chi tiết logic: [Transform Conflict Warning](../transform-tools/product-spec.md) | ✅ Confirmed | AC: Confirm Apply → xoá vĩnh viễn config cũ ngay lập tức + vào Warp. Cancel → đóng popup, ở lại editor |
| G12 | **Loading/transition animation Screen 1 → Screen 2 chưa define** | 📋 Pending | Designer define: fade, slide, hay instant? |
| G13 | **Slider ↔ Stepper bidirectional sync** — drag slider → stepper value cập nhật; click ± → slider thumb di chuyển | ✅ Confirmed | AC: Bidirectional sync giữa slider và stepper |
| G14 | **Mỗi print area có warp data riêng — tool chỉ áp cho 1 print area tại 1 thời điểm** | ✅ Confirmed | AC: Done → switch print area → mở Warp lại nếu cần |

### 🟣 Specific — Warp

| # | Observation | Status | AC / Story Implication |
|---|------------|--------|------------------------|
| W1 | **Canvas interaction: Mesh Grid 3×3 Interactive** — Default state: mesh grid 3×3 với 16 control point handles tại mỗi grid intersection (4 corners + 12 edge/interior). Tất cả handles đều draggable. User drag handle → vùng grid xung quanh distort. Double-click bên trong mesh → tạo anchor point mới với 4 bezier handles chữ thập. | ✅ Confirmed (Figma + video ref + BA decision) | AC: (1) Default = 3×3 mesh, 16 handles interactive (2) Double-click = anchor mới (3) Visualization theo Figma |
| W2 | **3 sliders = global transform, canvas handles = direct manipulation** — Sliders (Strength, H, V) apply biến dạng toàn cục. Canvas handles cho phép fine-tune trực tiếp. Bidirectional sync: slider → handles cập nhật, handles drag → sliders cập nhật | ✅ Confirmed (BA decision) | AC: Sliders và canvas handles luôn đồng bộ 2 chiều |
| W3 | **Double-click inside mesh = tạo anchor point** — Tạo anchor mới kèm 4 bezier handles chữ thập. Anchor = local override, không ảnh hưởng slider values | ✅ Confirmed (video ref) | AC: (1) Double-click trong mesh → thêm anchor (2) Anchor drag = local distort (3) Reset xóa tất cả anchors |
| W4 | **Control point bị giới hạn trong print area** — Corner handles, bezier handles, và anchor points chỉ hoạt động trong vùng print area. Drag ra ngoài biên print area → handle snap về edge. Không có xử lý ngoài print area. | ✅ Confirmed | AC: Constraint boundary = viền print area. Handle không vượt ra ngoài |
| W5 | **Hover/drag state cho mesh handles chưa được design** | 📋 Pending | Cần define: cursor thay đổi khi hover? Hiển thị nổi bật khi drag? |
| W6 | **Stepper range cho 3 sliders — tương tự Skew/Perspective:** Strength: −45° → +45°, H Bend: −45° → +45°, V Bend: −45° → +45°. Step = 1°. Thumb bắt đầu giữa slider (giá trị 0°). | ✅ Confirmed | AC: Range ±45° cho cả 3 sliders. `type=min` khi value = −45°, `type=max` khi value = +45° |
| W7 | **Trạng thái vùng in trong Warp mode** — Khi user vào Warp mode, print area chuyển sang hiển thị mesh grid 3×3 với control point handles thay vì các resize handles thông thường. Trong Warp mode, user **không thể resize** print area — chỉ có thể warp. | ✅ Confirmed (Figma ref) | AC: Vùng in chuyển sang hiển thị lưới warp và vô hiệu hóa thao tác resize |
| W8 | **"View tutorial" destination chưa xác định** | 📋 Pending | Sẽ bổ sung URL sau khi video sẵn sàng (tương tự Skew) |
| W9 | **Xóa anchor point — chỉ qua Undo (⌘Z)** — Không có right-click menu hay double-click lại. User muốn xóa → undo lần lượt các thao tác gần nhất | ✅ Confirmed | AC: Không có context menu cho anchor. Undo = cách duy nhất xóa |
| W10 | **Anchor point visual** — Tham chiếu kiểu điểm điều khiển trong [Figma](https://www.figma.com/design/7XDSh4JU2qckzxElXhd7Hv/Create-Mockup?node-id=2388-37921&m=dev) | ✅ Confirmed (Figma ref) | AC: Anchor point dùng chung kiểu hiển thị với điểm điều khiển lưới |
| W11 | **Giới hạn số anchor points — max 5, soft limit (chỉ warning)** — User vẫn có thể thêm anchor thứ 6+ nhưng hiển thị toast warning: *"Too many anchor points may reduce visual quality."* | ✅ Confirmed | AC: Soft limit = 5. Warning toast 1 lần khi vượt. Không chặn action |
| W12 | **Slider ↔ Canvas Mapping** — 3 sliders là global deformation parameters: **Strength** = biên độ warp tổng thể (0° = hình gốc). **H Bend** = uốn cong 2 cạnh dọc (trái/phải), dương = phình ngoài, âm = lõm trong. **V Bend** = uốn cong 2 cạnh ngang (trên/dưới). Flow: slider drag → canvas handles di chuyển real-time. Canvas handle drag → sliders cập nhật xấp xỉ gần nhất. Anchor = local override → sliders không đổi. | ✅ Confirmed (BA decision) | AC: Bidirectional sync slider ↔ canvas handles. Anchor = local override |
---

## Screenshots Captured

| # | Screen | Notes |
|---|--------|-------|
| 1 | Section "Warp" — tổng quan 3 screens | Screen 1 (Editor) → Screen 2 (Warp mode + mesh 3×3 + onboarding) → Screen 3 (Full mesh 5×5) |
| 2 | Screen 1 — Mockup Editor | Toolbar: Test with artwork, Skew, Perspective, **Warp**, Add mask. Left sidebar + Layers panel. Properties panel. Mockup wrap + Add button |
| 3 | Screen 2 — Warp Mode (Onboarding) | Top nav "Warp" + "Done". Canvas mở rộng với mesh grid 3×3 trên print area. Right panel: Warp sliders (Strength/Horizontal/Vertical, tất cả 0°) + Reset link. Tooltip/Onboarding visible |
| 4 | Screen 3 — Warp Mode (Full Mesh) | Mesh grid 5×5 với các control point handles. Warp panel vẫn hiển thị. Không có tooltip |

## Annotations & Notes từ Figma

| # | Annotation/Note | Location | Nội dung |
|---|----------------|----------|----------|
| 1 | **Flow transition** | Screen 1 → Screen 2 → Screen 3 | Chuyển thẳng từ Editor sang Warp mode và trạng thái lưới chi tiết |
| 2 | **Tooltip description text** | Frame 2, tooltip component | "Warp helps you adjust your print area to fit the shape of the mockup" |
| 3 | **Trạng thái lưới 5×5** | Frame 3, canvas overlay | Kết hợp các đường lưới ngang và dọc hiển thị biến dạng |
| 4 | **Handles trong Warp mode** | Component definition | Thay các điểm resize cạnh bằng các điểm điều khiển biến dạng (chi tiết xem Figma) |
