# User Flow: Test with Artwork

## Metadata

- **Feature:** Test with Artwork — Upload & Preview artwork trên Print Area (Canvas Editor)
- **Date:** 2026-03-19
- **Related Stories:** [Preview Test Artwork](../live-test-preview/product-spec.md), [Replace & Edit Artwork Placement](../live-test-preview/product-spec.md), [Test with Artwork (Toolbar)](../live-test-preview/product-spec.md)
- **Figma Screens:**
  - [Test with artwork — Section](https://www.figma.com/design/eUy5whM14s9MxMGbVCdcKS/Untitled?node-id=23-7379&m=dev)
- **Analysis Reference:** [ANALYSIS-test-with-artwork.md](./ANALYSIS-test-with-artwork.md)
- **Upstream Flow:** [FLOW-create-new-mockup.md](./FLOW-create-new-mockup.md) — user đã vào Canvas Editor (step 7–8)

---

## Entry Point

- **User arrives from:** Canvas Editor — đang ở trong màn hình chỉnh sửa mockup
- **Preconditions:**
  - User đã đăng nhập vào hệ thống
  - User đang ở màn hình **Canvas Editor** (Screen 1)
  - Mockup đã được tạo và mở
  - **Print Area đã tồn tại** và đang **được select** trên canvas → Floating toolbar hiển thị
  - Nếu chưa có Print Area → button "Test with artwork" không khả dụng (toolbar không hiển thị khi không có print area — ref [Add Print Area](../live-test-preview/product-spec.md))
- **Initial state:**
  - Screen 1 — Canvas Editor active
  - Floating toolbar hiển thị: **Test with artwork**, Skew, Perspective, Warp, Add mask, Copy, ⋮
  - Right panel: Properties của Print Area (ref [Configure Print Area](../live-test-preview/product-spec.md) — Alignment, Transform, Appearances, Artwork placement, Artwork fill)
  - Left panel: Layers (Print Area, Mockup Image, Background)
  - Bottom carousel: Mockup thumbnails (chưa có artwork preview)
  - Print Area trên canvas: trạng thái trống (icon + text "Your print area") hoặc đã có artwork từ lần trước

---

## Happy Path

> **Scenario:** Seller upload artwork từ local để test xem artwork hiển thị như thế nào trên print area, sau đó tiếp tục edit hoặc switch sang Preview.

### Phase 1: Trigger Upload

1. User click **Print Area** trên canvas (nếu chưa select) → System highlight Print Area (blue border + handles), floating toolbar hiển thị
2. User click **"Test with artwork"** trên floating toolbar
   → System mở **OS File Picker** (modal hệ thống — đồng bộ cùng pattern upload ảnh trên toàn hệ thống)
   → Accept filter: **PNG, JPG**
   → File Picker hiển thị phía trên canvas (Screen 2)

### Phase 2: Chọn Artwork File

3. User chọn file artwork từ local máy tính (PNG hoặc JPG, ≤ 5MB)
4. User click **Open** trên OS File Picker
   → System upload file artwork
   → System **auto-render** artwork lên vùng print area trên canvas
   → Artwork placement áp dụng theo cấu hình hiện tại:
   - **Fill mode** (mặc định): artwork scale phủ kín print area, crop phần thừa theo anchor point 9-grid
   - **Fit mode**: artwork scale vừa vặn, giữ tỉ lệ gốc, có thể có khoảng trống
   - **Alignment**: mặc định center, hoặc theo vị trí user đã chọn trên 9-grid
   → Screen chuyển sang **Screen 3: Editor + Artwork Applied**

### Phase 3: Artwork Applied

5. Canvas hiển thị mockup với artwork đã render lên print area
   → Print Area vẫn selected (blue border + handles), artwork image visible bên trong
   → Properties panel giữ nguyên (ref [Configure Print Area](../live-test-preview/product-spec.md))
   → Bottom carousel cập nhật: **thumbnail hiển thị mockup + artwork preview** tương ứng
   → Artwork là **property/child** của Print Area layer — không tạo layer riêng trong layer panel

6. **Result:** Artwork đã được test trên print area. User có thể:
   - Tiếp tục chỉnh sửa print area (resize, move, transform, opacity, blending mode) — changes reflect trên artwork real-time
   - Switch sang tab **Preview** để xem final preview (ref [Preview Test Artwork](../live-test-preview/product-spec.md) Screen 12.1)
   - Click **"Test with artwork"** lần nữa để **replace** artwork bằng file khác
   - Click **Save** để lưu mockup kèm artwork data

---

## Alternative Paths

### Path A — Replace Artwork (đã có artwork trước đó)

- **Trigger:** Print area đã có artwork từ lần upload trước, user muốn thay artwork mới
- **Flow:**
  1. User click vào **print area đã có artwork** trên canvas → Print area selected, artwork visible
  2. User click **"Test with artwork"** trên toolbar
  3. System mở **OS File Picker** (cùng pattern)
  4. User chọn artwork mới → click Open
  5. System **replace** artwork cũ bằng artwork mới, re-render lên print area
  6. Artwork placement (Fill/Fit + 9-grid alignment) giữ nguyên cấu hình hiện tại
  7. Carousel cập nhật thumbnail mới
- **Result:** Artwork mới thay thế hoàn toàn artwork cũ. Quality check áp dụng lại cho artwork mới (ref [Preview Test Artwork](../live-test-preview/product-spec.md))

### Path B — Multi Print Area (mỗi print area có artwork riêng)

- **Trigger:** Mockup có nhiều print areas, user muốn test artwork cho từng print area riêng
- **Flow:**
  1. User click vào **print area cụ thể** trên canvas → Print area đó được select
  2. User click **"Test with artwork"** → File Picker → chọn artwork → apply cho **print area đang select**
  3. User click vào **print area khác** → Print area mới được select
  4. User click **"Test with artwork"** → File Picker → chọn artwork khác → apply cho print area này
  5. Mỗi print area lưu artwork riêng biệt, độc lập nhau
- **Result:** Mỗi print area có artwork riêng. Carousel hiển thị mockup với tất cả artworks đã apply

### Path C — Cancel Upload

- **Trigger:** User mở File Picker nhưng đổi ý, không muốn upload
- **Flow:**
  1. User click **"Test with artwork"** → OS File Picker mở
  2. User click **Cancel** hoặc đóng File Picker
  3. System đóng overlay, quay về Canvas Editor
  4. Trạng thái canvas giữ nguyên (nếu trước đó có artwork → vẫn có, nếu trống → vẫn trống)
- **Result:** Không có thay đổi nào xảy ra

### Path D — Chỉnh Artwork Placement sau khi upload

- **Trigger:** User đã upload artwork nhưng muốn thay đổi vị trí/fill mode
- **Flow:**
  1. Artwork đã render trên print area (Screen 3)
  2. User thay đổi **Artwork fill** dropdown: Fill → Fit (hoặc ngược lại) — ref [Configure Print Area](../live-test-preview/product-spec.md)
  3. Canvas re-render artwork theo fill mode mới, **real-time**
  4. User thay đổi **Artwork placement** (9-grid): click vị trí khác (VD: center → top-left)
  5. Canvas re-render artwork neo theo anchor point mới, **real-time**
- **Result:** Artwork hiển thị theo placement mới. Không cần upload lại

### Path E — Switch Editor ↔ Preview

- **Trigger:** User muốn xem preview chỉnh trang trước khi save
- **Flow:**
  1. Artwork đã render trên canvas (Screen 3, tab Editor)
  2. User click tab **"Preview"** trên top-nav
  3. System chuyển sang **Preview mode** (ref [Preview Test Artwork](../live-test-preview/product-spec.md) Screen 12.1)
     - Left panel: mockup thumbnail với artwork composite
     - Right panel: artwork original image + hover overlay (Replace image, Edit artwork placement)
  4. User click tab **"Editor"** để quay lại → data giữ nguyên
- **Result:** Switch qua lại giữa Editor và Preview, data luôn đồng bộ

### Path F — Adjust Print Area Properties (kèm artwork)

- **Trigger:** User muốn chỉnh properties của print area sau khi đã apply artwork
- **Flow:**
  1. Artwork đã render trên canvas, print area selected
  2. User chỉnh bất kỳ property nào trên Properties Panel (ref [Configure Print Area](../live-test-preview/product-spec.md)):
     - **Transform:** resize (W/H), rotate, flip → artwork thay đổi theo
     - **Appearances:** opacity, blending mode → artwork bị ảnh hưởng (vì artwork nằm trong print area)
     - **Move:** drag print area trên canvas → artwork di chuyển theo
  3. Canvas cập nhật **real-time**
- **Result:** Mọi properties áp dụng cho print area = áp dụng cho artwork bên trong

---

## Edge Cases

| # | Scenario | Trigger | Expected Behavior |
|---|----------|---------|-------------------|
| 1 | **File > 5MB** | User chọn file vượt limit | Toast error: *"File [name] exceeds 5MB limit"*. Không upload. Canvas giữ nguyên trạng thái — ref [Preview Test Artwork](../live-test-preview/product-spec.md) EC#6 |
| 2 | **File sai format** | User chọn file không phải PNG/JPG | OS File Picker filter theo type (nếu hỗ trợ). Nếu bypass → Toast error: *"Unsupported file format. Supported: PNG, JPG only"* — ref [Preview Test Artwork](../live-test-preview/product-spec.md) EC#5 |
| 3 | **Upload / render fail** | Network error hoặc server error khi upload | Toast error: *"Failed to upload image. Please try again."* Canvas giữ nguyên trạng thái trước đó — ref [Preview Test Artwork](../live-test-preview/product-spec.md) EC#3 |
| 4 | **Artwork quality thấp** | `1.0× < scale_ratio ≤ 2.0×` | ⚠️ **Toast warning**: *"Image may lose quality when scaled to fit print area"*. Artwork vẫn render — ref [Preview Test Artwork](../live-test-preview/product-spec.md) EC#1 |
| 5 | **Artwork quality quá thấp** | `scale_ratio > 2.0×` | 🔴 **Toast error**: *"Image resolution too low. Recommended: at least {W}×{H}px"*. Artwork vẫn render — ref [Preview Test Artwork](../live-test-preview/product-spec.md) EC#2 |
| 6 | **Chưa có Print Area** | User chưa tạo print area trên mockup | Floating toolbar không hiển thị → "Test with artwork" không khả dụng. User cần tạo print area trước — ref [Add Print Area](../live-test-preview/product-spec.md) |
| 7 | **Multiple uploads liên tiếp** | User click "Test with artwork" nhiều lần liên tiếp | Mỗi lần mở File Picker → chọn file → artwork mới **replace** artwork cũ. Quality check áp dụng lại |
| 8 | **Replace artwork + quality check cũ** | User replace artwork khi artwork cũ đang có warning/error | Artwork mới thay thế hoàn toàn. Warning/error cũ bị xóa. Quality check áp dụng lại cho artwork mới — ref [Replace & Edit Artwork Placement](../live-test-preview/product-spec.md) EC#3 |
| 9 | **Delete print area sau khi artwork applied** | User delete print area đang chứa artwork | Print area + artwork bị xóa khỏi canvas (artwork là property/child của print area). Layer panel cập nhật. Nếu là print area cuối → canvas empty state — ref [Configure Print Area](../live-test-preview/product-spec.md) EC#15 |
| 10 | **Carousel sync** | Artwork applied trên 1 print area | Carousel thumbnail cập nhật: hiển thị mockup + artwork preview composite. Mỗi mockup trong carousel hiển thị artwork tương ứng |
| 11 | **Switch Editor→Preview→Editor** | User toggle tabs sau khi artwork applied | Data giữ nguyên hoàn toàn: print area config, artwork file, placement settings. Preview auto-render. Quay Editor → artwork vẫn hiển thị — ref [Preview Test Artwork](../live-test-preview/product-spec.md) EC#4 |

---

## Error Handling

| Error | Trigger | User Sees | Recovery |
|-------|---------|-----------|----------|
| File quá lớn | File > 5MB | Toast error: *"File [name] exceeds 5MB limit"* | User chọn file nhỏ hơn |
| Format sai | Không phải PNG/JPG | Toast error: *"Unsupported file format. Supported: PNG, JPG only"* | User chọn file đúng format |
| Upload fail | Network error / timeout | Toast error: *"Failed to upload image. Please try again."* | User retry upload (click "Test with artwork" lại) |
| Render fail | Server không thể composite artwork lên mockup | Toast error: *"Failed to render artwork. Please try a different image."* | User thử file khác hoặc retry |
| Quality warning | `1.0× < scale_ratio ≤ 2.0×` | ⚠️ Toast warning (vàng/cam) | User chọn artwork chất lượng cao hơn hoặc giữ nguyên |
| Quality error | `scale_ratio > 2.0×` | 🔴 Toast error (đỏ) + recommended size | User chọn artwork ≥ {W}×{H}px hoặc giữ nguyên (artwork vẫn render) |

> ℹ️ **Toast messages chỉ được document, không cần design riêng trong Figma.** Ref [Preview Test Artwork](../live-test-preview/product-spec.md).

---

## Notes

### Confirmed Rules

- ✅ **"Test with artwork" = one-shot action** — click → File Picker → apply → done. Không phải toggle mode. Button không cần active/selected state
- ✅ **OS File Picker** (native) — đồng bộ cùng pattern upload ảnh toàn hệ thống (ref [Preview Test Artwork](../live-test-preview/product-spec.md) Screen 10.1, [Upload Mockup Image](../live-test-preview/product-spec.md))
- ✅ **Artwork = property/child của Print Area layer** — không tạo layer riêng. Delete print area → xóa artwork theo
- ✅ **Artwork fill: chỉ 2 options** — Fill (default) và Fit. Ref [Configure Print Area](../live-test-preview/product-spec.md)
- ✅ **Properties print area = properties artwork** — Opacity, Blending mode, Transform áp dụng cho print area = áp dụng cho artwork bên trong
- ✅ **Mỗi print area có artwork riêng** — click print area nào thì "Test with artwork" apply cho print area đó
- ✅ **Replace artwork** — nếu print area đã có artwork → click "Test with artwork" → chọn file → artwork mới replace artwork cũ
- ✅ **Carousel cập nhật** — thumbnail mockup hiển thị artwork preview composite sau khi apply
- ✅ **Quality check** — scale ratio tính riêng từng chiều, lấy max. ≤1.0× OK, >1.0× warning, >2.0× error. Artwork vẫn render — ref [Preview Test Artwork](../live-test-preview/product-spec.md)
- ✅ **Toast messages** — chỉ docs, không cần design Figma riêng

### Pending / TBD

- 📋 **Loading state** khi artwork đang upload + render: spinner trên canvas? skeleton? progress bar? — cần design
- 📋 **Carousel thumbnail render** — cần API composite (mockup + artwork) hay client-side overlay?
- 📋 **Artwork data persistence** — artwork_image_url/alignment/fill lưu kèm mockup khi Save hay session-only?

### Quy tắc lưu trữ & hành vi

- **Kiểm tra tệp:** Hỗ trợ định dạng `PNG`, `JPG/JPEG`, dung lượng tối đa `5MB`.
- **Hiển thị Artwork:** Render Artwork theo đúng vùng Print Area, chế độ `Fill`/`Fit`, điểm neo `9-grid`, `Opacity`, `Blending mode` và `Transform`/`Mask` hiện có; đồng bộ ảnh thu nhỏ trên thanh Carousel.

---

## Mermaid Overview

```mermaid
flowchart TD
    A([Canvas Editor\nPrint Area Selected]) -->|Click 'Test with artwork'| B[OS File Picker]
    
    B -->|Chọn file hợp lệ + Open| C{Quality Check}
    B -->|Cancel / Close| A
    B -->|File > 5MB| E1[Toast error: File exceeds 5MB]
    B -->|File sai format| E2[Toast error: Unsupported format]
    E1 --> A
    E2 --> A

    C -->|scale_ratio ≤ 1.0×| D[Screen 3: Artwork Applied\n✅ No warning]
    C -->|1.0× < ratio ≤ 2.0×| D2[Screen 3: Artwork Applied\n⚠️ Toast warning]
    C -->|ratio > 2.0×| D3[Screen 3: Artwork Applied\n🔴 Toast error]

    D --> F{User Actions}
    D2 --> F
    D3 --> F

    F -->|Click 'Test with artwork' lại| B
    F -->|Chỉnh Properties Panel| G[Real-time Update\nref Configure Print Area]
    F -->|Switch tab Preview| H[Preview Mode\nref Preview Test Artwork Screen 12.1]
    F -->|Click Save| S[Save Mockup\nref Save Mockup & Leave Page Confirmation]
    F -->|Click Print Area khác| PA[Select khác Print Area]
    PA -->|Click 'Test with artwork'| B

    G --> F
    H -->|Switch tab Editor| F

    style A fill:#dcfce7,stroke:#86efac
    style D fill:#dcfce7,stroke:#86efac
    style D2 fill:#fef3c7,stroke:#fcd34d
    style D3 fill:#fee2e2,stroke:#fca5a5
    style E1 fill:#fee2e2,stroke:#fca5a5
    style E2 fill:#fee2e2,stroke:#fca5a5
    style S fill:#dbeafe,stroke:#93c5fd
```

---

## Knowledge Pointers

| Doc ID | Relevance |
|--------|-----------|
| [ANALYSIS-test-with-artwork](./ANALYSIS-test-with-artwork.md) | Figma analysis — 3 screens, components, edge cases, open questions |
| [Configure Print Area](../live-test-preview/product-spec.md) | Properties Panel đầy đủ (Alignment, Transform, Appearances, Artwork placement, Artwork fill). Áp dụng cho print area = áp dụng cho artwork |
| [Preview Test Artwork](../live-test-preview/product-spec.md) | Preview mode, artwork upload flow (Screen 10.1 — OS File Picker), quality check, error toast messages |
| [Replace & Edit Artwork Placement](../live-test-preview/product-spec.md) | Replace image, Edit artwork placement flow từ Preview screen |
| [FLOW-create-new-mockup](./FLOW-create-new-mockup.md) | Upstream flow — Canvas Editor entry point |
| [Add Print Area](../live-test-preview/product-spec.md) | Prerequisite: Print area phải tồn tại trước khi test artwork |
| [Save Mockup & Leave Page Confirmation](../live-test-preview/product-spec.md) | Save mockup — artwork data persistence |
