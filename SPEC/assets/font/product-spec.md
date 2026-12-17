# Đặc tả sản phẩm — Font Library

- **Tính năng:** Font Library (`2.4` trong [FEATURE-MAP.md](../../../FEATURE-MAP.md))
- **Đối tượng sử dụng:** Seller
- **Trạng thái:** `production`
- **Cập nhật:** 2026-12-05
- **Thiết kế Figma:** [Assets — Font](https://www.figma.com/design/9f4oWRX4aKV7M1oQcDF4jv/Assets?node-id=1490-47124&m=dev)

## 1. Overview

Font Library là nơi Seller tải lên và quản lý các bộ phông chữ (`.ttf`, `.otf`) dùng cho công cụ Textbox, Special Text trong Artwork Editor và làm danh sách lựa chọn phông chữ cá nhân hóa trong Campaign. Phân hệ kế thừa kiến trúc 3 tầng (`Library → Collection → Font`) và các cơ chế quản lý chung từ [Clipart Library](../clipart/product-spec.md).

**Phạm vi triển khai:**
- [x] Tạo mới và quản lý: Libraries, Collections và Font Items.
- [x] Tải lên tệp `.ttf`/`.otf` qua menu thêm mới hoặc kéo thả (tệp lẻ, thư mục hoặc hỗn hợp) cho Library và Collection.
- [x] Hiển thị mẫu chữ xem trước `Aa` theo đúng phông chữ của từng tệp cho Font Item.
- [x] Kéo thả sắp xếp lại thứ tự (`Reorder`) cho Font Item trong Collection.
- [x] Đổi tên (`Rename`), nhân bản (`Duplicate`) và xóa bảo vệ theo Campaign (`Delete`) cho Library, Collection và Font Item.
- [x] Di chuyển (`Move`), đổi Thumbnail (`Change thumbnail`), chọn nhiều thao tác hàng loạt (`Multiselect`) và xem thông tin chi tiết (`Info Panel`) cho Collection và Font Item.
- [x] Quản lý Tag và xem danh sách Campaign sử dụng cho Collection.
- [x] Thay thế tệp phông chữ gốc (`Replace`) cho Font Item.
- [x] Tìm kiếm đa tầng theo ngữ cảnh cho Library, Collection và Font Item.
- [x] Đồng bộ thay đổi (`Changed → Sync`) cho Collection đang gắn với Campaign.

## 2. Context & Usecases

Mỗi phong cách sản phẩm POD (thư pháp quà tặng, cổ điển, hoạt hình trẻ em, tối giản) đòi hỏi bộ phông chữ riêng, đồng thời phông chữ phải tương thích tuyệt đối với máy chủ tạo Printfile để sản phẩm in ra khớp với bản Live Preview Buyer đã xem.

Các tình huống sử dụng chính:
- **Phân nhóm phông chữ theo phong cách:** Seller gom phông viết tay vào Collection `Script Fonts` và phông in đậm vào Collection `Bold Display` để gắn nhanh vào Textbox trên nhiều Artwork.
- **Chủ động thứ tự phông chữ hiển thị cho Buyer:** Seller kéo thả sắp xếp các phông bán chạy nhất lên đầu Collection để chúng xuất hiện đầu tiên trong danh sách chọn trên Storefront.
- **Cập nhật phiên bản phông chữ đầy đủ ký tự:** Khi mua bản phông mới có thêm dấu hoặc ký tự đặc biệt, Seller dùng `Replace` để thay tệp `.ttf`/`.otf` mới mà không làm hỏng thiết kế cũ rồi bấm `Sync`.

## 3. Expected Results

Sau khi sử dụng Font Library, Seller có được:
- Kho phông chữ chuẩn in ấn (`.ttf`, `.otf`) hiển thị trực quan bằng chính kiểu chữ của từng phông (`Aa`).
- Các Font Collection sẵn sàng gắn vào Textbox và Special Text trong Artwork Editor và mở thành lựa chọn phông chữ cho Buyer trên Storefront.
- Thứ tự hiển thị và các cập nhật phông chữ được đồng bộ chính xác sang Campaign đang chạy khi Seller bấm `Sync`.

## 4. Userflows

### 4.1 Tạo mới và quản lý Font

Toàn bộ luồng tạo mới Library (chuyển thẳng vào Library rỗng), tạo Collection và tải lên hỗn hợp, chọn nhiều (`Multiselect`), tìm kiếm đa tầng, quản lý Tag, xóa bảo vệ theo Campaign và đồng bộ `Sync` áp dụng giống [Clipart Library](../clipart/product-spec.md).

| Tầng 1: Trang danh sách Font Library | Tầng 2: Font Collection | Tầng 3: Font Item (Xem trước `Aa`) |
|---|---|---|
| ![Trang danh sách Font Library](images/01-font-library-list.png) | ![Danh sách Font Collection trong Library](images/02-font-collection-list.png) | ![Danh sách Font Item hiển thị mẫu chữ Aa](images/03-font-items-preview.png) |
| Quản lý các Library gốc; tạo mới Library tự động chuyển thẳng vào Library rỗng. | Quản lý các Font Collection (bộ đếm `[N] fonts`); hỗ trợ tạo trống, tải tệp/thư mục, kéo thả hỗn hợp, quản lý Tag và bấm `Sync`. | Mỗi thẻ nạp động tệp phông để hiển thị cặp ký tự `Aa` bằng chính kiểu chữ đó; hỗ trợ kéo thả đổi thứ tự hiển thị, đổi Thumbnail, `Replace` và bấm `Sync`. |

### 4.2 Xem trước phông chữ và thao tác ở cấp Font Item

| Trường hợp 1: Hiển thị mẫu chữ `Aa` & Thumbnail | Trường hợp 2: Thay tệp phông gốc (`Replace`) |
|---|---|
| ![Thẻ Font Item với chữ mẫu Aa và Thumbnail](images/08-font-item-card-aa-preview.png) | ![Menu thao tác cấp Font Item gồm Replace](images/09-font-item-context-menu.png) |
| Khung chính hiển thị `Aa` bằng chính phông chữ của tệp; nếu tệp phông bị lỗi không đọc được, hiển thị trạng thái dự phòng `FONT` kèm `Preview unavailable`. Thumbnail trên thẻ hiển thị `Aa` mặc định hoặc Custom Thumbnail do Seller tải lên. | Chọn `Replace` để thay tệp phông `.ttf` hoặc `.otf` mới mà vẫn giữ nguyên tên, thứ tự, Custom Thumbnail (nếu có) và các thiết kế đang dùng phông này. Chữ mẫu `Aa` tự cập nhật theo phông mới; nếu Collection đang gắn với Campaign, Collection hiện nhãn `Changed` để Seller bấm `Sync` cập nhật lên Storefront. |

## 5. Business Rules & Data

### 5.1 Định dạng tệp, giới hạn tải lên và đặt tên
- **Định dạng cho phép tải lên:** chỉ nhận `.ttf` và `.otf` (chặn `.woff` và `.woff2` khi tải lên để đảm bảo tương thích khi tạo Printfile trên máy chủ). Trình xem trước trên web vẫn hỗ trợ hiển thị `.ttf`, `.otf`, `.woff`, `.woff2` đối với dữ liệu cũ nếu có.
- **Dung lượng tối đa:** `10 MB` cho mỗi tệp phông chữ.
- **Số lượng tối đa mỗi đợt tải lên:** `200` tệp mỗi lần; nếu vượt quá sẽ từ chối kèm thông báo `You can upload up to 200 files at a time.`
- **Tên mặc định khi tải lên:** tự động lấy tên tệp gốc bỏ phần mở rộng (ví dụ `Roboto - Regular.ttf` tạo Font Item tên `Roboto - Regular`).
- **Độ dài tên:** tên Library và Collection tối đa 100 ký tự; tên Font Item tối đa 255 ký tự; không để trống (nếu xóa trắng khi sửa tên sẽ hoàn tác về tên cũ), cho phép trùng tên.
- **Ảnh Custom Thumbnail:** khi dùng `Change thumbnail`, chấp nhận ảnh raster (`PNG`, `JPG`, `WebP`) và cắt theo tỷ lệ vuông `1:1`.

### 5.2 Sắp xếp, kéo thả thứ tự và xóa dữ liệu
- **Sắp xếp và đổi thứ tự (`Reorder`):** ngoài 3 kiểu sắp xếp chuẩn (`Recently created` mặc định, `Name A→Z`, `Name Z→A`), cấp Font Item hỗ trợ kéo thả đổi thứ tự hiển thị và tự động lưu lại.
- **Xóa mềm và hệ quả trên Artwork:** xóa Font thực hiện xóa mềm để không làm hỏng dữ liệu đơn hàng cũ đã đặt; khi xóa Font đang gắn trong Campaign phải qua bước cảnh báo danh sách Campaign bị ảnh hưởng. Artwork mở lại có chứa Font đã xóa hiển thị trạng thái thiếu tài nguyên `Deleted from asset`.
- **Đồng bộ `Sync`:** hỗ trợ bấm `Sync` trực tiếp ở cả cấp Library và cấp Collection để đẩy thay đổi sang toàn bộ Campaign liên quan.

### 5.3 Chuẩn hóa nhãn văn bản trên giao diện
- Bộ đếm số lượng trên thẻ Font Collection hiển thị `[N] fonts` (`1 font` khi số lượng bằng 1, không dùng từ `typographies`).
- Ô tìm kiếm theo từng cấp hiển thị đúng phạm vi `font`.

## 6. Decisions

| Chủ đề | Quyết định |
|---|---|
| Định dạng tải lên của Font | Chỉ chấp nhận `.ttf` và `.otf`, tối đa `10 MB`/tệp (chặn `.woff`/`.woff2` lúc tải lên để đảm bảo xuất Printfile). |
| Nhãn đếm số lượng Collection | Luôn hiển thị `[N] fonts` (`1 font` khi bằng 1), bỏ từ `typographies`. |
| Cơ chế hiển thị mẫu phông | Tự động kết xuất cặp ký tự `Aa` bằng chính phông chữ tải lên; hiển thị trạng thái dự phòng `Preview unavailable` nếu tệp lỗi. |
| Quy tắc kế thừa nhóm ELEMENTS | Dùng chung toàn bộ hành vi 3 tầng, tạo Collection, `Replace`, xóa bảo vệ Campaign và `Sync` trực tiếp từ Clipart. |

## 7. References

- **Tổng quan phân hệ Assets:** [SPEC/assets/overview.md](../overview.md)
- **Luồng chuẩn tham chiếu:** [SPEC/assets/clipart/product-spec.md](../clipart/product-spec.md)
- **Quy tắc hiển thị Thumbnail dùng chung:** [SPEC/assets/thumbnail/product-spec.md](../thumbnail/product-spec.md)
- **Công cụ Text trong Artwork Editor:** [Textbox](../../artwork/elements/text/textbox/product-spec.md) · [Special Text](../../artwork/elements/text/special-text/product-spec.md)
- **Tài liệu nền tảng:** [FEATURE-MAP.md](../../../FEATURE-MAP.md) · [CONTEXT.md](../../../CONTEXT.md) · [DOMAIN-MODEL.md](../../../DOMAIN-MODEL.md)
