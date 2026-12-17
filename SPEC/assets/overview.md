# Đặc tả sản phẩm — Tổng quan Asset Libraries

- **Tính năng:** Tổng quan Assets (`2.1` trong [FEATURE-MAP.md](../../FEATURE-MAP.md))
- **Đối tượng sử dụng:** Seller
- **Trạng thái:** `production`
- **Cập nhật:** 2026-12-05
- **Thiết kế Figma:** [Assets (Clipart, Vector, Font, Pattern, Color, Character, Thumbnail)](https://www.figma.com/design/9f4oWRX4aKV7M1oQcDF4jv/Assets)

## 1. Overview

Asset Libraries là khu vực quản lý tập trung toàn bộ tài nguyên thiết kế tái sử dụng trong MakeIt App, nằm tại mục **Assets** trên thanh điều hướng chính và có thể truy cập nhanh từ Artwork Editor khi cần gắn tài nguyên.

Kho tài nguyên gồm 6 thư viện chia thành 2 nhóm có bản chất nghiệp vụ khác nhau, cùng 1 bộ quy tắc hiển thị Thumbnail dùng chung:

| Nhóm | Thư viện | Mục đích sử dụng | Cấu trúc phân cấp | Đồng bộ sang Campaign (`Sync`) | Tài liệu chi tiết |
|---|---|---|---|---|---|
| ELEMENTS | Clipart | Hình ảnh raster dùng cho Dynamic Image trong Artwork và lựa chọn hình trong Campaign. | Library → Collection → Item | Có | [clipart/product-spec.md](clipart/product-spec.md) |
| ELEMENTS | Vector | Đồ họa vector dùng cho Dynamic Vector trong Artwork và lựa chọn hình hoặc đổi màu trong Campaign. | Library → Collection → Item | Có | [vector/product-spec.md](vector/product-spec.md) |
| ELEMENTS | Font | Phông chữ dùng cho Textbox, Special Text và lựa chọn phông chữ trong Campaign. | Library → Collection → Item | Có | [font/product-spec.md](font/product-spec.md) |
| ELEMENTS | Pattern | Ảnh họa tiết dùng tô nền, chữ hoặc hình trong Artwork và lựa chọn họa tiết trong Campaign. | Library → Collection → Item | Có | [pattern/product-spec.md](pattern/product-spec.md) |
| ELEMENTS | Color | Bảng màu đơn sắc (Solid) dùng khi thiết kế Artwork và làm lựa chọn màu trong Campaign. | Library → Collection → Swatch | Có | [color/product-spec.md](color/product-spec.md) |
| ARTWORK | Character | Nhóm layer nhân vật đã dựng sẵn để chèn lại nhanh vào Artwork, không dùng cho Buyer cá nhân hóa. | Danh sách Character → Folder → Item | Không | [character/product-spec.md](character/product-spec.md) |

Quy tắc hiển thị và đổi Thumbnail dùng chung cho các thư viện được đặc tả tại [thumbnail/product-spec.md](thumbnail/product-spec.md).

**Phạm vi triển khai:**
- [x] Tạo mới và quản lý: Libraries, Collections và Items cho 5 thư viện nhóm ELEMENTS (`Clipart`, `Vector`, `Font`, `Pattern`, `Color`).
- [x] Tải lên tệp/thư mục, kéo thả hỗn hợp và thay thế tệp gốc (`Replace`) cho 4 thư viện dạng tệp (`Clipart`, `Vector`, `Font`, `Pattern`).
- [x] Tạo và quản lý ô màu đơn sắc (`Solid`) cho thư viện `Color`.
- [x] Quản lý Tag, đổi Thumbnail (`Change thumbnail`), tìm kiếm đa tầng, sắp xếp, xóa bảo vệ theo Campaign và đồng bộ thay đổi (`Changed → Sync`) cho nhóm ELEMENTS.
- [x] Xem, quản lý Folder và Character Item (tự động lưu từ Artwork Editor) và xem danh sách layer cấu thành chỉ đọc cho thư viện `Character` (nhóm ARTWORK).

## 2. Context & Usecases

Khi vận hành cửa hàng POD cá nhân hóa, một Seller thường bán nhiều sản phẩm xoay quanh cùng một chủ đề (gia đình, thú cưng, cặp đôi, mùa lễ) và phải lặp lại hàng trăm hình minh họa, phông chữ, họa tiết và bảng màu giữa nhiều Artwork và Campaign. Nếu phải tải lại tài nguyên cho từng thiết kế riêng lẻ hoặc cập nhật thủ công từng Campaign đang bán, đội ngũ thiết kế tốn nhiều thời gian và dễ gây sai lệch giữa các sản phẩm.

Các tình huống sử dụng thực tế:
- **Dựng nhanh nhiều thiết kế từ một kho dùng chung:** Seller tải sẵn một bộ 30 giống chó và 20 kiểu tóc vào Clipart Library, sau đó gắn trực tiếp các Collection này vào nhiều Artwork khác nhau (áo thun, cốc, tranh canvas) mà không cần tải lại tệp.
- **Mở rộng lựa chọn hàng loạt cho các Campaign đang chạy:** Vào mùa lễ, Seller thêm 5 mẫu mũ Giáng sinh vào một Clipart Collection đang gắn với 10 Campaign đang bán, kiểm tra lại rồi bấm `Sync` một lần để cả 10 Campaign đồng loạt nhận lựa chọn mới trên Storefront.
- **Sửa lỗi tệp thiết kế mà không gãy liên kết:** Seller phát hiện một tệp Vector hoặc Clipart bị sai nét viền; thay vì xóa đi tạo lại (làm mất liên kết trong Artwork), Seller dùng tính năng `Replace` để thay tệp mới giữ nguyên liên kết cũ rồi bấm `Sync`.
- **Tái sử dụng nhân vật phức tạp giữa các Artwork:** Sau khi ghép xong một nhân vật gồm nhiều layer trong Artwork Editor, hệ thống tự lưu nhân vật đó vào Character Library để Seller chèn nhanh vào các Artwork mới.

## 3. Expected Results

Sau khi sử dụng Asset Libraries, Seller đạt được các kết quả nhìn thấy được sau:
- **Với nhóm ELEMENTS:** Các Collection sẵn sàng xuất hiện trong bảng chọn tài nguyên của Artwork Editor để gắn vào Element, tự động sinh thành danh sách lựa chọn trong Option Set và cập nhật đồng loạt ra Storefront khi Seller bấm `Sync`.
- **Với nhóm ARTWORK (Character):** Các nhân vật đã lưu hiển thị gọn theo Folder (được tạo tự động theo tên Artwork hoặc Campaign nguồn) để chèn lại nhanh vào Artwork mới và xem danh sách các layer cấu thành.

## 4. Userflows

### 4.1 Luồng chính nhóm ELEMENTS

| Bước 1: Tạo hoặc mở Library (Tầng 1) | Bước 2: Tạo Collection & đồng bộ (Tầng 2) | Bước 3: Tải lên và quản lý Item (Tầng 3) |
|---|---|---|
| ![Cấu trúc 3 cấp chuẩn — Cấp 1: Danh sách Library](clipart/images/04-overview-library-grid.png) | ![Cấu trúc 3 cấp chuẩn — Cấp 2: Danh sách Collection trong Library](clipart/images/05-overview-collection-grid.png) | ![Cấu trúc 3 cấp chuẩn — Cấp 3: Danh sách Item trong Collection](clipart/images/06-overview-clipart-grid.png) |
| Chọn 1 trong 5 thư viện ELEMENTS (`Clipart`, `Vector`, `Font`, `Pattern`, `Color`). Khi tạo Library mới và xác nhận tên, hệ thống mở thẳng vào bên trong Library rỗng vừa tạo. | Tạo Collection bằng nút thêm mới, chọn `Upload`, kéo thả danh sách tệp (tự gom 1 Collection) hoặc kéo thả thư mục (mỗi thư mục thành 1 Collection). Khi có thay đổi trên Collection đang gắn Campaign, bấm `Sync` để đẩy cập nhật. | Tải tệp mới (hoặc thêm màu `Solid` với `Color`), gắn Tag trong Info Panel, đổi Thumbnail, thay tệp gốc (`Replace`), sắp xếp, di chuyển hoặc xóa. |

### 4.2 Luồng nhóm ARTWORK (Character)

| Bước 1–2: Quản lý Folder tự động tạo và xem chi tiết Character |
|---|
| ![Tổng quan luồng 2 cấp của Character](character/images/00-character-section-overview.png) |
| Character được tự động lưu từ Artwork Editor theo cấu trúc 2 tầng (`Trang danh sách Character → Folder → Character Item`), trong đó Folder tự động tạo theo tên Artwork hoặc Campaign nguồn. Seller xem, tìm kiếm, sắp xếp, đổi tên, nhân bản, di chuyển, xem danh sách layer cấu thành ở chế độ chỉ đọc và xóa (không có tải lên thủ công hay `Sync`). |

### 4.3 Các nhánh rẽ và tình huống ngoại lệ

- **Tải lên có tệp lỗi:** Hệ thống chỉ từ chối các tệp sai định dạng, vượt dung lượng hoặc SVG hỏng XML kèm thông báo trong bảng tiến trình; các tệp hợp lệ vẫn lưu bình thường.
- **Kéo thả hỗn hợp tệp lẻ và thư mục tại cấp Library:** Tự động tạo Collection riêng cho từng thư mục và gom toàn bộ tệp lẻ trong cùng lượt thả vào 1 Collection mới. Không hỗ trợ thư mục lồng nhiều cấp (nested folders).
- **Đồng bộ `Sync` lỗi một phần:** Gỡ nhãn `Changed` ở các mục thành công, giữ lại nhãn `Changed` ở các mục lỗi kèm thông báo số lượng để Seller thử lại.

| Nhánh 1: Xóa tài nguyên bảo vệ theo Campaign | Nhánh 2: Hệ quả trên Artwork Editor khi đã xóa |
|---|---|
| ![Cảnh báo bước 2 khi xóa tài nguyên đang dùng trong Campaign](clipart/images/10-library-delete-step2-campaigns.png) | ![Trạng thái hiển thị trên Artwork Editor khi tài nguyên đã bị xóa khỏi thư viện](clipart/images/11-artwork-deleted-from-asset.png) |
| Chưa gắn Campaign nào (kể cả khi đang nằm trong Artwork) thì xóa vĩnh viễn sau 1 bước xác nhận. Đang gắn ít nhất 1 Campaign thì hiển thị bước 2 liệt kê danh sách Campaign bị ảnh hưởng trước khi xóa. | Khi mở lại Artwork chứa `Clipart`, `Vector`, `Font` hoặc `Pattern` đã xóa, Canvas hiển thị khung caro rỗng và Layer Panel hiển thị dấu hỏi kèm `Deleted from asset` (riêng `Color` giữ nguyên mã màu đã tô). |

## 5. Business Rules & Data

### 5.1 Định dạng tệp và giới hạn tải lên

| Thư viện | Định dạng cho phép | Dung lượng tối đa mỗi tệp | Quy tắc xử lý riêng |
|---|---|---|---|
| Clipart | PNG, JPG, WebP, SVG | 20 MB | Không có xử lý tách trang. |
| Vector | SVG, EPS | 20 MB | Kiểm tra cấu trúc XML và loại bỏ mã kịch bản độc hại cho SVG; tệp EPS có nhiều artboard chỉ lấy artboard đầu tiên. |
| Font | TTF, OTF | 10 MB | Chỉ nhận TTF và OTF để đảm bảo tương thích khi tạo Printfile; hiển thị mẫu chữ xem trước và bộ đếm theo đơn vị font. |
| Pattern | PNG, JPG, WebP | 20 MB | Hiển thị dạng ảnh họa tiết phủ kín khung xem trước. |
| Color | Màu đơn sắc (HEX + Opacity 0–100%) | Không áp dụng | Chỉ hỗ trợ màu `Solid` (không hỗ trợ `Gradient`); cho phép tạo nhiều Swatch trùng mã HEX với tên và Thumbnail riêng; không giới hạn số Collection và số Swatch. |
| Character | Đối tượng nhóm layer từ Artwork | Không áp dụng | Tự động lưu từ Artwork Editor, không cho tải tệp từ máy tính và không cho đổi Thumbnail thủ công. |

### 5.2 Quy tắc đặt tên, tìm kiếm và sắp xếp

- **Độ dài tên:** Tên Library và Collection tối đa 100 ký tự; tên Color Swatch tối đa 50 ký tự; không cho phép để trống, cho phép trùng tên.
- **Nhân bản (`Duplicate`):** Bản sao mới kế thừa dữ liệu gốc với hậu tố đặt tên phân biệt.
- **Tìm kiếm đa cấp:** Tìm kiếm trong mỗi thư viện trả kết quả phân nhóm theo cả 3 cấp (`Library`, `Collection`, `Item`); tự động cắt khoảng trắng thừa ở hai đầu từ khóa; chọn kết quả nào sẽ mở thẳng tới cấp chứa mục đó.
- **Sắp xếp:** Trạng thái sắp xếp (`Recently created` mặc định, `Name A→Z`, `Name Z→A`) được ghi nhớ độc lập ở từng cấp.

### 5.3 Quy tắc thay thế tệp gốc (`Replace`)

Áp dụng ở cấp Item của 4 thư viện dạng tệp (`Clipart`, `Vector`, `Font`, `Pattern`):
- Giữ nguyên tên Item và các thiết kế đang dùng tài nguyên đó trong Artwork và Campaign.
- Tự cập nhật Thumbnail mặc định theo tệp mới; nếu Seller đã đặt Custom Thumbnail riêng thì giữ nguyên Custom Thumbnail đó.
- Nếu Collection đang gắn với Campaign, Collection hiện nhãn `Changed` để Seller bấm `Sync` cập nhật lên Storefront.

### 5.4 Quy tắc đồng bộ (`Changed → Sync`)

- Mọi thao tác thêm, sửa, xóa, đổi thứ tự hoặc `Replace` trên tài nguyên nhóm ELEMENTS đang được Campaign sử dụng đều không tự động thay đổi Storefront mà chỉ gắn nhãn `Changed`.
- Khi Seller bấm `Sync`, hệ thống đẩy cập nhật một chiều trực tiếp sang toàn bộ Campaign đang dùng tài nguyên đó (không mở hộp thoại trung gian chọn từng Campaign).

![Trạng thái Changed và nút Sync trên thanh tiêu đề](clipart/images/35-sync-header-changed-badge.png)

### 5.5 Tác động sang Artwork Editor khi xóa tài nguyên

- Với `Clipart`, `Vector`, `Font`, `Pattern`: khi mở lại Artwork đang tham chiếu tài nguyên đã bị xóa khỏi Asset Library, Canvas hiển thị khung caro rỗng và danh sách Layer hiển thị biểu tượng dấu hỏi kèm ghi chú `Deleted from asset`.
- Với `Color`: áp dụng quy tắc bảo toàn giá trị màu; khi xóa Color Swatch hoặc Color Collection khỏi thư viện, mọi Element trên Artwork đã tô màu đó vẫn giữ nguyên mã màu gốc.

### 5.6 Quy tắc Thumbnail dùng chung

Mọi thay đổi Thumbnail đồng bộ trên khung xem trước chính, Thumbnail trên thẻ và Info Panel. Collection mặc định dùng Item đầu tiên làm Thumbnail; riêng Color Collection hiển thị 1 đến 5 dải màu dọc tương ứng các màu đầu tiên. Chi tiết đầy đủ xem tại [thumbnail/product-spec.md](thumbnail/product-spec.md).

## 6. Decisions

| Chủ đề | Quyết định |
|---|---|
| Thuật ngữ cho thư viện Color | Dùng thống nhất `Collection` trên toàn bộ 5 thư viện nhóm ELEMENTS, bỏ khái niệm `Palette`. |
| Phạm vi màu của Color Library | Chỉ hỗ trợ màu `Solid`; chưa hỗ trợ màu `Gradient`. |
| Điều hướng sau khi tạo Library mới | Mở thẳng vào bên trong Library rỗng vừa tạo thay vì đứng nguyên tại trang danh sách Library. |
| Cách tạo Collection và Upload | Hỗ trợ đủ 4 cách: tạo trống, chọn Upload files/folders qua menu thêm mới, kéo thả danh sách tệp (tự gom thành 1 Collection), hoặc kéo thả thư mục. Không hỗ trợ thư mục lồng nhiều cấp. |
| Cơ chế `Sync` | Đẩy đồng bộ thẳng sang các Campaign đang dùng ngay khi bấm `Sync`, bỏ bước modal chọn từng Campaign. |
| Xóa tài nguyên đang dùng trong Artwork chưa gắn Campaign | Xóa trực tiếp sau 1 bước xác nhận; chỉ bật cảnh báo bước 2 khi tài nguyên đang gắn với Campaign. |
| Cơ chế tạo Folder cho Character | Hệ thống tự động tạo Folder theo tên Artwork hoặc Campaign khi lưu tự động từ Artwork Editor. |

## 7. References

- **Đặc tả chi tiết từng phân hệ:** [Clipart](clipart/product-spec.md) · [Vector](vector/product-spec.md) · [Font](font/product-spec.md) · [Pattern](pattern/product-spec.md) · [Color](color/product-spec.md) · [Character](character/product-spec.md) · [Thumbnail Rules](thumbnail/product-spec.md)
- **Tài liệu nền tảng:** [PRODUCT.md](../../PRODUCT.md) · [CONTEXT.md](../../CONTEXT.md) · [DOMAIN-MODEL.md](../../DOMAIN-MODEL.md) · [FEATURE-MAP.md](../../FEATURE-MAP.md) · [USER-JOURNEYS.md](../../USER-JOURNEYS.md)
