# Figma Analysis: RUD Mockup List (Rename, Update, Delete)

## Metadata

- **Figma Link:** [https://www.figma.com/design/7XDSh4JU2qckzxElXhd7Hv/Create-Mockup?node-id=2620-74709&m=dev](https://www.figma.com/design/7XDSh4JU2qckzxElXhd7Hv/Create-Mockup?node-id=2620-74709&m=dev)
- **Feature:** RUD Mockup List — Rename, Update, Delete Mockup
- **Date:** 2026-03-19
- **Analyzed by:** BA
- **MCP Tools Used:** `get_design_context`, `get_metadata`, `get_screenshot`

---

## Screens Identified

| # | Screen Name | Purpose | Figma Frame ID |
|---|-------------|---------|----------------|
| 1 | Mockup List — Default | Trang danh sách mockup ở trạng thái mặc định, hiển thị grid cards | Figma Frame |
| 2 | Mockup List — Card Hover (Context Actions) | Trạng thái hover lên card, hiển thị context action buttons: Edit (pen ✏️) và Delete (trash 🗑). Tên mockup vẫn là static text | Figma Frame |
| 3 | Mockup List — Inline Rename | Card ở trạng thái rename: tên mockup được thay thế bằng `CardTitleField` (inline input) + `CardTitleFieldBtn` (nút xác nhận ✓) | Figma Frame |
| 3.1 | Delete Confirmation Modal | Modal xác nhận xoá mockup với overlay, title, description, Cancel + Delete buttons | Figma Frame |
| 3.2 | Canvas Editor (Update/Open) | Màn hình Canvas Editor khi mở mockup để chỉnh sửa (Update flow) | Figma Frame |
| 4.1 | Mockup List — Success Toast | Trang danh sách mockup sau khi xoá thành công, hiển thị toast notification "Mockup deleted" | Figma Frame |

---

## UI Components & Functional Elements

> *(Chi tiết kích thước pixel, bảng màu, typography, bo góc và đổ bóng tham chiếu trực tiếp trong file Figma.)*

| Component | Type | Behavior & States | Data Required |
|-----------|------|-------------------|---------------|
| **Side Menu** | Navigation Panel | default (menu items: Home, Assets → Clipart Library, Elements, Mockup, Option Set) | Menu items list, active item indicator |
| **Top Nav / Screen** | Header Bar | default — includes page title "Mockup", "New Mockup" button, search field, sort by dropdown | Page title, search query, sort option |
| **Sort By Dropdown** | Sort Control | default, open. Options: **Newest edited** (default), Oldest edited, Alphabetical (A-Z), Alphabetical (Z-A). Ref: Mockup List | Sort selection, active sort indicator |
| **Card Item (Mockup Card)** | Card | default, hover, selected (with rename field), with context actions | Tên mockup, thời gian cập nhật gần nhất, ảnh thumbnail |
| **Card Timestamp** | Text Label | default | Thời gian cập nhật gần nhất hiển thị dạng tương đối (vd. "3 months ago") bên dưới tên mockup |
| **CardTitleField** | Inline Text Input | focus, typing | Tên mockup có thể chỉnh sửa trực tiếp |
| **CardTitleFieldBtn** | Confirm Button (✓) | default, hover, press | Nút xác nhận lưu tên mới |
| **Context Action — Edit (Pen icon)** | Icon Button | default, hover, press | Mở Mockup trong Canvas Editor |
| **Context Action — Delete (Trash icon)** | Icon Button | default, hover, press | Kích hoạt modal xác nhận xóa |
| **Modal / Confirmation (Delete)** | Dialog Modal | open (với lớp phủ nền) | Modal title, description text, Cancel + Delete buttons |
| **Overlay Modal** | Overlay backdrop | visible (làm mờ nền) | N/A |
| **Canvas Editor (Top Nav)** | Editor Nav Bar | default — Logo mini, title field, Editor/Preview tabs, Save button | Tên mockup, tab state |
| **Left Side Bar (Editor)** | Tool Panel | default — Print area, Image, Layer | Tool items list |
| **Selection Mockup List** | Thumbnail Selector | default, scroll; items: select, default, hover | Danh sách ảnh sản phẩm |
| **Canvas** | Canvas Area | hasPrintArea=true/false | Product image, print area bounds |
| **Layer Panel Properties** | Layers Panel | default — hiển thị danh sách layer với preview, tên, màu/độ mờ | Layer data: name, fill color, opacity |
| **Bottom Toolbar (Editor)** | Floating Toolbar | default — select tool, hand tool, undo/redo, zoom dropdown, help | Tool state, zoom level |
| **Toast Notification** | Toast / Snackbar | visible (icon check thành công + thông báo) | "Mockup deleted" |

---

## Interaction States

### Screen 1 — Mockup List (Default)

| Element | Default | Hover | Active | Disabled | Error | Empty | Loading |
|---------|---------|-------|--------|----------|-------|-------|---------|
| Card Item | ✅ | ❌ (xem Screen 2) | N/A | N/A | N/A | ❌ | ❌ |
| "New Mockup" Button | ✅ | ❌ | N/A | N/A | N/A | N/A | N/A |
| Search Field | ✅ | ❌ | ❌ | N/A | N/A | N/A | N/A |
| Dropdown Filter | ✅ | ❌ | ❌ | N/A | N/A | N/A | N/A |
| Side Menu Items | ✅ (active: Mockup highlighted) | ❌ | N/A | N/A | N/A | N/A | N/A |

### Screen 2 — Card Hover (Context Actions)

| Element | Default | Hover | Active/Press | Disabled | Error | Empty | Loading |
|---------|---------|-------|--------------|----------|-------|-------|---------|
| Card Item | ✅ | ✅ (hover: thumbnail highlight, tên rút gọn nếu quá dài) | N/A | N/A | N/A | N/A | N/A |
| Edit Button (Pen ✏️) | ✅ (hiện khi hover card) | ❌ | ❌ | N/A | N/A | N/A | N/A |
| Delete Button (Trash 🗑) | ✅ (hiện khi hover card) | ❌ | ❌ | N/A | N/A | N/A | N/A |

### Screen 3 — Inline Rename

| Element | Default | Hover | Active/Focus | Disabled | Error | Empty | Loading |
|---------|---------|-------|--------------|----------|-------|-------|---------|
| CardTitleField (inline input) | N/A | N/A | ✅ focus, ✅ typing | N/A | ❌ | ❌ (empty value) | N/A |
| CardTitleFieldBtn (✓ confirm) | ✅ default | ✅ hover | ✅ press | N/A | N/A | N/A | N/A |

### Screen 4.1 — Success Toast (After Delete)

| Element | Default | Hover | Active | Disabled | Error | Empty | Loading |
|---------|---------|-------|--------|----------|-------|-------|---------|
| Toast Notification | ✅ (visible) | N/A | N/A | N/A | N/A | N/A | N/A |
| Circle-check Icon (✅) | ✅ (success icon) | N/A | N/A | N/A | N/A | N/A | N/A |
| Toast Text "Mockup deleted" | ✅ | N/A | N/A | N/A | N/A | N/A | N/A |
| Card Grid (underneath) | ✅ (card vừa bị xoá biến mất và lưới tự dồn) | N/A | N/A | N/A | N/A | N/A | N/A |

### Screen 3.1 — Delete Confirmation Modal

| Element | Default | Hover | Active/Press | Disabled | Error | Empty | Loading |
|---------|---------|-------|--------------|----------|-------|-------|---------|
| Cancel Button | ✅ | ❌ | ❌ | N/A | N/A | N/A | N/A |
| Delete Button | ✅ | ❌ | ❌ | N/A | N/A | N/A | ❌ |
| Overlay | ✅ (nền mờ phía sau modal) | N/A | N/A | N/A | N/A | N/A | N/A |

### Screen 3.2 — Canvas Editor

| Element | Default | Hover | Active | Disabled | Error | Empty | Loading |
|---------|---------|-------|--------|----------|-------|-------|---------|
| Save Button | ✅ | ❌ | ❌ | ❌ | N/A | N/A | ❌ |
| Editor/Preview Tab | ✅ (Editor active) | ❌ | ❌ | N/A | N/A | N/A | N/A |
| Toolbar Items | ✅ (select active) | ❌ | ❌ | N/A | N/A | N/A | N/A |
| Canvas (no print area) | ✅ overlay with CTA | N/A | N/A | N/A | N/A | ✅ | N/A |
| Canvas (has print area) | ✅ | N/A | N/A | N/A | N/A | N/A | N/A |

---

## Data Requirements

| Component/Screen | Thông tin / Trường dữ liệu | Nguồn | Bắt buộc? | Quy tắc kiểm tra |
|-----------------|----------------------------|-------|-----------|------------------|
| Card Item | Tên mockup | Dữ liệu thư viện Mockup | Yes | Không rỗng, tối đa 100 ký tự, cho phép trùng tên |
| Card Item | Ảnh thumbnail mockup | Dữ liệu thư viện Mockup | Yes | Ảnh hiển thị hợp lệ |
| Card Item | Thời gian chỉnh sửa gần nhất | Hệ thống | Yes | Hiển thị dạng thời gian tương đối (vd. "3 months ago") |
| CardTitleField (Rename) | Tên mockup mới | Người dùng nhập inline | Yes | Không được để trống, tối đa 100 ký tự, cho phép trùng tên |
| Toast (Screen 4.1) | Nội dung thông báo | Hệ thống ("Mockup deleted") | Yes | String |
| Canvas Editor | Chi tiết Mockup | Dữ liệu thư viện Mockup | Yes | Bao gồm tên mockup, ảnh sản phẩm, danh sách Print Areas & Layers |
| Mockup List | Từ khóa tìm kiếm | Người dùng nhập | No | Gửi tìm kiếm khi nhấn Enter (không tìm kiếm real-time theo từng phím) |
| Mockup List | Chế độ sắp xếp | Người dùng chọn | No | Mặc định: `Newest edited`, cùng `Oldest edited`, `A-Z`, `Z-A` |
| Grid Layout | Phân trang tải thêm | Hệ thống | Yes | Infinite scroll 20 items/lần |

---

## Flow Transitions

```
[Screen 1: Mockup List Default]
          │
          ├──(hover card)──▶ [Screen 2: Card Hover — Context Actions (Edit ✏️ + Delete 🗑) appear]
          │                        │
          │                        ├──(click Edit pen ✏️)──▶ [Screen 3: Inline Rename — Input inline + nút xác nhận ✓]
          │                        │                        │
          │                        │                        ├──(type name + Enter / click ✓)──▶ Lưu tên mới ──▶ [Screen 1: Updated name]
          │                        │                        │
          │                        │                        ├──(click outside)──▶ Focus lại input + thông báo cần lưu
          │                        │                        │
          │                        │                        └──(Escape)──▶ [Screen 1: Hủy đổi tên]
          │                        │
          │                        └──(click Delete 🗑)──▶ [Screen 3.1: Delete Confirmation Modal]
          │                                                     │
          │                                                     ├──(click "Cancel")──▶ [Screen 2: Modal closes, quay lại hover state]
          │                                                     │
          │                                                     └──(click "Delete")──▶ Xóa mockup ──▶ [Screen 4.1: Card ẩn + Toast "Mockup deleted"]
          │
          ├──(click vào card / double-click)──▶ [Screen 3.2: Canvas Editor]
          │                        │
          │                        ├──(edit + Save)──▶ Lưu cập nhật ──▶ [Screen 1 or stay in Editor]
          │                        │
          │                        └──(click Back)──▶ [Screen 1: Mockup List]
          │
          └──(click "New Mockup")──▶ [Create Mockup flow]
```

---

## Edge Cases from Design

| # | Observation | Impact | Story Implication |
|---|------------|--------|-------------------|
| 1 | **Empty state** cho Mockup List khi chưa có mockup nào — **đây chính là màn hình Welcome Onboarding** | Khi chưa có mockup nào (`0` mockup), hiển thị welcome/onboarding screen thay vì grid rỗng | Chính là màn hình onboarding đã được design |
| 2 | **Loading state** cho grid cards — hiển thị dạng **thẻ chờ (skeleton) kèm thanh tiến trình** | Tương tự pattern đang tải ở luồng Upload Mockup Image. Xem: [Upload Mockup Image](../library-and-upload/product-spec.md) | Follow skeleton loading pattern chung của hệ thống |
| 3 | **Error state** cho rename — xử lý tương tự **Edit Mockup Title** | ① **Cannot be empty** → inline error "Mockup name cannot be empty". ② **Max 100 ký tự** → không cho nhập thêm. **Tên có thể trùng.** | Follow Edit Mockup Title validation rules |
| 4 | **Error state** cho delete — **không có trong design** | Khi xóa thất bại, cần báo lỗi và cho thử lại | Cần define error toast / retry logic |
| 5 | **Loading state** cho Delete button trong modal — **không có trong design** | Trong lúc đang xử lý xóa, ngăn bấm lặp và hiển thị trạng thái chờ | Cần define loading state trên nút Delete và khóa Cancel tạm thời |
| 6 | **Success toast** sau khi Delete — **đã có trong Frame 4.1** | Toast "Mockup deleted" tự động đóng sau vài giây, không có nút hoàn tác hay đóng thủ công | Confirmed rule không có undo trên toast delete |
| 7 | **Pagination** — follow **Mockup List: Infinite scroll** | Tải ban đầu 20 mockups (4 cột × 5 hàng), mỗi lần cuộn tải thêm +20; vượt 2 đợt (>40 items) hiện nút "↑ Back to top" | Follow Mockup List infinite scroll pattern |
| 8 | **Trigger rename**: User click vào **button icon bút chì (✏️)** ở Screen 2 để rename | Hover card → hiện Edit pen + Delete trash → click pen ✏️ → chuyển sang inline rename | Trigger đã được xác nhận: click pen icon |
| 9 | **Rename validation** — follow **Edit Mockup Title** | Max 100 ký tự, không được để trống, cho phép trùng tên. | Follow Edit Mockup Title |
| 10 | **Trigger cho Inline Rename** — **đã xác định** | Click pen icon ✏️ → inline rename; confirm bằng Enter hoặc ✓ | Trigger đã rõ |
| 11 | **Keyboard shortcuts** — follow **Edit Mockup Title** | Enter để confirm rename, click ✓ để confirm, Esc để hủy. | Follow Edit Mockup Title keyboard interaction |
| 12 | **Right-click context menu** — **Không support** | Không hỗ trợ menu chuột phải ở danh sách Mockup | Chỉ hỗ trợ hover actions |
| 13 | **Delete → card removal** | Thẻ bị xóa ẩn đi và lưới dồn lại vị trí | Cần thống nhất hiệu ứng chuyển tiếp khi dồn lưới |
| 14 | **Multi-select delete** — **Không hỗ trợ** | Chỉ xóa từng Mockup một | Single delete per action |
| 15 | **Responsive layout** | Grid 4 cột trên desktop; điều chỉnh số cột tương ứng cho tablet/mobile theo thiết kế responsive Figma | Follow responsive breakpoints |
| 16 | **Search & Filter interaction** — follow **Mockup List Sort by** | Sort by mặc định `"Newest edited"` (`Newest edited`, `Oldest edited`, `Alphabetical (A-Z)`, `Alphabetical (Z-A)`). Search nhấn Enter để tìm; Sort áp dụng trên kết quả tìm kiếm | Follow Mockup List search/sort logic |
| 17 | **Canvas Editor — Save button disabled state** | Chỉ có 1 mockup chưa có print area → Save **disabled** (tooltip `"Add at least one print area to save"`). Nhiều mockup và có ít nhất 1 mockup có print area → Save **enabled** | Follow Save Mockup & Leave Page Confirmation |
| 18 | **Click outside khi đang rename** — **đã xác định** | Click ra ngoài khi đang rename → giữ focus tại ô nhập + yêu cầu hoàn tất/hủy | Không auto-save, không auto-cancel |

---

## Screenshots Captured

| # | Screen | Method | Key Observations |
|---|--------|--------|-----------------|
| 1 | Mockup List — Default | Captured | Grid 4 cột, side menu bên trái, cards gồm thumbnail + tên + timestamp |
| 2 | Card Hover — Context Actions | Captured | Hover state hiện Edit pen ✏️ + Delete trash 🗑 |
| 3 | Inline Rename | Captured | Card đang sửa tên inline + nút xác nhận ✓ |
| 3.1 | Delete Confirmation Modal | Captured | Modal "Delete this mockup?" kèm nút Cancel và Delete |
| 3.2 | Canvas Editor | Captured | Full editor với top-nav, left sidebar, canvas, bottom toolbar, layer panel |
| 4.1 | Success Toast (After Delete) | Captured | Toast "Mockup deleted" hiển thị sau khi xóa |

---

## Additional Notes & Recommendations

### 🔍 Câu hỏi còn lại cần clarify từ Design/Product Team

1. ~~**Trigger cho rename**~~ → ✅ Đã xác định: click pen icon ✏️ từ Screen 2
2. ~~**Hover behavior**~~ → ✅ Screen 2 hiện context actions (Edit+Delete). Click pen → Screen 3 inline rename
3. **Success/Error toast messages**: ✅ Delete toast = "Mockup deleted". ⚠️ Cần confirm phản hồi khi rename thành công/thất bại
4. ~~**Pagination strategy**~~ → ✅ Infinite scroll (20 items/batch)
5. ~~**Empty state**~~ → ✅ Welcome onboarding screen
6. **Responsive breakpoints**: Có cần thiết kế riêng cho tablet/mobile không?
7. ~~**Batch operations**~~ → ✅ Không hỗ trợ multi-select delete
8. ~~**Search/Filter**~~ → ✅ Sort by 4 lựa chọn, Search nhấn Enter để tìm

### 📄 Cross-Reference Documents

| Document | Relevance |
|----------|-----------|
| [Mockup List](../library-and-upload/product-spec.md) | Infinite scroll (20/batch), search (Enter submit), sort by (4 options) |
| [Upload Mockup Image](../library-and-upload/product-spec.md) | Loading skeleton states |
| [Edit Mockup Title](../library-and-upload/product-spec.md) | Rename validation (max 100, non-empty), tên cho phép trùng |
| [Save Mockup & Leave Page Confirmation](../library-and-upload/product-spec.md) | Save button disabled conditions, leave confirmation |
