# Đặc tả sản phẩm — Clipart Library

- **Tính năng:** Clipart Library (`2.2` trong [FEATURE-MAP.md](../../../FEATURE-MAP.md))
- **Đối tượng sử dụng:** Seller
- **Trạng thái:** `production`
- **Cập nhật:** 2026-12-05
- **Thiết kế Figma:** [Assets — Clipart](https://www.figma.com/design/9f4oWRX4aKV7M1oQcDF4jv/Assets?node-id=1038-26198&m=dev)

## 1. Overview

Clipart Library là nơi Seller lưu trữ và tổ chức hình ảnh đồ họa tĩnh (`PNG`, `JPG`, `WebP`, `SVG`) dùng cho công cụ Dynamic Image trong Artwork Editor và lựa chọn hình ảnh cá nhân hóa trong Campaign. Đây là phân hệ chuẩn tham chiếu cho toàn bộ 5 thư viện thuộc nhóm ELEMENTS (`Clipart`, `Vector`, `Font`, `Pattern`, `Color`) về kiến trúc 3 tầng, tải lên, chọn nhiều, tìm kiếm, quản lý Tag và đồng bộ `Sync`.

Hệ thống tổ chức Clipart theo 3 tầng cố định:

| Tầng | Thực thể | Vai trò nghiệp vụ | Hiển thị với Buyer |
|---|---|---|---|
| Tầng 1 (Trang danh sách Library) | Library | Thư mục phân loại nội bộ giúp Seller gom nhóm các Collection theo chủ đề hoặc dòng sản phẩm. | Không |
| Tầng 2 (Trong Library) | Collection | Đơn vị dữ liệu gắn trực tiếp vào Dynamic Image trong Artwork và sinh danh sách lựa chọn trong Campaign. | Có (khi dùng nhóm lựa chọn) |
| Tầng 3 (Trong Collection) | Clipart | Tệp ảnh đơn lẻ đại diện cho từng phương án Buyer chọn trên Storefront. | Có |

**Phạm vi triển khai:**
- [x] Tạo mới và quản lý: Libraries, Collections và Cliparts.
- [x] Tải lên qua menu thêm mới hoặc kéo thả (tệp lẻ, thư mục hoặc hỗn hợp) cho Library và Collection.
- [x] Đổi tên (`Rename`), nhân bản (`Duplicate`) và xóa bảo vệ theo Campaign (`Delete`) cho Library, Collection và Clipart.
- [x] Di chuyển (`Move`), đổi Thumbnail (`Change thumbnail`), chọn nhiều thao tác hàng loạt (`Multiselect`) và xem thông tin chi tiết (`Info Panel`) cho Collection và Clipart.
- [x] Quản lý Tag và xem danh sách Campaign sử dụng cho Collection.
- [x] Thay thế tệp ảnh gốc (`Replace`) cho Clipart.
- [x] Tìm kiếm đa tầng theo ngữ cảnh cho Library, Collection và Clipart.
- [x] Đồng bộ thay đổi (`Changed → Sync`) cho Collection đang gắn với Campaign.

## 2. Context & Usecases

Các sản phẩm POD cá nhân hóa theo nhân vật, thú cưng hoặc chủ đề mùa lễ thường cần hàng trăm hình ảnh rời (kiểu tóc, trang phục, giống thú cưng, phụ kiện) lặp lại trên nhiều thiết kế khác nhau. Seller cần tổ chức kho ảnh rõ ràng, cập nhật nhanh khi bổ sung mẫu mới và tránh làm hỏng sản phẩm đang bán.

Các tình huống sử dụng chính:
- **Sắp xếp kho ảnh theo bộ lựa chọn:** Seller tạo Library `Pets`, bên trong chia các Collection như `Dog Breeds`, `Cat Breeds`, `Pet Accessories` rồi tải hàng loạt ảnh vào từng Collection để gắn thẳng vào nhiều Artwork khác nhau.
- **Bổ sung mẫu mới cho nhiều Campaign đang chạy:** Khi thêm 5 giống chó mới vào Collection `Dog Breeds`, Seller kiểm tra xong rồi bấm `Sync` một lần để toàn bộ Campaign đang dùng Collection đó tự động cập nhật lựa chọn mới trên Storefront.
- **Sửa tệp ảnh bị lỗi mà không đứt liên kết:** Nếu một hình Clipart bị lệch nền hoặc sai màu, Seller dùng thao tác `Replace` để thay tệp ảnh mới ngay tại chỗ, giữ nguyên liên kết với mọi Artwork và Campaign đang sử dụng.
- **Đặt ảnh đại diện dễ phân biệt trên Storefront:** Với các ảnh Clipart có chi tiết nhỏ khó nhìn trên nút chọn của Buyer, Seller đổi Thumbnail riêng (ảnh phóng to chi tiết hoặc ô màu đại diện) để Buyer nhận diện nhanh hơn.

## 3. Expected Results

Sau khi sử dụng Clipart Library, Seller có được:
- Kho Clipart phân tầng gọn gàng, tìm kiếm được ngay theo tên ở cả 3 tầng và lọc nhanh bằng Tag.
- Các Collection sẵn sàng xuất hiện trong bảng chọn ảnh của Artwork Editor để gắn vào Dynamic Image và sinh thành Customize Option trong Campaign.
- Các thay đổi trên Collection đang chạy Campaign chỉ hiển thị ra Storefront khi Seller chủ động bấm `Sync`.

## 4. Userflows

### 4.1 Tạo mới Library

| Bước 1: Tạo Library mới | Bước 2: Mở thẳng Library rỗng |
|---|---|
| ![Tạo Library mới trực tiếp trên lưới](images/02-overview-inline-create-library.png) | ![Chuyển thẳng vào bên trong Library rỗng sau khi tạo](images/03-overview-empty-library-redirect.png) |
| Khi chưa có dữ liệu, trang danh sách Library hiển thị trạng thái trống `No library yet`. Chọn `New library` để nhập tên trực tiếp với giá trị mặc định `Untitled library` đang chọn sẵn. | Ngay khi nhấn `Enter` hoặc xác nhận tên, hệ thống lưu Library và chuyển thẳng vào bên trong Library rỗng (`No collection yet`) để Seller thêm Collection ngay. |

| Tầng 1: Trang danh sách Library | Tầng 2: Collection (Trong Library) | Tầng 3: Clipart (Trong Collection) |
|---|---|---|
| ![Tầng 1 — Trang danh sách Library](images/04-overview-library-grid.png) | ![Tầng 2 — Danh sách Collection bên trong Library](images/05-overview-collection-grid.png) | ![Tầng 3 — Danh sách Clipart bên trong Collection](images/06-overview-clipart-grid.png) |
| Xem toàn bộ Library của cửa hàng; nhấp vào thẻ Library để mở danh sách Collection bên trong. | Xem các Collection trong Library; nhấp vào thẻ Collection để mở danh sách Clipart; quay về trang danh sách Library qua Breadcrumb. | Quản lý từng tệp Clipart bên trong Collection; điều hướng ngược các cấp qua Breadcrumb. |

### 4.2 Tạo Collection và tải lên tệp ảnh

Quy tắc tự động tạo Collection khi tải lên hoặc kéo thả tại trang danh sách Library và bên trong Library:
- Tải lên hoặc kéo thả `N` thư mục: tạo `N` Collection mới theo tên và nội dung của từng thư mục.
- Tải lên hoặc kéo thả danh sách tệp ảnh lẻ: tạo 1 Collection mới (`Untitled collection`) gom toàn bộ tệp lẻ.
- Kéo thả hỗn hợp cả `N` thư mục và tệp lẻ trong cùng lượt: tạo `N` Collection cho `N` thư mục và thêm 1 Collection gom toàn bộ tệp lẻ.
- Hệ thống không hỗ trợ nghiệp vụ thư mục lồng nhiều cấp (nested folders).

| Bước 1: Thêm qua menu Add | Bước 2: Kéo thả vào vùng trống Library |
|---|---|
| ![Menu thêm mới hỗ trợ tạo mới, tải tệp lẻ và tải thư mục](images/47-upload-add-dropdown-menu.png) | ![Kéo thả tệp hoặc thư mục vào vùng trống của Library](images/40-drag-drop-library-overlay.png) |
| Tại cấp Library, hỗ trợ tạo Collection trống hoặc chọn `Upload files` / `Upload folders`. Tại cấp Clipart, tải thẳng tệp ảnh vào Collection đang mở. | Kéo thả tệp lẻ, thư mục hoặc hỗn hợp vào vùng trống của Library để hệ thống tự động tạo Collection mới theo quy tắc trên. |

| Bước 3: Kéo thả trực tiếp vào thẻ Collection | Bước 4: Theo dõi bảng tiến trình tải lên |
|---|---|
| ![Kéo thả tệp trực tiếp lên một thẻ Collection](images/41-drag-drop-collection-card.png) | ![Bảng tiến trình tải lên hiển thị trạng thái thành công một phần](images/46-upload-progress-panel-partial.png) |
| Kéo thả trực tiếp lên một thẻ Collection cụ thể (kể cả khi đang mở Info Panel) sẽ tải thẳng tệp vào Collection đó mà không tạo Collection mới. | Bảng tiến trình ghi rõ đích đến `Uploaded to <tên đích>` và 4 trạng thái: đang tải (`Upload <N> items`), thành công toàn bộ (`<N> uploads complete`), lỗi toàn bộ (`<N> uploads failed`), hoặc thành công một phần (`<S> completed, <F> failed`). Tệp lỗi bị từ chối riêng, tệp hợp lệ vẫn được lưu. |

### 4.3 Quản lý Library, Collection và Clipart

Các thao tác khả dụng theo từng tầng:

| Thao tác | Library (Tầng 1) | Collection (Tầng 2) | Clipart (Tầng 3) | Hành vi nghiệp vụ |
|---|---|---|---|---|
| Đổi tên (`Rename`) | Có | Có | Có | Sửa trực tiếp tại thẻ; không cho phép lưu tên rỗng. |
| Nhân bản (`Duplicate`) | Có | Có | Có | Tạo bản sao độc lập cùng cấp (Library và Collection sao chép cả dữ liệu bên trong); bản sao không kế thừa liên kết Campaign của bản gốc. |
| Di chuyển (`Move`) | Không | Có (sang Library khác) | Có (sang Collection khác) | Chỉ chọn 1 đích mỗi lần di chuyển (ẩn đích hiện tại). |
| Xem thông tin (`View information`) | Không | Có | Có | Mở Info Panel bên phải để xem chi tiết và thao tác. |
| Đổi Thumbnail (`Change thumbnail`) | Không | Có | Có | Mở từ menu thao tác hoặc nhấp trực tiếp Thumbnail trên thẻ. |
| Thay tệp gốc (`Replace`) | Không | Không | Có | Chọn tệp ảnh mới thay thế tệp hiện tại mà không đứt liên kết Artwork/Campaign (xem Mục 5.3). |
| Xóa (`Delete`) | Có | Có | Có | Thực thi theo quy tắc bảo vệ Campaign (xem Mục 4.6). |

| Bước 1: Di chuyển (Move) | Bước 2: Đổi Thumbnail — Ảnh | Bước 3: Đổi Thumbnail — Màu |
|---|---|---|
| ![Popover di chuyển Collection sang Library khác](images/14-collection-move-popover.png) | ![Đổi Thumbnail — chế độ chọn hoặc tải ảnh](images/15-collection-thumbnail-image-tab.png) | ![Đổi Thumbnail — chế độ chọn màu đơn sắc](images/18-collection-thumbnail-color-tab.png) |
| Chọn 1 đích duy nhất (ẩn đích hiện tại). Trong popover chuyển Collection, Seller có thể tìm nhanh Library đích hoặc tạo mới Library ngay tại chỗ mà không thoát luồng. | Hỗ trợ tải ảnh mới, kéo chọn vùng hiển thị và phóng to/thu nhỏ, hoặc chọn nhanh từ Clipart có sẵn trong Collection. | Chọn màu đơn sắc (`Hex`) làm Thumbnail hiển thị cho Buyer trên nút chọn Storefront. |

| Bước 4: Chọn nhiều hàng loạt (Multiselect) | Bước 5: Thay tệp gốc ở cấp Clipart (Replace) |
|---|---|
| ![Chế độ chọn nhiều và thanh thao tác hàng loạt](images/23-collection-multiselect-toolbar.png) | ![Menu thao tác ở cấp Clipart gồm tính năng Replace](images/50-clipart-context-menu-7-items.png) |
| Áp dụng ở cấp Collection và Clipart (hỗ trợ giữ `Shift` chọn theo dải) để `Move`, `Duplicate` hoặc `Delete` hàng loạt. Khi đang chọn, các nút hành động trên thanh tiêu đề tạm khóa và tự thoát chế độ chọn sau khi hoàn tất. | Chỉ có ở cấp Clipart: chọn tệp ảnh mới thay thế tệp hiện tại mà vẫn giữ nguyên tên, Custom Thumbnail (nếu có) và các thiết kế đang dùng Clipart này. Nếu Collection đang gắn với Campaign, Collection hiện nhãn `Changed` để Seller bấm `Sync` cập nhật lên Storefront. |

### 4.4 Info Panel và quản lý Tag

| Trường hợp 1: Info Panel cấp Collection | Trường hợp 2: Info Panel cấp Clipart |
|---|---|
| ![Info Panel cấp Collection hiển thị Tag, thông tin chi tiết và danh sách Campaign sử dụng](images/30-collection-info-panel-details.png) | ![Info Panel cấp Clipart](images/52-clipart-info-panel.png) |
| Hiển thị Thumbnail (cho đổi nhanh), tên sửa trực tiếp, quản lý `Tag` (tìm, tạo mới khi chưa có, gắn/gỡ nhiều Tag; đổi tên hoặc xóa Tag áp dụng toàn hệ thống), thông tin `Details` (`Items`, ngày tạo/sửa), danh sách Campaign sử dụng (mặc định 3 dòng, mở rộng xem hết và mở tab mới) và nút xóa. | Hiển thị Thumbnail, tên sửa trực tiếp, ngày tạo, ngày cập nhật và nút xóa Clipart (ẩn số lượng item vốn chỉ dùng cho cấp Collection). Nếu mở từ nút `Info` khi chưa chọn thẻ nào, bảng hiển thị trạng thái chờ chọn mục. |

### 4.5 Đồng bộ thay đổi sang Campaign (`Sync`)

| Bước 1: Đánh dấu thay đổi (`Changed`) | Bước 2: Bấm `Sync` và hoàn tất đồng bộ |
|---|---|
| ![Trạng thái Changed trên Collection và nút Sync trên thanh tiêu đề](images/35-sync-header-changed-badge.png) | ![Thông báo Sync hoàn tất và gỡ nhãn Changed](images/39-sync-completed-toast.png) |
| Khi Collection đang gắn với ít nhất 1 Campaign phát sinh thay đổi (thêm/xóa Clipart, đổi tên, đổi thumbnail hoặc `Replace`), thẻ hiển thị nhãn `Changed` và bật nút `Sync`. Khi không có thay đổi, nút `Sync` bị vô hiệu hóa. | Bấm `Sync` đẩy cập nhật một chiều trực tiếp sang toàn bộ Campaign đang dùng (không mở modal chọn từng Campaign). Thành công sẽ gỡ nhãn `Changed`; lỗi một phần chỉ gỡ nhãn các mục thành công và giữ lại nhãn `Changed` ở mục lỗi để thử lại. |

### 4.6 Xóa tài nguyên và hệ quả trên Artwork

| Bước 1–2: Xác nhận xóa theo ràng buộc Campaign | Hệ quả: Trạng thái trên Artwork Editor |
|---|---|
| ![Cảnh báo bước 2 liệt kê các Campaign bị ảnh hưởng khi xóa](images/10-library-delete-step2-campaigns.png) | ![Hiển thị trên Artwork Editor khi Clipart đã bị xóa khỏi thư viện](images/11-artwork-deleted-from-asset.png) |
| Chưa gắn Campaign nào (kể cả khi đang trong Artwork) thì xóa vĩnh viễn sau 1 bước xác nhận. Đang gắn ít nhất 1 Campaign thì mở thêm bước 2 liệt kê các Campaign bị ảnh hưởng (cho mở tab mới kiểm tra) trước khi xóa. Nếu xóa lỗi, hộp thoại giữ nguyên kèm thông báo để thử lại. | Khi mở lại Artwork có chứa Clipart thuộc Library hoặc Collection đã xóa, Canvas hiển thị khung caro rỗng và Layer Panel hiển thị biểu tượng dấu hỏi kèm ghi chú `Deleted from asset`. |

### 4.7 Tìm kiếm đa tầng

| Bước 1: Gõ từ khóa — Gợi ý nhanh 3 nhóm | Bước 2: Nhấn Enter — Trang kết quả đầy đủ |
|---|---|
| ![Danh sách tìm kiếm nhanh phân theo 3 nhóm Libraries, Collections, Cliparts](images/53-search-dropdown-grouped-results.png) | ![Trang kết quả tìm kiếm đầy đủ khi nhấn Enter](images/56-search-in-page-results.png) |
| Phạm vi tìm tự thu hẹp theo cấp đang đứng (tại trang danh sách Library tìm cả 3 cấp; trong Library tìm Collection & Clipart; trong Collection tìm Clipart). Gợi ý chia tối đa 3 nhóm `Libraries`, `Collections`, `Cliparts`, nhấp mục nào mở thẳng cấp đó. Không khớp hiện `No result found for '<từ khóa>'`. | Nhấn `Enter` để mở toàn bộ kết quả chia 3 nhóm dưới dạng thẻ chuẩn trên lưới chính, cho phép Seller thao tác quản lý trực tiếp trên kết quả. |

## 5. Business Rules & Data

### 5.1 Định dạng tệp, dung lượng và đặt tên
- **Định dạng cho phép:** `PNG`, `JPG`, `WebP`, `SVG`.
- **Dung lượng tối đa:** `20 MB` cho mỗi tệp ảnh.
- **Tên thực thể:** Tối đa 100 ký tự, không cho phép để trống, cho phép đặt trùng tên.
- **Tên bản sao khi nhân bản (`Duplicate`):** `<Tên gốc> (Copy)` (tăng dần hậu tố nếu trùng tên bản sao).

### 5.2 Sắp xếp và tìm kiếm
- **Tùy chọn sắp xếp:** `Recently created` (mặc định), `Name (A → Z)` và `Name (Z → A)`. Trạng thái sắp xếp được ghi nhớ độc lập ở từng cấp.
- **Chuẩn hóa từ khóa tìm kiếm:** Hệ thống tự động cắt khoảng trắng thừa ở đầu và cuối từ khóa trước khi truy vấn.

### 5.3 Quy tắc thay thế tệp (`Replace`)
Khi Seller dùng `Replace` ở cấp Clipart để thay tệp ảnh mới:
- Giữ nguyên tên Clipart và toàn bộ vị trí đang dùng trong Artwork và Campaign.
- Nếu chưa có Custom Thumbnail: tự cập nhật Thumbnail mặc định theo tệp mới.
- Nếu đã có Custom Thumbnail: giữ nguyên Custom Thumbnail cũ.
- Nếu Collection đang gắn với Campaign: Collection hiện nhãn `Changed` để Seller bấm `Sync` cập nhật lên Storefront.

### 5.4 Quy tắc chọn nhiều và Tag toàn cục
- Khi đang chọn nhiều mục (`>= 1` mục), toàn bộ nút hành động trên thanh tiêu đề tạm vô hiệu hóa cho đến khi Seller hoàn tất thao tác hàng loạt hoặc hủy chọn.
- Đổi tên hoặc xóa một Tag trong danh sách Tag của Info Panel sẽ áp dụng đồng loạt cho mọi Collection đang gắn Tag đó trong toàn cửa hàng.

### 5.5 Chuẩn hóa nhãn văn bản trên giao diện
Để đồng nhất thuật ngữ với [CONTEXT.md](../../../CONTEXT.md) và tránh lỗi sao chép từ bản thiết kế mẫu:
- Trạng thái trống bên trong Library mới tạo hiển thị `No collection yet` (không dùng `No library yet`).
- Nút xác nhận trong popover di chuyển hiển thị `Move here` (không dùng `Move to Folder`).
- Dòng đích đến trong bảng tiến trình tải lên hiển thị `Uploaded to <Tên Library hoặc Collection>`.

## 6. Decisions

| Chủ đề | Quyết định |
|---|---|
| Điều hướng sau khi tạo Library rỗng | Chuyển thẳng vào bên trong Library rỗng vừa tạo ngay khi xác nhận tên. |
| Tạo Collection và kéo thả hỗn hợp | Hỗ trợ đủ 4 cách ở cấp Library (`Add`, `Upload files/folders`, kéo danh sách ảnh tự gom 1 Collection, kéo thư mục); hỗ trợ kéo thả hỗn hợp file và folder trong một lượt; không hỗ trợ thư mục lồng nhiều cấp. |
| Hành vi `Replace` ở cấp Clipart | Giữ nguyên tên và các thiết kế đang dùng; cập nhật Thumbnail mặc định nhưng giữ nguyên Custom Thumbnail nếu đã đặt; Collection đang gắn Campaign hiện nhãn `Changed` để bấm `Sync`. |
| Đồng bộ `Sync` | Đẩy trực tiếp sang toàn bộ Campaign đang dùng khi bấm `Sync`, không mở modal chọn từng Campaign. |
| Xóa Clipart và hệ quả trên Artwork | Xóa sau 1 bước xác nhận nếu chưa gắn Campaign; mở bước cảnh báo danh sách Campaign nếu đang gắn Campaign. Trên Artwork Editor hiển thị khung caro rỗng và biểu tượng `(?)` kèm `Deleted from asset`. |

## 7. References

- **Tổng quan phân hệ Assets:** [SPEC/assets/overview.md](../overview.md)
- **Quy tắc hiển thị Thumbnail dùng chung:** [SPEC/assets/thumbnail/product-spec.md](../thumbnail/product-spec.md)
- **Công cụ Image trong Artwork Editor:** [Image Placeholder](../../artwork/elements/image/image-placeholder/product-spec.md) · [Dynamic Image](../../artwork/elements/image/dynamic-image/product-spec.md)
- **Tài liệu nền tảng:** [FEATURE-MAP.md](../../../FEATURE-MAP.md) · [CONTEXT.md](../../../CONTEXT.md) · [DOMAIN-MODEL.md](../../../DOMAIN-MODEL.md) · [USER-JOURNEYS.md](../../../USER-JOURNEYS.md)
