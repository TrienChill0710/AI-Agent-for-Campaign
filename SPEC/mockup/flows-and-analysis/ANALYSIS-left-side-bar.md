# Figma Analysis: Left Side Bar Feature

## Metadata

- **Figma Links:**
  - [Left Side Bar Feature](https://www.figma.com/design/7XDSh4JU2qckzxElXhd7Hv/Create-Mockup?node-id=1651-26139&m=dev)
  - [Layer Panel Behavior](https://www.figma.com/design/7XDSh4JU2qckzxElXhd7Hv/Create-Mockup?node-id=1651-29896&m=dev)
  - [Select Other Layer](https://www.figma.com/design/7XDSh4JU2qckzxElXhd7Hv/Create-Mockup?node-id=2033-44998&m=dev)
  - [Gradient Color Picker](https://www.figma.com/design/7XDSh4JU2qckzxElXhd7Hv/Create-Mockup?node-id=2901-20131&m=dev)
  - [Gradient Color Picker (expanded)](https://www.figma.com/design/7XDSh4JU2qckzxElXhd7Hv/Create-Mockup?node-id=2901-20443&m=dev)
- **Feature:** Left Side Bar — Navigation sidebar + Layer Panel + Layer Interaction
- **Date:** 2026-03-19
- **Analyzed by:** BA (via MCP)
- **MCP Tools Used:** `get_design_context`, `get_screenshot`, `get_metadata`

---

## Screens Identified

### Section 1: Left Side Bar Feature

| # | Screen Name | Purpose | Figma Frame |
|---|-------------|---------|-------------|
| 1 | Default State | Hiển thị sidebar ở trạng thái mặc định với 3 icon items (Print area, Image, Layer) và 1 item dưới divider. Chưa có print area nào được tạo. Canvas hiển thị empty state "Add a print area to get started". | Figma Frame |
| 2 | Hover Print Area | Hover vào item "Print area" → hiển thị tooltip "Add print area" bên phải icon. | Figma Frame |
| 3 | Hover Image | Hover vào item "Image" → hiển thị tooltip "Add image" bên phải icon. | Figma Frame |
| 4 | Hover Layer | Hover vào item "Layer" (item cuối, dưới divider) → hiển thị tooltip "Show layer" bên phải icon. | Figma Frame |
| 5 | Print Area Selected (Click) | Click "Print area" → Print area xuất hiện trên canvas, toolbar hiển thị (Test with artwork, Skew, Perspective, Warp, Add mask, Copy, More), Properties panel bên phải mở ra (Alignment, Transform, Appearances, Artwork placement, Artwork fill). | Figma Frame |
| 6 | Image Upload Dialog (Click) | Click "Image" → Mở OS file dialog (native file picker) để user chọn file ảnh tải lên. | Figma Frame |
| 7 | Layer Panel Expanded | Click "Layer" → Layer panel mở rộng bên phải sidebar, hiển thị danh sách layers: image-name (với thumbnail), Background (mặc định trong suốt). Sidebar item "Layer" đổi thành "Minimize". Click "Minimize" → đóng layer panel, quay lại icon "Layer". | Figma Frame |

### Section 2: Layer Panel Behavior

| # | Screen Name | Purpose | Figma Frame |
|---|-------------|---------|-------------|
| 8 | Layer Panel — Default (Collapsed icons) | Layer panel hiển thị danh sách layers ở trạng thái mặc định. Mỗi layer card chỉ hiển thị icon + tên + menu dots (⋮). Mask group có thể expand/collapse (mũi tên ▲) với children layers bên trong. | Figma Frame |
| 9 | Layer Panel — Hover State | Hover vào layer card → hiển thị thêm 3 action icons bên phải: Lock (🔒), Visibility (👁), Menu (⋮). | Figma Frame |
| 10 | Layer Panel — Hidden Layer | Layer bị ẩn → icon Visibility bị strikethrough (👁‍🗨). Biểu thị layer đang hidden trên canvas. | Figma Frame |
| 11 | Layer Panel — Select All (Multi-select) | Tất cả layers được chọn → hiển thị viền chọn nổi bật cho tất cả layer cards. | Figma Frame |
| 12 | Layer Panel — Selected + Locked + Hidden | Layers được chọn (pink border) kèm trạng thái locked (🔒) và hidden (👁‍🗨 strikethrough) đồng thời. | Figma Frame |
| 13 | Layer Panel — Rename Mode | Double-click vào layer name → chuyển sang editable text field, layer name có border input cho phép gõ tên mới. | Figma Frame |
| 14 | Layer Panel — After Rename (Default) | Sau khi rename xong → layer trở lại trạng thái default, hiển thị tên mới. | Figma Frame |

### Section 3: Select Other Layer

| # | Screen Name | Purpose | Figma Frame |
|---|-------------|---------|-------------|
| 15 | Select Print Area Layer | Click vào Print Area layer trong layer panel → Print area được chọn trên canvas (blue selection handles), toolbar "Test with artwork, Skew, Perspective, Warp, Add mask, Copy, More" hiển thị, Properties panel (Alignment, Transform, Appearances, Artwork placement, Artwork fill) mở bên phải. Left sidebar hiển thị "Minimize" thay vì "Layer". | Figma Frame |
| 16 | Select Mockup Image Layer | Click vào Mockup Image layer → Image được chọn trên canvas, toolbar đổi thành "Replace image, Skew, Perspective, Warp, Add mask, Copy, More". Properties panel bên phải thay đổi: Image fill thay cho Artwork fill. | Figma Frame |
| 17 | Right-Click Context Menu | Right-click trên layer hoặc canvas element → Context menu hiển thị (xem chi tiết bên dưới). | Figma Frame |
| 18 | Background Layer — Color Picker (Solid) | Click vào Background layer → Color Picker popup hiển thị. Properties panel bên phải chỉ hiển thị Fill (mã màu + độ mờ, mặc định 0%) + Transform (kích thước canvas). Color picker có: Solid/Gradient tabs, Hex input, Opacity (%), Color spectrum, Hue bar, Opacity bar, Eyedropper tool. | Figma Frame |
| 19 | Background Layer — Color Picker + Recently Used | Mở rộng Color Picker → hiển thị thêm "Recently used" colors palette bên dưới (tối đa **16 màu gần nhất**). Recently used được lưu **theo tài khoản người dùng** — bất kỳ màu nào user sử dụng ở bất kỳ mockup nào đều hiển thị tại đây. | Figma Frame |
| 20 | Gradient Color Picker (collapsed) | Click tab "Gradient" trong color picker → hiển thị gradient bar với tối thiểu 2 điểm dừng màu (color stops) kèm các ô nhập màu & opacity tương ứng. | Figma Frame |
| 21 | Gradient Color Picker (expanded + Recently Used) | Gradient color picker mở rộng với color spectrum, hue bar, opacity bar, eyedropper, và "Recently used" (tối đa 16 swatches). Click vào gradient stop (color field) → mở rộng color spectrum để chỉnh màu cho stop đó. | Figma Frame |

---

## UI Components & Functional Elements

> *(Chi tiết kích thước pixel, bảng màu, font chữ và bo góc tham chiếu trực tiếp trong file Figma.)*

| Component | Type | States | Data Required |
|-----------|------|--------|---------------|
| `left-side-bar` | Navigation Panel (Vertical) | collapsed (thu gọn chỉ hiện icon), expanded (mở rộng kèm Layer panel) | Sidebar items config |
| `left-side-bar-item` | Icon Button | default, hover (tooltip hiện), active/selected (highlighted) | Icon, label, tooltip text, action type |
| `tooltip` | Tooltip | visible on hover | Tooltip text (e.g. "Add print area", "Add image", "Show layer") |
| `layer-panel-properties` | Side Panel | visible/hidden | Layer data list |
| `layer-card` | List Item | default (icon + name + menu), hover (+ lock/visibility/menu icons), selected, hidden (eye strikethrough), locked (lock icon), rename mode (editable text field), collapsed parent, expanded parent with children | Layer name, layer type, thumbnail, visibility state, lock state |
| `layer-card` (Mask group) | Expandable List Group | collapsed (▶), expanded (▲) with child layers, selected, hover | Group name, children layers array. **Rule:** Kéo layer vào mask group → layer nằm trên mask layer (Eclipse). Kéo layer cuối cùng ra → tự release mask group. |
| `layer-card` (Background) | Special Layer Item | default (shows color + opacity), selected (opens color picker) | Color hex, opacity percentage. **Không thể xóa/hide**, chỉ thay đổi color/opacity. |
| `toolbar` | Floating Toolbar | visible when layer selected, content changes by layer type | Toolbar actions based on layer type |
| `toolbar-button` | Button in Toolbar | default, hover, active | Label, icon, action |
| `toolbar-more` (**Toolbar More ⋮**) | Icon Button (cuối bên phải floating toolbar) | default, hover, active. Chỉ hiện khi select layer trên canvas. | Click → mở action-menu dropdown (ref Configure Print Area). **Khác với** Layer Panel dots (⋮). |
| `panel-properties` | Right Properties Panel | hidden (no selection), visible (layer selected), content varies by layer type | Layer properties data |
| `action-menu` (Context Menu) | Dropdown Menu | visible via: (1) right-click trên canvas/layer, (2) click **Layer Panel dots ⋮** trên layer card, (3) click **Toolbar More ⋮** trên floating toolbar | Menu items with shortcuts (4 groups). Cùng nội dung menu bất kể trigger từ đâu. |
| `color-picker` | Popup | solid mode, gradient mode, with/without recently used (max 16 colors) | Color hex, opacity, gradient stops, recently used colors |
| `bottom-float` | Bottom Toolbar | always visible | Zoom level, undo/redo state |
| `mockup-wrap` | Mockup Thumbnails | default (thumbnail + add button) | Mockup image, mockup list |

---

## Interaction States

### Left Side Bar Items

| Element | Default | Hover | Active/Click | Disabled | Error | Empty | Loading |
|---------|---------|-------|--------------|----------|-------|-------|---------|
| Print Area icon | ✅ Icon + label | ✅ Tooltip "Add print area" | ✅ Tạo print area trên canvas + toolbar + properties panel | N/A — không có case disabled | N/A | N/A | N/A |
| Image icon | ✅ Icon + label | ✅ Tooltip "Add image" | ✅ Mở OS file dialog native | N/A — không có case disabled | N/A | N/A | N/A |
| Layer icon | ✅ Icon + label | ✅ Tooltip "Show layer" | ✅ Mở layer panel, icon đổi thành "Minimize" | N/A — không có case disabled | N/A | N/A | N/A |
| Minimize icon | ✅ Icon + label "Minimize" | ❌ Chưa có trong design (suggest: tooltip "Hide layer panel") | ✅ Đóng layer panel, quay lại icon "Layer" | N/A | N/A | N/A | N/A |

### Layer Card

| Element | Default | Hover | Active/Selected | Disabled | Error | Empty | Loading |
|---------|---------|-------|-----------------|----------|-------|-------|---------|
| Layer Card | ✅ Icon + name + **Layer Panel dots (⋮)** | ✅ + Lock icon + Visibility icon + Menu icon | ✅ Trạng thái đang chọn (viền chọn nổi bật theo Figma) + layer selected on canvas | N/A | N/A | N/A | N/A |
| Layer Name (double-click) | ✅ Text hiển thị | N/A | ✅ Editable text field + input border | N/A | ❌ Chưa có (validation error — max 255 chars, không cho phép empty) | N/A | N/A |
| Lock Button | ❌ Hidden by default | ✅ Hiện khi hover layer card | ✅ Toggle lock state. Locked → không thể move/resize, Transform disabled, Properties panel vẫn edit được (opacity, blending mode) — đồng bộ với Configure Print Area | N/A | N/A | N/A | N/A |
| Visibility Button | ❌ Hidden by default | ✅ Hiện khi hover layer card (eye icon) | ✅ Toggle: visible (👁) ↔ hidden (👁‍🗨 strikethrough). Hidden → biến mất khỏi canvas, không thể tương tác — đồng bộ với Configure Print Area | N/A | N/A | N/A | N/A |
| **Layer Panel dots (⋮)** — *trên layer card* | ✅ Always visible trên mỗi layer card | ✅ Hover highlight | ✅ **Click** → mở Context Menu (cùng nội dung với right-click & Toolbar More). **Hold + Drag** → drag-to-reorder layer (dùng ⋮ làm drag handle). | N/A | N/A | N/A | N/A |
| Mask Group Expand/Collapse | ✅ Expanded (▲) with children by default | N/A | ✅ Toggle: expanded (▲) ↔ collapsed (▶) | N/A | N/A | N/A | N/A |

### Canvas & Toolbar

| Element | Default | Hover | Active/Selected | Disabled | Error | Empty | Loading |
|---------|---------|-------|-----------------|----------|-------|-------|---------|
| Canvas (no selection) | ✅ Hiển thị mockup image | N/A | N/A | N/A | N/A | ✅ "Add a print area to get started" | N/A |
| Toolbar (Print Area) | ❌ Hidden until selection | N/A | ✅ "Test with artwork, Skew, Perspective, Warp, Add mask, [Copy], [**Toolbar More ⋮**]" | N/A | N/A | N/A | N/A |
| Toolbar (Image) | ❌ Hidden until selection | N/A | ✅ "Replace image, Skew, Perspective, Warp, Add mask, [Copy], [**Toolbar More ⋮**]" | N/A | N/A | N/A | N/A |
| **Toolbar More (⋮)** — *trên floating toolbar* | ❌ Hidden until layer selected on canvas | N/A | ✅ Click → mở Context Menu (cùng nội dung với right-click & Layer Panel dots). Ref Configure Print Area cho chi tiết. | N/A | N/A | N/A | N/A |
| Properties Panel | ❌ Hidden until selection | N/A | ✅ Content varies: Print Area → Artwork placement/fill; Image → Image fill; Background → Fill color only | N/A | N/A | N/A | N/A |
| Context Menu | ❌ Hidden | N/A | ✅ Trigger bằng 3 cách: (1) Right-click, (2) Click **Layer Panel dots ⋮**, (3) Click **Toolbar More ⋮** | ✅ Items disabled based on context (ref Configure Print Area) | N/A | N/A | N/A |
| Color Picker | ❌ Hidden | N/A | ✅ Visible khi click Background layer | N/A | N/A | N/A | N/A |

---

## Data Requirements

| Component/Screen | Data Field | Source | Required? | Validation |
|-----------------|------------|--------|-----------|------------|
| `left-side-bar-item` | `icon` | Static asset | Yes | Must be valid SVG/icon |
| `left-side-bar-item` | `label` | Static text | Yes | "Print area", "Image", "Layer", "Minimize" |
| `left-side-bar-item` | `tooltip_text` | Static text | Yes | "Add print area", "Add image", "Show layer" |
| `left-side-bar-item` | `action_type` | Enum | Yes | `add_print_area` / `add_image` / `toggle_layer_panel` |
| `layer-card` | `layer_id` | API / Local state | Yes | Unique identifier |
| `layer-card` | `layer_name` | API / Local state | Yes | **Max 255 chars. Không cho phép empty.** Default name auto-generated: `[LayerType] ([序号])` — e.g. Print Area (1), Mockup Image (1), Print Area (2)... Đồng bộ convention đặt tên default với mockup naming. |
| `layer-card` | `layer_type` | Enum | Yes | `print_area` / `image` / `mask_group` / `background` / generic shape types |
| `layer-card` | `thumbnail` | Generated from canvas element | No | Auto-generated thumbnail |
| `layer-card` | `is_visible` | Local state | Yes | Boolean, default `true` |
| `layer-card` | `is_locked` | Local state | Yes | Boolean, default `false` |
| `layer-card` | `z_order` | Local state | Yes | Integer, determines stacking. Có thể thay đổi qua drag-to-reorder (⋮ handle) hoặc context menu (Bring to Front/Back/Forward/Backward). |
| `layer-card` (group) | `children` | Local state | Yes | Array of child layer objects. **Rule:** Kéo layer vào mask group → nằm trên mask layer. Kéo layer cuối cùng ra → tự release mask group. |
| `layer-card` (group) | `is_expanded` | Local state | Yes | Boolean, default `true` |
| `layer-card` (Background) | `fill_color` | Local state | Yes | Hex color string |
| `layer-card` (Background) | `opacity` | Local state | Yes | 0–100%, default 0% |
| `color-picker` | `color_hex` | User input | Yes | Định dạng mã màu Hex hợp lệ |
| `color-picker` | `opacity` | User input | Yes | 0–100% |
| `color-picker` | `mode` | Local state | Yes | `solid` / `gradient` |
| `color-picker` | `gradient_stops` | User input (gradient mode) | Conditional | Danh sách điểm dừng màu (tối thiểu 2 điểm dừng) |
| `color-picker` | `recently_used` | Lưu theo tài khoản người dùng | No | Tối đa **16 màu gần nhất** theo cơ chế FIFO, dùng chung cho tất cả Mockup của người dùng (đồng bộ giữa các phiên làm việc). |
| `toolbar` | `actions` | Contextual (based on selected layer type) | Yes | Print Area actions vs. Image actions |
| `properties-panel` | `transform.width` | Layer property | Yes | Numeric (chiều rộng) |
| `properties-panel` | `transform.height` | Layer property | Yes | Numeric (chiều cao) |
| `properties-panel` | `transform.rotation` | Layer property | Yes | Numeric, degree (0°–360°) |
| `properties-panel` | `opacity` | Layer property | Yes | 0–100% |
| `properties-panel` | `blending_mode` | Layer property | Yes | Enum: Normal, Multiply, Screen, etc. (16 modes — ref Configure Print Area) |
| `properties-panel` | `artwork_placement` | Layer property (Print Area only) | Conditional | 3×3 grid position |
| `properties-panel` | `artwork_fill` | Layer property (Print Area only) | Conditional | Enum: Fill, Fit |
| `properties-panel` | `image_fill` | Layer property (Image only) | Conditional | Enum: Fill, Fit |
| `context-menu` | `menu_items` | Static + contextual | Yes | Array of menu items with label, shortcut, action, enabled state. Disabled logic: Paste disabled khi clipboard rỗng; Bring to Front disabled khi layer đã ở top; Send to Back disabled khi layer đã ở bottom (ngay trên Background) — ref Configure Print Area |

---

## Flow Transitions

### Flow 1: Sidebar Navigation (Main Flow)

```mermaid
flowchart TD
    A["🖥️ Screen 1: Default State<br/>Sidebar 3 items + empty canvas"]

    A -->|"hover Print Area"| B["Screen 2: Tooltip 'Add print area'"]
    A -->|"hover Image"| C["Screen 3: Tooltip 'Add image'"]
    A -->|"hover Layer"| D["Screen 4: Tooltip 'Show layer'"]

    B -->|"click Print Area"| E["🎯 Screen 5: Print Area Selected<br/>+ Toolbar + Properties Panel"]
    C -->|"click Image"| F["📂 Screen 6: OS File Dialog"]
    D -->|"click Layer"| G["📋 Screen 7: Layer Panel Expanded<br/>Icon changes to 'Minimize'"]

    F -->|"select file + Open"| H["Image added as new layer<br/>Toast: 'Image uploaded'"]
    F -->|"Cancel"| A

    H --> G

    G -->|"click Minimize"| A
```

### Flow 2: Layer Interaction (Inside Layer Panel)

```mermaid
flowchart TD
    G["📋 Screen 7: Layer Panel Expanded"]

    G -->|"click Print Area layer"| PA["Screen 15: Print Area selected<br/>Toolbar: Test artwork, Skew, Perspective, Warp, Add mask, Copy, More<br/>Props: Alignment, Transform, Appearances, Artwork placement/fill"]

    G -->|"click Mockup Image layer"| MI["Screen 16: Mockup Image selected<br/>Toolbar: Replace image, Skew, Perspective, Warp, Add mask, Copy, More<br/>Props: Alignment, Transform, Appearances, Image fill"]

    G -->|"click Background layer"| BG["Screen 18: Background selected<br/>Opens Color Picker (Solid/Gradient)<br/>Props: Fill, Transform"]

    G -->|"hover layer card"| HV["Screen 9: Hover State<br/>Shows Lock 🔒 + Visibility 👁 + Menu ⋮"]

    HV -->|"click Lock 🔒"| LK["Toggle Lock State<br/>Locked: block move/resize,<br/>Transform disabled, Props still editable"]
    HV -->|"click Visibility 👁"| VS["Screen 10: Toggle Visibility<br/>Hidden: eye strikethrough 👁‍🗨"]
    HV -->|"click Menu ⋮"| CM["Screen 17: Context Menu"]
    HV -->|"hold & drag ⋮"| DR["Drag-to-reorder layer<br/>Context menu states update after drop"]

    G -->|"double-click layer name"| RN["Screen 13: Rename Mode<br/>Editable text field active"]
    RN -->|"Enter / blur"| RN2["Screen 14: Renamed layer<br/>Back to default state"]

    G -->|"right-click layer"| CM
    G -->|"⌘A / Ctrl+A"| SA["Screen 11: All layers selected<br/>Pink borders on all cards"]
```

### Flow 3: Context Menu Actions

```mermaid
flowchart TD
    CM["📋 Screen 17: Context Menu<br/>(right-click / click ⋮)"]

    subgraph G1["Group 1: Clipboard & Manage"]
        C1["Copy ⌘C"]
        C2["Paste ⌘V<br/>(disabled if clipboard empty)"]
        C3["Duplicate ⌘D"]
        C4["Delete V"]
    end

    subgraph G2["Group 2: Layer Ordering"]
        O1["Bring to Front ⌘⇧]<br/>(disabled if already top)"]
        O2["Bring Forward ⌘]"]
        O3["Send Backward ⌘["]
        O4["Send to Back ⌘⇧[<br/>(disabled if above Background)"]
    end

    subgraph G3["Group 3: Visibility & Lock"]
        V1["Show/Hide ⌘⇧H"]
        V2["Lock/Unlock ⌘⇧L"]
    end

    subgraph G4["Group 4: View Controls"]
        Z1["Fit to screen"]
        Z2["Zoom to 50%"]
        Z3["Zoom to 100%"]
        Z4["Zoom to 150%"]
        Z5["Zoom to 200%"]
    end

    CM --> G1
    CM --> G2
    CM --> G3
    CM --> G4
```

### Flow 4: Color Picker

```mermaid
flowchart TD
    BG["Click Background layer<br/>in Layer Panel"]
    BG --> CP["Screen 18: Color Picker<br/>(Solid tab active by default)"]

    CP -->|"tab: Solid"| S["Solid Color Mode<br/>Hex input, Opacity, Color spectrum,<br/>Hue bar, Opacity bar, Eyedropper"]
    CP -->|"tab: Gradient"| GR["Screen 20: Gradient Mode<br/>Gradient bar + 2 color stops"]
    GR -->|"click color stop"| GRE["Screen 21: Gradient Expanded<br/>Color spectrum for selected stop<br/>+ Hue bar + Opacity bar + Eyedropper"]

    S -->|"expand panel"| SR["Screen 19: + Recently Used<br/>(max 16 colors, per-user)"]
    GRE -->|"show"| GRR["Recently Used (max 16 swatches)"]

    SR -->|"click swatch"| S
    GRR -->|"click swatch"| GRE
```

### Flow 5: Mask Group Behavior

```mermaid
flowchart TD
    MG["Mask Group in Layer Panel"]

    MG -->|"click ▲"| COL["Collapsed (▶)<br/>Children hidden"]
    COL -->|"click ▶"| MG

    MG -->|"drag layer IN (above mask/Eclipse)"| ADD["Layer added above mask layer<br/>All layers in group stay above Eclipse"]
    MG -->|"drag last layer OUT"| REL["⚠️ Auto-release mask group<br/>Mask group dissolves, layers become independent"]

    ADD2["Add mask from toolbar<br/>(≥2 layers selected)"] --> AUTO["Mask group auto-created<br/>Eclipse mask layer at bottom"]
```

---

## Edge Cases from Design

| # | Observation | Impact | Story Implication |
|---|------------|--------|-------------------|
| 1 | **Sidebar items — Không có case disabled** — Hiện tại design không có disabled state cho sidebar items và không cần implement. | N/A | Không cần thêm disabled state — sidebar items luôn active. |
| 2 | **Image upload — Error handling & Toast messages** — Khi upload fail cần toast messages. Đồng bộ validation rules với các US khác đã làm về upload ảnh (tránh mỗi nơi upload ảnh một rule khác nhau). | High | **Toast messages cần đồng bộ:** <br/>• File format invalid: "Unsupported file format. Please upload PNG, JPG, or SVG." <br/>• File too large: "File size exceeds [X]MB limit." <br/>• Upload failed: "Upload failed. Please try again." <br/>• Upload success: "Image uploaded successfully." <br/>• Nhiều file liên tục: **stack toast** (toast mới xếp trên toast cũ). <br/>⚠️ **Cần kiểm tra sync** với validation rules trong các US liên quan (image upload trong canvas editor, mockup thumbnail, etc.) để đảm bảo cùng accept formats, max size, error messages con consistent. |
| 3 | **Image upload — Loading state chưa có** — Khi file đang upload → cần loading indicator. | Medium | Cần bổ sung loading state: progress bar hoặc spinner overlay khi upload image. Nếu upload liên tục nhiều file → mỗi file mở 1 file dialog, upload xong mới thêm layer mới, hiển thị **stacked toasts**. |
| 4 | **Layer rename — Validation rules** — Max 255 chars, không cho phép empty name, auto-generate default name. | Medium | **Rules:** <br/>• Max length: **255 characters** <br/>• Không cho phép empty → nếu user xóa hết → revert về tên cũ. <br/>• Default name auto-generated: `[LayerType] ([số thứ tự])` — VD: Print Area (1), Mockup Image (1), Print Area (2), Mockup Image (2)... <br/>• **Đồng bộ convention** đặt tên default với naming rule của mockup (Mockup #1, Mockup #2...). |
| 5 | **Layer rename — Error state chưa có** — Nếu vượt 255 chars → chặn input (không cho gõ thêm) hoặc truncate. | Low | Input field chặn ở 255 chars — không cần inline error message. |
| 6 | **Context menu — Disabled menu items** — Context menu (dù trigger từ right-click, Layer Panel dots ⋮, hay Toolbar More ⋮) đều cùng disabled logic. Ref Configure Print Area: <br/>• **Paste** disabled khi clipboard rỗng <br/>• **Bring to Front** disabled khi layer đã ở top <br/>• **Send to Back** disabled khi layer ở ngay trên Background <br/>• **Paste properties** disabled khi chưa Copy properties | Medium | Đồng bộ context menu disabled logic với Configure Print Area. Disabled items hiển thị greyed out text + không có hover highlight + cursor default. |
| 7 | **Context menu — View Controls** — Các items "Fit to screen" đã được clarify: Fit to screen, Zoom to 50%, Zoom to 100%, Zoom to 150%, Zoom to 200%. | Resolved | ✅ Items đã xác nhận: 5 view control actions (không lặp lại). |
| 8 | **Layer panel — Empty state không xảy ra** — Layer panel luôn có ít nhất Mockup Image + Background, nên empty state không cần thiết ở thời điểm hiện tại. | N/A | Không cần empty state cho layer panel. |
| 9 | **Layer panel — Scroll behavior** — Khi có nhiều layers → **infinite scroll** trong layer panel. | Resolved | Layer panel sử dụng infinite scroll. Header "Layers" sticky ở trên. |
| 10 | **Background layer — Mặc định có, chỉ thay đổi được** — Background layer luôn tồn tại, không thể xóa hoặc hide. Chỉ có thể thay đổi fill color và opacity. | Resolved | Background layer: <br/>• Không có Delete option trong context menu <br/>• Không có Show/Hide option <br/>• Không có Lock/Unlock option <br/>• Chỉ cho phép: click → color picker, thay đổi fill color + opacity. |
| 11 | **Multi-select — Keyboard shortcuts** | Medium | **Đề xuất keyboard shortcuts cho multi-select** (tham khảo từ Figma, Photoshop, Canva): <br/>• **⌘/Ctrl + Click**: Toggle select individual layer (thêm/bỏ khỏi selection) <br/>• **Shift + Click**: Range select (chọn tất cả layers từ layer hiện tại đến layer click) <br/>• **⌘A / Ctrl+A**: Select all layers (trừ Background) <br/>• **Esc**: Deselect all <br/>• **⌘/Ctrl + Shift + A**: Deselect all (alternative) |
| 12 | **Multi-select — Properties panel behavior** | Medium | **Đề xuất Properties panel khi multi-select:** <br/>• **Common properties hiển thị**: Opacity slider, Blending mode dropdown — nếu tất cả selected layers có cùng giá trị → hiển thị giá trị đó. Nếu khác nhau → hiển thị "Mixed" (placeholder text, greyed out). <br/>• **Transform**: Hiển thị bounding box chung (total W/H của tất cả selected layers), không hiển thị individual W/H. <br/>• **Layer-specific sections** (Artwork placement, Image fill) → **ẩn** khi multi-select gồm nhiều loại layer. <br/>• **Alignment buttons**: Áp dụng cho group — VD align left = căn tất cả selected layers sát mép trái. <br/>• **Batch actions**: Opacity/Blending mode thay đổi áp dụng cho tất cả selected layers đồng thời. |
| 13 | **Drag-to-reorder layers** — User hold vào menu dots (⋮) và drag để reorder layer. Context menu actions (Bring to Front/Back/Forward/Backward) cập nhật state tương ứng sau khi drag. | Medium | **Drag-to-reorder behavior:** <br/>• Drag handle: icon ⋮ (menu dots) <br/>• Click ⋮ = mở Context Menu; Hold + drag ⋮ = drag-to-reorder <br/>• Khi drag: hiển thị visual indicator (drop zone highlight) <br/>• Sau khi drop: z-order cập nhật, Context menu items (Bring to Front, etc.) reflect state mới <br/>• Canvas cập nhật real-time theo thứ tự layer mới |
| 14 | **Mask group — Tạo/xóa mask group** — Mask group tự động tạo khi ≥2 layers được Add mask. Drag behavior trong mask group. | Medium | **Mask group rules:** <br/>• **Tự động tạo**: Khi user chọn ≥2 layers → click "Add mask" từ toolbar → tạo mask group với Eclipse (mask layer) ở dưới cùng <br/>• **Kéo layer vào mask group**: Layer mới luôn nằm **trên** mask layer (Eclipse). Tất cả layers trong group đều đứng trên Eclipse. <br/>• **Kéo layer cuối cùng ra**: Nếu kéo layer cuối cùng (non-Eclipse) ra khỏi mask group → mask group **tự động release/dissolve** — Eclipse bị xóa, layers trở thành independent. <br/>• Không có manual "Create group" option — chỉ qua "Add mask" toolbar action. |
| 15 | **Color picker — Gradient mode** — Gradient color picker đã có design. Click vào gradient stop (color field) → mở rộng color spectrum + hue bar + eyedropper. | Resolved | ✅ Gradient mode đã có design — xem Screens 20, 21. [Figma collapsed](https://www.figma.com/design/7XDSh4JU2qckzxElXhd7Hv/Create-Mockup?node-id=2901-20131&m=dev), [Figma expanded](https://www.figma.com/design/7XDSh4JU2qckzxElXhd7Hv/Create-Mockup?node-id=2901-20443&m=dev). |
| 16 | **Recently used colors — Storage** — Lưu theo tài khoản người dùng, dùng chung trên mọi Mockup. | Low | Lưu bền vững theo tài khoản để đồng bộ giữa các phiên đăng nhập; tối đa 16 màu, FIFO order (màu mới nhất thay thế màu cũ nhất khi đầy). |
| 17 | **Sidebar divider + Minimize** — Divider ngăn giữa top items (Print area, Image) và bottom item (Layer/Minimize). Click Minimize → đóng layer panel, sidebar trở về trạng thái collapsed. | Resolved | Divider separates "creation tools" (Print area, Image) from "panel toggles" (Layer/Minimize). |
| 18 | **Keyboard shortcut guide (Cheatsheet)** — Hiện tại ưu tiên các shortcuts hoạt động bình thường trước. Bổ sung tính năng keyboard shortcut guide/cheatsheet (hiển thị tất cả shortcuts available) vào **checklist future enhancement**. | Low | **📋 Future Enhancement:** Tạo Keyboard Shortcut Guide — popup/modal hiển thị toàn bộ shortcuts khi user nhấn `?` hoặc qua Help menu. Bao gồm: tất cả shortcuts trong bảng Keyboard Shortcuts bên dưới, grouped theo category (Clipboard, Layer Ordering, Visibility, Selection, Undo/Redo, Zoom). Có search/filter. Hiển thị cả Mac + Windows shortcuts. |
| 19 | **Lock layer — Interaction behavior** — Đồng bộ với Configure Print Area: Locked → không thể move/resize/transform. Transform section trong Properties panel **disabled**. Nhưng vẫn cho phép edit: Opacity, Blending mode. Layer vẫn có thể select trên canvas (hiển thị selection border nhưng không có drag handles). | Resolved | Ref Configure Print Area: "Lock/Unlock — Khi locked: print area vẫn hiển thị nhưng không thể di chuyển, resize, transform. Layer panel hiển thị icon 🔒. Properties panel vẫn có thể edit (opacity, blending mode) nhưng Transform disabled." |
| 20 | **Layer panel dots (⋮) — Dual function** — Icon ⋮ trên mỗi layer card trong layer panel có 2 chức năng: **Click** = mở Context Menu (cùng nội dung với right-click, 6 groups); **Hold + Drag** = drag-to-reorder layer. Toolbar More (⋮) đã được mô tả trong Configure Print Area. | Resolved | ✅ Click ⋮ = Context Menu, Hold+Drag ⋮ = Reorder. Toolbar More → ref Configure Print Area. |
| 21 | **Responsive behavior — Co giãn Canvas khi mở cả 2 panels** — Khi mở đồng thời cả Left Layer Panel và Right Properties Panel trên màn hình hẹp. | Medium | Vùng Canvas tự động thu gọn theo phần không gian còn lại; nếu màn hình quá hẹp thì áp dụng bố cục thu gọn bớt panel theo thiết kế responsive trong Figma. |
| 22 | **Print Area — Multiple allowed** — Có thể tạo nhiều Print Area trên cùng 1 mockup. Naming convention: Print Area (1), Print Area (2),... | Resolved | Cho phép tạo nhiều print areas. Default names auto-increment. |
| 23 | **Image layer — Multiple images + stacked toasts** — Mỗi lần click "Add image" → mở file dialog → upload → thêm layer mới. Nếu add liên tục nhiều ảnh → hiển thị **stacked toasts** (toast mới xếp trên toast cũ). | Resolved | Upload flow: Click "Add image" → OS file dialog → select → upload → add layer → toast success. Liên tục: mỗi lần mở 1 file dialog, upload xong mới xong flow, toast stack nếu nhiều. |

---

## Screenshots Captured

| # | Screen | Figma Node | Notes |
|---|--------|------------|-------|
| 1 | Default State | Figma Frame | Sidebar 3 items + empty canvas state |
| 2 | Hover Print Area | Figma Frame | Tooltip "Add print area" visible |
| 3 | Hover Image | Figma Frame | Tooltip "Add image" visible |
| 4 | Hover Layer | Figma Frame | Tooltip "Show layer" visible |
| 5 | Print Area Selected | Figma Frame | Toolbar + Properties panel visible |
| 6 | File Dialog Overlay | Figma Frame | OS native file picker |
| 7 | Layer Panel Expanded | Figma Frame | "Layers" title + layer list + "Minimize" item |
| 8 | Layer Panel Default | Figma Frame | Collapsed icon states, Mask group expanded |
| 9 | Layer Panel Hover | Figma Frame | Lock/Visibility/Menu icons showed |
| 10 | Layer Panel Hidden | Figma Frame | Strikethrough eye icons |
| 11 | Layer Panel Select All | Figma Frame | Pink borders on all layer cards |
| 12 | Layer Panel Selected+Locked+Hidden | Figma Frame | Combined states |
| 13 | Layer Panel Rename | Figma Frame | Editable text field active |
| 14 | Layer Panel After Rename | Figma Frame | Default state after rename |
| 15 | Select Print Area Layer | Figma Frame | Print area selected + toolbar + properties |
| 16 | Select Mockup Image | Figma Frame | Image selected + changed toolbar |
| 17 | Context Menu (Right-click) | Figma Frame | Full context menu with shortcuts (6 groups) |
| 18 | Background + Color Picker (Solid) | Figma Frame | Color picker Solid + properties |
| 19 | Color Picker + Recently Used | Figma Frame | Recently used color swatches (max 16) |
| 20 | Gradient Color Picker (collapsed) | Figma Frame | Gradient bar + 2 color stops |
| 21 | Gradient Color Picker (expanded) | Figma Frame | Color spectrum + hue + eyedropper + recently used |

---

## Annotations & Design Notes từ Figma

### ⚠️ Phân biệt 2 loại icon ⋮ (More / Dots)

| | **Toolbar More (⋮)** | **Layer Panel dots (⋮)** |
|---|---|---|
| **Vị trí** | Nút cuối bên phải trên **floating toolbar** (phía trên canvas) | Trên **mỗi layer card** trong layer panel (bên trái) |
| **Khi nào hiện** | Chỉ hiện khi user **select 1 layer trên canvas** (click trực tiếp hoặc click layer card) | **Luôn hiện** trên mỗi layer card trong layer panel |
| **Click** | Mở Context Menu (action-menu dropdown) | Mở Context Menu (cùng nội dung) |
| **Hold + Drag** | ❌ Không hỗ trợ | ✅ **Drag-to-reorder** layer trong layer panel |
| **Reference** | Mô tả chi tiết tại **Configure Print Area** (Toolbar Actions > More) | Mô tả tại **analysis này** (Layer Panel Behavior) |
| **Menu content** | Cùng nội dung 6 groups (Clipboard, Layer Ordering, Visibility, View Controls) | Cùng nội dung 6 groups |

> **Tóm lại:** Cả 2 icon ⋮ đều mở **cùng Context Menu** với cùng nội dung. Điểm khác biệt duy nhất: Layer Panel dots (⋮) có thêm chức năng **drag-to-reorder** khi hold + kéo.

---

### Side Bar Item Layout
- **Top section**: 2 items — Print area, Image
- **Divider**: Đường ngăn cách giữa nhóm công cụ tạo lớp và nút bật/tắt bảng Layer
- **Bottom section**: 1 item — Layer / Minimize
- **Trạng thái hiển thị:** Dạng thanh biểu tượng gọn bên trái khi đóng Layer Panel; mở rộng kèm bảng Layer khi bật.

### Layer Panel Layout
- **Header**: Tiêu đề "Layers" cố định ở trên cùng khi cuộn danh sách lớp.
- **Scroll**: **Infinite scroll** — cuộn mượt khi có nhiều lớp.
- **Thẻ Layer:** Hiển thị biểu tượng/thumbnail, tên lớp, riêng lớp Background hiển thị kèm mã màu + độ mờ, và Mask group hỗ trợ thu gọn/mở rộng các lớp con thụt lề bên trong.
- **Mask group**:
  - Hiển thị các lớp con thụt lề theo cấp phân cấp kèm đường nối cây.
  - **Tất cả layers trong mask group nằm trên mask layer (Eclipse)**
  - **Kéo layer cuối cùng ra khỏi mask group → tự release mask group**
- **Reorder**: Hold menu dots (⋮) + drag để sắp xếp thứ tự layer

### Layer Default Naming Convention
| Layer Type | Default Name Format | Example |
|-----------|-------------------|---------|
| Print Area | Print Area ([N]) | Print Area (1), Print Area (2) |
| Mockup Image | Mockup Image ([N]) | Mockup Image (1), Mockup Image (2) |
| Background | Background | Background (duy nhất) |
| Mask Group | Mask group | Mask group |

### Properties Panel (varies by layer type)
- **Print Area selected**: Alignment (6 icons), Transform (W/H, Rotation, Flip H/V, Constrain proportions), Appearances (Opacity slider + Blending mode dropdown), Artwork placement (3×3 grid), Artwork fill (dropdown: Fill/Fit)
- **Image selected**: Alignment, Transform (W/H, Constrain proportions, Rotation, Flip H/V), Appearances (Opacity slider + Blending mode dropdown), Image fill (dropdown)
- **Background selected**: Fill (mã màu + độ mờ), Transform (kích thước canvas, chỉ đọc)
- **Multi-select**: Common properties (Opacity, Blending mode — hiển thị `"Mixed"` nếu khác nhau), bounding box Transform, Alignment buttons for group, layer-specific sections hidden

### Context Menu Structure (6 groups, separated by dividers)

| Group | Actions | Shortcuts (Mac / Win) |
|-------|---------|----------------------|
| **1. Clipboard & Manage** | Copy | ⌘C / Ctrl+C |
| | Paste *(disabled if clipboard empty)* | ⌘V / Ctrl+V |
| | Duplicate | ⌘D / Ctrl+D |
| | Delete | V / Delete |
| **2. Layer Ordering** | Bring to Front *(disabled if already top)* | ⌘⇧] / Ctrl+Shift+] |
| | Bring Forward | ⌘] / Ctrl+] |
| | Send Backward | ⌘[ / Ctrl+[ |
| | Send to Back *(disabled if above Background)* | ⌘⇧[ / Ctrl+Shift+[ |
| **3. Visibility & Lock** | Show/Hide | ⌘⇧H / Ctrl+Shift+H |
| | Lock/Unlock | ⌘⇧L / Ctrl+Shift+L |
| **4. View Controls** | Fit to screen | — |
| | Zoom to 50% | — |
| | Zoom to 100% | — |
| | Zoom to 150% | — |
| | Zoom to 200% | — |

### Keyboard Shortcuts (Complete Reference)

| Category | Action | Mac | Windows |
|----------|--------|-----|---------|
| **Clipboard** | Copy | ⌘C | Ctrl+C |
| | Paste | ⌘V | Ctrl+V |
| | Duplicate | ⌘D | Ctrl+D |
| | Delete | V | Delete |
| **Layer Ordering** | Bring to Front | ⌘⇧] | Ctrl+Shift+] |
| | Bring Forward | ⌘] | Ctrl+] |
| | Send Backward | ⌘[ | Ctrl+[ |
| | Send to Back | ⌘⇧[ | Ctrl+Shift+[ |
| **Visibility** | Show/Hide | ⌘⇧H | Ctrl+Shift+H |
| | Lock/Unlock | ⌘⇧L | Ctrl+Shift+L |
| **Selection** | Select All | ⌘A | Ctrl+A |
| | Deselect All | Esc | Esc |
| | Toggle Select | ⌘+Click | Ctrl+Click |
| | Range Select | Shift+Click | Shift+Click |
| **Undo/Redo** | Undo | ⌘Z | Ctrl+Z |
| | Redo | ⌘⇧Z | Ctrl+Shift+Z |
