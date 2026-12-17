# Figma Analysis: Create New Mockup — Happy Flow

## Metadata

- **Figma Link:** https://www.figma.com/design/7XDSh4JU2qckzxElXhd7Hv/Create-Mockup?node-id=1567-30748&m=dev
- **Feature:** Create New Mockup (Happy Flow)
- **Date:** 2026-03-17
- **Analyzed by:** BA
- **MCP Tools Used:** `get_design_context`, `get_screenshot`, `get_metadata`

---

## Screens Identified

| # | Screen Name | Figma Frame | Purpose |
|---|-------------|-------------|---------|
| 1 | Welcome Onboarding | Screen 1 | Trang welcome hiển thị khi user **chưa có mockup nào** (lần đầu vào Mockup hoặc đã delete hết). Hiển thị video hướng dẫn, lời chào "{userName}", mô tả feature, và CTA "Create your first mockup". ⚠️ Điều kiện hiển thị: `mockup_count == 0`. |
| 1.1 | Mockup List — Default | Screen 1.1 | Danh sách Mockup đã tạo dạng grid 4 cột. Hiển thị khi user **đã có ít nhất 1 mockup** (`mockup_count >= 1`). Có Search bar, Sort by, và nút "+ New Mockup" (CTA chính). Hiển thị thumbnail, tên mockup, ngày tạo. |
| 1.2 | Mockup List — Scrolled | Screen 1.2 | Trạng thái đã scroll xuống của Mockup List, cho thấy nhiều mockup hơn. |
| 2 | Select Mockup Modal — Empty State | Screen 2 | Modal "Select mockup" với 2 tab: "Product photo uploaded" (active) và "Or choose templates". Right content hiển thị empty state: icon upload, "Drag and drop an image, or **Browse**", description "Supported files: PNG, JPG. Max 5MB each, up to 200 images per upload (folders included)." Bottom bar có "Add to editor" (disabled). |
| 3 | File Picker Overlay | Screen 3 | Overlay OS File Picker (macOS Finder) để user chọn file ảnh upload. Background là modal Select Mockup (slide ra bên). |
| 3.1 | Select Mockup — Template Library | Screen 3.1 | Modal "Select mockup" với tab "Or choose templates" active ("T-shirt" selected). Right content hiển thị grid 4×2 ảnh template mockup có tên "Name", filter "Product type ▾". Bottom bar có "Add to editor" (disabled). |
| 4 | Select Mockup — Uploading State | Screen 4 | Modal "Select mockup" trong trạng thái đang upload. Hiển thị "2 uploading..." text, 2 ảnh uploading (skeleton loading với progress bar), left sidebar giữ nguyên. |
| 5 | Select Mockup — Uploaded Complete | Screen 5 | Modal "Select mockup" sau khi upload xong. Hiển thị "2 uploaded", 2 ảnh product (với tên dài bị truncate "Nếu áo có tên dài thì như thế..." và "T-shirt Gay"), nút "Upload image" ở góc phải, checkbox chưa chọn. |
| 6 | Select Mockup — Image Selected | Screen 6 | Modal "Select mockup" với 1 ảnh đã được selected (checkbox ✅ hồng). Bottom bar hiển thị thumbnail ảnh đã chọn ở bên trái + nút "Add to editor" (active, pink). |
| 6.1 | Select Mockup — Template Full Selected | Screen 6.1 | Modal "Select mockup" tab template, nhiều ảnh đã selected. Bottom bar hiển thị carousel 13 thumbnails ảnh đã chọn (có nút prev/next) + "Add to editor" active. Filter "Product type ▾". |
| 7 | Canvas Editor — Initial (Empty Print Area) | Screen 7 | Giao diện Editor với base image T-shirt đã load. Left sidebar có 3 tab: Print area, Image, Layer. Canvas hiển thị CTA overlay: icon + "Add a print area to get started" + "Define where artwork can be placed on the product." + nút "Add print area" (pink). Bottom có 1 mockup thumbnail + nút "+" (add more). Bottom float bar: cursor, hand, undo, redo, zoom 100%, help. |
| 7.1 | Canvas Editor — Multiple Mockups (Empty) | Screen 7.1 | Editor với nhiều mockup thumbnails ở bottom carousel (6 mockups + nút "+", có prev/next). Left sidebar 3 tab. Canvas CTA "Add print area". |
| 8 | Canvas Editor — Full (Print Area Added) | Screen 8 | Editor sau khi đã add print area. Left sidebar mở rộng: Layer panel hiển thị 3 layers (Print Area, image-name, Background mặc định trong suốt). Canvas hiển thị print area (có drag handles). Top toolbar: "Test with artwork", "Skew", "Perspective", "Warp", "Add mask", copy, more. Right panel: Alignment, Transform (W 360, H 360), Rotation (0°), Appearances (Opacity 100%, Blending mode Normal), Artwork placement (9-grid alignment), Artwork fill (Fill dropdown). Bottom: 1 mockup + "+". |
| 8.1 | Canvas Editor — Full + Multi Mockups | Screen 8.1 | Giống Screen 8 nhưng bottom carousel có 6 mockup thumbnails + "+" + prev/next arrows. |
| 9 | Preview — Empty Artwork | Screen 9 | Chế độ Preview. Top nav có "Editor / **Preview**" toggle + "Save" button (red). Content card hiển thị 2 panel: Left "Mockup #1" (base image rendered) (mockup name hiện tại), Right "Test artwork" (transparent checkered bg, icon + "Add an image to preview how it behaves in print area" + "Add image" pink button). |
| 9.1 | Preview — Empty + Multi Mockups | Screen 9.1 | Preview giống Screen 9 nhưng có bottom mockup carousel (7 mockups + prev/next arrows). |
| 10 | Mockup List — Save Success | Screen 10 | Quay về Mockup List sau khi save. Toast notification ở bottom-right: icon ✅ xanh + "Mockup created". |
| 10.1 | Preview — File Picker Overlay | Screen 10.1 | Preview screen với OS File Picker overlay (user chọn artwork để test). |
| 11.1 | Preview — Artwork Loaded (Transitional) | Screen 11.1 | Preview sau khi load artwork. Artwork **tự động render** lên mockup (left panel). Screen 11.1 là **transitional state ngắn** (loading/processing) trước khi chuyển sang Screen 12.1 (rendered result). Left panel có thể hiển spinner/skeleton trong lúc processing. Right panel "Test artwork" hiển thị artwork đã upload. 📌 **Rule:** Hệ thống cần kiểm tra và thông báo chất lượng hình ảnh artwork so với kích thước print area (DPI check) tại thời điểm này. |
| 12.1 | Preview — Rendered Mockup + Actions | Screen 12.1 | Preview với artwork đã được render lên mockup. Left panel hiển thị T-shirt với artwork in trên ngực. Right panel hiển thị artwork original + 2 action buttons overlay: "Replace image" (pink) + "Edit artwork placement" (dark). Bottom carousel 9 mockups (scrolled, both prev/next active). 📌 **Rule:** Click "Edit artwork placement" → chuyển về Canvas Editor (tab Editor) và **auto-focus vào print area tương ứng** (print area được select sẵn, properties panel hiển thị). |
| 13.1 | Preview — Final All Mockups | Screen 13.1 | Preview với rendered mockup + artwork. Bottom carousel 9 mockups. Buttons "Replace image" + "Edit artwork placement" trên right panel. |

---

## UI Components

### A. Shared / Global Components

| Component | Type | States | Data Required |
|-----------|------|--------|---------------|
| `side-menu` | Navigation Sidebar | default, active-item-highlight | Menu items: Home, Assets (Clipart Library, Elements), Design area (Artwork, **Mockup**), Campaign, Order, Pricing. Bottom: Account, Light Mode, Feedback Us, Help |
| `top-nav/screen` (List page) | Top Navigation Bar | default | Title "Mockup", Search input ("Search mockup name..."), Sort by dropdown, "+ New Mockup" button (pink CTA) |
| `top-nav/screen` (Editor) | Top Navigation Bar | default | Logo "m", Title editable "Mockup #1" (pencil icon), "Editor / Preview" toggle, "Save" button (red/pink) |
| `top-nav/modal` | Modal Header | default | Title "Select mockup", Search input "Search mockup…", Close (✗) button |
| `card-item` | Mockup Card (Grid) | default, hover | Thumbnail image, mockup name ("Mockup dành cho Mèo"), creation date ("3 months ago") |
| `button` (Primary CTA) | Button | default, hover, active, disabled, loading | Label text, variant (pink bg / outlined) |
| `toast` | Toast Notification | visible, auto-dismiss | Icon (✅ green), message ("Mockup created") |

### B. Welcome Onboarding (Screen 1)

| Component | Type | States | Data Required |
|-----------|------|--------|---------------|
| `video-ob` (Video Onboarding) | Video Embed / Placeholder | default, playing, ended | Video URL, thumbnail |
| Welcome Title | Text (H2) | default | "Welcome {userName} to {featureName}" → "Welcome Kiên to Mockup" |
| Welcome Description | Text (Body) | default | "Mockup is where you set up your product preview and test how your artwork looks on real products before publishing." |
| `button` CTA "Create your first mockup" | Button (Primary, Pink) | default, hover | N/A |

### C. Select Mockup Modal (Screens 2, 3, 3.1, 4, 5, 6, 6.1)

| Component | Type | States | Data Required |
|-----------|------|--------|---------------|
| `selection-tab-text` "Product photo uploaded" | Tab Button (Left sidebar) | active (black bg), inactive | N/A |
| "Or choose templates" label | Label | default | N/A |
| Category Menu Items | List Items (Left sidebar) | default, selected (black bg), hover | Categories (parent): Men's clothing, Women's clothing, Kid's clothing, Accessories, Home & Living |
| `dropdown-filter/text` "Product type ▾" | Dropdown Filter | default, open | Hiển thị danh sách sub-product-types tương ứng với category đã chọn. Men's clothing: T-shirts, Polo shirts, Long sleeve shirts, Tank top & Sleeveless, Shorts, Pajamas, Hoodies, Sweaters, Jackets & Coats, Swimwear & Cover ups. Women's clothing: T-shirts, Polo shirts, Long sleeve shirts, Tank top & Sleeveless, Shorts, Pajamas, Hoodies, Sweaters, Jackets & Coats, Swimwear & Cover ups. Kid's clothing: T-shirts, Long sleeve shirts, Pajamas, Hoodies, Sweaters, Baby bodysuits, Kid's Jersey, Shorts. Accessories: Hats, Bags, Socks, Phone cases, Travel accessories, Sports gears. Home & Living: Ornaments, Blankets, Doormats, Mugs, Decoration, Bed & Bath, Pillows & Covers |
| `button` "Upload image" | Button (Outlined) | default, hover | Chỉ hiển thị trên tab "Product photo uploaded" khi đã có ≥1 image uploaded (Screen 5, 6). Không hiển thị ở empty state và không hiển thị trên tab template. |
| Upload Empty State | Illustration + Text + Inline Link | default | Chỉ hiển thị khi chưa có image nào trên tab "Product photo uploaded" (Screen 2). Icon (cloud upload), "Drag and drop an image, or **Browse**" (Browse = inline link pink, click → mở OS File Picker = Screen 3), "Supported files: PNG, JPG. Max 5MB each, up to 200 images per upload (folders included)." |
| `selection-image/normal` | Image Card | default, hover, selected (pink border + ✅), uploading (skeleton + progress) | Image URL, image name |
| `selection-image/minimized` | Thumbnail (Bottom bar) | default, selected | Image thumbnail |
| `modal-bot-action-w-selected-img` | Bottom Action Bar | empty (disabled "Add to editor"), selected (active "Add to editor" pink, thumbnail carousel) | Selected images count, thumbnails |
| `button` "Add to editor" | Button | default (gray/disabled), active (pink) | N/A |
| "X uploaded" / "X uploading…" | Status Text | default | Upload count number |
| ~~`button-bottom` "Add new artwork"~~ | ~~Link Button (bottom left sidebar, pink text)~~ | — | ⚠️ Không hiển thị trên design thực tế. Component tồn tại trong Figma node tree nhưng có thể bị ẩn/hidden. |

### D. Canvas Editor (Screens 7, 7.1, 8, 8.1)

| Component | Type | States | Data Required |
|-----------|------|--------|---------------|
| `left-side-bar` (3 tabs) | Vertical Tab Bar | default, active | Tabs: Print area, Image, Layer |
| `layer-panel-properties` | Collapsible Panel | default, expanded | Section: "Layers" title |
| `layer-card` | Layer Item | default, selected, hidden | Layer name, icon, visibility toggle (⋮ menu) |
| `canvas` | Canvas Area | empty (with CTA overlay), loaded (base image) | Base image URL |
| `print-area` | Print Area Overlay | empty placeholder, active (selected with handles), transformed | Position, size (W, H), rotation |
| Print Area CTA | Overlay Text + Button | default | Icon + "Add a print area to get started" + "Define where artwork can be placed on the product." + "Add print area" button (pink) |
| `toolbar` (Top floating) | Toolbar | default | Buttons: Test with artwork, Skew, Perspective, Warp, Add mask, Copy (duplicate), More (⋮ menu) |
| `toolbar-button` | Toolbar Item | default, active, disabled | Icon + label text |
| `bottom-float` | Bottom Toolbar | default | Cursor tool, Hand tool, Undo, Redo, Zoom dropdown (100%), Help |
| `toolbar-item` | Icon Button (Bottom) | default, active | Icon |
| `panel-properties/general-action` | Right Properties Panel | hidden, visible | Sections: Alignment (6 options), Transform px (W, H, rotation, flip), Appearances (Opacity slider, Blending mode dropdown), Artwork placement (9-grid alignment), Artwork fill (dropdown: Fill) |
| `mockup-wrap` | Mockup Carousel (Bottom) | single, multiple (with prev/next) | Mockup thumbnails list |
| `selection-mockup` | Mockup Thumbnail | default, active (pink border) | Thumbnail image |
| `button` "+" (Add mockup) | Icon Button | default, hover | N/A |
| `button-icon` (prev/next) | Chevron Button | default, hidden | Direction |

### E. Preview (Screens 9, 9.1, 10.1, 11.1, 12.1, 13.1)

| Component | Type | States | Data Required |
|-----------|------|--------|---------------|
| `card/preview` | Preview Card (2 panels) | default | Container for left + right panels |
| Left Panel "Mockup #1" | Image Display | base-only, rendered (with artwork) | Base mockup image, rendered mockup image |
| Right Panel "Test artwork" | Image Display | empty (CTA), loaded (artwork image) | Artwork image URL |
| "Upload Image" Button | Button (Pink CTA) | default, hover | N/A |
| "Replace image" | Button (Pink, overlay) | default, hover | N/A |
| "Edit artwork placement" | Button (Dark, overlay) | default, hover | N/A |
| `mockup-wrap` (Preview) | Mockup Carousel | single, multiple | Same as Editor carousel |

---

## Interaction States

### Screen 1 — Welcome Onboarding

| Element | Default | Hover | Active | Disabled | Error | Empty | Loading |
|---------|---------|-------|--------|----------|-------|-------|---------|
| CTA "Create your first mockup" | ✅ pink bg | N/A (implied) | N/A | N/A | N/A | N/A | N/A |
| Video placeholder | ✅ gray bg | N/A | N/A | N/A | N/A | N/A | N/A |

### Screen 1.1/1.2 — Mockup List 

| Element | Default | Hover | Active | Disabled | Error | Empty | Loading |
|---------|---------|-------|--------|----------|-------|-------|---------|
| "+ New Mockup" button | ✅ pink bg | ❌ not shown | N/A | N/A | N/A | N/A | N/A |
| Search input | ✅ placeholder | ❌ not shown | ❌ not shown | N/A | N/A | N/A | N/A |
| Sort by dropdown | ✅ default | ❌ not shown | ❌ not shown | N/A | N/A | N/A | N/A |
| Card item | ✅ | ❌ not shown | ❌ not shown | N/A | N/A | N/A | N/A |

### Screen 2/5/6 — Select Mockup Modal

| Element | Default | Hover | Active | Disabled | Error | Empty | Loading |
|---------|---------|-------|--------|----------|-------|-------|---------|
| Category sidebar item | ✅ | ❌ not shown | ✅ black bg | N/A | N/A | N/A | N/A |
| Image card | ✅ | ❌ not shown | ✅ pink border + ✅ | N/A | N/A | N/A | ✅ skeleton |
| "Add to editor" button | ✅ gray | N/A | ✅ pink (when items selected) | ✅ no selection | N/A | N/A | N/A |
| Search input | ✅ placeholder | ❌ not shown | ❌ not shown | N/A | N/A | N/A | N/A |
| Upload area (drag & drop) | ✅ default | ❌ not shown | N/A | N/A | ❌ not shown | ✅ icon + text | N/A |
| "Browse" link | ✅ pink text | ❌ not shown | N/A | N/A | N/A | N/A | N/A |

### Screen 7/8 — Canvas Editor

| Element | Default | Hover | Active | Disabled | Error | Empty | Loading |
|---------|---------|-------|--------|----------|-------|-------|---------|
| Left sidebar tabs | ✅ | ❌ not shown | ❌ not shown | N/A | N/A | N/A | N/A |
| "Add print area" CTA | ✅ pink | ❌ not shown | N/A | N/A | N/A | N/A | N/A |
| Toolbar items (Skew, Warp, etc.) | ✅ | ❌ not shown | ❌ not shown | ❌ not shown | N/A | N/A | N/A |
| Print area handles | N/A | N/A | ✅ blue handles | N/A | N/A | N/A | N/A |
| Layer card | ✅ | ❌ not shown | ❌ not shown | N/A | N/A | N/A | N/A |
| "Save" button | ✅ red/pink | ❌ not shown | ❌ not shown | ❌ not shown | N/A | N/A | ❌ not shown |
| Properties panel fields | ✅ | ❌ not shown | ❌ not shown | N/A | ❌ not shown | N/A | N/A |
| "Editor / Preview" toggle | ✅ "Editor" active | N/A | ✅ toggle | N/A | N/A | N/A | N/A |

### Screen 9/11.1/12.1 — Preview

| Element | Default | Hover | Active | Disabled | Error | Empty | Loading |
|---------|---------|-------|--------|----------|-------|-------|---------|
| "Upload Image" CTA | ✅ pink | ❌ not shown | N/A | N/A | N/A | N/A | N/A |
| "Replace image" | ✅ pink overlay | ❌ not shown | N/A | N/A | N/A | N/A | N/A |
| "Edit artwork placement" | ✅ dark overlay | ❌ not shown | N/A | N/A | N/A | N/A | N/A |
| Mockup carousel thumbnails | ✅ | ❌ not shown | ✅ pink border | N/A | N/A | N/A | N/A |
| "Save" button | ✅ red | ❌ not shown | ❌ not shown | ❌ not shown | N/A | N/A | ❌ not shown |

---

## Data Requirements

| Component/Screen | Data Field | Source | Required? | Validation |
|-----------------|------------|--------|-----------|------------|
| Welcome | `user_name` | Auth/Session | Yes | Display name |
| Welcome | `feature_name` | Config | Yes | "Mockup" |
| Welcome | `onboarding_video_url` | CMS/Static | No | Valid video URL |
| Welcome | `is_first_visit` | API / Local State | Yes | Boolean — show onboarding only if no mockups exist |
| Mockup List | `mockup_list[]` | API GET | Yes | Array of mockup objects |
| Mockup List | `mockup.name` | API | Yes | Tên mockup (VD: "Mockup dành cho Mèo") |
| Mockup List | `mockup.thumbnail_url` | API | Yes | URL to thumbnail image |
| Mockup List | `mockup.created_at` | API | Yes | Timestamp → display "3 months ago" |
| Mockup List | `search_query` | User Input | No | String filter by name |
| Mockup List | `sort_by` | User Input | No | Sorting option (date, name) |
| Select Modal | `categories[]` | API/Config | Yes | Product categories list |
| Select Modal | `template_images[]` | API GET by category | Yes | Array of template mockup images |
| Select Modal | Danh sách ảnh đã upload của user | Đọc / ghi lưu trữ tài khoản | Yes | User-uploaded product photos |
| Select Modal | `upload_file` | User Input (File) | Yes | PNG, JPG. Max 5MB each. Up to 200 images per upload (folders included) |
| Select Modal | `selected_images[]` | Local State | Yes | Array of selected image IDs |
| Canvas Editor | `mockup_name` | User Input | Yes | Editable title (default "Mockup #1") |
| Canvas Editor | `base_image_url` | From selected mockup | Yes | Base product image URL |
| Canvas Editor | `print_area` | User interaction | Yes | Position (x, y), Size (W, H), Rotation (°) |
| Canvas Editor | `print_area.opacity` | Properties Panel | No | 0-100% (default 100%) |
| Canvas Editor | `print_area.blending_mode` | Properties Panel | No | Normal, Multiply, etc. |
| Canvas Editor | `print_area.artwork_placement` | Properties Panel | No | 9-grid alignment position (default center) |
| Canvas Editor | `print_area.artwork_fill` | Properties Panel | No | Fill, Fit, Stretch |
| Canvas Editor | `layers[]` | System generated | Yes | Print Area, image-name, Background |
| Canvas Editor | `transform_data` | Toolbar actions | No | Skew, Perspective, Warp, Mask parameters |
| Preview | `mockup_preview_url` | System render | Yes | Rendered mockup with artwork |
| Preview | `test_artwork_url` | User upload | No | Artwork image for preview test |
| Save | `mockup_payload` | System | Yes | All editor state data for persistence |
| Toast | `toast_message` | System | Yes | "Mockup created" |

---

## Flow Transitions

```text
══════════════════════════════════════════════════════
  PHASE 1: ENTRY POINT
══════════════════════════════════════════════════════

[Screen 1: Welcome Onboarding] ── (mockup_count == 0)
    │
    └──▶ Click "Create your first mockup"
              └──▶ [Screen 2: Select Mockup Modal]

[Screen 1.1: Mockup List] ── (mockup_count >= 1)
    │
    └──▶ Click "+ New Mockup"
              └──▶ [Screen 2: Select Mockup Modal]

══════════════════════════════════════════════════════
  PHASE 2: SELECT MOCKUP (2 paths)
══════════════════════════════════════════════════════

───── PATH A: Upload Photo ─────

[Screen 2: Modal — Empty]
    │
    ├──▶ Drag/Drop or Click "Browse"
    │       └──▶ [Screen 3: OS File Picker]
    │               └──▶ Select files → Open
    │                       └──▶ [Screen 4: Uploading]
    │                               └──▶ [Screen 5: Uploaded]
    │                                       └──▶ Select image ✅
    │                                               └──▶ [Screen 6: Selected]
    │                                                       └──▶ Click "Add to editor"
    │                                                               └──▶ PHASE 3
    │
    └──▶ Click ✗ Close ──▶ Back to previous screen

───── PATH B: Choose Template ─────

[Screen 2: Modal — Empty]
    │
    └──▶ Tab "Or choose templates" → Select category
            └──▶ [Screen 3.1: Template Library]
                    └──▶ Select template(s) ✅
                            └──▶ [Screen 6.1: Template Full Selected]
                                    └──▶ Click "Add to editor"
                                            └──▶ PHASE 3

══════════════════════════════════════════════════════
  PHASE 3: CANVAS EDITOR
══════════════════════════════════════════════════════

[Screen 7: Canvas Editor — Initial (Empty)]
    │
    ├──▶ Click "Add print area"
    │       └──▶ [Screen 8: Canvas Editor — Full]
    │               ├── Toolbar: Skew / Perspective / Warp
    │               ├── Toolbar: Add mask / Copy / More (⋮)
    │               ├── Properties: Transform, Opacity, Alignment
    │               ├── Properties: Artwork placement, Artwork fill
    │               │
    │               ├──▶ Click "+" (add mockup)
    │               │       └──▶ [Screen 8.1: Multi Mockups]
    │               │
    │               └──▶ Click "Preview" tab ──▶ PHASE 4
    │
    └──▶ Click "+" (add mockup)
            └──▶ [Screen 7.1: Multi Mockups (Empty)]

══════════════════════════════════════════════════════
  PHASE 4: PREVIEW & SAVE
══════════════════════════════════════════════════════

[Screen 9: Preview — Empty]
    │
    └──▶ Click "Upload Image"
            └──▶ [Screen 10.1: File Picker]
                    └──▶ Select artwork → Open
                            └──▶ [Screen 11.1: Artwork Loaded]
                                  (auto-render + quality check)
                                    └──▶ [Screen 12.1: Rendered + Actions]
                                            │
                                            ├──▶ "Replace image" ──▶ File Picker
                                            ├──▶ "Edit artwork placement"
                                            │       └──▶ Back to Editor
                                            │            (auto-focus print area)
                                            └──▶ "Save"
                                                    └──▶ [Screen 10: Mockup List]
                                                          Toast ✅ "Mockup created"

── Tab Navigation ──
    Preview ◀──▶ Editor (click tab to switch)
```

### Simplified Flow

```text
Welcome / Mockup List
       │
       ▼
Select Mockup Modal ─┬─ Upload photos (Path A)
       │             └─ Choose templates (Path B)
       ▼
Canvas Editor ── Add print area ── Transform & Adjust
       │
       ▼
Preview ── Test artwork ── Review rendered result
       │
       ▼
Save ── Toast "Mockup created" ── Back to Mockup List
```


## Edge Cases & Design Gaps

| # | Observation | Impact | BA Proposal / Questions |
|---|------------|--------|------------------------|
| 1 | **Missing hover states cho hầu hết buttons** — Không có design riêng cho hover state của tất cả buttons (CTA, sidebar items, toolbar items, card items). | Medium | **Đề xuất:** Yêu cầu designer bổ sung hover states. Tạm thời impl: lighten 10% cho primary buttons, darken bg cho secondary buttons, card shadow increase. |
| 2 | **Missing disabled state cho "Save" button** — Không rõ nút Save disabled khi nào (khi chưa có print area? chưa có base image?). | High | **Hỏi:** Save button disabled conditions là gì? Đề xuất: Disabled khi chưa có ít nhất 1 base image + 1 print area. |
| 3 | **Missing error states** — Không có design cho: upload fail, file quá lớn, file sai format, network error, save fail, invalid transformation. | High | **Rule xác nhận:** Design sẽ sử dụng **toast error states** cho các trường hợp lỗi. Nội dung cụ thể sẽ tùy vào từng case. 📌 *Chi tiết sẽ được mô tả cụ thể ở feature/tài liệu khác. Quay lại update sau khi hoàn thành.* |
| 4 | **Missing loading states** — Không có design cho: initial page load, mockup list loading, canvas loading, save in progress, preview rendering. | Medium | **Đề xuất:** Skeleton loading cho list, spinner overlay cho canvas operations, button loading state cho Save. |
| 5 | **Empty state khi delete hết mockups** — Khi user đã có mockups rồi delete hết thì UI hiển thị gì? | Medium | **Rule xác nhận:** User delete hết mockups (`mockup_count == 0`) → hiển thị **màn hình Welcome Onboarding** (Screen 1). Cùng điều kiện với lần đầu vào Mockup. |
| 6 | **"Mockup #{N}" title — Editable rules** — Default title theo pattern **"Mockup #{N}"** (N = số thứ tự tăng tiến: 1, 2, 3...). User click vào để edit. Design reference: [Update Title in Top Nav](https://www.figma.com/design/7XDSh4JU2qckzxElXhd7Hv/Create-Mockup?node-id=2580-50477&m=dev) (3 screens: default → click to edit inline → confirmed). | Medium | **Rule xác nhận:** Inline editing: click title → input field active → nhập tên mới → Enter/icon ✓ (checkmark) để lưu. Max 100 chars. Cannot be empty. **Tên có thể trùng** — không cần unique validation. |
| 7 | **Upload file validation** — Design states "PNG, JPG. Max 5MB each, up to 200 images per upload". Thiếu design cho: file quá lớn, file sai format, quá 200 files. Design không thể hiện nhưng tài liệu edge case cần mô tả. | High | **Rule xác nhận:** Inline error below upload area: "File [name] exceeds 5MB limit", "Unsupported file format", "Maximum 200 images per upload reached". Sử dụng toast error notification. |
| 8 | **Multi-mockup behavior** — Khi user add nhiều mockups (Screen 7.1, 8.1), mỗi mockup có print area riêng. | High | **Rule xác nhận:** Mỗi mockup có **1 print area riêng**. Khi click mockup trong carousel: • Mockup đã có print area → hiển thị print area tương ứng (Screen 8: Canvas Editor — Full). • Mockup chưa có print area → hiển thị màn hình thêm mới print area (Screen 7: Canvas Editor — Initial). |
| 9 | **Print Area transformation limits** — Toolbar có Skew, Perspective, Warp nhưng không có design cho: transformation limits, reset to original, undo specific transformation. | Medium | **Đề xuất:** Refer to existing analysis (Warp, Skew, Perspective). Add "Reset transformation" option. Limit angles/distortion to prevent self-intersecting polygons. |
| 10 | **Artwork placement 9-grid** — Properties panel hiển thị 9-grid alignment nhưng không rõ behavior: artwork fit/fill trong print area khi alignment thay đổi. | Medium | **Hỏi:** 9-grid alignment có kết hợp với "Artwork fill" (Fill/Fit/Stretch) không? Hay independent? |
| 11 | **Preview "Test artwork" — Single artwork only?** — Design chỉ hiển thị 1 artwork trong preview. Nếu print area có multiple, test artwork apply cho area nào? | Medium | **Hỏi:** Nếu mockup có nhiều print areas, user test artwork cho từng area riêng hay apply cho tất cả? |
| 12 | **"Edit artwork placement" button action** — Nút "Edit artwork placement" trên Preview navigates back to Canvas Editor. | Medium | **Rule xác nhận:** Click "Edit artwork placement" → chuyển về Canvas Editor (tab Editor), auto-select print area tương ứng, hiển thị properties panel (Transform, Alignment, Artwork fill). User chỉnh xong → click "Preview" tab để quay lại kiểm tra kết quả. |
| 13 | **Template mockup vs Uploaded photo distinction** — Trong modal, 2 tab có behavior khác nhau nhưng cùng output "Add to editor". Uploaded photo là base image do user upload. Template là pre-made mockup. | Low | **Đề xuất:** Clarify: uploaded photo = user chụp sản phẩm tự upload, template = hệ thống cung cấp sẵn. Cả 2 đều trở thành base image trong editor. |
| 14 | **Delete mockup action** — Không có design cho context menu trên card-item (right-click / "⋮" menu). Không có delete, duplicate, rename actions. | Medium | 📌 *Các actions trên Mockup List (Edit, Duplicate, Delete, Rename) sẽ được mô tả cụ thể ở feature khác. Quay lại update sau khi hoàn thành.* |
| 15 | **Pagination / Infinite scroll cho Mockup List** — List hiện 4x4 grid. Khi có hàng trăm mockups thì paginate hay infinite scroll? | Medium | **Hỏi:** Mockup list pagination strategy? Có limit per page không? |
| 16 | **Layer panel interaction** — Layer panel hiện 3 layers nhưng thiếu design cho: drag to reorder, rename layer, right-click context menu (delete, lock, visibility toggle). | Medium | 📌 *Layer panel interactions sẽ được mô tả cụ thể ở feature khác. Quay lại update sau khi hoàn thành.* |
| 17 | ~~**"Request template" button**~~ — Đã lược bỏ từ trao đổi trước. Button này không tồn tại trong design hiện tại. Bottom sidebar modal sử dụng nút "Add new artwork" thay thế. | — | **Đã loại bỏ.** |
| 18 | **Max number of mockup thumbnails in carousel** — Screen 8.1 có 6 + "+", Screen 13.1 có 9. Carousel scroll khi vượt quá visible limit theo? | Low | **Đề xuất:** Carousel max visible = 6-8 thumbnails (based on viewport). Overflow: prev/next arrows hiện. |
| 19 | **Background layer (mặc định opacity 0%)** — Mục đích: transparent background hay white background? Khi thay đổi color/opacity sẽ ảnh hưởng render preview? | Medium | **Hỏi:** Background layer có editable không? User có thể thêm solid color background? |
| 20 | **Left panel "Minimize" button** — Screen 8 Layer panel có button chuyển từ "Layer" → "Minimize". Khi minimize, panels collapse lại thành icon-only sidebar? | Low | **Đề xuất:** Minimize → collapse left panel thành thanh biểu tượng gọn (icon-only). Click tab icon để expand lại. |
| 21 | **Phân biệt "Browse" vs "Upload image"** — "Browse" (inline link pink) chỉ hiển thị trong empty state (Screen 2, chưa có image). "Upload image" (outlined button) chỉ hiển thị trên tab "Product photo uploaded" khi đã có ≥1 image (Screen 5, 6). Không hiển thị trên tab template. | Medium | **Rule xác nhận:** • Empty state (0 images) → hiện "Drag and drop an image, or Browse". • Đã upload ≥1 image → empty state ẩn, hiện nút "Upload image" để thêm ảnh. • Tab template → không hiện "Upload image" cũng không hiện "Browse". |
| 22 | **Screen 11.1 — Image quality check khi artwork auto-render vào print area** — Artwork tự động render lên mockup. Cần kiểm tra chất lượng artwork khi scale vào print area. Print area Transform đo bằng **px** (VD: W 360×H 360). | High | **Rule (Pixel-ratio approach):** So sánh `artwork_px` vs `print_area_px`: • Artwork ≥ print area px: ✅ Không cảnh báo. • Artwork < print area px (scale ratio > 1.0×): ⚠️ Warning "Image may lose quality when scaled to fit print area". • Scale ratio > 2.0×: 🔴 Error "Image resolution too low for this print area. Recommended: at least {W}×{H}px". |

---

## Screenshots Captured

| # | Screen | Node ID | Key Observations |
|---|--------|---------|------------------|
| 1 | Welcome Onboarding | Figma Frame | Side menu: Mockup active (pink). Video placeholder. CTA "Create your first mockup" (pink). |
| 1.1 | Mockup List | Figma Frame | 4-column grid, search + sort. "+ New Mockup" CTA prominent top-right. |
| 1.2 | Mockup List Scrolled | Figma Frame | Same as 1.1 but scrolled — more cards visible. |
| 2 | Select Modal — Empty | Figma Frame | Empty upload area with drag & drop + Browse. Category sidebar with 10+ categories. |
| 3 | File Picker | Figma Frame | macOS Finder overlay. Desktop files visible (PNGs, PDFs). |
| 3.1 | Template Library | Figma Frame | T-shirt category selected. 8 template images in 4×2 grid. "Product type" filter. |
| 4 | Uploading | Figma Frame | "2 uploading..." status. Skeleton cards with progress bars. |
| 5 | Uploaded | Figma Frame | "2 uploaded". Images with names. Checkbox unselected. Upload image button. |
| 6 | Image Selected | Figma Frame | Pink check on first image. Bottom bar: thumbnail + "Add to editor" (pink). |
| 6.1 | Template Full | Figma Frame | 13 selected in carousel. Both prev/next arrows active. "Add to editor" pink. |
| 7 | Editor Empty | Figma Frame | Base image loaded. CTA overlay "Add a print area to get started". Sidebar: 3 tabs. |
| 7.1 | Editor Multi Mockups | Figma Frame | 6 mockup carousel + "+" + prev/next. Same CTA overlay. |
| 8 | Editor Full | Figma Frame | Print area with blue handles. Layer panel. Toolbar. Properties panel right side. |
| 8.1 | Editor Full + Multi | Figma Frame | Same as 8 + 6 mockup carousel with arrows. |
| 9 | Preview Empty | Figma Frame | 2-panel card: Mockup left, Empty artwork right (Upload Image CTA). |
| 9.1 | Preview + Multi Mockups | Figma Frame | Same + 7 mockup carousel at bottom. |
| 10 | Save Success | Figma Frame | Mockup List + Toast ✅ "Mockup created" bottom-right. |
| 10.1 | Preview + File Picker | Figma Frame | Preview bg + macOS Finder overlay. |
| 11.1 | Preview Artwork Loaded | Figma Frame | Art displayed in right panel (Cat Mom artwork). |
| 12.1 | Preview Rendered | Figma Frame | Artwork rendered on mockup left panel. Overlay buttons: Replace + Edit placement. |
| 13.1 | Preview Final | Figma Frame | 9 mockup carousel. Replace + Edit overlay buttons. Both panels rendered. |
