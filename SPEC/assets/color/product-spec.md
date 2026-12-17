# Đặc tả sản phẩm — Color Collection Library

- **Tính năng:** Color Collection Library (`2.6` trong [FEATURE-MAP.md](../../../FEATURE-MAP.md))
- **Đối tượng sử dụng:** Seller
- **Trạng thái:** `production`
- **Cập nhật:** 2026-12-05
- **Thiết kế Figma:** [Assets — Color](https://www.figma.com/design/9f4oWRX4aKV7M1oQcDF4jv/Assets?node-id=1534-56821&m=dev)

## 1. Overview

Color Collection Library là nơi Seller tạo và quản lý các bộ sưu tập màu đơn sắc (`Solid`) dùng khi thiết kế Artwork và làm danh sách lựa chọn màu cá nhân hóa trong Campaign (đổi màu chữ Textbox, đổi màu Vector hoặc nền). Phân hệ dùng chung kiến trúc 3 tầng (`Library → Collection → Color Swatch`) và thống nhất thuật ngữ `Collection` giống 4 thư viện khác thuộc nhóm ELEMENTS.

**Phạm vi triển khai:**
- [x] Tạo mới và quản lý: Libraries, Color Collections và Solid Color Swatches.
- [x] Tạo mới Color Collection và thêm hàng loạt Color Swatch bằng cùng một hộp thoại chọn màu (`Solid`-only) cho Collection và Color Swatch.
- [x] Sửa màu trực tiếp bằng Color Picker Popover và đổi tên trực tiếp tại nhãn cho Color Swatch.
- [x] Hiển thị tự động 1 đến 5 dải màu dọc trên thẻ đại diện cho Color Collection.
- [x] Đổi tên (`Rename`), nhân bản (`Duplicate`) và xóa bảo toàn giá trị màu (`Delete`) cho Library, Collection và Color Swatch.
- [x] Di chuyển (`Move`), đổi Thumbnail (`Change thumbnail`), chọn nhiều thao tác hàng loạt (`Multiselect`) và xem thông tin chi tiết (`Info Panel`) cho Collection và Color Swatch.
- [x] Quản lý Tag và xem danh sách Campaign sử dụng cho Collection.
- [x] Tìm kiếm đa tầng theo ngữ cảnh cho Library, Collection và Color Swatch.
- [x] Đồng bộ thay đổi (`Changed → Sync`) cho Collection đang gắn với Campaign.

## 2. Context & Usecases

Nhiều sản phẩm cá nhân hóa cần bảng màu chuẩn hóa theo tông da nhân vật, màu tóc, màu áo hoặc màu thương hiệu. Nếu Seller phải tự chọn lại từng mã HEX trên mỗi Artwork, màu sắc dễ bị lệch giữa các Campaign và mất nhiều thời gian bảo trì.

Các tình huống sử dụng chính:
- **Tạo bảng màu tông da và màu tóc dùng chung:** Seller tạo Collection `Skin Tones` gồm 8 màu đơn sắc, đặt tên dễ hiểu (`Light`, `Tan`, `Deep`...) và đổi nhãn đại diện cho từng màu để gắn vào nhiều Artwork nhân vật.
- **Mở rộng nhanh bảng màu cho sản phẩm đang bán:** Seller thêm 3 màu mới vào Collection `Holiday Colors` rồi bấm `Sync` để toàn bộ Campaign đang dùng Collection đó có thêm lựa chọn màu trên Storefront.
- **Dọn dẹp thư viện màu không làm hỏng Artwork cũ:** Khi xóa một bảng màu cũ không còn dùng cho Campaign mới, mọi chữ và hình đã tô màu trước đó trên các Artwork cũ vẫn giữ nguyên mã màu đã áp dụng.

## 3. Expected Results

Sau khi sử dụng Color Collection Library, Seller có được:
- Kho bảng màu `Solid` không giới hạn số Collection và số Swatch, tổ chức gọn theo 3 tầng.
- Các Color Collection sẵn sàng gắn vào Textbox, Special Text và Vector trong Artwork Editor để sinh Customize Option chọn màu cho Buyer.
- Quyền chỉnh sửa hoặc xóa màu an toàn mà không làm mất màu của các thiết kế đã tạo.

## 4. Userflows

### 4.1 Tạo mới và quản lý Color Library

| Tầng 1: Trang danh sách Color Library | Tầng 2: Color Collection | Tầng 3: Color Swatches |
|---|---|---|
| ![Trang danh sách Color Library](images/01-color-library-list.png) | ![Danh sách Color Collection trong Library](images/08-color-library-palettes.png) | ![Danh sách Color Swatches trong Collection](images/02-color-collection-detail.png) |
| Quản lý các Library gốc; tạo mới Library tự động chuyển thẳng vào Library rỗng. Hỗ trợ `Rename`, `Duplicate` và `Delete`. | Hiển thị các Color Collection theo bố cục 1 đến 5 dải màu dọc kèm Thumbnail. Hỗ trợ đầy đủ thao tác Collection, Info Panel và bấm `Sync`. | Hiển thị danh sách các Color Swatch; mỗi ô gồm hình tròn màu thực tế, Thumbnail cho Storefront và tên/mã HEX bên dưới. |

### 4.2 Tạo mới Color Collection và thêm màu vào Collection hiện có

Cả hai điểm vào (tạo Collection mới ở Tầng 2 và bấm thêm màu bên trong một Collection có sẵn ở Tầng 3) đều dùng chung một hộp thoại khởi tạo nhiều màu.

| Bước 1: Mở hộp thoại thêm màu | Bước 2: Chọn màu `Solid` trên Color Picker | Bước 3: Thêm nhiều màu, đổi tên & lưu |
|---|---|---|
| ![Modal tạo Collection màu ở trạng thái rỗng](images/09-create-palette-modal-empty.png) | ![Chọn màu Solid trên Color Picker Popover](images/03-add-color-popover.png) | ![Thêm nhiều màu và đặt tên Collection](images/10-create-palette-multiple-colors.png) |
| Hộp thoại mở với tên mặc định `Untitled Collection` (khi tạo mới ở Tầng 2) hoặc tên Collection hiện tại (khi thêm ở Tầng 3) và bộ đếm `0 color created`. | Bấm `+ New color` để tạo ô màu mới và mở Color Picker Popover hỗ trợ màu `Solid` (mã HEX, Opacity 0–100%, phổ màu 2D, Eyedropper, 16 ô `Recently used`). Bấm ra ngoài để giữ màu vừa chọn; có thể xóa ô nháp trước khi lưu. | Lặp lại để thêm nhiều màu liên tiếp, đổi tên trực tiếp tại tiêu đề rồi bấm `Save`. Ở Tầng 2: tạo Collection mới kèm thông báo `Collection created`. Ở Tầng 3: nối các màu mới vào cuối danh sách kèm thông báo `New color created`. |

### 4.3 Chỉnh sửa màu, đổi tên và thao tác trên Color Swatch

| Nhánh 1: Nhấp vào ô màu để sửa màu | Nhánh 2: Đổi tên trực tiếp tại nhãn | Nhánh 3: Menu thao tác trên ô màu |
|---|---|---|
| ![Mở Color Picker Popover ngay dưới ô màu để chỉnh sửa](images/04-edit-color-popover.png) | ![Luồng đổi tên trực tiếp trên nhãn ô màu](images/06-color-rename-flow.png) | ![Menu ngữ cảnh 6 thao tác trên Color Swatch](images/05-color-context-menu.png) |
| Nhấp trực tiếp vào hình tròn màu để mở Color Picker Popover ngay bên dưới; thay đổi áp dụng trực tiếp và tự lưu khi đóng popover. | Nhấp vào nhãn tên/mã màu bên dưới để sửa trực tiếp, nhấn `Enter` hoặc nhấp ra ngoài để lưu; nếu để trống sẽ tự hoàn tác về tên cũ. | Hỗ trợ 6 thao tác: `Rename`, `Duplicate`, `Move`, `View information`, `Change thumbnail` và `Delete` (không có `Replace`). Di chuột vào ô màu để chọn nhiều thao tác hàng loạt (`Multiselect`). |

### 4.4 Hiển thị dải màu dọc trên thẻ Color Collection

| Quy tắc chia 1 đến 5 dải màu dọc theo số lượng màu trong Collection |
|---|
| ![Quy tắc hiển thị 1 đến 5 dải màu dọc trên thẻ Color Collection](images/07-color-thumbnail-rules.png) |
| Khung preview của Color Collection tự động chia đều theo số lượng màu hiện có: 1 màu hiện 1 khối nguyên vẹn, 2 đến 4 màu chia thành 2 đến 4 dải dọc bằng nhau, và từ 5 màu trở lên chia tối đa 5 dải dọc bằng nhau theo 5 màu đầu tiên. |

## 5. Business Rules & Data

### 5.1 Định nghĩa dữ liệu màu và giới hạn
- **Chế độ màu:** chỉ hỗ trợ màu `Solid` (ẩn tab `Gradient`). Mã HEX tự động chuẩn hóa 6 ký tự thập lục phân viết hoa (`0–9`, `A–F`), kèm Opacity `0%–100%` và bộ nhớ 16 màu `Recently used`.
- **Sức chứa và trùng mã màu:** không giới hạn số Color Collection trên mỗi cửa hàng và không giới hạn số Color Swatch trong mỗi Collection. Cho phép tạo nhiều Swatch trùng mã HEX trong cùng Collection; mỗi Swatch là một thực thể độc lập có tên và Thumbnail riêng.
- **Độ dài tên:** tên Library và Collection tối đa 100 ký tự; tên Color Swatch tối đa 50 ký tự; không cho phép để trống, cho phép trùng tên.
- **Sắp xếp và nhân bản:** áp dụng chung theo [Clipart Library](../clipart/product-spec.md) (mặc định `Recently created`; nhân bản tạo `<Tên gốc> (Copy)` không kế thừa liên kết Campaign).

### 5.2 Thumbnail và hiển thị độ trong suốt
- Mặc định khi mới tạo Color Swatch, Thumbnail hiển thị đúng màu `Solid` đó. Khi Seller dùng `Change thumbnail`, Thumbnail hiển thị ảnh, chữ hoặc số đại diện tùy chỉnh cho Storefront trong khi hình tròn chính vẫn giữ màu thực tế.
- Màu có `Opacity < 100%` hiển thị nền caro trong suốt phía dưới lớp màu.

### 5.3 Quy tắc bảo toàn giá trị màu khi xóa (`Value Persistence Rule`)
- Khác với 4 thư viện dạng tệp (`Clipart`, `Vector`, `Font`, `Pattern`), khi Seller xóa một Color Swatch hoặc toàn bộ Color Collection khỏi Asset Library, mọi Element trên Artwork và Campaign đã áp dụng màu đó vẫn giữ nguyên mã màu gốc (`HEX` và `Opacity`), không chuyển sang trạng thái lỗi `Deleted from asset`.
- Nếu Color Collection đang được dùng làm danh sách lựa chọn trong Campaign (`>= 1` Campaign), thao tác xóa vẫn hiển thị bước cảnh báo danh sách Campaign bị ảnh hưởng trước khi xóa vĩnh viễn.

### 5.4 Chuẩn hóa nhãn văn bản trên giao diện
Thay thế hoàn toàn `Palette` bằng `Collection` trên toàn bộ giao diện:
- Ô tìm kiếm: `Search library, collection...`, `Search collection...`, `Search color...`.
- Tiêu đề mặc định trong hộp thoại tạo mới: `Untitled Collection`.
- Thông báo sau khi tạo mới: `Collection created` (Tầng 2) và `New color created` (Tầng 3).
- Nút xóa ở đáy Info Panel: `Delete collection` (Tầng 2) và `Delete color` (Tầng 3).

## 6. Decisions

| Chủ đề | Quyết định |
|---|---|
| Thuật ngữ thống nhất | Dùng `Collection` trên toàn bộ phân hệ Color, bỏ thuật ngữ `Palette`. |
| Phạm vi màu hỗ trợ | Chỉ hỗ trợ màu `Solid`; chưa hỗ trợ `Gradient`. |
| Trùng mã HEX và sức chứa | Không giới hạn số Collection/Swatch; cho phép trùng mã HEX với ID, tên và thumbnail độc lập. |
| Đồng bộ hộp thoại thêm màu | Dùng chung một hộp thoại thêm nhiều màu cho cả tạo Collection mới (Tầng 2) và thêm màu vào Collection sẵn có (Tầng 3, nối vào cuối danh sách). |
| Hệ quả khi xóa màu khỏi thư viện | Áp dụng `Value Persistence Rule`: các Element đã tô màu trên Artwork giữ nguyên mã màu `HEX`/`Opacity` nguyên thủy. |

## 7. References

- **Tổng quan phân hệ Assets:** [SPEC/assets/overview.md](../overview.md)
- **Luồng chuẩn tham chiếu:** [SPEC/assets/clipart/product-spec.md](../clipart/product-spec.md)
- **Quy tắc hiển thị Thumbnail dùng chung:** [SPEC/assets/thumbnail/product-spec.md](../thumbnail/product-spec.md)
- **Tài liệu nền tảng:** [FEATURE-MAP.md](../../../FEATURE-MAP.md) · [CONTEXT.md](../../../CONTEXT.md) · [DOMAIN-MODEL.md](../../../DOMAIN-MODEL.md)
