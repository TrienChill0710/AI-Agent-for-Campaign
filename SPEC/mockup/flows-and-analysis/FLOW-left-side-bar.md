# User Flow: Left Side Bar

## Metadata

- **Feature:** Left Side Bar (Sidebar Navigation, Layer Panel, Layer Selection, Context Menu, Background & Color Picker)
- **Date:** 2026-03-19
- **Related Stories:** [Left Sidebar Navigation](../canvas-and-print-area/product-spec.md), [Layer Panel Management](../canvas-and-print-area/product-spec.md), [Layer Selection & Properties](../canvas-and-print-area/product-spec.md), [Layer Context Menu](../canvas-and-print-area/product-spec.md), [Background Color Picker](../canvas-and-print-area/product-spec.md)
- **Figma Screens:**
  - [Left Side Bar Feature](https://www.figma.com/design/7XDSh4JU2qckzxElXhd7Hv/Create-Mockup?node-id=1651-26139&m=dev)
  - [Layer Panel Behavior](https://www.figma.com/design/7XDSh4JU2qckzxElXhd7Hv/Create-Mockup?node-id=1651-29896&m=dev)
  - [Select Other Layer](https://www.figma.com/design/7XDSh4JU2qckzxElXhd7Hv/Create-Mockup?node-id=2033-44998&m=dev)
- **PO Goal Reference:** Cho phép Seller tổ chức và kiểm soát các elements trên mockup thông qua layer panel, chọn và chỉnh sửa từng layer với properties panel và context menu tương ứng
- **Analysis Reference:** [ANALYSIS-left-side-bar.md](./ANALYSIS-left-side-bar.md)
- **Upstream Flow:** [FLOW-create-new-mockup.md](./FLOW-create-new-mockup.md) — user đã vào Canvas Editor (Step 8)

---

## Entry Point

- **User arrives from:** Canvas Editor đã mở (user đã qua bước Select Mockup, ref FLOW-create-new-mockup Step 7)
- **Preconditions:**
  - User đang trong Canvas Editor
  - Đã có ít nhất 1 Mockup Image được chọn (base mockup)
  - Layer panel mặc định: **Mockup Image (1)** + **Background** (luôn có)
  - Left sidebar đang hiển thị 3 icons: Print Area, Image, Layer
- **Initial state:**
  - Canvas hiển thị base mockup image
  - Layer panel đóng (chưa hiện)
  - Background = trong suốt (opacity 0%)
  - Sidebar không có icon nào đang active

---

## Happy Path

> **Scenario:** Seller thêm print area, upload thêm image, quản lý layers, và chỉnh background color — sau đó save.

### Phase 1: Thêm Print Area

1. User click icon **Print Area** (sidebar)
   → System tạo print area mới trên canvas
   → **Print Area (1)** xuất hiện với selection handles (8 drag points: 4 góc + 4 cạnh)
   → Layer panel hiển thị layer card mới: **Print Area (1)**
   → Floating toolbar hiển thị: Test with artwork, Skew, Perspective, Warp, Add mask, Copy, ⋮
   → Properties panel mở: Alignment, Transform, Appearances, Artwork placement, Artwork fill

2. User resize print area (kéo drag point) và chỉnh properties
   → System cập nhật print area real-time trên canvas
   → State: Print area đã có kích thước mong muốn

### Phase 2: Upload thêm Image

3. User click icon **Image** (sidebar)
   → System mở OS native file dialog
   → State: File picker overlay, user chọn file PNG/JPG ≤ 5MB

4. User chọn file → click Open
   → System upload + thêm **Mockup Image (2)** layer lên canvas
   → Layer card mới xuất hiện trong layer panel
   → Toast success: "Image uploaded successfully."

### Phase 3: Mở Layer Panel & Quản lý Layers

5. User click icon **Layer** (sidebar)
   → Layer panel mở ra bên cạnh thanh công cụ trái
   → Hiển thị: Print Area (1), Mockup Image (1), Mockup Image (2), Background
   → State: Layer panel sticky header "Layers"

6. User hover vào layer card **Mockup Image (2)**
   → Hiển thị 3 action icons: Lock 🔒, Visibility 👁, Menu ⋮

7. User click **🔒 (Lock)** trên Mockup Image (2)
   → Layer bị lock: icon 🔒 thường trực, element trên canvas không thể move/resize
   → Properties panel: Transform section disabled

8. User **double-click** vào tên layer **"Print Area (1)"**
   → Tên chuyển thành inline input field
   → User gõ "Front Print" → nhấn Enter
   → Layer đổi tên thành "Front Print"

9. User **Hold + Drag icon ⋮** trên layer card "Front Print"
   → Visual indicator (insertion line) hiển thị
   → User thả vào vị trí mới → layer reorder, canvas cập nhật thứ tự hiển thị

### Phase 4: Chọn Layer & Chỉnh Properties

10. User click layer card **"Mockup Image (1)"** trong layer panel
    → Layer được selected: viền chọn nổi bật trên card và các điểm kéo trên canvas
    → Properties panel hiển thị: Alignment, Transform, Appearances, Image fill (Fill / Fit)
    → Floating toolbar: Replace image, Skew, Perspective, Warp, Add mask, Copy, ⋮

11. User chỉnh **Opacity** slider trong Properties panel (kéo từ 100% → 80%)
    → Canvas cập nhật real-time (layer trở nên semi-transparent)

### Phase 5: Context Menu

12. User **right-click** trên element "Front Print" trên canvas
    → Context menu mở tại cursor position (6 groups)
    → User click **"Bring to Front"**
    → Layer "Front Print" di chuyển lên vị trí trên cùng trong layer panel
    → Canvas cập nhật: "Front Print" hiển thị trước nhất (che phủ các layers dưới)

### Phase 6: Chỉnh Background

13. User click layer card **"Background"** trong layer panel
    → Color Picker popup mở
    → Properties panel: Fill (mã màu + độ mờ, mặc định opacity 0%), Transform (read-only W×H)

14. User chọn tab **"Solid"** (default) → kéo hue bar → chọn màu trên color spectrum
    → Background color thay đổi real-time trên canvas
    → Hex input cập nhật tự động

15. User đặt **Opacity = 100%**
    → Background hiển thị opaque với màu đã chọn
    → "Recently Used Colors" ghi nhận màu mới

16. User click ra ngoài Color Picker
    → Popup đóng, màu được lưu

17. **Result:** User click **Save** (topbar) → mockup được lưu với
    - Print area đã cấu hình
    - Layers đã reorder/rename/lock
    - Background color đã chọn
    - Toast success: "Mockup saved."

---

## Alternative Paths

### Path A: Tạo nhiều Print Areas

- **Trigger:** User muốn thêm nhiều print area trên cùng 1 mockup (VD: front + back)
- **Flow:**
  1. Từ Happy Path Phase 1, sau khi thêm Print Area (1), user click lại icon **Print Area**
  2. System thêm **Print Area (2)** trên canvas
  3. Mỗi print area có layer card riêng trong layer panel
  4. User chọn từng print area riêng biệt để cấu hình
- **Result:** Nhiều print areas trên cùng 1 mockup, mỗi cái có properties độc lập

### Path B: Multi-Select Layers

- **Trigger:** User muốn thực hiện batch action (lock, delete, hide) cho nhiều layers cùng lúc
- **Flow:**
  1. User click layer card đầu tiên (selected, pink border)
  2. User **⌘+Click** (Mac) / **Ctrl+Click** (Win) vào các layer cards khác
  3. Tất cả selected cards hiển thị pink border
  4. Properties panel hiển thị common properties: Opacity, Blending mode (Mixed nếu khác nhau), Transform (bounding box chung)
  5. User thay đổi Opacity → áp dụng cho tất cả selected layers đồng thời
- **Result:** Batch action áp dụng đồng thời, tiết kiệm thao tác lặp

### Path C: Tạo Mask Group

- **Trigger:** User muốn mask nhiều layers với nhau
- **Flow:**
  1. User multi-select ≥2 layers (⌘+Click)
  2. User click **"Add mask"** từ floating toolbar
  3. System tạo mask group: Eclipse (mask layer) ở dưới cùng trong group, children layers indent
  4. Layer panel hiển thị group tree với icon ▲ (expanded) / ▶ (collapsed)
  5. User có thể kéo thêm layers vào mask group (layer đứng trên Eclipse)
- **Result:** Mask group được tạo, có thể collapse/expand trong layer panel

### Path D: Auto-Release Mask Group

- **Trigger:** User kéo layer cuối cùng (non-Eclipse) ra khỏi mask group
- **Flow:**
  1. User hold + drag icon ⋮ của layer cuối cùng trong mask group
  2. User thả layer ra ngoài mask group boundary
  3. System auto-dissolve: Eclipse bị xóa, layers trở thành independent
- **Result:** Mask group không còn tồn tại, layers trở về flat list

### Path E: Gradient Background

- **Trigger:** User muốn đặt gradient thay vì solid color cho Background
- **Flow:**
  1. Từ Happy Path Phase 6 (Color Picker đang mở), user click tab **"Gradient"**
  2. Gradient bar hiển thị với 2 color stops (start + end)
  3. User click color stop 1 → panel expand: Color spectrum + Hue bar + Opacity bar + Eyedropper
  4. User chỉnh màu stop 1 → gradient preview cập nhật real-time
  5. User click color stop 2 → chỉnh màu stop 2
  6. User click ra ngoài → gradient được lưu
- **Result:** Background hiển thị gradient theo 2 color stops đã chọn

### Path F: Sử dụng Eyedropper

- **Trigger:** User muốn pick color từ một vị trí bất kỳ trên canvas
- **Flow:**
  1. Color Picker đang mở (Solid mode)
  2. User click icon **🖊 (Eyedropper)**
  3. Cursor đổi thành eyedropper icon
  4. User click vào bất kỳ vị trí trên canvas
  5. System pick color tại vị trí đó → cập nhật vào hex input và color spectrum
- **Result:** Màu được lấy từ canvas, áp dụng vào Background

### Path G: Xóa Layer & Undo

- **Trigger:** User xóa layer nhầm muốn recover
- **Flow:**
  1. User right-click layer → Context Menu → click **Delete** (chỉ qua Context Menu — không có phím tắt riêng)
  2. Layer bị xóa khỏi canvas và layer panel
  3. User nhấn **⌘Z** (Undo)
  4. System restore layer: tên, vị trí, thứ tự trong panel, lock/visibility state
- **Result:** Layer được khôi phục hoàn toàn

### Path H: Copy-Paste Layer sang Mockup khác

- **Trigger:** User muốn tái sử dụng layer từ mockup này sang mockup khác
- **Flow:**
  1. User chọn layer → **⌘C** (Copy)
  2. User chuyển sang mockup khác (qua bottom carousel)
  3. User nhấn **⌘V** (Paste)
  4. Layer xuất hiện gần tâm canvas mới (vị trí lệch nhẹ), tên giữ nguyên
- **Result:** Layer được duplicate sang mockup khác với đầy đủ properties

---

## Edge Cases

| # | Scenario | Trigger | Expected Behavior |
|---|----------|---------|-------------------|
| 1 | Empty canvas (xóa hết layers) | User xóa tất cả layers (chỉ còn Background) | Save button disabled. Canvas hiển thị background. User phải thêm ít nhất 1 layer để Save. |
| 2 | Rename layer thành empty | User double-click, xóa hết tên, nhấn Enter | Revert về tên cũ. Không lưu empty name. |
| 3 | Rename vượt 255 ký tự | User gõ tên quá dài | Input chặn sau 255 ký tự. |
| 4 | Kéo Background layer | User cố reorder Background | Background luôn ở dưới cùng — không cho phép reorder. Drag bị block. |
| 5 | Right-click Background | User right-click Background layer | Context menu mở nhưng Delete, Show/Hide, Lock, Layer Ordering đều disabled. |
| 6 | Drag layer cuối ra mask group | Mask group chỉ còn Eclipse | Mask group auto-dissolve, Eclipse tự động xóa. |
| 7 | Upload image sai format | File không phải PNG/JPG | Toast error: "Unsupported file format. Please upload PNG or JPG." Canvas không thay đổi. |
| 8 | Upload image > 5MB | File quá lớn | Toast error: "File size exceeds 5MB limit." |
| 9 | Color Picker — Hex không hợp lệ | User gõ "GGGGGG" | Revert về giá trị trước hoặc normalize (3-char: FFF → FFFFFF). |
| 10 | Opacity Background = 0% | User đặt opacity = 0% | Background transparent. Canvas hiển thị checker pattern. |
| 11 | Select hidden layer | User click layer card đang hidden | Layer selected trong panel (pink border). Canvas hiển thị ghost selection outline mờ. |
| 12 | Keyboard shortcut khi đang rename | User nhấn ⌘C khi focus trong rename input | Shortcuts bị disabled khi focus trong text input — `V` gõ chữ V, không phải Delete. |
| 13 | Viewport nhỏ (cả 2 panels mở) | Layer panel + Properties panel cùng visible | Vùng Canvas tự động thu gọn để vừa phần không gian còn lại (hoặc tự thu gọn bớt panel theo thiết kế responsive trong Figma). |

---

## Error Handling

| Error | Trigger | User Sees | Recovery |
|-------|---------|-----------|----------|
| Upload failed | Network error khi upload image | Toast error: "Upload failed. Please try again." | User retry click icon Image |
| File format invalid | File không phải PNG/JPG | Toast error: "Unsupported file format. Please upload PNG or JPG." | User chọn file đúng format |
| File too large | File > 5MB | Toast error: "File size exceeds 5MB limit." | User giảm file size và upload lại |
| Context menu action failed | Network error khi thực hiện action (VD: save sau delete) | Toast error: "Action failed. Please try again." | User retry action |
| Color picker — save failed | Network error khi save background color | Toast error: "Save failed. Please try again." | User thay đổi lại và save |
| Undo stack overflow | User undo quá 20 bước | Undo không còn khả dụng (⌘Z no-op) | User không thể undo xa hơn |

---

## Notes

### Confirmed Rules

- ✅ **Sidebar** luôn hiển thị 3 icons cố định: Print Area, Image, Layer — theo thứ tự từ trên xuống dưới
- ✅ **Background layer** không thể xóa, hide, lock, reorder — chỉ edit Fill color và Opacity
- ✅ **Layer Panel dots (⋮):** Click đơn = Context Menu, Nhấn giữ + Kéo = Reorder
- ✅ **Toolbar More (⋮):** Chỉ Click = Context Menu (không có drag function)
- ✅ **Delete layer** không cần confirm dialog — user dùng ⌘Z để Undo
- ✅ **Recently Used Colors:** Max 16 màu, FIFO, per-user, lưu bền vững theo tài khoản (ref Background Color Picker)
- ✅ **Default layer names:** `[LayerType] ([N])` — N tự tăng
- ✅ **Drag-to-reorder:** Layer trên cùng trong panel = nằm trước nhất trên canvas (che phủ layers bên dưới)

### Assumptions cần confirm

- ❓ **Multi-select keyboard shortcuts** (⌘+Click, Shift+Click, ⌘A, Esc) — cần team xác nhận (ref Layer Panel Management)
- ❓ **Multi-select Properties panel** "Mixed" display, alignment behavior — cần Designer xác nhận (ref Layer Selection & Properties)
- ❓ **Viewport hỗ trợ tối thiểu** khi mở đồng thời cả 2 panels hai bên — cần Product/Design xác nhận (ref Layer Selection & Properties)
- ❓ **Cross-mockup paste** — đề xuất cho phép, cần team confirm (ref Layer Context Menu)
- ❓ **Delete shortcut `V`** là unusual — cần Designer confirm (ref Layer Context Menu)

### Quy tắc hành vi bổ sung

- Phân tách rạch ròi giữa click đơn (mở Context Menu) và nhấn giữ kéo (sắp xếp thứ tự lớp) trên nút `⋮`.
- Thứ tự lớp đồng bộ theo thời gian thực giữa Canvas và Layer Panel.
- Hỗ trợ Undo/Redo tối thiểu 20 bước cho toàn bộ thay đổi lớp (đổi tên, sắp xếp lại, khóa, ẩn/hiện, màu nền, độ mờ).
- Hỗ trợ Eyedropper chấm màu trên Canvas và đồng bộ danh sách `Recently Used Colors` theo tài khoản người dùng.

---

## Knowledge Pointers

| Doc ID | Relevance |
|--------|-----------|
| [ANALYSIS-left-side-bar](./ANALYSIS-left-side-bar.md) | Figma analysis — 21 screens, annotations, interaction details |
| [FLOW-create-new-mockup](./FLOW-create-new-mockup.md) | Upstream flow — Canvas Editor entry point |
| [Configure Print Area](../canvas-and-print-area/product-spec.md) | Properties panel, Lock/Visibility, Toolbar More (⋮) details |
| [Save Mockup & Leave Page Confirmation](../canvas-and-print-area/product-spec.md) | Save button disabled state khi chỉ còn Background |
