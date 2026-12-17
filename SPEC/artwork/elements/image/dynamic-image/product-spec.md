# Đặc tả sản phẩm — Dynamic Image

- **Tính năng:** Dynamic Image (`3.8.2.2` trong [FEATURE-MAP.md](../../../../../FEATURE-MAP.md))
- **Đối tượng sử dụng:** Seller (thiết kế và cấu hình) · Buyer (chọn Clipart từ các bộ ảnh cá nhân hóa trên Storefront)
- **Trạng thái:** `production`
- **Cập nhật:** 2026-12-05
- **Thiết kế Figma:** [Create Artwork — Image](https://www.figma.com/design/vcGwy2vzC6VpcVLoghRrOE/Create-Artwork)

## 1. Overview

Dynamic Image là công cụ đặt một vùng hình ảnh động lên Canvas liên kết trực tiếp với một hoặc nhiều bộ sưu tập hình ảnh trong thư viện Clipart, cho phép Buyer chọn hình minh họa mong muốn (giống thú cưng, kiểu tóc, trang phục, phụ kiện, phông nền) ngay trên Storefront. Khi tắt quyền cá nhân hóa (hoặc chèn trực tiếp ảnh từ thư viện hay kéo thả ảnh từ máy tính vào Canvas), phần tử hoạt động như hình ảnh tĩnh cố định.

**Phạm vi triển khai:**
- [x] Khởi tạo vùng ảnh động tại tâm bố cục và mở ngay bảng chọn hình từ thư viện Clipart.
- [x] Tìm kiếm và xem đa tầng theo thư viện, bộ sưu tập và từng hình Clipart kèm trạng thái trống rõ ràng, đổi mẫu hoặc gỡ mẫu nhanh trên Canvas.
- [x] Chỉnh sửa vị trí, kích thước, góc xoay, độ mờ và chế độ hòa trộn cùng hành vi cắt ẩn phần tràn viền bố cục.
- [x] Mở cấu hình cá nhân hóa cho phép chọn một hoặc nhiều bộ sưu tập nguồn, xem trước toàn bộ ảnh bên trong và kiểm thử bấm chọn trực tiếp trên Canvas.

## 2. Context & Usecases

Hầu hết sản phẩm POD cá nhân hóa nhân vật, gia đình, thú cưng hay cảnh quan đều cho phép Buyer tự ghép từng thành phần từ kho minh họa có sẵn của Seller. Seller cần gắn nhanh vùng ảnh với đúng các bộ sưu tập hình phù hợp, kiểm tra đầy đủ ảnh bên trong từng bộ và thử cảm giác chọn hình giống Buyer ngay trên Canvas.

Các tình huống sử dụng chính:
- **Mở vùng chọn hình từ nhiều bộ sưu tập:** Seller thêm vùng ảnh động, chọn ảnh mẫu đại diện từ bộ giống chó, sau đó sang phần cá nhân hóa tích thêm bộ giống mèo để Buyer chọn cả hai nhóm trên Storefront.
- **Đổi nhanh ảnh đại diện mà không làm lệch bố cục:** Seller bấm đổi hình ngay trên thanh công cụ nổi để thử một minh họa khác vào đúng vị trí và kích thước khung hiện có.
- **Chèn họa tiết hoặc phông nền cố định:** Seller chèn trực tiếp Clipart, kéo thả ảnh từ máy tính hoặc tắt quyền cá nhân hóa để hình ảnh hiển thị cố định trên mọi đơn hàng.

## 3. Expected Results

Sau khi sử dụng Dynamic Image, Seller có được:
- **Dựng được đa dạng sản phẩm cá nhân hóa ghép hình:**
  - **Nhân vật gia đình và cặp đôi:** tách riêng từng lớp kiểu tóc, màu da, trang phục, phụ kiện để Buyer tự ghép.
  - **Thú cưng và chủ đề theo bộ sưu tập:** gộp nhiều bộ giống chó, mèo hoặc biểu tượng theo mùa vào chung một vùng chọn gọn gàng.
  - **Phông nền và khung trang trí động hoặc tĩnh:** cho Buyer đổi cảnh nền hoặc khóa tĩnh khi dùng làm khung viền cố định.
- **Tái sử dụng trọn vẹn kho minh họa đã quản lý trong Clipart Library:** tìm kiếm nhanh theo nhiều tầng và xem trước ngay danh sách ảnh từng bộ mà không cần rời khỏi Editor.
- **Mở trải nghiệm chọn hình trực quan cho Buyer trên Storefront:** cấu hình đã kiểm thử trực tiếp trên Canvas, hỗ trợ `Shared Layer` và sẵn sàng sinh tùy chọn chọn ảnh tương ứng trong Campaign.

## 4. Userflows

### 4.1 Khởi tạo vùng ảnh động (`Dynamic Image`) và chọn hình (`Choose image`)

| Bước 1: Tạo vùng ảnh động & mở bảng chọn hình | Bước 2: Xem các bộ sưu tập (`Collection`) trong thư viện | Bước 3: Chọn hình (`Clipart`) điền lên Canvas |
|---|---|---|
| ![Dynamic Image chưa liên kết và panel Choose image](../images/15-dynamic-image-unlinked-and-choose-library.png) | ![Danh sách các Collection với dải 3 ảnh xem trước và View all](../images/16-dynamic-image-choose-inside-library.png) | ![Lưới Clipart trong Collection điền ảnh vào Dynamic Image](../images/17-dynamic-image-choose-inside-collection.png) |
| Từ mục ảnh (`Image`) trên thanh công cụ bên trái bấm thêm vùng ảnh động (`Add Dynamic Image`) để tạo khung chờ (`LINK YOUR CLIPART LIBRARY`) và tự mở bảng chọn hình (`Choose image`). | Nhấp vào một thư viện (`Library`) để xem các bộ sưu tập (`Collection`) kèm dải 3 ảnh xem trước và nút xem tất cả (`View all`). | Nhấp hoặc kéo thả hình để điền vào vùng ảnh động và tự động liên kết bộ sưu tập nguồn vào danh sách cá nhân hóa (`Clipart sources`). Thanh công cụ nổi đổi thành đổi ảnh (`Change image`) và gỡ ảnh (`Remove image`). |

### 4.2 Tìm kiếm đa tầng và trạng thái trống trong bảng chọn hình (`Choose image`)

| Nhánh 1: Tìm kiếm theo 4 thẻ lọc | Nhánh 2: Các trạng thái trống (`Empty States`) |
|---|---|
| ![Tìm kiếm với 4 thẻ lọc All, Library, Collection, Clipart và No result found](../images/19-dynamic-image-chooser-search-states.png) | ![Trạng thái trống khi chưa có Library, Library rỗng hoặc Collection rỗng](../images/20-dynamic-image-chooser-empty-states.png) |
| Tìm kiếm ở trang danh sách thư viện hỗ trợ 4 thẻ lọc (`All`, `Library`, `Collection`, `Clipart`); khi đã vào sâu trong thư viện hoặc bộ sưu tập sẽ lọc đúng trong phạm vi đó. Không khớp hiện thông báo trống (`No result found`). | Khi chưa có thư viện nào, bảng hiện nút mở nhanh sang thư viện (`Go to library ↗`); nút này không xuất hiện khi thư viện rỗng hoặc bộ sưu tập rỗng. |

### 4.3 Cấu hình cá nhân hóa (`Personalize`), khung xem trước (`Buyer preview`) và hành vi Canvas

| Nhánh 1: Chưa chọn hình mẫu (`Empty State`) | Nhánh 2: Chọn bộ nguồn (`Clipart sources`) & xem trước | Nhánh 3: Hành vi chuẩn của ảnh trên Canvas |
|---|---|---|
| ![Trạng thái trống trên tab Personalize khi Dynamic Image chưa có ảnh](../images/25-dynamic-image-personalize-unlinked-empty.png) | ![Tab Personalize chọn Clipart sources kèm popover xem danh sách ảnh](../images/24-dynamic-image-personalize-multiple-collections.png) | ![4 hành vi chuẩn của phần tử ảnh trên Canvas](../images/28-canvas-image-behaviors-overview.png) |
| Nếu vùng ảnh chưa gắn hình mẫu, tab cá nhân hóa (`Personalize`) chưa mở khung xem trước mà hiển thị nút chọn hình (`Choose images`) để quay về tab thiết kế và mở bảng chọn. | Bật cá nhân hóa ảnh (`Personalize image`), tích chọn 1 hoặc nhiều bộ sưu tập nguồn (`Clipart sources`, có nút con mắt xem toàn bộ ảnh) và thử bấm đổi hình ngay trên khung xem trước (`Buyer preview`). | Phần ảnh kéo tràn rìa bố cục bị cắt ẩn theo viền nhưng vẫn giữ khung điều khiển; khi nội dung trượt khỏi khung nhìn, thanh nhắc (`Your content is out of view`) hiện nút đưa camera về lại (`Show`). |

## 5. Business Rules & Data

### 5.1 Quy tắc liên kết Clipart, đổi/gỡ ảnh và phân biệt ảnh tĩnh
- **Định dạng nguồn:** thừa hưởng toàn bộ Clipart hợp lệ trong `Assets > Clipart` (`PNG`, `JPG`, `WebP`, `SVG`, tối đa `20 MB`/tệp).
- **Tự liên kết Collection nguồn:** ngay khi chọn một Clipart để điền vào `Dynamic Image`, Collection chứa Clipart đó tự động được chọn trong `Clipart sources`.
- **Thao tác `Change image` và `Remove image`:** khi đã có ảnh, Floating Toolbar hiển thị cả `Change image` (mở lại `Choose image` để đổi ảnh mẫu) và `Remove image` (gỡ ảnh mẫu về trạng thái trống `LINK YOUR CLIPART LIBRARY` nhưng giữ nguyên vị trí, kích thước khung).
- **Ảnh tĩnh (`Static Clipart`):** chèn trực tiếp Clipart từ thư viện chung, kéo thả ảnh từ máy tính vào Canvas, hoặc tắt công tắc `Personalize image` trên `Dynamic Image` đều tạo thành hình ảnh tĩnh cố định trên Storefront.
- **Không giới hạn số lượng & `Shared Layer`:** Seller có thể đặt không giới hạn số lượng `Dynamic Image` trên cùng một Layout; mỗi phần tử liên kết `Clipart sources` độc lập và hỗ trợ `Shared Layer` giữa các Layout trong cùng Page.

### 5.2 Quy tắc `Tab: Personalize`, `Buyer preview` và sinh Option trong Campaign
- **Ánh xạ sang Option của Buyer:** khi bật `Personalize image` và có ít nhất `1` Collection trong `Clipart sources`, phần tử tạo `1` tùy chọn chọn hình ảnh (`Image Swatch` / `Dropdown`) chứa toàn bộ Clipart của các Collection đã chọn để Buyer thay đổi hình trên Storefront.
- **Cách hiển thị `Buyer preview` theo số lượng Collection:**
  - Chưa chọn Collection nào trong `Clipart sources`: cột chọn bên phải của `Buyer preview` để trống.
  - Chọn đúng `1` Collection: hiển thị thẳng lưới Clipart của Collection đó (ẩn thanh chuyển Collection để giảm thao tác thừa).
  - Chọn từ `2` Collection trở lên: hiển thị thanh chuyển giữa các Collection ở phía trên và lưới Clipart của Collection đang chọn ở phía dưới.
- **Kéo di chuyển `Buyer preview`:** Seller có thể nắm kéo thanh tiêu đề của thẻ `Buyer preview` để đặt ở vị trí thuận tiện trên Canvas.

## 6. Decisions

| Chủ đề | Quyết định |
|---|---|
| Tách riêng khỏi `Image Placeholder` | `Dynamic Image` quản lý luồng liên kết và chọn Clipart từ `Clipart Library`; tách riêng với `Image Placeholder` (luồng Buyer tự tải ảnh và áp hiệu ứng). |
| Nút CTA `Go to library ↗` trong `Choose image` | Chỉ hiển thị ở trạng thái trống khi chưa có Library nào; ẩn ở trạng thái Library rỗng và Collection rỗng. |
| Hiển thị `Buyer preview` theo số Collection | Chọn `1` Collection thì mở thẳng lưới Clipart (ẩn thanh chuyển); chọn từ `2` Collection trở lên mới hiện thanh chuyển Collection. |
| Chuyển thành ảnh tĩnh | Tắt công tắc `Personalize image` hoặc kéo thả ảnh từ máy tính vào Canvas sẽ tạo phần tử ảnh tĩnh không sinh Option trên Storefront. |

## 7. References

- **Tổng quan phân hệ:** [Tổng quan Elements](../../overview.md) · [Tổng quan Artwork](../../../overview.md)
- **Công cụ tải ảnh cá nhân liên quan:** [Image Placeholder](../image-placeholder/product-spec.md)
- **Thư viện Clipart liên kết:** [Clipart Library](../../../../assets/clipart/product-spec.md)
- **Tài liệu nền tảng:** [FEATURE-MAP.md](../../../../../FEATURE-MAP.md) · [CONTEXT.md](../../../../../CONTEXT.md) · [DOMAIN-MODEL.md](../../../../../DOMAIN-MODEL.md)
