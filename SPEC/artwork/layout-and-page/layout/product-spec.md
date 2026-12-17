# Đặc tả sản phẩm — Layouts & Layout Mask

- **Tính năng:** Layouts (`3.5` trong [FEATURE-MAP.md](../../../../FEATURE-MAP.md))
- **Đối tượng sử dụng:** Seller
- **Trạng thái:** `production` (quản lý đa Layout trên Canvas, thanh công cụ nổi, Background, đổi tên, sao chép/nhân bản, xóa, sắp xếp `Arrange`, Onboarding) · `ready-for-dev` (mở rộng `Layout Mask` và ngăn chọn `Create shared layers`)
- **Cập nhật:** 2026-12-05
- **Thiết kế Figma:** [Create Artwork — Layout](https://www.figma.com/design/vcGwy2vzC6VpcVLoghRrOE/Create-Artwork?node-id=2053-70208&m=dev)

## 1. Overview

Trong mỗi Page của Artwork, Seller tạo từ `1` đến tối đa `30` **Layouts** tương ứng với các biến thể bố cục của thiết kế (ví dụ 1 thú cưng, 2 thú cưng, 3 thú cưng). Tất cả các Layout trong cùng một Page luôn dùng chung kích thước (`px`), được đặt song song trên Canvas vô cực để dễ so sánh và chỉnh sửa, đồng thời hỗ trợ gắn một **Layout Mask** cắt khung cho các sản phẩm có hình dáng đặc biệt như Ornament.

**Phạm vi triển khai:**
- [x] Tạo mới Layout theo 4 hướng (`Top`, `Right`, `Bottom`, `Left`, tối đa `30` Layouts/Page) với khung xem trước mờ (`Ghost Preview`), tự tránh đè khung và hướng dẫn 2 bước cho Seller mới.
- [x] Tự động nhân bản toàn bộ Layer sang Layout mới khi bấm `+` trên Layout đã có sẵn thiết kế.
- [x] Đổi màu nền (`Transparent` hoặc `Solid`), đổi tên trực tiếp (`Inline Rename`), sao chép/dán (`Copy`/`Paste`), sao chép/dán thuộc tính (`Copy`/`Paste properties`), nhân bản (`Duplicate`) và xóa tức thì có bảo vệ tối thiểu 1 Layout.
- [x] Chọn nhiều Layout để sắp xếp tự động (`Arrange`: `Horizontal`, `Vertical`, `Grid`) và thao tác hàng loạt.
- [x] Điều hướng vùng nhìn trên Canvas qua thanh đáy (`Select`, `Hand/Pan`, `Undo`, `Redo`, `Zoom`, `Help`).
- [x] Gắn, đổi và gỡ mặt nạ cấp Layout (`Add mask`, `Change mask`, `Remove mask`) cho từng Layout.
- [x] Mở ngăn chọn `Create shared layers` trực tiếp từ thanh công cụ của Layout.

## 2. Context & Usecases

Sản phẩm POD cá nhân hóa thường cần nhiều phiên bản bố cục theo số lượng nhân vật, thú cưng hoặc kiểu sắp xếp (như 1 mèo, 2 mèo, 3 mèo). Đặt tất cả biến thể ngay trên cùng một mặt phẳng Canvas giúp Seller so sánh trực quan, nhân bản nhanh từ bố cục trước và kiểm soát màu nền hoặc hình dáng cắt khung cho từng sản phẩm đặc thù.

Các tình huống sử dụng chính:
- **Tạo nhanh các biến thể theo số lượng nhân vật:** Sau khi dựng xong `Layout 1` (1 mèo), Seller bấm nút `+` ở cạnh phải để nhân bản toàn bộ Layer sang `Layout 2`, chỉ cần dịch vị trí và thêm chú mèo thứ hai.
- **Đặt tên rõ ràng cho tùy chọn trên Storefront:** Seller đổi tên các Layout thành `1 Cat`, `2 Cats`, `3 Cats` để khi đưa sang Campaign, nhãn này trở thành lựa chọn hiển thị trực tiếp cho Buyer.
- **Cắt khung thiết kế cho sản phẩm đặc biệt (Ornament):** Seller bấm `Add mask` trên Layout, chọn hình tròn, trái tim, mái vòm hoặc tải ảnh mặt nạ (`<= 20 MB`) để cắt gọn toàn bộ nội dung bên trong theo đúng dáng sản phẩm.
- **Dọn gọn bố cục làm việc nhiều Layout:** Khi tạo tới 6–10 Layouts trên Canvas, Seller quét chọn tất cả rồi chọn `Arrange > Grid` để xếp ngay ngắn thành lưới đều nhau.

## 3. Expected Results

Sau khi sử dụng tính năng Layouts, Seller có được:
- Bộ biến thể bố cục hoàn chỉnh (`1..30` Layouts/Page) có cùng kích thước in ấn (`px`), dễ so sánh và căn chỉnh song song trên Canvas.
- Các biến thể có tên rõ ràng, nền chuẩn (`Transparent` hoặc `Solid`) và hình dáng cắt khung (`Layout Mask`) sẵn sàng chuyển thành tùy chọn `Select layout` cho Buyer trong Campaign.

## 4. Userflows

### 4.1 Tạo Layout mới từ Layout trống và hướng dẫn Bước 1

| Bước 1: Di chuột vào Layout để hiện nút `+` | Bước 2: Xem trước `Ghost Preview` & Onboarding Bước 1 | Bước 3: Tạo `Layout 2` trống |
|---|---|---|
| ![Di chuột vào Layout 1 hiển thị nút cộng ở cạnh khung](images/07-create-layout-edge-indicator-hover.png) | ![Di chuột vào nút cộng hiện khung xem trước mờ và Onboarding Add layout](images/08-create-layout-options-popover.png) | ![Tạo thành công Layout 2 trống kèm thanh công cụ nổi](images/09-create-blank-layout-result.png) |
| Di chuột vào Layout hiển thị nút `+` ở các cạnh còn trống (tự ẩn ở cạnh đã có Layout khác chiếm chỗ). | Di chuột lên nút `+` hiển thị khung xem trước mờ (`40%`) vị trí Layout mới. Seller mới thấy hướng dẫn Bước 1 (`Add layout`) giải thích mỗi Layout là một lựa chọn cho Buyer. | Bấm `+` tạo Layout trống cùng kích thước và nền, tự động chọn Layout mới và mở thanh công cụ nổi phía trên. |

### 4.2 Tạo Layout kế thừa từ Layout đã có Layer và hướng dẫn Bước 2

| Bước 1: Xem trước bản sao mờ các Layer | Bước 2: Bấm `+` nhân bản toàn bộ Layer | Bước 3: Onboarding Bước 2 (`Share layers`) |
|---|---|---|
| ![Xem trước mờ toàn bộ Layer khi di chuột vào nút cộng](images/10-continue-from-layout-create-shared-layers-button.png) | ![Layout 2 kế thừa toàn bộ Layer từ Layout 1](images/11-create-shared-layers-modal-panel.png) | ![Hướng dẫn Bước 2 giới thiệu nút Create shared layers](images/12-layout-onboarding-step2-result.png) |
| Khi Layout nguồn đã có Layer, di chuột lên nút `+` hiện xem trước mờ toàn bộ các Layer sẽ được nhân bản. | Bấm `+` nhân bản trực tiếp toàn bộ Layer sang Layout mới (không mở menu hỏi trung gian) để Seller sửa tiếp ngay. | Với Seller mới, hệ thống gợi ý bước tiếp theo dùng `Create shared layers` trên thanh công cụ nếu muốn đồng bộ cài đặt cá nhân hóa giữa các Layout. |

### 4.3 Đổi màu nền, đổi tên trực tiếp và menu thao tác

| Nhánh 1: Đổi màu nền (`Background`) | Nhánh 2: Đổi tên trực tiếp (`Rename`) | Nhánh 3: Menu thao tác mở rộng (`More`) |
|---|---|---|
| ![Bảng chọn màu nền Layout](images/14-change-background-color.png) | ![Sửa tên trực tiếp ngay trên tiêu đề Layout](images/15-rename-layout-inline.png) | ![Menu mở rộng trên 1 Layout](images/16-layout-more-actions-dropdown.png) |
| Hỗ trợ nền `Transparent` và màu `Solid` (mã HEX, Opacity `0–100%`, bảng màu mẫu, Eyedropper, 16 màu dùng gần nhất). Mỗi Layout giữ màu nền độc lập. | Bấm `Rename` trên thanh công cụ hoặc nhấp đúp tiêu đề Layout để sửa trực tiếp; `Enter`/nhấp ra ngoài để lưu, `Escape` hoặc để trống sẽ giữ tên cũ. | Cung cấp `Copy`, `Paste`, `Duplicate`, `Copy properties`, `Paste properties`, `Delete`, cùng `Show/Hide` và `Lock/Unlock`. |

### 4.4 Chọn nhiều Layout và sắp xếp tự động (`Arrange`)

| Nhánh 1: Sắp xếp `Horizontal`, `Vertical`, `Grid` | Nhánh 2: Menu thao tác hàng loạt |
|---|---|
| ![Thanh công cụ nhiều Layout mở menu Arrange](images/18-multi-layout-selection-toolbar.png) | ![Menu thao tác mở rộng khi chọn nhiều Layout](images/19-multi-layout-arrange-dropdown.png) |
| Giữ `Shift + Click` hoặc kéo quét trên Canvas để chọn từ `2` Layouts trở lên. Chọn `Arrange` để xếp ngay ngắn thành 1 hàng ngang, 1 cột dọc hoặc lưới cân đối cách đều nhau. | Hỗ trợ `Copy`, `Paste`, `Duplicate`, `Paste properties`, `Delete`, `Show/Hide` và `Lock/Unlock` cho toàn bộ nhóm đang chọn (ẩn `Copy properties`). |

### 4.5 Gắn, đổi và gỡ mặt nạ cấp Layout (`Layout Mask`)

| Bước 1: Chọn `Add mask` trên Layout | Bước 2: Chọn hình dạng hoặc tải ảnh Mask | Bước 3: Căn chỉnh khung Mask trên Canvas |
|---|---|---|
| ![Chọn Layout và bấm Add mask trên thanh công cụ](images/21-add-layout-mask-step1-entry.png) | ![Mở panel Choose mask chọn hình dạng mặt nạ](images/22-add-layout-mask-step2-choose-shape.png) | ![Căn chỉnh kích thước và vị trí Mask trực tiếp trên Canvas](images/23-add-layout-mask-step3-applied.png) |
| Khi Layout chưa có Mask, thanh công cụ hiển thị nút `Add mask`. | Mở bảng `Choose mask` chọn từ bộ hình dạng có sẵn (tròn, trái tim, mái vòm, cọ vẽ...) hoặc tải ảnh mặt nạ (tối đa `20 MB`). | Mặt nạ áp lên toàn bộ Layout kèm khung điều khiển để Seller kéo chỉnh vị trí, kích thước và góc xoay. |

| Bước 4: Đổi hoặc gỡ Mask trên thanh công cụ | Bước 5: Vị trí cố định của Layout Mask trong Layer Panel |
|---|---|
| ![Thanh công cụ đổi thành Change mask và Remove mask sau khi gắn](images/24-add-layout-mask-step4-layer-tree.png) | ![Dòng Mask luôn ghim cố định trên cùng nhánh Layout trong Layer Panel](images/25-add-layout-mask-step5-result.png) |
| Sau khi gắn, nút `Add mask` đổi thành `Change mask` (đổi khuôn khác giữ nguyên nội dung) và `Remove mask` (gỡ mặt nạ trả lại nội dung gốc). | Trong Layer Panel, `Layout Mask` luôn nằm cố định ở vị trí trên cùng bên trong nhánh `# Layout`. |

## 5. Business Rules & Data

### 5.1 Kích thước, đơn vị và quy tắc đổi kích thước Page
- **Dùng chung kích thước theo Page:** mọi Layout trong cùng một Page luôn có cùng `Width × Height` theo đơn vị `px` (khi tạo kích thước bằng đơn vị khác, hệ thống tự quy đổi toàn bộ sang `px`).
- **Đổi kích thước không bóp méo Layer:** khi đổi kích thước Page từ Top Bar, các Layer bên trong giữ nguyên kích thước và tọa độ gốc (neo góc trên bên trái), không tự động co giãn; phần tràn ra ngoài khung Layout mới được ẩn theo viền khung (`clip-path`) nhưng vẫn bảo toàn dữ liệu gốc, đồng thời tự động `Zoom to Fit`.
- **Giới hạn và đặt tên:** tối thiểu `1`, tối đa `30` Layouts mỗi Page. Tạo mới bằng `+` tự đánh số `Layout #{max + 1}`; nhân bản hoặc dán đặt tên `<Tên gốc> (Copy)` và tự tăng số nếu trùng. Tên Layout dài rút gọn khi hiển thị nhãn, cho phép trùng tên.

### 5.2 Tạo mới 4 hướng, nền Layout và xóa tức thì
- **Chống đè khung và khoảng cách tự động:** nút `+` tự ẩn ở hướng đã có Layout khác chiếm chỗ (và ẩn toàn bộ khi đủ `30` Layouts). Nếu tạo từ thanh công cụ, tự tìm hướng trống theo thứ tự `Right → Bottom → Left → Top`. Khoảng cách giữa các Layout tự tỷ lệ theo kích thước trang.
- **Ưu tiên chọn Layer tràn viền:** nếu một Layer con nằm tràn ra ngoài biên Layout, thao tác di chuột hoặc nhấp vào vùng giao cắt đó ưu tiên chọn Layer con.
- **Màu nền (`Background`):** chỉ hỗ trợ `Transparent` và `Solid` (không hỗ trợ `Gradient` hay `Pattern`). Màu nền của `Layout 1` trên `Page 1` quyết định nền ảnh Thumbnail của Artwork ngoài trang danh sách Artwork; màu nền `Solid` được xuất vào Printfile còn `Transparent` không in nền.
- **Xóa tức thì có bảo vệ (`Silent Delete`):** xóa Layout thực thi ngay không qua hộp thoại xác nhận (hỗ trợ `Undo` tối đa `100` bước/Page). Khi Page chỉ còn `1` Layout thì khóa nút xóa và phím `Delete`; khi chọn tất cả Layout và bấm xóa, hệ thống xóa các Layout còn lại và luôn giữ lại nguyên vẹn `Layout 1`.
- **Nhân bản và sao chép thuộc tính:** `Duplicate` và `Copy/Paste` hỗ trợ cả 1 hoặc nhiều Layout (giữ nguyên bố cục tương đối của cụm). `Copy properties` / `Paste properties` sao chép nền, trạng thái ẩn/khóa và chèn thêm các Layer nguồn vào Layout đích.

### 5.3 Quy tắc bất biến của `Layout Mask`
Hệ thống chỉ hỗ trợ Mask ở cấp `Layout` (không có Mask Group ở cấp Layer), với 5 quy tắc cố định:
1. **Tối đa 1 Mask mỗi Layout:** mỗi Layout chỉ gắn tối đa 1 `Layout Mask` tại một thời điểm; giới hạn tải tệp ảnh làm Mask là `20 MB`.
2. **Cố định vị trí trên cùng:** `Layout Mask` luôn ghim ở vị trí đầu tiên bên trong nhánh `# Layout` của Layer Panel.
3. **Cắt toàn bộ nội dung Layout:** mọi Layer bên trong Layout đều bị cắt theo khuôn Mask.
4. **Ẩn Mask (`Hide`):** tạm hiển thị lại toàn bộ nội dung gốc của các Layer bên dưới mà không bị cắt.
5. **Khóa Mask (`Lock`):** khóa chọn/chỉnh sửa Mask trên Canvas nhưng vẫn cho chọn và chỉnh sửa bình thường mọi Layer nội dung bên dưới.

- **Thao tác bị chặn trên `Layout Mask`:** không thể kéo đổi thứ tự (`Reorder`), không thể `Copy` / `Duplicate`, không thể `Group` chung với Layer khác và không thể di chuyển sang Layout khác.

## 6. Decisions

| Chủ đề | Quyết định |
|---|---|
| Giới hạn Layout mỗi Page | Từ `1` đến tối đa `30` Layouts mỗi Page; luôn bảo toàn tối thiểu `1` Layout. |
| Đơn vị và kích thước | Quy đổi thống nhất về `px`; mọi Layout trong cùng Page dùng chung kích thước; đổi kích thước Page không tự co giãn Layer. |
| Kiểu nền `Layout Background` | Chỉ hỗ trợ `Transparent` và `Solid` (không hỗ trợ `Gradient`, `Pattern`). |
| Bấm `+` trên Layout có sẵn Layer | Nhân bản trực tiếp toàn bộ Layer sang Layout mới, không mở menu hỏi trung gian. |
| Phạm vi tính năng Mask | Chỉ có `Layout Mask` ở cấp Layout (tối đa 1 Mask/Layout, ảnh tải lên tối đa `20 MB`), phục vụ sản phẩm/thiết kế đặc biệt như Ornament. |
| Xóa Layout | Xóa tức thì không qua hộp thoại xác nhận, khôi phục bằng `Undo` (`100` bước/Page). |

## 7. References

- **Tổng quan phân hệ Artwork:** [SPEC/artwork/overview.md](../../overview.md)
- **Quản lý Pages:** [SPEC/artwork/layout-and-page/pages/product-spec.md](../pages/product-spec.md)
- **Layer Panel & Shared Layer:** [SPEC/artwork/layer-panel-and-mask/product-spec.md](../../layer-panel-and-mask/product-spec.md) · [SPEC/artwork/layer-panel-and-mask/shared-layer/product-spec.md](../../layer-panel-and-mask/shared-layer/product-spec.md)
- **Tài liệu nền tảng:** [FEATURE-MAP.md](../../../../FEATURE-MAP.md) · [CONTEXT.md](../../../../CONTEXT.md) · [DOMAIN-MODEL.md](../../../../DOMAIN-MODEL.md)
