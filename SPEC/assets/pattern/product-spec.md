# Đặc tả sản phẩm — Pattern Library

- **Tính năng:** Pattern Library (`2.5` trong [FEATURE-MAP.md](../../../FEATURE-MAP.md))
- **Đối tượng sử dụng:** Seller
- **Trạng thái:** `production`
- **Cập nhật:** 2026-12-05
- **Thiết kế Figma:** [Assets — Pattern](https://www.figma.com/design/9f4oWRX4aKV7M1oQcDF4jv/Assets?node-id=1609-53320&m=dev)

## 1. Overview

Pattern Library là nơi Seller lưu trữ và quản lý các mẫu ảnh họa tiết lặp và chất liệu nền (`PNG`, `JPG`, `WebP`) dùng để tô nền thiết kế (`Layout Background`) hoặc tô chữ và hình (`Pattern Fill`) trong Artwork Editor, đồng thời mở thành lựa chọn họa tiết cho Buyer trong Campaign. Phân hệ kế thừa kiến trúc 3 tầng (`Library → Collection → Pattern`) và toàn bộ thao tác chuẩn từ [Clipart Library](../clipart/product-spec.md).

**Phạm vi triển khai:**
- [x] Tạo mới và quản lý: Libraries, Collections và Pattern Items.
- [x] Tải lên ảnh họa tiết qua menu thêm mới hoặc kéo thả (tệp lẻ, thư mục hoặc hỗn hợp) cho Library và Collection.
- [x] Hiển thị ảnh Pattern luôn fill trong khung hình và kéo thả sắp xếp thứ tự (`Reorder`) cho Pattern Item.
- [x] Đổi tên (`Rename`), nhân bản (`Duplicate`) và xóa bảo vệ theo Campaign (`Delete`) cho Library, Collection và Pattern Item.
- [x] Di chuyển (`Move`), đổi Thumbnail (`Change thumbnail`), chọn nhiều thao tác hàng loạt (`Multiselect`) và xem thông tin chi tiết (`Info Panel`) cho Collection và Pattern Item.
- [x] Quản lý Tag và xem danh sách Campaign sử dụng cho Collection.
- [x] Thay thế tệp ảnh họa tiết gốc (`Replace`) cho Pattern Item.
- [x] Tìm kiếm đa tầng theo ngữ cảnh cho Library, Collection và Pattern Item.
- [x] Đồng bộ thay đổi (`Changed → Sync`) cho Collection đang gắn với Campaign.

## 2. Context & Usecases

Các sản phẩm cá nhân hóa thường dùng họa tiết da báo, vân gỗ, kẻ sọc Giáng sinh, hoa nhí hoặc nhũ kim tuyến để phủ nền hoặc tô bên trong chữ cái lớn. Seller cần quản lý riêng kho họa tiết theo mùa vụ để tái sử dụng nhanh và nhìn rõ bề mặt vân họa tiết trước khi gắn vào thiết kế.

Các tình huống sử dụng chính:
- **Gắn bộ họa tiết cho chữ cái cá nhân hóa:** Seller tạo Collection `Leopard & Plaid` gồm 15 mẫu họa tiết rồi gắn vào chế độ `Pattern Fill` của Textbox để Buyer tự chọn họa tiết chữ trên Storefront.
- **Đổi nhanh nền sản phẩm theo mùa lễ:** Seller gắn một Pattern Collection vào `Layout Background` để Buyer chọn nền phù hợp cho cốc hoặc tranh canvas.
- **Nâng độ phân giải mẫu họa tiết:** Khi có bản ảnh vân sắc nét hơn, Seller dùng `Replace` trên Pattern Item cũ để nâng chất lượng in ấn cho mọi Campaign đang dùng rồi bấm `Sync`.

## 3. Expected Results

Sau khi sử dụng Pattern Library, Seller có được:
- Kho ảnh họa tiết hiển thị fill kín khung hình, phân loại rõ theo 3 tầng.
- Các Pattern Collection sẵn sàng gắn làm `Layout Background` hoặc `Pattern Fill` (cho Text, Vector, Shape) trong Artwork Editor và xuất hiện thành ô chọn swatch trên Storefront.
- Các cập nhật họa tiết được đẩy đồng bộ sang Campaign đang chạy khi Seller bấm `Sync`.

## 4. Userflows

### 4.1 Tạo mới và quản lý Pattern

Toàn bộ luồng tạo mới Library (chuyển thẳng vào Library rỗng), tạo Collection và tải lên hỗn hợp, chọn nhiều (`Multiselect`), tìm kiếm đa tầng, quản lý Tag, xóa bảo vệ theo Campaign và đồng bộ `Sync` áp dụng giống [Clipart Library](../clipart/product-spec.md).

| Tầng 1: Trang danh sách Pattern Library | Tầng 2: Pattern Collection | Tầng 3: Pattern Item |
|---|---|---|
| ![Trang danh sách Pattern Library](images/01-pattern-library-list.png) | ![Danh sách Pattern Collection trong Library](images/02-pattern-collection-detail.png) | ![Danh sách Pattern Item trong Collection](images/03-pattern-items-grid.png) |
| Quản lý các Library gốc; tạo mới Library tự động chuyển thẳng vào Library rỗng. | Quản lý các Pattern Collection (bộ đếm `[N] patterns`); hỗ trợ tạo trống, tải tệp/thư mục, kéo thả hỗn hợp, quản lý Tag và bấm `Sync`. | Quản lý từng mẫu họa tiết trong Collection; hỗ trợ kéo thả đổi thứ tự (`Reorder`), đổi Thumbnail, `Replace` và bấm `Sync`. |

### 4.2 Hiển thị ảnh Pattern và thao tác cấp Pattern Item

| Trường hợp 1: Hiển thị ảnh Pattern & Thumbnail | Trường hợp 2: Thay thế tệp gốc (`Replace`) |
|---|---|
| ![Thẻ Pattern Item hiển thị ảnh họa tiết](images/07-component-pattern-item-card.png) | ![Menu thao tác cấp Pattern Item gồm Replace](images/08-component-pattern-item-action-menu.png) |
| Ảnh Pattern luôn fill trong khung hình. Thumbnail trên thẻ là hình hiển thị cho Buyer trên Storefront. | Chọn `Replace` để thay ảnh họa tiết mới mà vẫn giữ nguyên tên, Custom Thumbnail (nếu có) và các thiết kế đang dùng Pattern này. Nếu Collection đang gắn với Campaign, Collection hiện nhãn `Changed` để Seller bấm `Sync` cập nhật lên Storefront. |

## 5. Business Rules & Data

### 5.1 Định dạng tệp, dung lượng và giới hạn thao tác
- **Định dạng cho phép:** `PNG`, `JPG`, `WebP`.
- **Dung lượng tối đa:** `20 MB` cho mỗi tệp họa tiết.
- **Số lượng tải lên hàng loạt:** tối đa `200` tệp mỗi đợt; tự động lấy tên tệp bỏ phần mở rộng làm tên mặc định của Pattern Item.
- **Ảnh Custom Thumbnail:** chấp nhận ảnh raster (`PNG`, `JPG`, `WebP`) kèm cắt khung vuông.
- **Độ dài tên:** tên Library và Collection tối đa 100 ký tự; tên Pattern Item tối đa 255 ký tự; không để trống, cho phép trùng tên.
- **Di chuyển hàng loạt (`Move`):** tối đa `100` Pattern Items mỗi lần sang Collection khác trong cùng phân hệ Pattern.

### 5.2 Quy tắc hiển thị, sắp xếp và tác động hạ nguồn
- **Hiển thị fill khung hình (`Cover`):** khác với Clipart và Vector (căn giữa giữ khoảng đệm), ảnh Pattern luôn fill trong khung hình ở khung chính, Thumbnail trên thẻ và Info Panel.
- **Sắp xếp và kéo thả thứ tự:** hỗ trợ 3 kiểu sắp xếp chuẩn (`Recently created` mặc định, `Name A→Z`, `Name Z→A`) cùng kéo thả đổi thứ tự Pattern Items bên trong Collection.
- **Xóa mềm và hệ quả trên Artwork:** xóa Pattern thực hiện xóa mềm để bảo toàn dữ liệu đơn hàng cũ; khi đang gắn trong Campaign phải qua bước cảnh báo danh sách Campaign bị ảnh hưởng. Artwork mở lại có chứa Pattern đã xóa hiển thị khung caro rỗng trên Canvas và dấu hỏi kèm `Deleted from asset` trên Layer Panel.
- **Hành vi tại Storefront:** khi Buyer chọn một mẫu Pattern từ danh sách swatch, họa tiết phủ hoặc lặp trực tiếp lên vùng nền hoặc chữ tương ứng trên Live Preview.

### 5.3 Chuẩn hóa nhãn văn bản trên giao diện
- Breadcrumb hiển thị đúng phân hệ `Pattern > <Tên Library> > <Tên Collection>`.
- Ô tìm kiếm theo từng cấp hiển thị đúng phạm vi `pattern` (`Search library, collection, pattern...`, `Search collection, pattern...`, `Search pattern...`).
- Bộ đếm số lượng trên thẻ Pattern Collection hiển thị `[N] patterns` (`1 pattern` khi số lượng bằng 1).
- Thanh tiêu đề cấp Collection Detail luôn hiển thị đầy đủ nút `Sync`.

## 6. Decisions

| Chủ đề | Quyết định |
|---|---|
| Định dạng và dung lượng tệp Pattern | Hỗ trợ `PNG`, `JPG`, `WebP`, tối đa `20 MB`/tệp. |
| Quy cách hiển thị ảnh Pattern | Ảnh Pattern luôn fill trong khung hình ở mọi vị trí hiển thị. |
| Quy tắc kế thừa nhóm ELEMENTS | Dùng chung toàn bộ hành vi 3 tầng, tạo Collection, `Replace`, xóa bảo vệ Campaign và `Sync` trực tiếp từ Clipart. |

## 7. References

- **Tổng quan phân hệ Assets:** [SPEC/assets/overview.md](../overview.md)
- **Luồng chuẩn tham chiếu:** [SPEC/assets/clipart/product-spec.md](../clipart/product-spec.md)
- **Quy tắc hiển thị Thumbnail dùng chung:** [SPEC/assets/thumbnail/product-spec.md](../thumbnail/product-spec.md)
- **Tài liệu nền tảng:** [FEATURE-MAP.md](../../../FEATURE-MAP.md) · [CONTEXT.md](../../../CONTEXT.md) · [DOMAIN-MODEL.md](../../../DOMAIN-MODEL.md)
