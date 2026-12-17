# User Flow: Add Mask

## Metadata

- **Feature:** Add Mask (Mockup Editor — Print Area Masking)
- **Date:** 2026-03-19
- **Related Stories:** [Add Mask (Shape)](../masking/product-spec.md) · [Add Mask (Image)](../masking/product-spec.md) · [Add Mask (PSD)](../masking/product-spec.md) · [Release Mask](../masking/product-spec.md)
- **Figma Screens:** [Add Mask screens](https://www.figma.com/design/7XDSh4JU2qckzxElXhd7Hv/Create-Mockup?node-id=1756-34871&m=dev)
- **Analysis Reference:** [ANALYSIS-add-mask.md](./ANALYSIS-add-mask.md)

---

## Entry Point

- **User arrives from:** Mockup Editor — đang ở màn hình chỉnh sửa mockup
- **Preconditions:**
  - User đã đăng nhập vào hệ thống
  - User đang ở trong màn hình Mockup Editor (Canvas Editor)
  - Mockup đã được tạo
  - Print Area đang được **select** trên canvas (layer "Print Area" đang active)
- **Initial state:** Layer panel hiển thị danh sách layers (Print Area, Mockup Image, Background). Toolbar bottom hiển thị button **"Add mask"** luôn enable. Right panel hiển thị properties của Print Area đang selected.

---

## Happy Path

### Path 1 — Apply Shape Mask (chính)

1. User select **Print Area** trên canvas → System highlight Print Area, toolbar hiển thị "Add mask"
2. User click **"Add mask"** trên toolbar → System đóng layer panel, mở **Mask Type Panel** với tab **Shape** active mặc định; canvas hiển thị print area preview
3. User hover lên một **mask shape** trong grid → System hiển thị lớp phủ hover kèm button **"Apply"** trên shape; canvas preview realtime shape mask trên print area
4. User click **"Apply"** → System apply mask shape lên Print Area
5. **Result:**
   - Mask Type Panel đóng lại → quay về Layer Panel
   - Layer panel cập nhật: xuất hiện **"Mask group"** (expandable, chevron-up, default expanded) chứa 2 children: "Print Area" + tên shape (e.g., "Eclipse")
   - Nếu print area đã có mask trước đó → mask cũ bị **auto-release** trước khi apply mask mới
   - Tên mask shape layer: lấy theo tên shape đã apply (e.g., "Eclipse", "Rectangle"). **Mỗi print area chỉ có tối đa 1 mask**
   - Toolbar thay đổi: **"Add mask"** → **"Release mask"**
   - Toast notification: _(không có toast khi apply)_
   - Canvas hiển thị mask shape đã apply trên print area

---

## Alternative Paths

### Path A — Apply Image Mask

- **Trigger:** Tại Mask Type Panel, user click tab **"Image"**
- **Flow:**
  1. System chuyển sang Image Tab → hiển thị empty state (icon upload + text "Upload an image to use as a mask" + button "Upload")
  2. User click **"Upload"** → System mở OS native file picker (accept: `.png`, `.jpg`, max 5MB)
  3. User chọn file hợp lệ và click Open → System upload file, xử lý
  4. Upload thành công → nếu đã có mask → mask cũ bị auto-release; Mask Type Panel đóng, layer panel cập nhật: thêm **"Mask group"** mới chứa "Print Area" + **"Mask Image"**, select layer → focus trên canvas. Toolbar: "Release mask"
- **Result:** Image mask được apply. **Mỗi print area chỉ có 1 Mask group duy nhất.**

### Path B — Apply PSD File Mask

- **Trigger:** Tại Mask Type Panel, user click tab **"PSD File"**
- **Flow:**
  1. System chuyển sang PSD Tab → hiển thị empty state (PSD icon + text "Upload an image to use as a mask" + button "Upload")
  2. User click **"Upload"** → System mở OS native file picker (accept: `.psd`, max 50MB)
  3. User chọn file `.psd` hợp lệ và click Open → System upload file, xử lý
  4. Upload thành công → nếu đã có mask → mask cũ bị auto-release; Mask Type Panel đóng, layer panel cập nhật: thêm **"Mask group"** mới chứa "Print Area" + **"Mask PSD"**, select layer → focus trên canvas. Toolbar: "Release mask"
- **Result:** PSD mask được apply. **Mỗi print area chỉ có 1 Mask group duy nhất.**

### Path C — Replace Existing Mask

- **Trigger:** User đã có mask applied trên print area hiện tại, click **"Add mask"** trên toolbar
- **Flow:**
  1. Mask Type Panel mở lại bình thường (shape tab mặc định). **Mask cũ vẫn giữ nguyên** tại thời điểm này
  2. User chọn mask mới (shape/image/PSD) và Apply
  3. **Mask cũ bị release tự động** → mask mới thay thế
  4. Nếu user click "×" (close) thay vì Apply → mask cũ **không bị ảnh hưởng**, panel đóng
- **Result:** Print area luôn chỉ có **1 mask duy nhất** (mask mới nhất). Mask cũ bị remove khỏi layer panel. Mask chỉ apply cho **print area đang select**, không apply cho các print area khác.

### Path D — Close Panel Không Apply

- **Trigger:** User mở Mask Type Panel nhưng click **"×"** (close) thay vì Apply
- **Flow:**
  1. Mask Type Panel đóng lại → quay về Layer Panel
- **Result:** Không có thay đổi nào được lưu. Layer panel và canvas giữ nguyên trạng thái ban đầu.

### Path E — Release Mask

- **Trigger:** User có mask đang active, click **"Release mask"** trên toolbar
- **Flow:**
  1. System release mask ngay lập tức — không có confirmation dialog
  2. Layer panel rollback: "Mask group" bị xóa → Print Area trở lại là layer độc lập (giống Screen 1). Print area sẵn sàng nhận mask mới nếu user muốn
  3. Toolbar rollback: "Release mask" → "Add mask"
  4. Toast notification: **"Mask released"**
- **Result:** Print Area trở về trạng thái ban đầu (không có mask). Action nằm trong undo stack (⌘Z để re-apply mask).

---

## Edge Cases

| # | Scenario | Trigger | Expected Behavior |
|---|----------|---------|-------------------|
| 1 | **Shape grid — empty state** | API trả về 0 shapes | Hiển thị icon **"No results"** (tương tự [No results screen Upload Mockup Image](https://www.figma.com/design/7XDSh4JU2qckzxElXhd7Hv/Create-Mockup?node-id=2580-42803&m=dev)) + text description riêng: **"No mask shapes available"**. Icon/Illustration tái sử dụng, chỉ đổi text. |
| 2 | **Upload file — sai format** | User chọn file không phải PNG/JPG (Image tab) hoặc không phải .psd (PSD tab) | Add Mask luôn upload **1 file** → hiển thị **error code cụ thể** (tái sử dụng từ **[Upload Mockup Image](../masking/product-spec.md)** EC#2). Toast: ❌ **"Only PNG and JPG files are supported"** (Image) / ❌ **"Only PSD files are supported"** (PSD). File bị reject, file picker đóng lại. |
| 3 | **Upload file — quá dung lượng** | Image > 5MB hoặc PSD > 50MB | Add Mask luôn upload **1 file** → hiển thị **error code cụ thể** (tái sử dụng từ **[Upload Mockup Image](../masking/product-spec.md)** EC#1). Toast: ❌ **"File size exceeds 5MB limit"** (Image) / ❌ **"File size exceeds 50MB limit"** (PSD). File bị reject, file picker đóng lại. |
| 4 | **Upload file — lỗi mạng / server** | Timeout hoặc server error trong quá trình upload | Add Mask luôn upload **1 file** → hiển thị **error code cụ thể** (tái sử dụng từ **[Upload Mockup Image](../masking/product-spec.md)** EC#11). Toast: ❌ **"Upload failed. Please try again."** + nút Retry. |
| 5 | **Hover shape — canvas preview** | User hover lên 1 shape trong grid | Preview realtime mask shape trên print area (viền xanh làm nổi bật theo thiết kế Figma). Khi bỏ hover → canvas trở về trạng thái bình thường. |
| 6 | **Mask group expand/collapse** | User click arrow (chevron-up/chevron-down) trên header Mask group trong layer panel | Toggle expand/collapse. Default = expanded sau khi apply. |
| 7 | **Undo sau Apply mask** | User nhấn ⌘Z ngay sau Apply | Mask bị release, Print Area trở lại độc lập. Layer panel và toolbar rollback về trạng thái trước Apply. |
| 8 | **Undo sau Release mask** | User nhấn ⌘Z ngay sau Release | Mask được re-apply. Layer panel và toolbar rollback về trạng thái có mask. |
| 9 | **Multiple mockups — scope** | User có nhiều mockups trong editor (mỗi mockup có thể có nhiều print area), apply mask | Mask apply cho **print area đang select** trên mockup hiện tại. Mỗi print area có tối đa 1 mask riêng. Các print area/mockup khác không bị ảnh hưởng. |
| 10 | **Infinite scroll Shape grid** | User scroll xuống dưới khi có nhiều shape | Grid load thêm shapes lazily (infinite scroll). Không có search/filter ở giai đoạn này. |

---

## Error Handling

| Error | Trigger | User Sees | Recovery |
|-------|---------|-----------|----------|
| File format không hợp lệ (Image) | Upload file không phải PNG/JPG | Toast: ❌ **"Only PNG and JPG files are supported"** | User chọn lại file đúng format |
| File format không hợp lệ (PSD) | Upload file không phải .psd | Toast: ❌ **"Only PSD files are supported"** | User chọn lại file đúng format |
| File vượt quá dung lượng (Image) | Image > 5MB | Toast: ❌ **"File size exceeds 5MB limit"** | User chọn lại file nhỏ hơn |
| File vượt quá dung lượng (PSD) | PSD > 50MB | Toast: ❌ **"File size exceeds 50MB limit"** | User chọn lại file nhỏ hơn |
| Upload lỗi mạng | Timeout hoặc server error | Toast: ❌ **"Upload failed. Please try again."** + nút Retry | Retry / Đóng panel và thử lại |
| Corrupt file / Unreadable PSD | PSD file bị hỏng hoặc incompatible version | Toast: ❌ **"Cannot read this file. Please check the file and try again."** | User thử file khác |

---

## Notes

- **Hover style Close (×) button:** Tái sử dụng `button-icon` hover state từ [MI-System design system](https://www.figma.com/design/9LVRqcPv8bjdhb17s9J3Zi/MI-System?node-id=145-29696&m=dev)
- **File validation standard:** PNG/JPG 5MB là standard cho toàn bộ image upload trong editor — áp dụng nhất quán (không define lại trong từng US)
- **Upload error display rule (global):** Upload **1 file** → hiển thị **error toast cụ thể** với error code. Upload **nhiều file đồng thời** → hiển thị **Upload Summary popup** (Upload Mockup Image pattern). Add Mask luôn là single-file → luôn dùng toast cụ thể.
- **PSD size limit 50MB:** Đề xuất của BA, cần Dev team confirm trước sprint planning
- **Right panel khi Mask group active:** Transform/Opacity/Alignment apply cho toàn bộ Mask group (cần confirm với Designer/Dev — EC #19)
- **Toolbar width shift** khi "Add mask" → "Release mask": cần confirm với Designer/Dev xem toolbar layout có reflow không (EC #23)
- **Drag & drop upload:** Chưa support, chỉ qua button Click
- **Keyboard shortcuts:** Không có cho Add mask / Release mask

---

## Mermaid Overview

```mermaid
flowchart TD
    A([Print Area Selected]) --> B[Click Add mask]
    B --> C{Chọn Mask Type}

    C -->|Shape Tab| D[Hover shape → Apply]
    D --> E[Mask Applied]

    C -->|Image Tab| F[Click Upload → File Picker]
    F -->|Open PNG/JPG ≤5MB| E
    F -->|Cancel| C

    C -->|PSD Tab| G[Click Upload → File Picker]
    G -->|Open .psd ≤50MB| E
    G -->|Cancel| C

    C -->|Click ×| A

    E --> H[Layer Panel: Mask group added]
    H --> I[Toolbar: Release mask]

    I --> J[Click Release mask]
    J --> K[Toast: Mask released]
    K --> A

    E --> L[Click Add mask again]
    L --> M[Auto-release current mask]
    M --> C

    style A fill:#dcfce7,stroke:#86efac
    style E fill:#dcfce7,stroke:#86efac
    style J fill:#fef3c7,stroke:#fcd34d
    style K fill:#fef3c7,stroke:#fcd34d
    style F fill:#fff7ed,stroke:#fb923c
    style G fill:#fff7ed,stroke:#fb923c
```

---

## Knowledge Pointers

| Doc ID | Relevance |
|--------|-----------|
| LESSONS.md LL-001 | Format flow: Mermaid + bảng chi tiết là format chuẩn, không dùng ASCII |
| ANALYSIS-add-mask.md | Source Figma analysis — screens, components, edge cases |
