# Đặc tả sản phẩm — Pages (Multi-Page)

- **Tính năng:** Pages (Multi-Page) (`3.4` trong [FEATURE-MAP.md](../../../../FEATURE-MAP.md))
- **Đối tượng sử dụng:** Seller
- **Trạng thái:** `production`
- **Cập nhật:** 2026-12-05
- **Thiết kế Figma:** [Create Artwork — Pages](https://www.figma.com/design/vcGwy2vzC6VpcVLoghRrOE/Create-Artwork?node-id=9540-223293&m=dev)

## 1. Overview

Pages cho phép Seller quản lý từ `1` đến tối đa `20` bề mặt in hoặc trang thiết kế độc lập ngay trong cùng một Artwork (ví dụ mặt trước áo, mặt sau áo, tay áo, hoặc nhiều trang lịch). Mỗi Page sở hữu kích thước (`px`), danh sách Layout (`1..30`), cây Layer và lịch sử `Undo / Redo` riêng biệt, tương ứng với một Printfile độc lập khi xuất đơn hàng.

**Phạm vi triển khai:**
- [x] Mở menu `Pages` từ Top Bar và hiển thị hướng dẫn lần đầu (`Pages Onboarding Panel`) cho Seller mới.
- [x] Thêm mới Page (`+ New`, tối đa `20` Pages/Artwork) kế thừa kích thước từ Page hiện hành kèm `Layout 1` mặc định cho Artwork.
- [x] Chuyển đổi giữa các Pages kèm cập nhật kích thước, Canvas, cây Layer và tự động căn khung nhìn (`Zoom to Fit`) cho từng Page.
- [x] Đổi tên trực tiếp (`Inline Rename`), nhân bản toàn bộ nội dung (`Duplicate`) và kéo thả sắp xếp thứ tự (`Reorder`) cho từng Page.
- [x] Xóa Page có xác nhận kèm cơ chế luôn giữ lại tối thiểu `1` Page cho Artwork.

## 2. Context & Usecases

Nhiều sản phẩm POD có từ hai vùng in trở lên (như áo thun in mặt trước, mặt sau và tay áo; ornament hai mặt; thiệp hoặc lịch nhiều trang) với kích thước từng vùng khác nhau. Nếu mỗi mặt phải tách thành một Artwork riêng, Seller khó quản lý và Buyer không thể cá nhân hóa liền mạch các mặt trên cùng một sản phẩm.

Các tình huống sử dụng chính:
- **Thiết kế áo thun nhiều mặt in:** Seller tạo `Page 1` (`Front`, `4500 × 5400 px`) và `Page 2` (`Back`, `4500 × 5400 px`), sau đó gắn từng Page lên đúng Print Area của Mockup trong Campaign.
- **Nhân bản nhanh trang có bố cục giống nhau:** Khi mặt sau chỉ đổi nhẹ câu chữ so với mặt trước, Seller dùng `Duplicate` trên `Page 1` để sao chép toàn bộ Layouts và Layers sang `Page 1 (copy)` rồi sửa tiếp.
- **Đặt lại tên và sắp xếp thứ tự trang:** Seller đổi tên các Page theo vị trí in (`Front`, `Back`, `Left Sleeve`) và kéo thả sắp xếp đúng thứ tự hiển thị để dễ chọn khi ghép Mockup trong Campaign.

## 3. Expected Results

Sau khi sử dụng tính năng Pages, Seller có được:
- Một Artwork duy nhất chứa trọn bộ các mặt in hoặc trang thiết kế (`1..20` Pages) với kích thước và bộ Layout độc lập trên từng Page.
- Quản lý danh sách trang gọn ngay trên Top Bar mà không làm mất lịch sử thao tác `Undo / Redo` của từng trang.
- Nguồn Page rõ ràng để gắn vào các Print Area trong Campaign (`1` Print Area hiển thị `1` Page; cùng `1` Page có thể gắn lên nhiều Mockup) và tách riêng từng Printfile khi in.

## 4. Userflows

### 4.1 Mở menu `Pages` và hướng dẫn lần đầu (`Pages Onboarding Panel`)

| Bước 1: Mở Popover `Pages` trên Top Bar | Bước 2: Hướng dẫn lần đầu (`Pages Onboarding Panel`) |
|---|---|
| ![Nút Pages trên Top Bar mở danh sách Pages](images/02-editor-main-screen-pages-button.png) | ![Pages Onboarding Panel minh họa Page 1 Front và Page 2 Back](images/03-pages-onboarding-panel.png) |
| Bấm `Pages <N>` trên Top Bar để mở danh sách trang kèm nút `+ New`. | Trong lần đầu mở menu `Pages`, hệ thống hiện khung giải thích vai trò từng Page tương ứng từng Printfile (`Front`, `Back`). Bấm `Got it` để đóng và lưu trạng thái đã xem theo tài khoản; bấm `View tutorial` mở hướng dẫn ở tab mới; nhấn `Escape` hoặc nhấp nền mờ để tạm đóng. |

### 4.2 Thêm mới, chuyển đổi trang và cuộn danh sách

| Trường hợp 1: Khi chỉ có 1 Page | Trường hợp 2: Thêm Page mới (`>= 2` Pages) | Trường hợp 3: Danh sách dài có thanh cuộn |
|---|---|---|
| ![Popover Pages khi chỉ có 1 Page](images/05-pages-dropdown-single-page.png) | ![Popover Pages khi có từ 2 Pages trở lên hiện nút kéo thả](images/06-pages-dropdown-multi-pages.png) | ![Popover Pages cuộn dọc khi có nhiều trang](images/07-pages-dropdown-scrollable-list.png) |
| Artwork mới luôn có sẵn `Page 1`. Khi chỉ có 1 trang, hệ thống ẩn tay nắm kéo thả để giao diện gọn. | Bấm `+ New` tạo `Page {max + 1}` kế thừa kích thước từ Page đang mở kèm `Layout 1`, tự chuyển sang Page mới và căn khung nhìn (`Zoom to Fit`). Từ `2` Pages trở lên mới hiện tay nắm kéo thả. | Khi danh sách dài (tối đa `20` Pages), phần tiêu đề giữ cố định và danh sách cuộn dọc. Bấm vào dòng Page nào sẽ chuyển toàn bộ Canvas, kích thước, cây Layer và lịch sử `Undo / Redo` sang Page đó. |

### 4.3 Đổi tên trực tiếp, nhân bản và kéo thả sắp xếp thứ tự

| Bước 1: Mở menu thao tác trên dòng Page | Bước 2: Đổi tên trực tiếp (`Inline Rename`) | Bước 3: Nhân bản (`Duplicate`) & kéo thả thứ tự |
|---|---|---|
| ![Menu thao tác gồm Rename, Duplicate, Delete page](images/10-page-row-actions-context-menu.png) | ![Ô nhập đổi tên trực tiếp ngay trên dòng Page](images/11-page-row-inline-rename-input.png) | ![Danh sách Pages sau khi nhân bản tạo bản sao liền dưới](images/12-pages-dropdown-after-rename-and-reorder.png) |
| Mở menu `...` trên từng dòng Page để chọn `Rename`, `Duplicate` hoặc `Delete page`. Khi chỉ còn `1` Page, mục `Delete page` bị khóa. | Chọn `Rename` để sửa tên ngay trên dòng; nhấn `Enter` hoặc nhấp ra ngoài để lưu, nhấn `Escape` hoặc xóa trắng sẽ hoàn tác về tên cũ. | Chọn `Duplicate` sao chép toàn bộ Layouts và Layers sang `<Tên gốc> (copy)` chèn ngay liền dưới Page gốc (nếu Page gốc chưa lưu, hỏi `Save changes before duplicating?` trước). Kéo tay nắm 6 chấm theo chiều dọc để đổi thứ tự trang. |

### 4.4 Xóa trang (`Delete Page`)

| Hộp thoại xác nhận xóa Page |
|---|
| ![Hộp thoại xác nhận Delete this page?](images/13-delete-page-confirmation-modal.png) |
| Khi có từ `2` Pages trở lên và chọn `Delete page`, hệ thống luôn mở hộp thoại xác nhận xóa vĩnh viễn không thể hoàn tác. Sau khi xóa trang đang mở, hệ thống tự chuyển sang trang liền kề; nếu chỉ còn `1` Page thì tự ẩn tay nắm kéo thả và khóa nút xóa. |

## 5. Business Rules & Data

### 5.1 Giới hạn số lượng, đặt tên và khởi tạo Page
- **Số lượng Page:** tối thiểu `1`, tối đa `20` Pages trên mỗi Artwork. Khi đã đạt `20` Pages, bấm `+ New` hoặc `Duplicate` đều bị chặn kèm thông báo `You can create up to 20 pages per artwork.`
- **Đặt tên mặc định:** tự động lấy `Page {maxIndex + 1}` dựa trên số lớn nhất đang có theo mẫu `Page {N}` để không bị trùng số sau khi xóa trang giữa.
- **Kích thước và đơn vị:** khi tạo mới bằng `+ New`, Page mới tự động kế thừa `Width × Height` từ Page đang chọn (hoặc `Page 1`). Đơn vị lưu trữ và hiển thị chuẩn là `px` (nếu nhập đơn vị khác lúc thiết lập kích thước, hệ thống tự quy đổi sang `px`).
- **Đổi tên trực tiếp (`Inline Rename`):** tối đa `255` ký tự, tự cắt khoảng trắng hai đầu, không chấp nhận thẻ HTML (từ chối và giữ tên cũ nếu chứa mã HTML), chuỗi rỗng tự hoàn tác về tên cũ.

### 5.2 Quy tắc độc lập ngữ cảnh, nhân bản và xóa
- **Độc lập theo từng Page:** mỗi Page có kích thước, danh sách Layout (`1..30`), cây Layer và lịch sử `Undo / Redo` riêng biệt. Đổi kích thước Page chỉ áp dụng cho các Layout trong Page đó và tự động căn khung nhìn (`Zoom to Fit`).
- **Nhân bản Page (`Duplicate`):** sao chép sâu toàn bộ Layouts và Layers với bản sao `<Tên gốc> (copy)` (trùng tên tăng dần `(copy) (1)`, `(copy) (2)`...) chèn ngay liền dưới Page gốc. Nếu Page nguồn đang có thay đổi chưa lưu, bật hộp thoại `Save changes before duplicating?` (`Cancel` / `Save & duplicate`) để lưu trước rồi mới nhân bản.
- **Kéo thả thứ tự (`Reorder`):** cập nhật ngay trên giao diện và lưu về hệ thống; nếu lưu thất bại tự khôi phục thứ tự cũ kèm thông báo lỗi.
- **Bảo vệ trang cuối cùng:** không thể xóa khi Artwork chỉ còn `1` Page. Xóa trang có từ `2` Pages trở lên bắt buộc qua hộp thoại xác nhận `Delete this page?` và không hoàn tác bằng `Undo`.
- **Liên kết sang Campaign:** trong Campaign, mỗi Print Area hiển thị `1` Page; cùng `1` Page có thể gắn lên Print Area của nhiều Mockup khác nhau (`1:N`).

## 6. Decisions

| Chủ đề | Quyết định |
|---|---|
| Giới hạn số lượng Page | Từ `1` đến tối đa `20` Pages mỗi Artwork; luôn giữ tối thiểu `1` Page. |
| Kế thừa kích thước khi tạo mới | `+ New` tự động kế thừa kích thước (`px`) từ Page đang mở (hoặc `Page 1`). |
| Vị trí và lưu trước khi `Duplicate` | Chèn bản sao `<Tên gốc> (copy)` ngay liền dưới Page gốc; hỏi `Save changes before duplicating?` nếu Page gốc chưa lưu. |
| Hiển thị nút kéo thả `Reorder` | Ẩn khi chỉ có `1` Page; chỉ hiện khi có từ `2` Pages trở lên. |
| Trạng thái Onboarding | Lưu trạng thái đã xem `Pages Onboarding Panel` theo tài khoản sau khi bấm `Got it`. |

## 7. References

- **Tổng quan phân hệ Artwork:** [SPEC/artwork/overview.md](../../overview.md)
- **Quản lý Layouts trên Canvas:** [SPEC/artwork/layout-and-page/layout/product-spec.md](../layout/product-spec.md)
- **Tài liệu nền tảng:** [FEATURE-MAP.md](../../../../FEATURE-MAP.md) · [CONTEXT.md](../../../../CONTEXT.md) · [DOMAIN-MODEL.md](../../../../DOMAIN-MODEL.md)
