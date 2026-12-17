# Đặc tả sản phẩm — Character Library

- **Tính năng:** Character Library (`2.7` trong [FEATURE-MAP.md](../../../FEATURE-MAP.md))
- **Đối tượng sử dụng:** Seller
- **Trạng thái:** `production`
- **Cập nhật:** 2026-12-05
- **Thiết kế Figma:** [Assets — Character](https://www.figma.com/design/9f4oWRX4aKV7M1oQcDF4jv/Assets?node-id=1256-38627&m=dev)

## 1. Overview

Character Library thuộc nhóm **ARTWORK** trong Asset Libraries, dùng để lưu trữ và quản lý các `Character` (mỗi Character là một nhóm nhiều layer như hình nhân vật và chữ đã được Seller lắp ghép, căn chỉnh sẵn trong Artwork Editor). Mục đích duy nhất của phân hệ này là giúp Seller tìm lại và chèn nhanh nguyên cụm nhân vật vào các Artwork khác; Character không dùng làm nguồn cá nhân hóa cho Buyer trên Storefront và không có cơ chế đồng bộ `Sync`.

Khác với 5 thư viện nhóm ELEMENTS (3 tầng), Character Library tổ chức theo **2 tầng**:
- **Tầng 1 (Trang danh sách Character):** hiển thị đồng thời các Character Folder (tự động tạo theo tên Artwork hoặc Campaign khi lưu từ Artwork Editor) và các Character Item lẻ.
- **Tầng 2 (Trong Folder):** hiển thị danh sách Character Item bên trong Folder đó.

**Phạm vi triển khai:**
- [x] Xem và quản lý: Character Folders và Character Items được tự động lưu từ Artwork Editor.
- [x] Đổi tên (`Rename`), nhân bản (`Duplicate`) và xóa an toàn (`Graceful Delete`) cho Folder và Character Item.
- [x] Di chuyển (`Move`), chọn nhiều thao tác hàng loạt (`Multiselect`) và quản lý Tag cho Character Item.
- [x] Xem chi tiết thông tin và danh sách các layer cấu thành (`Elements` chỉ đọc) trong Info Panel cho Character Item.
- [x] Tìm kiếm theo tên Folder, tên Character hoặc Tag và sắp xếp danh sách cho Folder và Character Item.

## 2. Context & Usecases

Khi thiết kế các sản phẩm gia đình, cặp đôi hoặc hội bạn thân, Seller thường mất nhiều công ghép một nhân vật từ nhiều Element Clipart rời (ví dụ nhân vật bé trai gồm `skin` thân và đầu, `hair`, `face`, `top clothes`, `bottom clothes`, `shoes`, `accessories`). Lưu nhóm Element này thành Character cấp Global giúp Seller chèn lại nhanh sang các Artwork mới và vẫn chọn chỉnh sửa được từng lớp con bên trong trên Canvas.

Các tình huống sử dụng chính:
- **Tái sử dụng nhân vật qua nhiều dòng sản phẩm:** Sau khi dựng xong bộ nhân vật gia đình trong Artwork áo thun, hệ thống tự lưu vào một Folder mang tên Artwork đó; khi dựng Artwork cốc hoặc tranh canvas mới, Seller mở lại Character đã lưu để chèn thẳng vào thiết kế.
- **Kiểm tra cấu tạo nhân vật trước khi tái sử dụng:** Seller mở Info Panel của một Character để xem danh sách các layer thành phần (`Elements`) bên trong mà không cần mở lại Artwork cũ.
- **Sắp xếp lại kho nhân vật:** Seller gắn Tag, đổi tên, di chuyển các Character giữa các Folder hoặc xóa các bản nháp không còn cần mà không sợ hỏng các Artwork đã chèn nhân vật đó trước đây.

## 3. Expected Results

Sau khi sử dụng Character Library, Seller có được:
- Kho nhân vật dựng sẵn được tự động phân nhóm gọn gàng theo tên Artwork hoặc Campaign nguồn.
- Khả năng tìm kiếm nhanh theo tên hoặc Tag và kiểm tra danh sách layer thành phần của từng Character.
- Các Character sẵn sàng được chèn lại nhanh vào Artwork mới trong Artwork Editor mà việc dọn dẹp thư viện không làm hỏng thiết kế cũ.

## 4. Userflows

### 4.1 Quản lý Folder và xem chi tiết Character

| Tầng 1: Trang danh sách Character | Tầng 2: Bên trong Character Folder | Xem chi tiết trong Info Panel |
|---|---|---|
| ![Trang danh sách Character gồm Folder và Character Items](images/01-character-library-list.png) | ![Danh sách Character Item bên trong Folder](images/02-character-folder-detail.png) | ![Info Panel hiển thị danh sách Elements cấu thành nhân vật](images/03-character-item-detail.png) |
| Hiển thị đồng thời các Folder (tự tạo khi lưu từ Artwork Editor) và Character Item lẻ. Không có nút thêm mới thủ công hay nút `Sync`. | Mở Folder để xem các Character Item bên trong; quay lại trang danh sách Character qua Breadcrumb `Characters`. | Nhấp thẻ Character, chọn `View information` hoặc bấm `Info` để mở Info Panel: hiển thị thumbnail tự kết xuất, tên sửa trực tiếp, `Tags`, danh sách `Elements` chỉ đọc (tối đa 3 dòng, cuộn dọc khi nhiều hơn), ngày tạo/cập nhật và nút `Delete character`. |

### 4.2 Thao tác quản lý Folder và Character Item

| Nhánh 1: Thao tác trên Folder (Tầng 1) | Nhánh 2: Thao tác trên Character Item & Chọn nhiều |
|---|---|
| ![Menu thao tác cấp Folder và bộ lọc Sort by](images/04-character-folder-context-menu-sort.png) | ![Menu 5 thao tác cấp Character Item và bộ lọc Sort by](images/05-character-item-context-menu-sort.png) |
| Hỗ trợ 3 thao tác: `Rename` (sửa tại chỗ), `Duplicate` (sao chép sâu toàn bộ Folder và các Character bên trong, khóa thẻ gốc trong lúc nhân bản rồi cuộn tới bản sao mới), và `Delete` (xóa an toàn khỏi kho). | Hỗ trợ 5 thao tác: `Rename`, `Duplicate`, `Move` (chuyển sang Folder khác; nếu chưa có Folder đích hiện `No folder yet`), `View information` và `Delete`. Không có `Change thumbnail` và không có `Replace`. Tích chọn nhiều để `Move`, `Duplicate` hoặc `Delete` hàng loạt (tạm vô hiệu hóa nút `Info` trong lúc chọn). |

## 5. Business Rules & Data

### 5.1 Nguồn tạo dữ liệu và giới hạn thao tác
- **Tự động lưu và tự động tạo Folder:** Character chỉ được tạo thông qua thao tác lưu từ Artwork Editor; hệ thống tự động tạo Folder tương ứng theo tên Artwork hoặc Campaign nguồn. Toàn bộ phân hệ Character không có nút `+ Add` và không có nút `Sync` hay nhãn `Changed`.
- **Thumbnail tự tạo:** Thumbnail của Character Item được hệ thống tự động tạo từ nhóm layer cấu thành nhân vật; không hỗ trợ đổi Thumbnail thủ công (`Change thumbnail`).
- **Đặt tên và nhân bản:** tên Folder và Character Item tối đa 100 ký tự, không cho phép để trống (xóa trắng sẽ giữ lại tên cũ), cho phép trùng tên. Nhân bản tạo tên theo mẫu `<Tên gốc> (Copy)`.
- **Tag không trùng tên:** trong Info Panel, Seller có thể gắn hoặc gỡ Tag phục vụ tìm kiếm; hệ thống chặn thêm Tag trùng tên (`Tag already exists`).

### 5.2 Quy tắc hiển thị Info Panel và tìm kiếm
- **Danh sách `Elements` chỉ đọc:** liệt kê các layer thành phần (hình ảnh và chữ) cấu thành Character; khung hiển thị tối đa 3 dòng và tự kích hoạt thanh cuộn dọc khi có từ 4 layer trở lên.
- **Thông tin Metadata:** chỉ hiển thị `Created date` và `Updated date` (ẩn dòng đếm `Items`).
- **Sắp xếp và tìm kiếm:** hỗ trợ 3 tùy chọn sắp xếp (`Recently created` mặc định, `Name A→Z`, `Name Z→A`). Tìm kiếm tại trang danh sách Character quét theo tên Folder, tên Character và Tag; bên trong Folder chỉ tìm Character trong Folder đang mở.

### 5.3 Quy tắc xóa an toàn (`Graceful Delete`)
- Khi Seller xóa một Character Item hoặc một Folder khỏi Character Library, hệ thống chỉ xóa bản ghi trong kho lưu trữ Assets; toàn bộ các nhóm layer nhân vật đã được chèn vào các Artwork hoặc Campaign trước đó vẫn được giữ nguyên và hoạt động bình thường.

### 5.4 Chuẩn hóa nhãn văn bản trên giao diện
- Nút xóa ở đáy Info Panel hiển thị `Delete character` (khi xem Character Item) hoặc `Delete folder` (khi xem Folder), không dùng `Delete collection`.
- Ô tìm kiếm hiển thị `Search folder, character` tại trang danh sách Character và `Search character` khi ở trong Folder (không dùng `library`).

## 6. Decisions

| Chủ đề | Quyết định |
|---|---|
| Vai trò nghiệp vụ của Character | Chỉ dùng để quản lý và chèn lại nhóm layer nhân vật đã dựng sẵn vào Artwork; không dùng để cá nhân hóa cho Buyer và không có `Sync`. |
| Cấu trúc phân cấp và tạo Folder | Dùng cấu trúc 2 tầng (`Trang danh sách Character → Folder → Character Item`); không có nút `+ Add`, hệ thống tự tạo Folder theo tên Artwork hoặc Campaign khi lưu từ Artwork Editor. |
| Giới hạn thao tác trên Character Item | Chỉ có 5 thao tác (`Rename`, `Duplicate`, `Move`, `View information`, `Delete`); bỏ `Change thumbnail` và `Replace`. |
| Hệ quả khi xóa | Áp dụng `Graceful Delete`: xóa khỏi thư viện không ảnh hưởng các bản sao layer đã chèn trong Artwork/Campaign. |

## 7. References

- **Tổng quan phân hệ Assets:** [SPEC/assets/overview.md](../overview.md)
- **Quản lý Character trong Artwork Editor:** [SPEC/artwork/character/product-spec.md](../../artwork/character/product-spec.md)
- **Tài liệu nền tảng:** [FEATURE-MAP.md](../../../FEATURE-MAP.md) · [CONTEXT.md](../../../CONTEXT.md) · [DOMAIN-MODEL.md](../../../DOMAIN-MODEL.md)
