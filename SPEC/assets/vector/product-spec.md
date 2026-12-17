# Đặc tả sản phẩm — Vector Library

- **Tính năng:** Vector Library (`2.3` trong [FEATURE-MAP.md](../../../FEATURE-MAP.md))
- **Đối tượng sử dụng:** Seller
- **Trạng thái:** `production`
- **Cập nhật:** 2026-12-05
- **Thiết kế Figma:** [Assets — Vector](https://www.figma.com/design/9f4oWRX4aKV7M1oQcDF4jv/Assets?node-id=1256-41487&m=dev)

## 1. Overview

Vector Library là nơi Seller lưu trữ và tổ chức đồ họa vector (`.svg`, `.eps`) dùng cho công cụ Dynamic Vector trong Artwork Editor và lựa chọn hình hoặc đổi màu cá nhân hóa trong Campaign. Phân hệ kế thừa toàn bộ cấu trúc 3 tầng (`Library → Collection → Vector`), cơ chế tìm kiếm, sắp xếp, tải lên, chọn nhiều, quản lý Tag, xóa bảo vệ theo Campaign và đồng bộ `Sync` từ [Clipart Library](../clipart/product-spec.md).

**Phạm vi triển khai:**
- [x] Tạo mới và quản lý: Libraries, Collections và Vector Items.
- [x] Tải lên qua menu thêm mới hoặc kéo thả (tệp lẻ, thư mục hoặc hỗn hợp) kèm kiểm tra cấu trúc XML/SVG cho Library và Collection.
- [x] Đổi tên (`Rename`), nhân bản (`Duplicate`) và xóa bảo vệ theo Campaign (`Delete`) cho Library, Collection và Vector Item.
- [x] Di chuyển (`Move`), đổi Thumbnail (`Change thumbnail`), chọn nhiều thao tác hàng loạt (`Multiselect`) và xem thông tin chi tiết (`Info Panel`) cho Collection và Vector Item.
- [x] Quản lý Tag và xem danh sách Campaign sử dụng cho Collection.
- [x] Thay thế tệp vector gốc (`Replace`) cho Vector Item.
- [x] Tìm kiếm đa tầng theo ngữ cảnh cho Library, Collection và Vector Item.
- [x] Đồng bộ thay đổi (`Changed → Sync`) cho Collection đang gắn với Campaign.

## 2. Context & Usecases

Khác với ảnh raster, đồ họa vector giữ sắc nét ở mọi kích thước in ấn và cho phép Buyer đổi màu trực tiếp trên Storefront (`Single Color` hoặc `Full Color`). Seller cần kho Vector tách biệt để quản lý biểu tượng, khung viền, hình cắt laser và họa tiết một màu tái sử dụng trên nhiều Artwork.

Các tình huống sử dụng chính:
- **Gắn bộ biểu tượng cho phép đổi màu:** Seller tải lên bộ 30 khung viền `.svg` vào một Vector Collection để Buyer vừa chọn khung vừa đổi màu khung trực tiếp trong Campaign.
- **Chuẩn hóa tệp `.eps` từ đội thiết kế:** Designer tải lên tệp `.eps` xuất từ Illustrator để dùng trực tiếp trong Artwork mà không cần chuyển đổi thủ công từng tệp.
- **Sửa nét vẽ không đứt liên kết:** Khi phát hiện một tệp `.svg` bị hở nét, Seller dùng `Replace` để thay tệp mới giữ nguyên liên kết với mọi Artwork và Campaign rồi bấm `Sync`.

## 3. Expected Results

Sau khi sử dụng Vector Library, Seller có được:
- Kho đồ họa vector an toàn (đã kiểm tra XML và loại bỏ mã kịch bản độc hại) phân loại rõ theo 3 tầng.
- Các Vector Collection sẵn sàng gắn vào Dynamic Vector trong Artwork Editor và sinh Customize Option chọn hình hoặc đổi màu trong Campaign.
- Các thay đổi trên Collection đang bán chỉ cập nhật ra Storefront khi Seller chủ động bấm `Sync`.

## 4. Userflows

### 4.1 Tạo mới và quản lý Vector

Toàn bộ luồng tạo mới Library (chuyển thẳng vào Library rỗng), tạo Collection và tải lên hỗn hợp, chọn nhiều (`Multiselect`), tìm kiếm đa tầng, quản lý Tag, xóa bảo vệ theo Campaign và đồng bộ `Sync` áp dụng giống [Clipart Library](../clipart/product-spec.md).

| Tầng 1: Trang danh sách Vector Library | Tầng 2: Vector Collection | Tầng 3: Vector Item |
|---|---|---|
| ![Trang danh sách Vector Library](images/01-vector-library-list.png) | ![Danh sách Vector Collection trong Library](images/02-vector-collection-detail.png) | ![Danh sách Vector Item trong Collection](images/03-vector-items-grid.png) |
| Quản lý các Library gốc; tạo mới Library tự động chuyển thẳng vào Library rỗng. Hỗ trợ đổi tên, nhân bản và xóa bảo vệ theo Campaign. | Quản lý các Collection trong Library; hỗ trợ tạo trống, `Upload files`/`Upload folders`, kéo thả hỗn hợp, quản lý Tag trong Info Panel và đồng bộ `Sync`. | Quản lý từng tệp vector trong Collection; hỗ trợ tải thêm tệp, đổi Thumbnail, thay tệp gốc (`Replace`), chọn nhiều và đồng bộ `Sync`. |

### 4.2 Thao tác đặc thù ở cấp Vector Item

| Bước 1: Mở menu thao tác cấp Vector Item | Bước 2: Xem trước Vector gốc và Custom Thumbnail |
|---|---|
| ![Menu thao tác cấp Vector Item gồm Replace](images/10-vector-item-context-menu.png) | ![Thẻ Vector Item hiển thị hình vector gốc và Thumbnail](images/11-vector-item-card-hover.png) |
| Chọn `Replace` để thay tệp `.svg` hoặc `.eps` mới mà vẫn giữ nguyên tên, Custom Thumbnail (nếu có) và các thiết kế đang dùng Vector này. Nếu Collection đang gắn với Campaign, Collection hiện nhãn `Changed` để Seller bấm `Sync` cập nhật lên Storefront. | Khung chính luôn giữ nguyên tỷ lệ và hiển thị nội dung đồ họa vector gốc; Thumbnail trên thẻ là hình hiển thị trên Storefront (mặc định theo vector gốc hoặc theo Custom Thumbnail). |

## 5. Business Rules & Data

### 5.1 Định dạng tệp, dung lượng và bảo mật
- **Định dạng cho phép:** `.svg` và `.eps`.
- **Dung lượng tối đa:** `20 MB` cho mỗi tệp vector.
- **Kiểm tra và xử lý tệp:**
  - Tệp `.svg`: bắt buộc hợp lệ cấu trúc XML (có thẻ gốc `<svg>` hợp lệ); hệ thống tự động loại bỏ thẻ `<script>` và các thuộc tính sự kiện để ngăn mã độc khi hiển thị. Tệp hỏng cấu trúc bị từ chối kèm thông báo lỗi cụ thể.
  - Tệp `.eps`: nếu tệp có nhiều artboard, hệ thống lấy artboard đầu tiên.
- **Ảnh Custom Thumbnail:** khi dùng `Change thumbnail` cho Vector Collection hoặc Vector Item, chỉ chấp nhận ảnh raster (`PNG`, `JPG`, `WebP`), tối đa `10 MB`/tệp.

### 5.2 Quy tắc kế thừa và hành vi đặc thù
- **Đặt tên, sắp xếp và nhân bản:** áp dụng chung theo [Clipart Library](../clipart/product-spec.md) (tối đa 100 ký tự, không để trống, cho phép trùng tên; sắp xếp mặc định `Recently created`; nhân bản tạo `<Tên gốc> (Copy)` không kế thừa liên kết Campaign).
- **Hành vi `Replace`:** giữ nguyên tên và các thiết kế đang dùng Vector; tự cập nhật Thumbnail mặc định theo tệp mới nhưng giữ nguyên Custom Thumbnail nếu đã đặt. Nếu Collection đang gắn với Campaign, Collection hiện nhãn `Changed` để Seller bấm `Sync`.
- **Hệ quả xóa trên Artwork:** khi xóa Vector đang tham chiếu trong Artwork, Canvas hiển thị khung caro rỗng và Layer Panel hiển thị dấu hỏi kèm `Deleted from asset`.
- **Info Panel cấp Vector Item:** chỉ hiển thị Thumbnail, tên sửa trực tiếp, ngày tạo, ngày cập nhật và nút xóa (`Delete vector`), ẩn trường `Tags` và bộ đếm `Items`.

### 5.3 Chuẩn hóa nhãn văn bản trên giao diện
- Bộ đếm số lượng trên thẻ Vector Collection hiển thị `[N] vectors` (`1 vector` khi số lượng bằng 1).
- Breadcrumb hiển thị đúng phân hệ `Vector / <Tên Library> / <Tên Collection>`.
- Nút xóa ở đáy Info Panel cấp Item hiển thị `Delete vector`.

## 6. Decisions

| Chủ đề | Quyết định |
|---|---|
| Định dạng và dung lượng tệp Vector | Chỉ hỗ trợ tải lên `.svg` và `.eps`, tối đa `20 MB`/tệp (không hỗ trợ `.pdf`, `.ai`). |
| Xử lý tệp `.eps` nhiều artboard | Tự động lấy artboard đầu tiên khi nhập tệp `.eps` có nhiều artboard. |
| Bảo mật tệp `.svg` | Bắt buộc kiểm tra cấu trúc XML và loại bỏ mã kịch bản độc hại ngay khi tải lên. |
| Quy tắc kế thừa nhóm ELEMENTS | Dùng chung toàn bộ hành vi 3 tầng, tạo Collection, `Replace`, xóa bảo vệ Campaign và `Sync` trực tiếp từ Clipart. |

## 7. References

- **Tổng quan phân hệ Assets:** [SPEC/assets/overview.md](../overview.md)
- **Luồng chuẩn tham chiếu:** [SPEC/assets/clipart/product-spec.md](../clipart/product-spec.md)
- **Quy tắc hiển thị Thumbnail dùng chung:** [SPEC/assets/thumbnail/product-spec.md](../thumbnail/product-spec.md)
- **Công cụ Vector trong Artwork Editor:** [Vector Placeholder](../../artwork/elements/vector/vector-placeholder/product-spec.md) · [Dynamic Vector](../../artwork/elements/vector/dynamic-vector/product-spec.md)
- **Tài liệu nền tảng:** [FEATURE-MAP.md](../../../FEATURE-MAP.md) · [CONTEXT.md](../../../CONTEXT.md) · [DOMAIN-MODEL.md](../../../DOMAIN-MODEL.md)
