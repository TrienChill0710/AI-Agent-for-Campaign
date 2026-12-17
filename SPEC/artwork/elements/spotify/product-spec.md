# Đặc tả sản phẩm — Spotify

- **Tính năng:** Spotify (`3.8.10` trong [FEATURE-MAP.md](../../../../FEATURE-MAP.md))
- **Đối tượng sử dụng:** Seller (thiết kế, lắp ghép thành phần và cấu hình cá nhân hóa) · Buyer (tìm và chọn bài hát mong muốn trên Storefront)
- **Trạng thái:** `ready-for-dev`
- **Cập nhật:** 2026-12-05
- **Thiết kế Figma:** [Create Artwork — 11. Spotify](https://www.figma.com/design/vcGwy2vzC6VpcVLoghRrOE/Create-Artwork?node-id=4657-32979&m=dev)

## 1. Overview

Spotify là công cụ tạo thiết kế bài hát tương tác trong Artwork Editor, giúp Seller dựng thẻ nhạc kính acrylic, khung ảnh bài hát kỷ niệm hay cốc, áo in mã Spotify mà không phải ghép tay từ chữ và ảnh tĩnh. Seller có thể dùng cụm mặc định, chọn mẫu bố cục dựng sẵn hoặc tự lắp ghép từng khối thông tin bài hát, mã quét, thanh phát nhạc và ảnh bìa; trên Storefront, Buyer chỉ cần tìm bài hát yêu thích là toàn bộ thiết kế tự cập nhật đồng bộ.

**Phạm vi triển khai:**
- [x] Thêm cụm bài hát Spotify mặc định, chọn rời 5 thành phần lắp ghép (tên bài, nghệ sĩ, mã quét, thanh phát nhạc, ảnh bìa) hoặc chèn nhanh 13 mẫu bố cục dựng sẵn.
- [x] Gộp/tách nhóm, nháy đúp chỉnh sâu từng thành phần con ngay bên trong cụm và đồng bộ nhiều biến thể bố cục qua `Shared Layer`.
- [x] Tìm kiếm và chọn bài hát nguồn (theo tên bài hoặc nghệ sĩ) để tự động đồng bộ tên bài, nghệ sĩ, mã quét và ảnh bìa album.
- [x] Tùy chỉnh kiểu chữ, mã quét (sóng âm kèm logo Spotify hoặc mã QR), 30 mẫu thanh điều khiển phát nhạc, màu đơn sắc và độ hòa trộn ảnh bìa.
- [x] Mở quyền tìm và chọn bài hát cho Buyer trên Storefront (kết hợp độc lập với khung tải ảnh cá nhân khi dùng mẫu ghép ảnh) và kiểm thử trực tiếp trên Canvas.

## 2. Context & Usecases

Thẻ nhạc kính acrylic, tranh lồng khung ảnh kỷ niệm, cốc sứ và áo thun in bài hát Spotify là dòng sản phẩm chủ lực trên Etsy, Shopify và Pinterest, nhưng mỗi mẫu lại phối khác nhau giữa bố cục, kiểu mã quét, thanh phát nhạc và ảnh bìa. Nếu đóng cứng cả cụm không cho tách sửa từng phần, Seller bị gò bó thiết kế; ngược lại, nếu ghép tay từ chữ và ảnh rời thì Buyer không thể chọn lại bài hát để tự động sinh đúng mã Spotify và ảnh bìa trên Storefront.

Các tình huống sử dụng chính:
- **Dựng nhanh khung ảnh bài hát kỷ niệm có ảnh riêng của Buyer:** Seller chọn một mẫu dựng sẵn có sẵn khung tải ảnh cá nhân, nháy đúp đổi mẫu thanh phát nhạc và màu mã quét, rồi bật quyền chọn bài hát cùng quyền tải ảnh cho Buyer.
- **Tự lắp ghép thẻ nhạc hoặc cốc, áo từ 5 thành phần rời:** Seller chèn riêng tên bài, nghệ sĩ, mã sóng âm có logo Spotify và thanh phát nhạc nét vẽ tay, sắp xếp tự do trên Artwork rồi gắn chung một bài hát nguồn.
- **Thiết kế sản phẩm bài hát cố định hoặc nhiều biến thể bố cục:** Seller tắt quyền chọn bài hát khi bán mẫu in cố định một ca khúc kinh điển, hoặc liên kết `Shared Layer` để giữ nguyên bài hát Buyer đã chọn khi đổi bố cục.

## 3. Expected Results

Sau khi sử dụng Spotify, Seller có được:
- **Tạo được thiết kế Spotify với đa dạng phong cách, ý tưởng cá nhân hóa:**
  - **Thẻ nhạc kính acrylic tối giản:** kết hợp bìa album, tên bài, nghệ sĩ, thanh phát nhạc và mã sóng âm có logo Spotify.
  - **Khung ảnh bài hát kỷ niệm:** ghép ảnh cá nhân do Buyer tải lên cùng thanh điều khiển phát nhạc nét vẽ tay và mã quét bài hát.
  - **Cốc, áo in mã QR dẫn tới ca khúc:** đổi mã quét sang dạng QR vuông phối màu tương phản với nền sản phẩm.
  - **Bố cục tự lắp ghép từng khối:** chọn rời tên bài, nghệ sĩ, mã quét, thanh phát nhạc hoặc bìa album để sắp xếp tự do trên Artwork.
- **Bắt đầu nhanh hơn từ kho mẫu của MakeIt:** sử dụng ngay 13 mẫu bố cục Spotify được tổng hợp từ những thiết kế đẹp trên Pinterest, Etsy và các cửa hàng cá nhân hóa (cùng 30 kiểu thanh điều khiển phát nhạc), có thể tách nhóm hoặc nháy đúp tinh chỉnh từng phần.
- **Mở trải nghiệm chọn bài hát mượt mà cho Buyer trên Storefront:** cấu hình đã kiểm thử trực tiếp trên Canvas, sẵn sàng sinh tùy chọn tìm bài hát (và tùy chọn tải ảnh nếu dùng mẫu ghép ảnh) đồng bộ tên bài, nghệ sĩ, mã quét và ảnh bìa trên Live Preview và Printfile.

## 4. Userflows

### 4.1 Khởi tạo Spotify (`Add a Spotify`, `Template`, `Element`) và thao tác nhóm

| Bước 1: Mở panel Spotify (`Spotify`) | Bước 2: Chèn cụm mặc định (`Add a Spotify`) | Bước 3: Chèn mẫu ghép ảnh (`Template`) |
|---|---|---|
| ![Panel Spotify gồm nút Add a Spotify, 5 thẻ Element và lưới Template](images/01-spotify-drawer.png) | ![Cụm Spotify mặc định sau khi bấm Add a Spotify kèm Floating Toolbar và tab Design](images/02-add-spotify-group.png) | ![Chèn một Template dựng sẵn kết hợp Image Placeholder và thành phần Spotify](images/03-template-inserted.png) |
| Mở mục phần tử (`Element`) trên thanh công cụ bên trái và chọn `Spotify` để thấy nút thêm cụm mặc định, 5 thành phần rời và lưới 13 mẫu dựng sẵn (`Template`). | Bấm thêm mặc định (`Add a Spotify`) chèn cụm 5 thành phần đồng bộ theo bài hát mẫu dạng nhóm (`Group`), hỗ trợ tách nhóm (`Ungroup`) và đồng bộ `Shared Layer`. | Chọn mẫu trong lưới (`Template`) để chèn nhanh bố cục hoàn chỉnh; các mẫu khung ảnh kỷ niệm gắn sẵn khung tải ảnh (`Image Placeholder`) cho Buyer. |

| Bước 4: Nháy đúp chọn riêng thành phần con trong cụm |
|---|
| ![Nháy đúp chọn riêng Image Placeholder bên trong cụm Template để chỉnh sửa](images/04-edit-child-element.png) |
| Seller có thể bấm tách nhóm (`Ungroup`) thành các lớp rời, hoặc nháy đúp trực tiếp vào một thành phần con bên trong cụm (như khung tải ảnh, thanh phát nhạc hay mã quét) để chỉnh bảng thuộc tính riêng mà không làm vỡ nhóm. |

### 4.2 Tìm và gắn bài hát nguồn (`Spotify input` & `Choose song`)

| Bước 1: Mở bảng chọn bài hát (`Choose song`) | Bước 2: Xem danh sách bài theo nghệ sĩ (`Artist`) | Nhánh ngoại lệ: Không có kết quả (`No result found`) |
|---|---|---|
| ![Panel Choose song mở đè cạnh Right Panel với Recently used và Popular](images/05-choose-song-panel.png) | ![Tìm từ khóa nghệ sĩ và xem danh sách Popular của nghệ sĩ đó](images/06-choose-song-artist-list.png) | ![Trạng thái No result found khi từ khóa không khớp bài hát hay nghệ sĩ](images/12-choose-song-no-result.png) |
| Bấm chỉnh bài hát nguồn (`Spotify input`) mở bảng chọn bài (`Choose song`) nổi cạnh cột phải. Khi chọn một bài, bảng không tự đóng để Seller thử liên tiếp nhiều bài khác trên Canvas. | Gõ từ khóa sẽ chia kết quả thành nghệ sĩ (`Artist`) và bài hát (`Song`); bấm vào nghệ sĩ để mở danh sách bài nổi bật (`Popular`) và lọc riêng trong phạm vi nghệ sĩ đó. | Khi từ khóa không khớp bài hát hay nghệ sĩ nào, bảng hiển thị trạng thái trống (`No result found`) kèm nút `×` xóa nhanh ô tìm kiếm. |

### 4.3 Tùy biến từng thành phần trong thiết kế (`Design`)

| Mã quét (`Song Code`): Sóng âm, QR & Logo | Thanh phát nhạc (`Player Control`): 30 mẫu sẵn | Ảnh bìa (`Album Artwork`): Tự đồng bộ theo bài |
|---|---|---|
| ![Chỉnh Song Code sang Barcode, bật Logo Spotify và chọn màu Solid trong Choose color](images/07-song-code-barcode-logo.png) | ![Mở panel Choose template cho Player Control với Recently used và All templates](images/08-player-control-templates.png) | ![Album Artwork tự cập nhật ảnh bìa mới khi đổi bài hát ở Spotify input](images/09-album-artwork-sync.png) |
| Chuyển mã quét (`Song Code`) giữa sóng âm (`Barcode`, có công tắc bật biểu tượng `Logo Spotify`) hoặc mã vuông (`QR Code`) và chọn màu đơn sắc (`Solid`). | Mở bảng chọn mẫu (`Choose template`) cho thanh phát nhạc (`Player Control`) để đổi giữa 30 kiểu tối giản, đầy đủ hoặc nét vẽ tay và chỉnh màu đơn sắc. | Ảnh bìa (`Album Artwork`) tự động thay theo bài hát đang gắn ở bài hát nguồn (`Spotify input`) nhưng không ghi đè khung ảnh cá nhân (`Image Placeholder`) nếu có. |

### 4.4 Cấu hình cá nhân hóa (`Personalize`) và khung xem trước (`Buyer preview`)

| Bước 1: Bật chọn bài (`Song`) & gõ tìm trên xem trước | Bước 2: Kiểm tra cập nhật đồng bộ (`Buyer preview`) |
|---|---|
| ![Tab Personalize bật công tắc Song và gõ tìm bài hát trên thẻ Buyer preview](images/10-personalize-search-song.png) | ![Chọn bài hát trên Buyer preview tự cập nhật bản xem trước theo bài mới](images/11-personalize-song-applied.png) |
| Quyền chọn bài hát (`Song`) mặc định bật sẵn và mở khung xem trước (`Buyer preview`); gõ tên bài hát hoặc nghệ sĩ vào ô bài hát (`Your song`) để xem danh sách gợi ý. | Chọn một bài trong gợi ý sẽ cập nhật đồng bộ tên bài, nghệ sĩ, mã quét và ảnh bìa ngay trên khung xem trước mà không làm đổi bài mẫu ở thiết kế gốc. |

## 5. Business Rules & Data

### 5.1 Phân loại `5` thành phần Spotify và ma trận thuộc tính Tab `Design`

Mọi thành phần Spotify trên Canvas đều có khối `Transform` (`Align`, `W × H`, khóa tỷ lệ, `Rotate`, `Flip`) và khối `Spotify input` (bài hát mặc định khi mới khởi tạo là `Hey Jude` của `The Beatles`).

| Thành phần / Ngữ cảnh chọn | Vai trò hiển thị | Thuộc tính riêng trên Tab `Design` | Quy tắc mặc định & giới hạn |
|---|---|---|---|
| **Cụm `Spotify` (`Group`)** | Nhóm hoàn chỉnh chèn từ `Add a Spotify` hoặc `Template` | `Spotify input`, `Text style`, `Song code` (`QR Code` / `Barcode`) | Cho phép `Ungroup` tách lớp hoặc nháy đúp chỉnh sâu từng thành phần con; đổi bài hát ở cụm sẽ đồng bộ tất cả thành phần con bên trong. |
| **`Track Title`** | Tên bài hát tự động lấy từ bài hát đang gắn | `Text style`: Font (Hệ thống / `Libraries` / Upload `.ttf`, `.otf` tối đa `10 MB`), cỡ `Auto`, căn lề, màu `Solid` | Chỉ hỗ trợ màu đơn sắc `Solid` (`HEX` + `Opacity 0%–100%`), chưa hỗ trợ `Gradient`. |
| **`Artist Name`** | Tên nghệ sĩ tự động lấy từ bài hát đang gắn | `Text style`: Font, cỡ `Auto`, căn lề, màu `Solid` | Dùng chung cơ chế chọn phông và bảng màu `Solid` như `Track Title`. |
| **`Song Code`** | Mã quét liên kết trực tiếp tới bài hát trên Spotify | `Song code`: `Barcode` (sóng âm) hoặc `QR Code`; công tắc `Logo Spotify`; `Text color` (`Solid`) | Công tắc `Logo Spotify` chỉ áp dụng hiển thị biểu tượng Spotify ở đầu dải mã `Barcode`. |
| **`Player Control`** | Thanh tiến trình và cụm nút điều khiển phát nhạc trang trí | `Template` (mở `Choose template` với `Recently used` + `All templates`, mặc định `Basic`); `Text color` (`Solid`) | Hỗ trợ `30` mẫu `Player Control` (`18` mẫu tối giản và `12` mẫu trình phát đầy đủ kèm kiểu nét vẽ tay); màu `Solid` áp đồng bộ cho toàn bộ thanh và biểu tượng. |
| **`Album Artwork`** | Ảnh bìa album chính thức lấy từ dữ liệu bài hát | `Appearances`: `Opacity` và `Blending mode` | Tự thay ảnh bìa mỗi khi đổi bài hát ở `Spotify input`. Nếu muốn vùng ảnh để Buyer tự tải ảnh riêng, dùng `Image Placeholder` trong `Template`. |

### 5.2 Quy tắc hoạt động của `Choose song` và đồng bộ dữ liệu bài hát
- **Giữ mở panel `Choose song` khi chọn thử:** Khi Seller chọn bài hát trong `Recently used`, `Popular` hay kết quả tìm kiếm, Canvas và `Spotify input` cập nhật ngay nhưng panel `Choose song` giữ nguyên trạng thái mở (tương tự `Choose color`) để Seller dễ thử nhiều bài liên tiếp cho tới khi bấm `×` hoặc nhấp ra ngoài.
- **Cấu trúc tìm kiếm trong `Choose song`:** khi ô `Search song or artist` trống, hiển thị 2 mục `Recently used` và `Popular`. Khi có từ khóa, chia kết quả thành `Artist` và `Song`; bấm vào một `Artist` mở màn hình danh sách `Popular` của nghệ sĩ đó với thanh tiêu đề `← [Tên nghệ sĩ]` (không dùng breadcrumb) và ô `Search song` lọc trong phạm vi nghệ sĩ.
- **Đồng bộ không đè lên `Image Placeholder`:** đổi bài hát trong `Spotify input` tự động cập nhật `Track Title`, `Artist Name`, `Song Code` và `Album Artwork`, nhưng **không** ghi đè ảnh kiểm thử hay khung chờ `SHOPPER'S IMAGE HERE` của `Image Placeholder` đặt trong cùng `Template`.

### 5.3 Cấu hình `Tab: Personalize` và ánh xạ sang Option của Buyer

| Cài đặt trong `Tab: Personalize` | Trạng thái mặc định | Tùy chọn tương ứng sinh ra cho Buyer trên Storefront |
|---|---|---|
| **`Song`** (*"Buyers can choose their own song to display on artwork"*) | Bật (`ON`) | Tạo `1` tùy chọn tìm và chọn bài hát (`Your song` kèm ô `Search song or artist`) cho Buyer. Khi Buyer chọn bài mới, `Live Preview` và `Printfile` tự động cập nhật đồng bộ toàn bộ các thành phần Spotify liên kết (`Track Title`, `Artist Name`, `Song Code`, `Album Artwork`). |
| **`Song` tắt (`OFF`)** | Tắt theo thao tác Seller | Không sinh tùy chọn chọn bài hát trên Storefront; toàn bộ thành phần Spotify giữ cố định bài hát Seller đã thiết kế ở tab `Design`. |

- **Phối hợp với `Image Placeholder` trong `Template`:** thành phần `Image Placeholder` nằm trong `Template` Spotify cấu hình cá nhân hóa riêng tại tab `Personalize` của `Image Placeholder` (`Upload image` và `Apply effects`), tách biệt với công tắc `Song` của Spotify và sinh tùy chọn tải ảnh (`Image Upload`) độc lập cho Buyer trên Storefront.
- **Liên kết nhiều Layout (`Shared Layer`):** trên `Floating Toolbar`, cụm `Spotify` dùng `Create multiple share layer` và thành phần đơn lẻ dùng `Create share layer` để dùng chung thiết lập cá nhân hóa và giữ nguyên bài hát Buyer đã chọn khi đổi Layout trong cùng Page.

### 5.4 Quy tắc chuẩn hóa UI khi triển khai
- **Nhất quán nhãn thuộc tính ở tab `Design`:** dùng thống nhất nhãn `Song code` (với `Barcode` / `QR Code` và `Logo Spotify`) cho `Song Code`, và nhãn `Template` (mở `Choose template`) cho `Player Control`, tránh dùng lẫn nhãn `Style`.
- **Vị trí và độ sâu panel `Choose song`:** panel `Choose song` hiển thị nổi đè lên vùng chuyển tiếp cạnh Right Panel kèm đổ bóng (`shadow`) giống panel `Choose color`; bỏ hàng `Current song` dư thừa bên trong danh sách `Choose song` vì bài hát hiện tại đã hiển thị ngay tại khối `Spotify input`.
- **Giá trị mặc định `Opacity`:** `Album Artwork` và `Image Placeholder` khởi tạo với `Opacity` mặc định `100%` (sửa giá trị placeholder `0%` hiển thị nhầm trên bản vẽ).

## 6. Decisions

| Chủ đề | Quyết định |
|---|---|
| Kiến trúc Left Panel `Spotify` | Tổ chức giống `Calendar` gồm 3 phần: nút CTA `Add a Spotify`, `5` thẻ `Element` độc lập và lưới `13` mẫu `Template` dựng sẵn. |
| Phân biệt nhãn `Song code` và `Template` | Tách rõ nhãn `Song code` (chọn `Barcode` hoặc `QR Code` + công tắc `Logo Spotify`) cho mã quét, và nhãn `Template` (`Choose template`) cho `Player Control`. |
| Hành vi panel `Choose song` | Hiển thị nổi đè có bóng đổ cạnh Right Panel, bỏ mục `Current song`, không dùng breadcrumb khi vào trang nghệ sĩ, và giữ mở panel sau khi bấm chọn bài để Seller dễ thử nhiều bài liên tiếp. |
| Cập nhật `Album Artwork` vs `Image Placeholder` | Đổi bài hát trong `Spotify input` tự thay ảnh bìa của `Album Artwork`, còn các `Template` cần ảnh cá nhân của Buyer sử dụng `Image Placeholder` cấu hình độc lập. |
| Phạm vi màu sắc trên Spotify | Toàn bộ màu chữ, mã quét và thanh phát nhạc chỉ hỗ trợ màu đơn sắc `Solid`, đồng bộ với chuẩn màu chung của MakeIt. |

## 7. References

- **Tài liệu cùng phân hệ:** [SPEC/artwork/elements/overview.md](../overview.md) · [SPEC/artwork/overview.md](../../overview.md)
- **Tài liệu liên quan:** [Image Placeholder](../image/image-placeholder/product-spec.md) · [Shared Layer](../../layer-panel-and-mask/shared-layer/product-spec.md)
- **Tài liệu nền tảng:** [FEATURE-MAP.md](../../../../FEATURE-MAP.md) · [CONTEXT.md](../../../../CONTEXT.md) · [DOMAIN-MODEL.md](../../../../DOMAIN-MODEL.md)
