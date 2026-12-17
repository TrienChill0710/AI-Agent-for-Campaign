# Đặc tả sản phẩm — Tạo và Nhập Artwork

- **Tính năng:** Tạo Artwork (`3.3` trong [FEATURE-MAP.md](../../../FEATURE-MAP.md))
- **Đối tượng sử dụng:** Seller
- **Trạng thái:** `production`
- **Cập nhật:** 2026-12-05
- **Thiết kế Figma:** [Create Artwork — New Artwork / Import PSD / Import Canva](https://www.figma.com/design/vcGwy2vzC6VpcVLoghRrOE/Create-Artwork)

## 1. Overview

Tính năng cung cấp 3 phương thức khởi tạo Artwork mới ngay từ đầu trang Artwork Library: tạo mới từ đầu với kích thước tự chọn (`New Artwork`), nhập tệp Photoshop tách lớp (`Import PSD`) và nhập thiết kế trực tiếp từ tài khoản Canva (`Import Canva`). Cả 3 luồng đều tạo Artwork mới kèm `Page 1` và `Layout 1` rồi mở thẳng vào Artwork Editor.

**Phạm vi triển khai:**
- [x] Khởi tạo Artwork từ đầu qua hộp thoại `Setup artwork` với 7 mẫu kích thước POD chuẩn hoặc kích thước tùy chỉnh (`W × H`, khóa tỷ lệ, `px`, `150–300 DPI`).
- [x] Nhập tệp `.psd` (tối đa `50 MB`), tự động đọc danh sách lớp, chọn lớp cần nhập và gán 1 trong 5 loại Element chuẩn cho Artwork mới.
- [x] Kết nối tài khoản Canva qua OAuth, tìm kiếm/chọn thiết kế từ Canva, chọn lớp và gán loại Element tương tự luồng PSD cho Artwork mới.

## 2. Context & Usecases

Trong quy trình POD, mỗi Seller có cách chuẩn bị file thiết kế khác nhau: có người dựng mới hoàn toàn trong MakeIt, có đội thiết kế bàn giao sẵn file `.psd` tách lớp từ Photoshop, và nhiều Seller tạo sẵn bố cục trên Canva. Hỗ trợ đủ 3 cách khởi tạo giúp rút ngắn tối đa thời gian đưa thiết kế vào bước cấu hình cá nhân hóa.

Các tình huống sử dụng chính:
- **Dựng nhanh theo kích thước sản phẩm POD phổ biến:** Seller bấm `New Artwork`, chọn mẫu `T-Shirt (Full Front)` hoặc `Mug 11oz` để có sẵn kích thước chuẩn in ấn `300 DPI` mà không cần nhớ thông số từng sản phẩm.
- **Chuyển file `.psd` từ Designer thành Artwork cá nhân hóa:** Seller tải file `.psd`, chọn các lớp cần đưa vào và gán ngay loại Element (`Text`, `Image Placeholder`, `Dynamic Image`, `Vector Placeholder`, `Dynamic Vector`) để vào Editor giữ nguyên vị trí và thứ tự lớp.
- **Tái sử dụng thiết kế sẵn có trên Canva:** Seller kết nối Canva một lần, tìm thiết kế cần dùng trong `Select design` và nhập các lớp sang MakeIt mà không cần xuất tay từng ảnh.

## 3. Expected Results

Sau khi sử dụng tính năng tạo và nhập Artwork, Seller có được:
- Một Artwork mới có đúng kích thước Canvas (`px`) và độ phân giải in ấn (`DPI`) mong muốn.
- Các lớp nhập từ PSD hoặc Canva được đặt sẵn vào `Layout 1` đúng vị trí, kích thước, thứ tự xếp lớp và đúng loại Element đã chọn.
- Điều hướng thẳng vào Artwork Editor để tiếp tục chỉnh sửa và cấu hình cá nhân hóa.

## 4. Userflows

### 4.1 Tạo Artwork mới từ đầu (`New Artwork`)

| Bước 1: Chọn `New Artwork` từ Artwork Library | Bước 2: Thiết lập kích thước trong `Setup artwork` | Bước 3: Mở Artwork Editor với `Layout 1` trống |
|---|---|---|
| ![Ba thẻ khởi tạo Artwork trên Artwork Library](images/02-dashboard-create-action-cards.png) | ![Hộp thoại Setup artwork với kích thước mẫu và thông số tùy chỉnh](images/03-setup-artwork-modal.png) | ![Màn hình Artwork Editor sau khi khởi tạo từ đầu](images/04-editor-initial-blank-canvas.png) |
| Từ màn hình Artwork Library, Seller chọn 1 trong 3 phương thức khởi tạo (`New Artwork`, `Import PSD`, `Import Canva`). | Chọn 1 trong 7 kích thước mẫu POD chuẩn hoặc nhập trực tiếp `W × H` (`px`), bật/tắt khóa tỷ lệ (`Constrain proportions`) và chọn `Resolution` (`150–300 DPI`). Tự sửa `W`/`H` khác mẫu đang chọn sẽ tự bỏ chọn thẻ mẫu. | Bấm `Create layout` tạo Artwork mới (`Untitled artwork`) có sẵn `Page 1` và `Layout 1` trống đúng kích thước rồi mở thẳng vào Artwork Editor. |

### 4.2 Nhập từ tệp Photoshop (`Import PSD`)

| Bước 1: Tải lên tệp `.psd` | Bước 2: Đang tải & phân tích lớp (hoặc báo lỗi) | Bước 3: Xem danh sách lớp từ PSD |
|---|---|---|
| ![Hộp thoại tải lên tệp PSD](images/05-import-psd-upload-modal.png) | ![Trạng thái đang xử lý tệp PSD](images/06-import-psd-uploading-state.png) | ![Hộp thoại Import layers from PSD](images/08-import-psd-select-layers-modal.png) |
| Kéo thả hoặc bấm `Browse` để tải tệp `.psd` (tối đa `50 MB`); có sẵn liên kết xem hướng dẫn (`guidelines`) và tải tệp mẫu (`sample template`). | Hệ thống tải và phân tích cấu trúc lớp; nếu tệp hỏng, sai định dạng hoặc vượt dung lượng sẽ giữ nguyên hộp thoại và hiện thông báo lỗi `Import failed...`. | Hiển thị thông tin tệp kèm nút `Change file` để đổi tệp khác, tùy chọn `Select all layers`, ô `Search layer...` và danh sách lớp. |

| Bước 4: Chọn lớp & gán loại Element | Bước 5: Tìm kiếm lớp hoặc xử lý lớp lỗi | Bước 6: Hoàn tất nhập vào Artwork Editor |
|---|---|---|
| ![Chọn lớp và gán 1 trong 5 loại Element chuẩn](images/09-import-psd-assign-element-type.png) | ![Giữ nguyên số lớp đã chọn khi tìm kiếm không có kết quả](images/10-import-layers-search-no-result.png) | ![Artwork Editor hiển thị các lớp vừa nhập vào Layout 1](images/14-editor-imported-layout-result.png) |
| Mỗi lớp được chọn tự gợi ý loại Element và cho đổi trong 5 loại chuẩn (`Image Placeholder`, `Dynamic Image`, `Vector Placeholder`, `Dynamic Vector`, `Text`). | Khi tìm kiếm không ra kết quả (`No result found`), số lớp đã chọn trước đó vẫn giữ nguyên trên nút `Import <N> layers`. Nếu lớp được chọn có lỗi, hệ thống hiện báo lỗi ngay dưới dòng lớp đó và khóa nút `Import`. | Bấm `Import <N> layers` tạo Artwork theo đúng kích thước tệp gốc với các lớp đã đặt vào `Layout 1` đúng vị trí và thứ tự, rồi mở Artwork Editor. |

### 4.3 Nhập thiết kế từ Canva (`Import Canva`)

| Bước 1: Kết nối tài khoản Canva (OAuth) | Bước 2: Tìm và chọn thiết kế trên Canva | Bước 3: Chọn lớp & xử lý lỗi (nếu có) |
|---|---|---|
| ![Cửa sổ xác thực kết nối tài khoản Canva](images/canva-oauth-popup.png) | ![Hộp thoại Select design hiển thị danh sách thiết kế Canva](images/11-canva-select-design-modal.png) | ![Hộp thoại chọn lớp từ Canva và cảnh báo lỗi lớp](images/13-import-layers-inline-error.png) |
| Nếu chưa kết nối Canva (hoặc phiên hết hạn), hệ thống mở cửa sổ xác thực để Seller đăng nhập và cấp quyền đọc thiết kế. Nếu đã kết nối, đi thẳng sang Bước 2. | Tìm theo tên với `Search design...` và nhấp vào thiết kế cần nhập để hệ thống đọc cấu trúc lớp. | Dùng chung màn hình chọn lớp và gán 5 loại Element giống `Import PSD` (tiêu đề `Import layers from Canva`); bấm `Change file` quay lại `Select design`. Nếu lớp có lỗi định dạng, hiện thông báo lỗi ngay dưới lớp đó và khóa nút `Import`. |

## 5. Business Rules & Data

### 5.1 Thông số khởi tạo từ đầu (`Setup artwork`)
- **7 kích thước mẫu POD chuẩn (`Choose layout size`):**
  1. `T-Shirt (Full Front)`: `4500 × 5400 px`
  2. `T-Shirt (Left Chest)`: `1200 × 1200 px`
  3. `Hoodie (Front)`: `4500 × 4050 px`
  4. `Mug 11oz`: `2700 × 1050 px`
  5. `Phone Case`: `1800 × 3200 px`
  6. `Poster 18"×24"`: `5400 × 7200 px`
  7. `Sleeve Print`: `750 × 3600 px`
- **Kích thước tùy chỉnh & khóa tỷ lệ:** nhận số nguyên dương; khi bật `Constrain proportions`, đổi `W` tự tính lại `H` theo tỷ lệ hiện hành và ngược lại. Khi Seller sửa `W` hoặc `H` khác kích thước thẻ mẫu đang chọn, thẻ mẫu đó tự bỏ chọn.
- **Đơn vị và độ phân giải:** đơn vị lưu trữ và hiển thị chuẩn là `px` (khi tạo Layout có thể chọn đơn vị khác nhưng hệ thống tự quy đổi toàn bộ sang `px`); `Resolution (dpi)` mặc định `300 DPI` và giới hạn hợp lệ trong khoảng `150–300 DPI`. Thay đổi `DPI` không làm thay đổi giá trị `W` và `H` đã nhập.

### 5.2 Quy tắc nhập lớp từ PSD và Canva
- **Giới hạn tệp PSD:** chỉ nhận định dạng `.psd`, dung lượng tối đa `50 MB`.
- **5 loại Element hỗ trợ gán khi nhập:** `Image Placeholder`, `Dynamic Image`, `Vector Placeholder`, `Dynamic Vector` và `Text`. Khi tick chọn lớp, hệ thống tự điền loại Element gợi ý theo bản chất lớp gốc và cho Seller đổi lại trước khi nhập.
- **Bảo toàn lựa chọn khi tìm kiếm:** tìm kiếm trong `Search layer...` không làm mất các lớp đã tick chọn trước đó (kể cả khi kết quả tìm kiếm trống `No result found`); nút hành động luôn hiển thị đúng tổng số lớp đã chọn (`Import <N> layers`).
- **Chặn nhập khi còn lớp lỗi:** nếu có bất kỳ lớp nào đang chọn gặp lỗi định dạng hoặc dữ liệu, nút `Import` bị vô hiệu hóa cho tới khi Seller bỏ chọn hoặc đổi tệp khác.
- **Khởi tạo đầu ra:** sau khi bấm `Create layout` hoặc `Import <N> layers`, hệ thống luôn tạo Artwork mới kèm `Page 1` và `Layout 1`, giữ nguyên kích thước, vị trí và thứ tự lớp gốc (với PSD/Canva) rồi mở thẳng Artwork Editor.

### 5.3 Chuẩn hóa nhãn văn bản trên giao diện
- Thẻ tạo mới trên Artwork Library hiển thị `New Artwork` (thay cho `New Project` trên bản thiết kế mẫu).
- Hộp thoại chọn lớp của luồng Canva hiển thị tiêu đề `Import layers from Canva`.

## 6. Decisions

| Chủ đề | Quyết định |
|---|---|
| Bộ kích thước mẫu POD | Cung cấp đúng 7 kích thước mẫu POD chuẩn trong hộp thoại `Setup artwork`. |
| Đơn vị và giới hạn DPI | Đơn vị chuẩn là `px` (đơn vị khác chọn lúc tạo tự quy đổi sang `px`); `Resolution` mặc định `300 DPI` và giới hạn trong khoảng `150–300 DPI`. |
| Dung lượng tối đa tệp PSD | Tối đa `50 MB` cho mỗi tệp `.psd`. |
| 5 loại Element khi nhập lớp | Gồm `Image Placeholder`, `Dynamic Image`, `Vector Placeholder`, `Dynamic Vector` và `Text`. |
| Giữ trạng thái chọn khi tìm kiếm lớp | Không reset các lớp đã chọn khi gõ từ khóa tìm kiếm trong hộp thoại nhập lớp. |

## 7. References

- **Tổng quan phân hệ Artwork:** [SPEC/artwork/overview.md](../overview.md)
- **Quản lý Thư viện Artwork:** [SPEC/artwork/manage-artwork/product-spec.md](../manage-artwork/product-spec.md)
- **Tài liệu nền tảng:** [FEATURE-MAP.md](../../../FEATURE-MAP.md) · [CONTEXT.md](../../../CONTEXT.md) · [USER-JOURNEYS.md](../../../USER-JOURNEYS.md)
