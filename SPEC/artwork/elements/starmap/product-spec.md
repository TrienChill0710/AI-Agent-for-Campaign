# Đặc tả sản phẩm — Star Map

- **Tính năng:** Star Map (`3.8.4` trong [FEATURE-MAP.md](../../../../FEATURE-MAP.md))
- **Đối tượng sử dụng:** Seller (thiết kế và cấu hình) · Buyer (chọn ngày, địa điểm và phong cách trên Storefront)
- **Trạng thái:** `production` (thiết kế v1) · `ready-for-dev` (thiết kế v2 bổ sung ánh sáng khí quyển & cấu hình cá nhân hóa cho Buyer)
- **Cập nhật:** 2026-12-05
- **Thiết kế Figma:** [Create Artwork — 9. Starmap](https://www.figma.com/design/vcGwy2vzC6VpcVLoghRrOE/Create-Artwork?node-id=2167-52740&m=dev)

## 1. Overview

Star Map là công cụ tạo bản đồ sao thiên văn trong Artwork Editor, giúp Seller dựng hình bầu trời đêm chính xác theo ngày và địa điểm kỷ niệm ngay trên thiết kế sản phẩm. Thay vì xuất ảnh tĩnh từ phần mềm ngoài, Seller có thể bật/tắt và phối màu độc lập các lớp thiên văn, dùng sẵn kho giao diện mẫu hoặc tải ảnh bầu trời riêng, đồng thời mở cho Buyer tự chọn ngày, địa điểm và phong cách ngay trên Storefront.

**Phạm vi triển khai:**
- [x] Thêm bản đồ sao trực tiếp vào bố cục thiết kế và hỗ trợ đồng bộ nhiều biến thể bố cục qua `Shared Layer`.
- [x] Tùy chỉnh kích thước và các lớp thiên văn cơ bản (nền trời, sao, dải Ngân Hà, chòm sao, lưới kinh vĩ tuyến) bằng màu đơn sắc.
- [x] Nâng cấp giao diện chỉnh sửa trực tiếp từng lớp trên bảng thuộc tính và bổ sung lớp ánh sáng khí quyển viền đĩa sao.
- [x] Mở cấu hình cá nhân hóa cho Buyer chọn ngày, địa điểm và bộ phong cách (gồm 15 mẫu dựng sẵn, tải ảnh nền riêng và chỉnh sửa từng mẫu).
- [x] Kiểm thử trực tiếp trải nghiệm mua hàng ngay trên Canvas và tự động sinh bộ tùy chọn tương ứng khi tạo Campaign.

## 2. Context & Usecases

Sản phẩm POD kỷ niệm ngày cưới, ngày sinh hay lần đầu gặp gỡ (poster, canvas, cốc, trang sức, áo thun) cần tái hiện chính xác bầu trời sao tại đúng thời điểm và địa điểm của từng Buyer. Nếu xuất ảnh bản đồ sao tĩnh từ công cụ ngoài, Buyer không thể tự đổi ngày, địa điểm hay phối màu trên Storefront; ngược lại, công cụ quá ít lớp chỉnh sửa khiến Seller khó dựng các phong cách đa dạng như trên Pinterest và Etsy.

Các tình huống sử dụng chính:
- **Đặt bản đồ sao nền trong suốt lên ảnh hoặc phôi sản phẩm:** Seller tắt nền bầu trời (hoặc chọn mẫu nền trong suốt) để chỉ giữ lại các vì sao, chòm sao và dải Ngân Hà phủ trực tiếp lên ảnh kỷ niệm hoặc nền Artwork.
- **Tạo chiều sâu theo phong cách cổ điển hoặc hiện đại:** Seller bật thêm lưới kinh vĩ tuyến và vầng hào quang viền trong, điều chỉnh độ dày đường nối, mật độ sao và phối màu đơn sắc từng lớp.
- **Cung cấp nhiều phong cách để Buyer chọn nhanh trên Storefront:** Seller mở quyền chọn ngày, địa điểm và phong cách, chọn các mẫu phù hợp trong kho giao diện sẵn, tải thêm ảnh nền nghệ thuật riêng rồi kiểm thử trực tiếp trước khi bán.

## 3. Expected Results

Sau khi sử dụng Star Map, Seller có được:
- **Tạo được bản đồ sao với đa dạng phong cách, ý tưởng cá nhân hóa:**
  - **Bầu trời đêm cổ điển:** nền tối tương phản cao, sao sáng rõ kèm đường nối chòm sao và dải Ngân Hà.
  - **Bản đồ sao nền trong suốt:** tắt lớp nền trời để phủ trực tiếp các vì sao và chòm sao lên ảnh kỷ niệm hoặc phôi sản phẩm.
  - **Phong cách thiên văn cổ điển:** bật thêm lưới kinh vĩ tuyến và phối tông màu ánh vàng hoặc sepia.
  - **Đĩa sao hiện đại có chiều sâu:** thêm lớp hào quang khí quyển tỏa tròn dọc viền trong đĩa sao.
  - **Bản đồ sao nghệ thuật cá nhân hóa:** tải ảnh bầu trời hoặc ảnh nền riêng kết hợp các lớp sao đổi màu nổi phía trên.
- **Bắt đầu nhanh hơn từ kho mẫu dựng sẵn của MakeIt:** sử dụng ngay 15 giao diện được tổng hợp từ những thiết kế bản đồ sao đẹp trên Pinterest, Etsy và các cửa hàng cá nhân hóa (từ tông tối hiện đại, ánh vàng cổ điển, lãng mạn đến nền trong suốt), có thể đổi tên và phối lại màu từng lớp theo phong cách cửa hàng.
- **Mở trải nghiệm cá nhân hóa trực quan cho Buyer trên Storefront:** cấu hình chọn ngày, địa điểm và phong cách đã kiểm thử trực tiếp trên Canvas, đồng bộ được giữa nhiều biến thể bố cục và sẵn sàng sinh bộ tùy chọn sang Campaign.

## 4. Userflows

### 4.1 Thêm bản đồ sao và bật/tắt các lớp thiên văn

| Bước 1: Mở công cụ bản đồ sao (`Starmap`) | Bước 2: Bản đồ sao khởi tạo trên Canvas | Bước 3: Bật/tắt độc lập từng lớp (`−` / `+`) |
|---|---|---|
| ![Chọn công cụ Starmap trong danh sách Element ở Left Toolbar](images/01-main-flow-select-starmap-element.png) | ![Layer Starmap mới thêm vào giữa Layout cùng Floating Toolbar và tab Design](images/02-main-flow-starmap-added-on-canvas.png) | ![Tắt các lớp thiên văn bằng nút trừ để chỉ giữ lại đĩa nền Sky background](images/03-design-all-elements-removed.png) |
| Mở mục phần tử (`Element`) trên thanh công cụ bên trái và chọn bản đồ sao (`Starmap`) để thêm trực tiếp vào bố cục (`Layout`) đang mở. | Bản đồ sao mới luôn khóa tỷ lệ hình tròn ở tâm bố cục và bật sẵn 4 lớp cơ bản gồm nền trời (`Sky background`), sao (`Stars`), dải Ngân Hà (`Milky way`) và chòm sao (`Constellation`); lưới kinh vĩ tuyến (`Graticule`) và ánh sáng khí quyển (`Atmosphere`) mặc định ẩn để tránh rối mắt. | Bấm nút `−` để ẩn lớp khỏi bản đồ sao và thu gọn nhóm đó thành nút `+`. Seller có thể tắt cả nền trời (`Sky background`) để tạo bản đồ sao trong suốt phủ lên thiết kế bên dưới. |

### 4.2 Tùy chỉnh 6 lớp thiên văn (`Design`)

| Bước 1: Nền bầu trời (`Sky background`) | Bước 2: Mật độ và màu sao (`Stars`) | Bước 3: Dải Ngân Hà (`Milky way`) |
|---|---|---|
| ![Bảng Choose color chỉnh màu Solid và thanh Opacity cho Sky background](images/04-design-sky-background-color-picker.png) | ![Chỉnh màu Solid và thanh trượt Complexity cho lớp Stars](images/05-design-stars-color-picker.png) | ![Đổi màu Solid cho lớp Milky way giữ nguyên độ mờ hòa trộn](images/08-design-milky-way-color-picker.png) |
| Chỉnh màu đơn sắc (`Solid`) và độ mờ (`Opacity`) của nền trời theo thời gian thực qua bảng chọn màu (`Choose color`). | Giảm mức độ phức tạp (`Complexity`) sẽ lọc bớt các ngôi sao mờ, chỉ giữ lại những ngôi sao sáng nhất; tăng lên sẽ hiển thị bầu trời dày đặc hơn. | Đổi sắc độ dải Ngân Hà (`Milky way`) theo ý muốn; lớp này giữ độ mờ hòa trộn cố định để không che khuất ngôi sao và đường chòm sao. |

| Bước 4: Đường chòm sao (`Constellation`) | Bước 5: Lưới kinh vĩ tuyến (`Graticule`) | Bước 6: Ánh sáng khí quyển (`Atmosphere`) |
|---|---|---|
| ![Chỉnh màu Solid và độ dày nét Width cho đường nối chòm sao](images/09-design-constellation-color-width.png) | ![Bật lớp lưới kinh vĩ tuyến Graticule với ô màu và độ dày Width](images/10-design-graticule-added.png) | ![Bật lớp Atmosphere và đổi màu Solid tạo hiệu ứng hào quang viền trong](images/14-design-atmosphere-color-picker.png) |
| Đổi màu và độ dày nét (`Width`) cho các đường nối giữa những ngôi sao trong từng chòm sao. | Bấm `+` để hiện hệ thống kinh tuyến, vĩ tuyến thiên cầu (`Graticule`), sau đó chỉnh màu và độ dày nét lưới (`Width`). | Bấm `+` để tạo vầng hào quang tỏa tròn dọc rìa trong đĩa bản đồ sao (`Atmosphere`) và mờ dần vào tâm theo màu đã chọn. |

### 4.3 Cấu hình cá nhân hóa (`Personalize`) và kiểm thử ngày, địa điểm

| Bước 1: Mở chế độ cá nhân hóa (`Personalize`) | Bước 2: Thử chọn ngày trên lịch (`Date`) | Bước 3: Thử tìm địa điểm (`Location`) |
|---|---|---|
| ![Mở Tab Personalize với hai công tắc và khung Buyer preview bên cạnh Canvas](images/16-personalize-tab-and-buyer-preview.png) | ![Chọn tháng, năm và ngày trên Calendar dropdown trong Buyer preview](images/18-personalize-date-picker-calendar.png) | ![Nhập từ khóa tìm kiếm địa điểm hiển thị danh sách gợi ý tối đa 5 địa điểm](images/19-personalize-location-autocomplete.png) |
| Hai quyền cá nhân hóa ngày/địa điểm (`Date and Location`) và bộ phong cách (`Style`, chọn sẵn `Dark`) mặc định bật sẵn. Mọi thao tác thử trên khung xem trước (`Buyer preview`) không làm thay đổi bản thiết kế gốc (`Design`). | Chọn ngày (`Date`) trên lịch xổ xuống sẽ tính lại bầu trời sao tại mốc `00:00` giờ địa phương của địa điểm đang chọn. | Gõ từ khóa vào ô địa điểm (`Location`) để xem tối đa `5` gợi ý kèm khu vực/quốc gia; chọn một địa điểm để cập nhật bầu trời theo tọa độ mới. |

### 4.4 Chọn bộ phong cách (`Style`), tải ảnh nền riêng và chỉnh sửa từng mẫu

| Bước 1: Kho 15 mẫu dựng sẵn (`Style`) | Bước 2: Chọn nhiều mẫu cho Buyer | Bước 3: Xem thử từng mẫu (`Buyer preview`) |
|---|---|---|
| ![Lưới 3 cột gồm 15 theme dựng sẵn và nút Add your own theme](images/28-personalize-style-grid-full.png) | ![Tích chọn nhiều thẻ Style và đồng bộ thành dải swatch trên Buyer preview](images/20-personalize-style-multi-select.png) | ![Bấm vào swatch Style trong Buyer preview để xem trước giao diện Light](images/21-personalize-style-preview-live.png) |
| Lưới cung cấp 15 mẫu giao diện dựng sẵn (13 mẫu nền màu và 2 mẫu nền trong suốt) kèm nút tải ảnh nền riêng (`Add your own theme`) ở cuối danh sách. | Tích chọn một hoặc nhiều mẫu phong cách (`Style`) để mở cho Buyer; các mẫu đã chọn hiện ngay thành dải lựa chọn bên khung xem trước (`Buyer preview`). | Bấm vào từng mẫu trên khung xem trước (`Buyer preview`) để kiểm tra giao diện thực tế mà vẫn giữ nguyên bản thiết kế gốc trên Canvas. |

| Bước 4: Tải ảnh nền riêng (`Add your own theme`) | Bước 5: Chỉnh sửa mẫu dựng sẵn (`Edit style`) | Bước 6: Chỉnh sửa mẫu ảnh tự tải (`Edit style`) |
|---|---|---|
| ![Custom theme mới tạo từ ảnh tải lên xuất hiện trong lưới Style](images/24-personalize-custom-theme-uploaded.png) | ![Flyout Edit style của preset Dark có ô Name và bảng màu từng lớp](images/29-personalize-edit-preset-style-name.png) | ![Flyout Edit style của custom theme có ô Name, Sky background dạng Image và màu các lớp sao](images/30-personalize-edit-custom-theme-name.png) |
| Ảnh tải lên qua nút tải mẫu riêng (`Add your own theme`) thay cho nền màu bầu trời (`Sky background`), còn các lớp sao và chòm sao vẫn vẽ nổi phía trên và đổi màu được. | Mở bảng chỉnh sửa mẫu (`Edit style`) không làm đổi trạng thái tích chọn của mẫu đó; thay đổi tên (`Name`) và màu chỉ áp dụng riêng cho mẫu này trong Artwork hiện tại. | Với mẫu tải ảnh riêng, ô tên (`Name`) gợi ý đặt tên mới, nền trời (`Sky background`) hiển thị dạng ảnh (`Image`), còn 5 lớp thiên văn phía trên vẫn chỉnh màu độc lập. |

## 5. Business Rules & Data

### 5.1 Cấu trúc lớp và thông số trên Tab `Design`
- **Thứ tự nhóm thiết lập từ trên xuống:** `Transform` → `Sky background` → `Stars` → `Milky way` → `Constellation` → `Graticule` → `Atmosphere`.
- **Trạng thái khởi tạo:** `Transform` khóa tỷ lệ `1:1`; 4 nhóm bật sẵn (`−`) gồm `Sky background`, `Stars`, `Milky way`, `Constellation`; 2 nhóm tắt sẵn (`+`) gồm `Graticule`, `Atmosphere`.
- **Màu sắc:** Mọi ô màu trên tab `Design` và trong Flyout `Edit style` chỉ hỗ trợ màu đơn sắc `Solid` (`HEX`, `Opacity` `0%–100%`, Eyedropper, `Recently used`, `Solid colors`); chưa hỗ trợ `Gradient`.
- **Thông số chi tiết theo từng lớp:**
  - `Sky background`: màu `Solid` + `Opacity` (`0%–100%`).
  - `Stars`: màu `Solid` + `Complexity` (`0%–100%`).
  - `Milky way`: màu `Solid`, độ mờ hòa trộn cố định.
  - `Constellation` và `Graticule`: màu `Solid` + `Width` (thanh trượt và nút `−` / `+`).
  - `Atmosphere`: màu `Solid` tạo vầng hào quang tỏa tròn dọc rìa trong đĩa sao.
- **Tắt toàn bộ lớp:** Khi tắt hết cả 6 lớp (gồm cả `Sky background`), layer `Starmap` vẫn giữ khung chọn trên Canvas và Layer Panel để Seller bấm `+` bật lại với cấu hình gần nhất.
- **Hỗ trợ `Shared Layer`:** Nút `Create share layer` trên Floating Toolbar đồng bộ toàn bộ cấu hình `Personalize` giữa các `Layout` trong cùng một `Page` và chỉ sinh `1` cụm tùy chọn dùng chung trên Storefront.

### 5.2 Quy tắc `Style`, `Add your own theme`, `Edit style` và `Buyer preview`
- **Danh sách `15` theme dựng sẵn:**
  - `13` theme nền màu: `Dark`, `Light`, `Midnight`, `Golden Night`, `Jewel`, `Sunflower`, `Vintage`, `Romantic`, `Copper`, `Beach`, `Garden`, `Desert`, `Forest`.
  - `2` theme nền trong suốt: `Transparent light`, `Transparent dark`.
- **Tối thiểu lựa chọn khi bật `Style`:** Mặc định tích chọn sẵn `Dark` và luôn giữ tối thiểu `1` theme được chọn khi công tắc `Style` đang bật.
- **Định dạng ảnh trong `Add your own theme`:** Đồng bộ Asset Libraries (`PNG`, `JPG`, `WebP`, `SVG`, tối đa `20 MB`/tệp).
- **Phạm vi tác động của `Edit style` và `Buyer preview`:** Chỉnh `Name` và bảng màu trong `Edit style` chỉ áp dụng cho thẻ `Style` đó trong Artwork hiện tại, không ghi đè tab `Design` và không đổi trạng thái tích chọn. Thao tác thử trên `Buyer preview` không ghi đè thiết kế gốc.

### 5.3 Ánh xạ `Tab: Personalize` sang Option cho Buyer và quy tắc `Scenario`

| Cài đặt trong `Tab: Personalize` | Hiển thị trên `Buyer preview` & Storefront | Tùy chọn sinh ra cho Buyer (`Option Set` / `Scenario`) | Quy tắc dữ liệu & ràng buộc |
|---|---|---|---|
| **`Date and Location`** (mặc định bật) | Trường `Date` (lịch chọn tháng/năm/ngày) và `Location` (gợi ý tối đa `5` địa điểm) | Sinh `1` cụm **`Star Map Search`** liên kết layer `Starmap`, `Required` mặc định bật | Tính bầu trời theo tọa độ `Location` tại `00:00` giờ địa phương của `Date` (chưa tách bộ chọn giờ). |
| **`Style`** (mặc định bật, chọn sẵn `Dark`) | Dải chọn `Style` gồm các theme Seller đã tích chọn | Sinh `1` tùy chọn **`Select style`** (Swatch/Dropdown) | Luôn giữ tối thiểu `1` theme; ảnh custom theme và màu đã sửa qua `Edit style` đi theo từng giá trị. |
| **`Date and Location` tắt, `Style` bật** | Chỉ hiển thị dải chọn `Style` | Chỉ sinh **`Select style`** | Cố định bầu trời theo ngày và địa điểm mặc định của Artwork (nếu có). |
| **Cả hai công tắc đều tắt** | Ẩn toàn bộ trường nhập của `Starmap` | Không sinh tùy chọn nào | Layer `Starmap` trở thành phần tử tĩnh trên Storefront. |

- **Khởi tạo `Scenario` và quyền chỉnh sửa:** `Date` và `Location` chỉ lấy giá trị hợp lệ đã lưu trong Artwork (không lấy dữ liệu thử từ `Buyer preview`, không tự điền ngày hiện tại hay `New York`); trường chưa lưu giữ trống để Seller tiếp tục thiết lập. Sau khi áp dụng `Scenario`, Seller có toàn quyền chỉnh sửa mọi option trong `Option Set`. Giới hạn ngày hoặc địa điểm chỉ lấy từ thiết lập nguồn đã khai báo.

### 5.4 Ràng buộc nhập liệu, xử lý lỗi và chuẩn hóa UI từ Figma
- **Tìm kiếm `Location`:** Gợi ý tối đa `5` địa điểm kèm khu vực/quốc gia; khi không có kết quả hoặc mất kết nối, hiện `No locations found` và giữ tọa độ hợp lệ gần nhất.
- **Ô nhập số (`Opacity`, `Complexity`, `Width`) và tải tệp:** Chặn ký tự không phải số, tự đưa về ngưỡng hợp lệ gần nhất khi rời ô nhập hoặc nhấn `Enter`. Ảnh sai định dạng hoặc vượt dung lượng trong `Add your own theme` báo lỗi rõ ràng và không tạo thẻ theme rỗng. Lỗi lưu hoàn tác về trạng thái hợp lệ gần nhất.
- **Chuẩn hóa UI khi triển khai từ Figma:**
  - Tiêu đề Right Property Panel ở tab `Personalize` hiển thị `Starmap` (sửa nhãn `Spotify` còn sót trên mockup).
  - Nhãn lớp thứ 6 trong `Edit style` viết đúng chính tả `Atmosphere` (sửa `Astmostphere`), hiển thị đủ cả 6 lớp và ô `Name`.
  - Lưới theme dựng sẵn hiển thị đúng `15` theme duy nhất (không lặp `Transparent dark`).
  - Left Toolbar dùng nhãn `Element` (thay cho `More`) và bỏ thanh toolbar phụ ở đáy Canvas.

## 6. Decisions

| Chủ đề | Quyết định |
|---|---|
| Phân vai 2 panel | `Element > Starmap` ở Left Toolbar chỉ để chèn nhanh layer; toàn bộ thiết kế đặt ở tab `Design` và cá nhân hóa đặt ở tab `Personalize` kèm `Buyer preview` trên Right Property Panel. |
| Cấu trúc Tab `Design` v2 & màu `Solid` | Xếp dọc 6 nhóm bật/tắt trực tiếp (`Sky background`, `Stars`, `Milky way` giữ độ mờ cố định, `Constellation`, `Graticule`, `Atmosphere`); chỉ hỗ trợ màu `Solid`. |
| Hỗ trợ `Shared Layer` | Floating Toolbar luôn bật `Create share layer` để đồng bộ cá nhân hóa giữa các `Layout` trong cùng một `Page`. |
| Cấu hình `Date and Location` | Gộp chung dưới 1 công tắc mặc định bật (tương ứng `Star Map Search`), tính bầu trời tại `00:00` giờ địa phương (chưa tách giờ), `Location` gợi ý tối đa `5` địa điểm và không tự điền mặc định nếu Artwork chưa lưu. |
| Cấu hình `Style` & `Edit style` | Lưới `15` theme dựng sẵn (chọn sẵn `Dark`) cộng `Add your own theme`; `Edit style` chỉnh `Name` và màu riêng cho thẻ đó trong Artwork hiện tại mà không đổi trạng thái tích chọn. |

## 7. References

- **Tài liệu cùng phân hệ:** [Tổng quan Elements](../overview.md) · [Tổng quan Artwork](../../overview.md)
- **Tài liệu liên quan:** [Cấu hình Option Set](../../../campaign/step3-option-set/product-spec.md) · [Shared Layer](../../layer-panel-and-mask/shared-layer/product-spec.md) · [Scenario & Option Generation](../../../campaign/scenario/product-spec.md)
- **Tài liệu nền tảng:** [FEATURE-MAP.md](../../../../FEATURE-MAP.md) · [CONTEXT.md](../../../../CONTEXT.md) · [DOMAIN-MODEL.md](../../../../DOMAIN-MODEL.md)
