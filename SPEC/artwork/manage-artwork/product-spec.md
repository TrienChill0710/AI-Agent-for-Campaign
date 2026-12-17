# Đặc tả sản phẩm — Quản lý Thư viện Artwork & Folder

- **Tính năng:** Quản lý Thư viện Artwork & Folder (`3.2` trong [FEATURE-MAP.md](../../../FEATURE-MAP.md))
- **Đối tượng sử dụng:** Seller
- **Trạng thái:** `production`
- **Cập nhật:** 2026-12-05
- **Thiết kế Figma:** [Create Artwork — Dashboard](https://www.figma.com/design/vcGwy2vzC6VpcVLoghRrOE/Create-Artwork)

## 1. Overview

Trang Artwork Library là trung tâm quản lý toàn bộ tệp Artwork và Folder của Seller. Từ đây, Seller khởi tạo Artwork mới, tìm kiếm, lọc, sắp xếp và tổ chức thiết kế theo cấu trúc Folder 1 cấp trước khi mở vào Artwork Editor hoặc đưa sang Campaign.

**Phạm vi triển khai:**
- [x] Chuyển đổi giữa thư viện cá nhân (`Your artworks`) và tab mẫu thiết kế (`Template` ở trạng thái `Coming soon...`).
- [x] Tìm kiếm theo tên, lọc theo loại (`All`, `Artwork`, `Folder`) và sắp xếp theo 4 tiêu chí cho Artwork và Folder.
- [x] Quản lý Artwork đơn lẻ qua menu thao tác: đổi tên trực tiếp (`Rename`), nhân bản (`Duplicate`), di chuyển vào Folder (`Move to folder`), đưa ra khỏi Folder (`Remove from folder`) và xóa (`Delete`).
- [x] Chọn nhiều Artwork để thao tác hàng loạt (`Move to folder`, `Duplicate`, `Delete`).
- [x] Quản lý Folder 1 cấp: tạo mới ngay trong luồng di chuyển, đổi tên trực tiếp (`Rename`), mở xem danh sách bên trong và xóa Folder kèm toàn bộ Artwork bên trong (`Delete`).

## 2. Context & Usecases

Khi cửa hàng vận hành hàng chục đến hàng trăm sản phẩm cá nhân hóa theo nhiều dịp lễ và chủ đề, danh sách thiết kế rất nhanh trở nên lộn xộn nếu chỉ để phẳng. Seller cần gom nhóm Artwork theo chiến dịch hoặc chủ đề, nhân bản nhanh các mẫu bán chạy để làm phiên bản mới và dọn dẹp các bản nháp cũ.

Các tình huống sử dụng chính:
- **Gom nhóm Artwork theo mùa vụ:** Seller chọn nhiều Artwork chủ đề Giáng sinh cùng lúc, tạo nhanh Folder `Christmas 2026` ngay trong hộp thoại `Move to Folder` và chuyển toàn bộ vào đó trong một lượt.
- **Mở chỉnh sửa hoặc đổi tên nhanh:** Seller nhấp vào Artwork để mở lại Artwork Editor chỉnh sửa tiếp, hoặc dùng `Rename` trực tiếp trên thẻ Artwork và thẻ Folder để cập nhật tên theo quy ước mới.
- **Nhân bản thiết kế bán chạy:** Seller dùng `Duplicate` trên một Artwork đã hoàn thiện bố cục để làm biến thể mới mà không làm thay đổi thiết kế gốc.
- **Tách Artwork khỏi Folder hoặc dọn dẹp:** Seller dùng `Remove from folder` để đưa một Artwork về trang danh sách Artwork mà không mất file, hoặc dùng `Delete` để xóa vĩnh viễn các bản nháp và Folder không còn dùng.

## 3. Expected Results

Sau khi sử dụng Artwork Library, Seller có được:
- Kho Artwork gọn gàng, phân nhóm rõ ràng theo Folder 1 cấp và dễ tìm lại theo tên, thời gian tạo hoặc lần xem gần nhất.
- Thao tác quản lý linh hoạt cho cả từng Artwork lẻ lẫn hàng loạt Artwork cùng lúc.
- Truy cập nhanh vào Artwork Editor hoặc chuyển sang 3 luồng khởi tạo Artwork mới từ đầu trang.

## 4. Userflows

### 4.1 Xem danh sách, tìm kiếm, lọc và sắp xếp

| Trường hợp 1: Màn hình chính & 3 thẻ khởi tạo | Trường hợp 2: Lọc theo loại & sắp xếp | Trường hợp 3: Không có kết quả & Tab Template |
|---|---|---|
| ![Màn hình chính Artwork Library](images/01-dashboard-overview.png) | ![Menu sắp xếp Sort by và bộ lọc Type](images/02-filter-and-sort-dropdowns.png) | ![Tìm kiếm không có kết quả](images/04-search-no-result.png) |
| Tại trang danh sách Artwork hiển thị thanh chuyển tab (`Your artworks` / `Template`), 3 thẻ khởi tạo Artwork và lưới Artwork cùng Folder. Nhấp vào Artwork mở Artwork Editor; nhấp vào Folder mở danh sách bên trong. | Hỗ trợ sắp xếp theo 4 tiêu chí (`Alphabetical A → Z` mặc định, `Alphabetical Z → A`, `Date created`, `Last viewed`) và lọc theo loại (`All`, `Artwork`, `Folder`). | Tìm kiếm khớp một phần theo tên trong phạm vi hiện tại (không phân biệt hoa thường); không khớp hiện `No result found`. Tab `Template` hiện trạng thái `Coming soon...`. |

| Trường hợp 4: Trạng thái sau khi lọc/sắp xếp | Trường hợp 5: Tab Template (`Coming soon...`) |
|---|---|
| ![Danh sách sau khi áp dụng lọc và sắp xếp](images/03-filtered-and-sorted-grid.png) | ![Màn hình tab Template Coming soon](images/26-template-tab-coming-soon.png) |
| Lưới cập nhật tức thời theo điều kiện lọc và sắp xếp đang chọn. | Chuyển sang tab `Template` ẩn 3 thẻ khởi tạo và danh sách `Recent`, hiển thị trạng thái chờ triển khai. |

### 4.2 Chọn nhiều và thao tác hàng loạt trên Artwork

| Bước 1: Chọn Artwork & mở thanh công cụ nổi | Bước 2: Mở hộp thoại `Move to Folder` | Bước 3: Tạo Folder mới & tự động chọn |
|---|---|---|
| ![Chọn Artwork và hiển thị thanh công cụ nổi dưới đáy](images/07-card-selected-bottom-toolbar.png) | ![Hộp thoại Move to Folder khi chọn đích](images/09-move-to-folder-selected.png) | ![Folder mới tạo được tự động chọn sẵn](images/11-new-folder-auto-selected.png) |
| Chọn từ 1 Artwork trở lên qua ô chọn trên thẻ để bật thanh công cụ nổi hỗ trợ đủ 3 thao tác hàng loạt (`Move to folder`, `Duplicate`, `Delete`). Thẻ Folder không hỗ trợ chọn hàng loạt. | Hộp thoại liệt kê các Folder hiện có kèm số lượng Artwork; nút xác nhận chỉ bật khi đã chọn 1 Folder đích (hoặc hiện `No folder found` nếu chưa có Folder nào). | Bấm `+ Add new folder` mở hộp thoại `New folder`. Sau khi tạo xong, Folder mới hiện đầu danh sách và được tự động chọn sẵn để Seller bấm di chuyển ngay. |

| Nhánh 1: Phản hồi di chuyển thành công | Nhánh 2: Phản hồi di chuyển thất bại | Nhánh 3: Xác nhận xóa Artwork |
|---|---|---|
| ![Thông báo di chuyển thành công](images/13-move-success-toast.png) | ![Thông báo di chuyển thất bại](images/14-move-failed-toast.png) | ![Hộp thoại xác nhận xóa Artwork](images/15-delete-artwork-modal.png) |
| Hoàn tất di chuyển hiển thị thông báo `Move successful` và cập nhật lại lưới. | Khi có lỗi mạng hoặc hệ thống, hiển thị thông báo `Move failed...` để Seller thử lại. | Thao tác `Delete` luôn mở hộp thoại xác nhận xóa vĩnh viễn không thể hoàn tác. |

### 4.3 Thao tác trực tiếp trên từng Artwork và đổi tên tại chỗ

| Bước 1: Mở menu thao tác trên Artwork tại trang danh sách Artwork | Bước 2: Đổi tên trực tiếp (`Inline Rename`) |
|---|---|
| ![Menu thao tác trên Artwork Card tại trang danh sách Artwork](images/17-card-context-menu.png) | ![Đổi tên trực tiếp trên Artwork Card](images/18-card-inline-rename.png) |
| Menu trên Artwork tại trang danh sách Artwork gồm 4 thao tác: `Rename`, `Duplicate`, `Move to folder` và `Delete`. | Chọn `Rename` chuyển tên thẻ sang chế độ nhập trực tiếp; nhấn `Enter` hoặc nút xác nhận để lưu, nhấn `Escape` hoặc nhấp ra ngoài để hủy. Không cho lưu tên rỗng. |

### 4.4 Quản lý Folder và thao tác bên trong Folder

| Bước 1: Thao tác trên Folder Card | Bước 2: Xác nhận xóa Folder | Bước 3: Xem bên trong Folder |
|---|---|---|
| ![Menu thao tác trên Folder Card](images/20-folder-card-context-menu.png) | ![Hộp thoại xác nhận xóa Folder và toàn bộ Artwork bên trong](images/22-delete-folder-modal.png) | ![Giao diện bên trong Folder kèm Breadcrumb](images/23-inside-folder-view.png) |
| Thẻ Folder hỗ trợ `Rename` (sửa trực tiếp) và `Delete`. | Xóa Folder sẽ **xóa vĩnh viễn toàn bộ Artwork bên trong Folder đó** sau khi Seller xác nhận. | Vào bên trong Folder sẽ ẩn 3 thẻ khởi tạo và bộ lọc `Type` (do chỉ có 1 cấp Folder), hiển thị Breadcrumb `Artwork > <Tên Folder>` để quay lại trang danh sách Artwork. |

| Nhánh 1: Đưa Artwork ra khỏi Folder | Nhánh 2: Trạng thái Folder rỗng |
|---|---|
| ![Menu Artwork trong Folder có thêm Remove from folder](images/24-inside-folder-card-context-menu.png) | ![Trạng thái trống bên trong Folder](images/25-inside-folder-empty-state.png) |
| Menu của Artwork nằm trong Folder có thêm `Remove from folder` để đưa Artwork về lại trang danh sách Artwork mà không xóa file. | Khi Folder chưa có Artwork nào hoặc đã đưa hết ra ngoài, hiển thị trạng thái `This folder is empty`. |

## 5. Business Rules & Data

### 5.1 Cấu trúc Folder và hiển thị thẻ
- **Cấu trúc Folder phẳng 1 cấp:** chỉ hỗ trợ `Trang danh sách Artwork → Folder`, không hỗ trợ tạo thư mục con lồng nhau. Khi đang ở trong một Folder, hệ thống ẩn bộ lọc `Type` và không cho tạo Folder con hay di chuyển Folder khác vào trong.
- **Hiển thị Thumbnail Artwork:** khung xem trước trên Artwork Card giữ nguyên tỷ lệ khung hình (`aspect ratio`) và màu nền Canvas của Artwork đó.
- **Hiển thị thông tin phụ trên thẻ:** trên lưới chính, cả Artwork Card và Folder Card đều hiển thị thời gian chỉnh sửa gần nhất (`Edited <time> ago`). Bên trong hộp thoại `Move to Folder`, mỗi dòng Folder hiển thị số lượng Artwork đang chứa (`<N> artworks`).

### 5.2 Quy tắc tìm kiếm, sắp xếp, nhân bản và xóa
- **Sắp xếp mặc định:** `Alphabetical (A → Z)` khi mở trang; hỗ trợ thêm `Alphabetical (Z → A)`, `Date created` và `Last viewed`.
- **Bộ lọc loại (`Type`):** mặc định `All` (hiển thị cả Artwork và Folder); hỗ trợ lọc riêng `Artwork` hoặc `Folder` khi đứng tại trang danh sách Artwork.
- **Nhân bản (`Duplicate`):** tạo bản sao độc lập cùng vị trí hiện tại (tại trang danh sách Artwork hoặc cùng Folder), đặt tên `<Tên gốc> (Copy)` và tự tăng số thứ tự `<Tên gốc> (Copy 1)`, `<Tên gốc> (Copy 2)`... nếu trùng tên.
- **Chọn nhiều (`Multiselect`):** chỉ áp dụng cho Artwork Card (`>= 1` Artwork bật thanh thao tác hàng loạt gồm `Move to folder`, `Duplicate`, `Delete`). Folder Card không có ô chọn hàng loạt.
- **Xóa Folder:** xóa vĩnh viễn cả Folder và toàn bộ Artwork nằm bên trong, không thể hoàn tác.

### 5.3 Chuẩn hóa nhãn văn bản trên giao diện
Thay thế toàn bộ chữ `Project` cũ trên bản thiết kế mẫu bằng thuật ngữ chuẩn **`Artwork`**:
- Tab đầu trang: `Your artworks` (thay cho `Your projects`).
- Thẻ khởi tạo đầu tiên: `New Artwork` (thay cho `New Project`).
- Ô tìm kiếm: `Search artworks...` (thay cho `Search projects...`).
- Tùy chọn bộ lọc `Type`: `Artwork` (thay cho `Project`).
- Bộ đếm trong hộp thoại `Move to Folder`: `<N> artworks` (thay cho `Projects`).
- Tiêu đề hộp thoại xóa Artwork: `Delete this artwork?` (thay cho `Delete this project?`).

## 6. Decisions

| Chủ đề | Quyết định |
|---|---|
| Thuật ngữ & thanh chuyển tab đầu trang | Dùng `Artwork` thay cho `Project`; giữ 2 tab `Your artworks` và `Template` (`Coming soon...`). |
| Độ sâu thư mục | Chỉ hỗ trợ 1 cấp Folder (`Trang danh sách Artwork → Folder`), ẩn bộ lọc `Type` khi vào bên trong Folder. |
| Thông tin phụ trên thẻ | Lưới chính hiển thị `Edited <time> ago` cho cả Artwork và Folder; hộp thoại `Move to Folder` hiển thị số lượng `<N> artworks`. |
| Thao tác hàng loạt | Hỗ trợ đủ 3 thao tác (`Move to folder`, `Duplicate`, `Delete`) khi chọn từ 1 Artwork trở lên; không cho chọn hàng loạt Folder. |
| Quy tắc xóa Folder | Xóa Folder đồng thời xóa vĩnh viễn toàn bộ Artwork bên trong sau khi xác nhận. |

## 7. References

- **Tổng quan phân hệ Artwork:** [SPEC/artwork/overview.md](../overview.md)
- **Luồng khởi tạo & nhập Artwork:** [SPEC/artwork/create-artwork/product-spec.md](../create-artwork/product-spec.md)
- **Tài liệu nền tảng:** [FEATURE-MAP.md](../../../FEATURE-MAP.md) · [CONTEXT.md](../../../CONTEXT.md) · [USER-JOURNEYS.md](../../../USER-JOURNEYS.md)
