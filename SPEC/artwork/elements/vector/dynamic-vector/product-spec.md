# Đặc tả sản phẩm — Dynamic Vector

- **Tính năng:** Dynamic Vector (`3.8.3.2` trong [FEATURE-MAP.md](../../../../../FEATURE-MAP.md))
- **Đối tượng sử dụng:** Seller (thiết kế và cấu hình) · Buyer (chọn mẫu Vector và tùy chọn đổi màu đơn sắc trên Storefront)
- **Trạng thái:** `production`
- **Cập nhật:** 2026-12-05
- **Thiết kế Figma:** [Create Artwork — Vector](https://www.figma.com/design/vcGwy2vzC6VpcVLoghRrOE/Create-Artwork?node-id=5124-158818&m=dev)

## 1. Overview

Dynamic Vector là công cụ đặt một vùng đồ họa vector động lên Canvas liên kết trực tiếp với một hoặc nhiều bộ sưu tập trong thư viện Vector, cho phép Buyer chọn biểu tượng, khung viền hoặc họa tiết vector sắc nét ở mọi kích thước in ngay trên Storefront. Khi chuyển sang chế độ màu đơn sắc, Seller có thể mở thêm quyền đổi màu từ thư viện màu để Buyer vừa chọn hình vừa phối màu hợp nền sản phẩm; khi tắt quyền cá nhân hóa, phần tử trở thành đồ họa vector tĩnh.

**Phạm vi triển khai:**
- [x] Khởi tạo vùng vector động tại tâm bố cục và mở ngay bảng chọn mẫu từ thư viện Vector.
- [x] Tìm kiếm và xem đa tầng theo thư viện, bộ sưu tập và từng mẫu vector kèm trạng thái trống rõ ràng, đổi mẫu hoặc gỡ mẫu nhanh trên Canvas.
- [x] Chuyển chế độ màu giữa giữ màu gốc và ép màu đơn sắc cho mọi mẫu vector, hỗ trợ chọn màu tự do hoặc lấy từ thư viện màu.
- [x] Mở cấu hình cá nhân hóa cho Buyer chọn mẫu vector từ các bộ sưu tập nguồn và tùy chọn đổi màu đơn sắc kèm kiểm thử trực tiếp trên Canvas.

## 2. Context & Usecases

Nhiều sản phẩm POD cá nhân hóa (khung hoa văn, cung hoàng đạo, biểu tượng thể thao, huy hiệu đơn sắc trên áo thun, cốc sứ hay bảng gỗ khắc) cần kho biểu tượng sắc nét có thể vừa cho Buyer chọn hình yêu thích vừa đổi sang tông màu tương phản với màu sản phẩm.

Các tình huống sử dụng chính:
- **Cho Buyer vừa chọn biểu tượng vừa đổi màu đơn sắc:** Seller thêm vùng vector động, chọn bộ khung viền từ thư viện Vector, chuyển sang chế độ màu đơn sắc, liên kết thư viện màu và bật quyền đổi màu để Buyer tự chọn cả khung lẫn màu trên Storefront.
- **Cho Buyer chọn hình minh họa vector giữ nguyên màu gốc:** Với các biểu tượng vector đa sắc không cần đổi màu, Seller giữ mặc định đủ màu, chọn các bộ sưu tập vector nguồn rồi thử chuyển mẫu trên khung xem trước.
- **Đặt biểu tượng vector tĩnh trang trí:** Seller chọn mẫu vector cần dùng và tắt quyền cá nhân hóa để đồ họa hiển thị cố định trên mọi đơn hàng.

## 3. Expected Results

Sau khi sử dụng Dynamic Vector, Seller có được:
- **Dựng được đa dạng sản phẩm đồ họa vector cá nhân hóa sắc nét:**
  - **Biểu tượng và khung viền đổi màu:** cho Buyer chọn cung hoàng đạo, họa tiết thể thao hoặc khung hoa văn và đổi sang bảng màu hợp áo, cốc, túi.
  - **Kho minh họa vector giữ nguyên màu gốc:** mở chọn nhiều bộ sưu tập vector đa sắc mà không lo vỡ nét khi phóng to in ấn.
  - **Chi tiết trang trí vector cố định:** khóa tĩnh các khung viền hoặc biểu trưng thương hiệu ngay trong cùng một công cụ.
- **Tái sử dụng trọn vẹn kho Vector Library và Color Library:** tìm kiếm đa tầng và xem trước nhanh toàn bộ mẫu trong từng bộ sưu tập ngay trong Editor.
- **Mở trải nghiệm chọn hình và đổi màu trực quan cho Buyer trên Storefront:** cấu hình đã kiểm thử trên Canvas, hỗ trợ `Shared Layer` và sẵn sàng sinh tùy chọn chọn mẫu vector (và chọn màu đơn sắc nếu bật) trong Campaign.

## 4. Userflows

### 4.1 Khởi tạo vùng vector động (`Dynamic Vector`) và chọn mẫu từ thư viện (`Choose vector`)

| Bước 1: Tạo vùng vector động & mở bảng chọn | Bước 2: Xem các bộ sưu tập (`Collection`) | Bước 3: Chọn mẫu vector đặt lên Canvas |
|---|---|---|
| ![Khởi tạo Dynamic Vector chưa liên kết và mở bảng Choose vector](../images/16-dynamic-vector-unlinked-choose-library.png) | ![Xem các Collection trong Vector Library với dải xem trước](../images/17-dynamic-vector-inside-library-collections.png) | ![Dynamic Vector sau khi liên kết mẫu kèm Change vector và Remove vector](../images/19-dynamic-vector-linked-on-canvas.png) |
| Từ mục vector (`Vector`) trên thanh công cụ bên trái bấm thêm vùng vector động (`Add Dynamic Vector`) để tạo khung chờ và tự mở bảng chọn mẫu (`Choose vector`). | Nhấp vào một thư viện (`Library`) để xem danh sách bộ sưu tập (`Collection`) kèm dải mẫu xem trước và nút xem tất cả (`View all`). | Nhấp hoặc kéo thả mẫu vector để đặt lên Canvas (giữ đúng tỷ lệ gốc); thanh công cụ nổi đổi thành đổi mẫu (`Change vector`) và gỡ mẫu (`Remove vector`). |

### 4.2 Tìm kiếm, đổi chế độ màu đơn sắc (`Single color`) và liên kết thư viện màu

| Nhánh 1: Tìm kiếm đa tầng & trạng thái trống | Nhánh 2: Chọn màu tự do (`Custom`) | Nhánh 3: Chọn màu từ thư viện (`Libraries`) |
|---|---|---|
| ![Tìm kiếm đa tầng với 4 thẻ lọc All, Library, Collection, Vector/Color](../images/12-vector-and-color-search-states.png) | ![Bảng Choose color tab Custom chọn màu tự do và Solid colors](../images/08-choose-color-panel-custom-picker.png) | ![Chọn màu từ Color Library trong tab Libraries áp trực tiếp lên Canvas](../images/11-choose-color-panel-inside-library.png) |
| Hỗ trợ 4 thẻ lọc (`All`, `Library`, `Collection`, `Vector`/`Color`) và trạng thái không có kết quả (`No result found`); khi chưa có thư viện nào hiện nút đi tới thư viện (`Go to library`). | Ở chế độ đơn sắc (`Single color`), chọn màu đơn sắc (`Solid`) tùy chỉnh kèm độ mờ và bảng màu sẵn. | Chuyển sang tab thư viện (`Libraries`) để chọn màu từ bộ sưu tập màu (`Color Collection`) làm nguồn cho quyền đổi màu của Buyer. |

### 4.3 Cấu hình cá nhân hóa (`Personalize`) và khung xem trước (`Buyer preview`)

| Nhánh 1: Chế độ đủ màu (`Full color`) | Nhánh 2: Chế độ đơn sắc (`Single color`) & bật đổi màu |
|---|---|
| ![Tab Personalize Dynamic Vector ở Full Color với Vector sources và Buyer preview](../images/21-personalize-dynamic-vector-full-color.png) | ![Tab Personalize Dynamic Vector ở Single Color bật Allow adjust color và Color sources](../images/22-personalize-dynamic-vector-single-color.png) |
| Bật cá nhân hóa vector (`Personalize vector`), tích chọn 1 hoặc nhiều bộ sưu tập nguồn (`Vector sources`, tối thiểu `1` bộ; có nút con mắt xem trước). Khi đang ở đủ màu (`Full color`), công tắc đổi màu (`Allow adjust color`) bị khóa kèm gợi ý chuyển sang đơn sắc. | Khi ở đơn sắc (`Single color`), bật đổi màu (`Allow adjust color`) để chọn nguồn màu (`Color sources`, nếu đang dùng màu tự do sẽ hiện nút `Choose color` liên kết thư viện màu). Khung xem trước (`Buyer preview`) hiển thị đồng thời cả phần chọn mẫu vector lẫn bảng chọn màu. |

## 5. Business Rules & Data

### 5.1 Quy tắc liên kết `Vector Library` và chế độ màu `Full Color` / `Single Color`
- **Định dạng nguồn:** thừa hưởng toàn bộ mẫu Vector hợp lệ trong `Assets > Vector` (`.svg`, `.eps`, tối đa `20 MB`/tệp).
- **Chuyển `Single Color` cho mọi Vector:** mọi mẫu Vector (kể cả `.svg` nhiều màu gốc) đều chuyển được sang `Single color` (mặc định Đen); nếu tệp `.svg` có chứa ảnh bitmap nhúng, chỉ tô lại phần nét/hình vector và giữ nguyên ảnh bitmap.
- **Bảo toàn cấu hình khi đổi chế độ màu:** khi chuyển từ `Single color` sang `Full color`, Vector hiện lại màu gốc và tạm khóa `Allow adjust color`; khi chuyển lại về `Single color`, hệ thống khôi phục đúng màu đơn sắc và liên kết `Color Library` trước đó.
- **Cộng dồn độ trong suốt:** độ đậm hiển thị cuối cùng trên Canvas bằng `Layer Opacity (Appearances) × Color Fill Opacity`.
- **Chỉ hỗ trợ màu `Solid`:** bảng `Choose color` chỉ hỗ trợ màu đơn sắc `Solid` (chưa hỗ trợ `Gradient`).

### 5.2 Quy tắc `Tab: Personalize` và ánh xạ sang Option cho Buyer
- **Ràng buộc tối thiểu ở `Vector sources`:** khi `Personalize vector` đang bật, không cho bỏ chọn Collection cuối cùng trong `Vector sources` (luôn còn ít nhất `1` Collection). Khi tắt `Personalize vector`, ẩn `Vector sources`, `Allow adjust color` và `Buyer preview` (phần tử trở thành Vector tĩnh trên Storefront).
- **Điều kiện bật `Allow adjust color`:** mở khóa ngay khi phần tử ở `Single color` và `Personalize vector` đang bật; nếu chưa chọn màu từ `Color Library`, hiển thị lời nhắc kèm nút `Choose color` để chọn thư viện màu.

| Cài đặt trong `Tab: Personalize` | Tùy chọn tương ứng sinh ra cho Buyer trên Storefront |
|---|---|
| **`Personalize vector`** (ON) | Tạo `1` tùy chọn chọn mẫu Vector (`Vector Swatch` / `Dropdown`) với bộ giá trị lấy từ các `Vector Collection` trong `Vector sources` để Buyer thay đổi hình vector trên Storefront. |
| **`Allow adjust color`** (ON, ở `Single color`) | Tạo thêm `1` tùy chọn chọn màu (`Color Swatch`) với bộ màu `Solid` lấy từ các `Color Collection` trong `Color sources` để Buyer đổi màu đơn sắc cho mẫu Vector đã chọn. |

- **Hỗ trợ `Shared Layer`:** đồng bộ cấu hình cá nhân hóa giữa các Layout trong cùng một Page.

## 6. Decisions

| Chủ đề | Quyết định |
|---|---|
| Tách riêng khỏi `Vector Placeholder` | `Dynamic Vector` quản lý luồng chọn mẫu từ `Vector Library`; tách riêng với `Vector Placeholder` (luồng Buyer tự tải tệp vector cá nhân). |
| Chế độ `Single Color` cho mọi Vector | Cho phép chuyển mọi mẫu Vector (kể cả nhiều màu) sang `Single color` (mặc định Đen); giữ mặc định `Full color` khi vừa thêm mới. |
| Ràng buộc `Vector sources` | Luôn giữ tối thiểu `1` Collection được chọn khi `Personalize vector` đang bật. |
| Điều kiện mở khóa `Allow adjust color` | Mở khóa ngay khi ở chế độ `Single color`; hiển thị nút `Choose color` nếu chưa liên kết `Color Library`. Chỉ hỗ trợ màu `Solid`, chưa hỗ trợ `Gradient`. |

## 7. References

- **Tổng quan phân hệ:** [Tổng quan Elements](../../overview.md) · [Tổng quan Artwork](../../../overview.md)
- **Công cụ tải tệp vector liên quan:** [Vector Placeholder](../vector-placeholder/product-spec.md)
- **Thư viện tài nguyên liên kết:** [Vector Library](../../../../assets/vector/product-spec.md) · [Color Library](../../../../assets/color/product-spec.md)
- **Tài liệu nền tảng:** [FEATURE-MAP.md](../../../../../FEATURE-MAP.md) · [CONTEXT.md](../../../../../CONTEXT.md) · [DOMAIN-MODEL.md](../../../../../DOMAIN-MODEL.md)
