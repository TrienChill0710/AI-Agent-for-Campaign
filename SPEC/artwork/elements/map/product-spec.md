# Đặc tả sản phẩm — Map

- **Tính năng:** Map (`3.8.12` trong [FEATURE-MAP.md](../../../../FEATURE-MAP.md))
- **Đối tượng sử dụng:** Seller (thiết kế, chọn mẫu và cấu hình cá nhân hóa) · Buyer (tìm địa điểm, phóng to/thu nhỏ và chọn style trên Storefront)
- **Trạng thái:** `ready-for-dev`
- **Cập nhật:** 2026-12-05
- **Thiết kế Figma:** [Create Artwork — 17. Map](https://www.figma.com/design/vcGwy2vzC6VpcVLoghRrOE/Create-Artwork?node-id=4657-32977&m=dev)

## 1. Overview

Map là công cụ tạo bản đồ địa lý tương tác trong Artwork Editor, giúp Seller dựng các thiết kế kỷ niệm nơi gặp gỡ, nơi cầu hôn, nơi kết hôn hay thành phố quê hương dưới dạng bản đồ đơn hoặc ghép nhiều mảnh bản đồ trong cùng một thiết kế. Seller tùy biến hình dáng cắt khung, địa điểm và mức thu phóng, phong cách màu bản đồ (kể cả tích hợp style Mapbox riêng) và điểm đánh dấu, đồng thời mở quyền cho Buyer tự tìm địa điểm, căn khung và đổi phong cách bản đồ ngay trên Storefront.

**Phạm vi triển khai:**
- [x] Thêm bản đồ đơn hoặc mẫu ghép nhiều bản đồ vào bố cục thiết kế và hỗ trợ đồng bộ nhiều biến thể qua `Shared Layer`.
- [x] Tùy biến hình dáng cắt khung bản đồ (hình sẵn, hình tải lên hoặc hình chia nhiều mảnh tự tách địa điểm và phong cách riêng cho từng mảnh).
- [x] Tìm kiếm địa điểm (gợi ý tối đa 5 vị trí), kéo căn khung và phóng to/thu nhỏ chi tiết đường phố ngay trong hộp thoại chọn vị trí.
- [x] Đổi phong cách màu bản đồ từ kho dựng sẵn hoặc dán liên kết phong cách tùy chỉnh từ Mapbox.
- [x] Bật/tắt điểm đánh dấu địa điểm với 21 biểu tượng, màu đơn sắc và độ lớn tùy chỉnh.
- [x] Mở quyền tìm địa điểm và chọn phong cách bản đồ cho Buyer trên Storefront kèm kiểm thử trực tiếp trên Canvas.

## 2. Context & Usecases

Tranh treo tường, poster, cốc, gối hay thiệp kỷ niệm thường tái hiện địa điểm ý nghĩa với Buyer như nơi lần đầu gặp gỡ, nơi cầu hôn, nơi kết hôn hoặc thành phố quê hương. Khi tham khảo mẫu trên Pinterest và Etsy, Seller cần dựng nhanh cả bản đồ đơn lẫn bố cục ghép nhiều bản đồ (hai trái tim, lưới bốn thành phố, dãy núi nhiều chặng hành trình), lồng hình cắt, gắn điểm đánh dấu và phối màu đồng điệu với nền Artwork. Nếu dùng ảnh chụp bản đồ tĩnh, Buyer không thể tự đổi thành phố hay căn lại khung bản đồ trên Storefront.

Các tình huống sử dụng chính:
- **Dựng poster kỷ niệm nhiều chặng hành trình:** Seller chọn một mẫu đa bản đồ hoặc hình trái tim chia 4 mảnh, sau đó đặt địa điểm và chọn tông màu riêng cho từng mảnh ngay trên cùng một lớp bản đồ.
- **Tạo bản đồ thành phố gắn điểm đánh dấu theo bảng màu riêng:** Seller tìm thành phố và phóng to đúng khu phố kỷ niệm, gắn biểu tượng trái tim hoặc ghim đỏ, hoặc nhập liên kết phong cách từ Mapbox để đồng bộ tông màu với Artwork.
- **Mở quyền cá nhân hóa địa điểm và phong cách cho Buyer:** Seller bật quyền chọn địa điểm và chọn phong cách, tích chọn các mẫu màu bản đồ muốn bán rồi kiểm thử trực tiếp trên khung xem trước trước khi đưa vào Campaign.

## 3. Expected Results

Sau khi sử dụng Map, Seller có được:
- **Tạo được thiết kế bản đồ với đa dạng phong cách, ý tưởng cá nhân hóa:**
  - **Bản đồ thành phố gắn điểm đánh dấu:** phong cách tối giản, cổ điển hoặc bản vẽ xanh kèm biểu tượng trái tim, ghim hay ngôi nhà tại đúng vị trí kỷ niệm.
  - **Bản đồ cắt theo khuôn hình nghệ thuật:** lồng bản đồ vào hình trái tim, đám mây hoặc khung vector tải riêng.
  - **Bản đồ nhiều chặng hành trình:** dùng mẫu đa bản đồ hoặc khuôn hình chia nhiều mảnh (2 trái tim, lưới 4 thành phố, trái tim 4 mảnh) kể lại nơi gặp gỡ, cầu hôn và kết hôn.
  - **Bản đồ mang bảng màu thương hiệu riêng:** tích hợp trực tiếp phong cách thiết kế từ liên kết công khai của Mapbox.
- **Bắt đầu nhanh hơn từ kho mẫu và bộ phong cách của MakeIt:** sử dụng ngay các mẫu bố cục đơn và đa bản đồ cùng bộ phong cách màu bản đồ được tổng hợp từ những thiết kế đẹp trên Pinterest, Etsy và các cửa hàng cá nhân hóa.
- **Mở trải nghiệm chọn địa điểm và phong cách trực quan cho Buyer trên Storefront:** cấu hình đã kiểm thử trực tiếp trên Canvas, đồng bộ được qua `Shared Layer` và sẵn sàng sinh tùy chọn tìm địa điểm, thu phóng và chọn phong cách trong Campaign.

## 4. Userflows

### 4.1 Khởi tạo bản đồ (`Map`) và mẫu bố cục (`Template`)

| Bước 1: Chọn công cụ bản đồ (`Map`) | Bước 2: Mở panel mẫu (`Template`) | Bước 3: Chèn bản đồ mặc định lên Canvas |
|---|---|---|
| ![Bảng Element trên Left Toolbar hiển thị mục Map](images/01-main-flow-select-map-element.png) | ![Panel Map gồm nút Add map và lưới Template hai cột](images/02-main-flow-map-drawer-and-templates.png) | ![Layer Map mặc định trên Canvas kèm Floating Toolbar và tab Design](images/03-main-flow-map-added-on-canvas.png) |
| Mở mục phần tử (`Element`) trên thanh công cụ bên trái và chọn bản đồ (`Map`). | Panel trái mở nút thêm mới (`Add map`) và lưới mẫu (`Template`) gồm cả bản đồ đơn lẫn bố cục ghép nhiều bản đồ. | Bấm thêm mới chèn bản đồ vuông mặc định (New York, phong cách `Streets`, chưa bật điểm đánh dấu) vào tâm bố cục (`Layout`), hỗ trợ `Shared Layer`. |

| Bước 4: Áp dụng mẫu nhiều bản đồ (`Template`) |
|---|
| ![Áp dụng Template bốn ô bản đồ lên Canvas tự động tách bốn trường Location](images/04-template-multi-map-applied.png) |
| Chọn mẫu chia nhiều ô bản đồ (như bố cục 4 ô) vẫn giữ gọn trong 1 lớp `Map` duy nhất nhưng tự động tách 4 cặp địa điểm (`Location`) và phong cách (`Style`) để chỉnh riêng từng vùng. |

### 4.2 Chọn địa điểm (`Location`) và tùy biến hình dáng (`Shape`)

| Bước 1: Tìm địa điểm (`Choose location`) | Bước 2: Kéo khung và phóng to/thu nhỏ (`+` / `−`) |
|---|---|
| ![Modal Choose location với ô Search location hiển thị tối đa 5 địa điểm gợi ý](images/05-location-choose-modal-search.png) | ![Modal Choose location với nút phóng to thu nhỏ trên góc phải bản đồ](images/06-location-choose-modal-zoom-pan.png) |
| Nhấn vào ô địa điểm (`Location`) để mở hộp thoại tìm vị trí (`Choose location`), gợi ý tối đa `5` địa điểm kèm khu vực và quốc gia để đưa tâm bản đồ tới vị trí mong muốn. | Kéo trực tiếp bản đồ để căn khung đường phố và chỉnh mức phóng to/thu nhỏ (`+` / `−`); tọa độ và mức zoom chỉ lưu khi bấm chọn (`Select`). |

| Bước 3: Mở kho hình dáng (`Choose shape`) | Bước 4: Chọn hình chia nhiều mảnh |
|---|---|
| ![Flyout Choose shape gồm Recently used, Uploaded, All shapes và nút Upload shape](images/07-shape-choose-shape-flyout.png) | ![Áp dụng shape trái tim chia 4 mảnh tự động áp style và tạo 4 cặp Location và Style](images/08-shape-multi-part-heart-applied.png) |
| Mở bảng chọn hình (`Choose shape`) với hình đơn, hình ghép nhiều mảnh và nút tải khung vector riêng (`Upload shape`). | Khi chọn hình chia nhiều mảnh (như trái tim 4 mảnh), hệ thống tự phối phong cách lên từng mảnh và sinh tương ứng 4 cặp địa điểm (`Location`) và phong cách (`Style`) để chỉnh độc lập. |

### 4.3 Tùy biến phong cách (`Style`) và gắn điểm đánh dấu (`Marker`)

| Bước 1: Mở kho phong cách bản đồ (`Choose map style`) | Bước 2: Nhập phong cách Mapbox (`Add map style`) |
|---|---|
| ![Flyout Choose map style gồm Recently used, Uploaded styles, All styles và nút Upload style](images/09-style-choose-map-style-flyout.png) | ![Modal Add map style nhập liên kết Mapbox style URL công khai](images/10-style-add-mapbox-style-modal.png) |
| Mở bảng phong cách (`Choose map style`) để chọn từ kho màu bản đồ dựng sẵn, mẫu đã tải (`Uploaded styles`) hoặc bấm tải thêm (`Upload style`). | Dán đường dẫn công khai (`Mapbox style URL`) trong hộp thoại thêm phong cách (`Add map style`) để lưu vào danh sách và áp dụng bảng màu thương hiệu riêng lên bản đồ. |

| Bước 3: Bật điểm đánh dấu (`Marker`) | Bước 4: Đổi biểu tượng (`Choose marker`), màu và cỡ (`Size`) |
|---|---|
| ![Nhấn dấu cộng ở mục Marker để chèn Pin màu đỏ lên tâm địa điểm](images/11-marker-added-on-map.png) | ![Flyout Choose marker hiển thị Recently used và danh sách All markers](images/12-marker-choose-marker-flyout.png) |
| Mục điểm đánh dấu (`Marker`) mặc định thu gọn; bấm `+` đặt sẵn ghim đỏ (`Pin`) lên tâm địa điểm, bấm `−` để gỡ bỏ mà không ảnh hưởng vị trí hay phong cách bản đồ. | Chọn 1 trong 21 biểu tượng (`Choose marker` như ghim, trái tim, ngôi sao, ngôi nhà, máy bay...), tô màu đơn sắc (`Solid`) và kéo thanh kích thước (`Size`). |

### 4.4 Cấu hình cá nhân hóa (`Personalize`) và khung xem trước (`Buyer preview`)

| Bước 1: Bật quyền chọn địa điểm (`Location`) và phong cách (`Style`) | Bước 2: Thử tìm địa điểm và đổi phong cách (`Buyer preview`) |
|---|---|
| ![Tab Personalize với hai công tắc Location và Style mặc định bật 5 mẫu kèm nút Add your map style](images/13-personalize-tab-and-buyer-preview.png) | ![Thẻ Buyer preview hiển thị ô Enter location và dải chọn Map style](images/14-personalize-buyer-preview-card.png) |
| Hai công tắc địa điểm (`Location`) và phong cách (`Style`, sẵn 5 mẫu mặc định, chọn sẵn `Default` và `Dark`) mặc định bật độc lập, cho phép thêm Mapbox style ngay tại tab này (`Add your map style`). | Khung xem trước (`Buyer preview`) cho thử nhập địa điểm (`Enter location`) và bấm đổi phong cách (`Map style`) mà không ghi đè bản thiết kế gốc. |

## 5. Business Rules & Data

### 5.1 Kiến trúc layer và thứ tự thiết lập trên Tab `Design`
- **Layer đơn khối và `Shared Layer`:** `Map` là `1` layer độc lập trong nhóm `Element` (dù chọn `Template` hay `Shape` chia nhiều mảnh, các mảnh bản đồ vẫn nằm trong cùng một layer `Map`, không tách thành nhiều layer rời trên `Layer Panel`). Floating Toolbar luôn hỗ trợ `Create share layer` để liên kết giữa các `Layout` trong cùng `Page`.
- **Thứ tự nhóm trên Right Property Panel (Tab `Design`):** xếp từ trên xuống gồm `Transform` (`W`, `H`, góc xoay, căn lề, lật, khóa tỷ lệ) → `Appearances` (`Opacity`) → `Shape` → `Location` → `Style` → `Marker`.
- **Nút bật/tắt nhóm:** chỉ mục `Marker` dùng nút `+` (chưa thêm) và `−` (đã thêm và có thể gỡ); 5 nhóm phía trên là thành phần cố định nên không có `+` hay `−`.
- **Màu sắc `Solid`:** ô chọn màu của `Marker` chỉ hỗ trợ màu đơn sắc `Solid` (`HEX` và `Opacity`).

### 5.2 Quy tắc `Template`, `Shape`, `Location`, `Style` và `Marker`
- **`Template` và `Shape` chia nhiều mảnh (Multi-part Shape):**
  - Nhấn thẻ `Template` trong panel `Map` sẽ chèn bố cục bản đồ tương ứng (đơn hoặc nhiều ô) kèm `Shape`, tọa độ và phối màu `Style` định sẵn vào tâm `Layout`.
  - Khi Seller chọn `Shape` có chia bố cục nhiều phần từ `Choose shape`, hệ thống tự động gán các `Style` bản đồ vào từng phần và tự động tạo số lượng trường `Location` và `Style` tương ứng với số mảnh của `Shape` để Seller chỉnh riêng từng phần.
  - Tải hình qua `Upload shape` áp dụng giới hạn tệp vector theo [SPEC/assets/overview.md](../../../assets/overview.md) (`.svg`, `.eps`, tối đa `20 MB`/tệp; kiểm tra cấu trúc hợp lệ cho tệp `.svg`).
- **`Location` và modal `Choose location`:**
  - Danh sách gợi ý khi gõ vào `Search location` hiển thị **tối đa `5` địa điểm** gồm tên địa điểm và khu vực/quốc gia.
  - Modal cho phép kéo di chuyển bản đồ (`pan`) và chỉnh mức thu phóng (`+` / `−`); giá trị tọa độ và mức zoom chỉ lưu vào Artwork khi bấm `Select` (`Cancel` hoặc đóng modal giữ nguyên giá trị cũ).
- **`Style` và modal `Add map style`:**
  - Flyout `Choose map style` chỉ mở tối đa `1` flyout tại một thời điểm bên trái Right Panel; nhóm `Recently used` và `Uploaded styles` thu gọn mặc định `2` hàng kèm `View all` mở danh sách đầy đủ.
  - Modal `Add map style` (mở từ `Upload style` ở tab `Design` hoặc `Add your map style` ở tab `Personalize`) nhận định dạng đường dẫn công khai từ Mapbox (`mapbox://styles/username/style_id`). Khi liên kết hợp lệ và bấm `Add`, style mới lưu vào danh sách `Uploaded styles` / danh sách `Style` của Artwork hiện tại; liên kết sai định dạng hoặc không ở trạng thái công khai phải báo lỗi và không tạo thẻ style rỗng.
- **`Marker`:**
  - Khi bật `+`, biểu tượng mặc định là `Pin` màu `Solid` (`#F10000`).
  - Flyout `Choose marker` cung cấp `Recently used` (`View all`) và lưới `All markers` gồm `21` biểu tượng (`Pin`, `Heart`, `Star`, `HeartPin`, `StarPin`, `Dot`, `Target`, `Flag`, `Home`, `Gem`, `Ring`, `Plane`, `Bookmark`, `Sparkle`, `Crown`, `Moon`, `Music`, `Pine Tree`, `Paw`, `Tag`, `Cross`).
  - Thanh trượt `Size` (`0%–100%`) điều chỉnh tỷ lệ hiển thị của marker trên bản đồ. Khi tắt `−`, marker bị gỡ khỏi bản đồ nhưng cấu hình gần nhất không làm thay đổi `Location` hay `Style` đang chọn.

### 5.3 Cấu hình `Tab: Personalize` và ánh xạ sang Option cho Buyer

Hai công tắc **`Location`** và **`Style`** trên `Tab: Personalize` mặc định đều bật (`ON`) và hoạt động độc lập:

| Cài đặt trong `Tab: Personalize` | Hiển thị trên `Buyer preview` và Storefront | Tùy chọn tương ứng sinh ra cho Buyer (`Option Set` / `Scenario`) | Quy tắc dữ liệu và ràng buộc |
|---|---|---|---|
| **`Location`** (`ON`) | Trường `Enter location` (`Search location`) kèm bản đồ hỗ trợ tìm địa điểm (`tối đa 5` gợi ý) và phóng to/thu nhỏ | Sinh `1` tùy chọn tìm và chọn địa điểm (`Location` / cụm chọn vị trí bản đồ) cho mỗi vùng bản đồ cần nhập, liên kết layer `Map` | `Initial value` lấy từ `Location` và mức zoom đang lưu trong Artwork; không lấy dữ liệu thử tạm trong `Buyer preview`. Trên Storefront, Buyer tìm địa điểm, phóng to/thu nhỏ và kéo căn vị trí trực tiếp trên Live Preview. |
| **`Style`** (`ON`) | Dải ô chọn `Map style` (tên và ảnh thu nhỏ các style Seller tích chọn) | Sinh `1` tùy chọn chọn phong cách (`Select style` dạng Swatch/Dropdown) gồm các style đã chọn | Mặc định sẵn `5` mẫu (`Default`, `Dark`, `Vintage`, `Blueprint`, `Forest`), chọn sẵn `Default` và `Dark`; luôn giữ tối thiểu `1` style khi bật. Các mẫu thêm qua `Add your map style` đi thẳng vào danh sách này. |
| **`Location` tắt, `Style` bật** | Chỉ hiển thị dải chọn `Map style`; ẩn trường nhập `Enter location` | Chỉ sinh tùy chọn **`Select style`** | Cố định địa điểm và mức thu phóng theo thiết kế của Seller ở tab `Design`; Buyer chỉ đổi màu sắc/phong cách bản đồ. |
| **Cả hai công tắc đều tắt** | Ẩn toàn bộ trường nhập của layer `Map` | Không sinh tùy chọn nào cho Buyer | Layer `Map` trở thành bản đồ tĩnh hoàn toàn trên Storefront. |

- **Đồng bộ `Shared Layer`:** khi layer `Map` bật `Shared Layer` giữa nhiều `Layout` trong cùng một `Page`, cấu hình `Tab: Personalize` và tập `Style` đã chọn được đồng bộ giữa các `Layout` và chỉ sinh `1` bộ tùy chọn dùng chung trong `Option Set` của Campaign.
- **Đầu ra `Printfile`:** tọa độ tâm, mức phóng to, `Shape` cắt khung, `Style` và `Marker` mà Buyer đã chọn trên Storefront được lưu vào đơn hàng để hệ thống render bản đồ độ phân giải cao khớp với Live Preview khi xuất `Printfile`.

### 5.4 Chuẩn hóa UI khi triển khai từ Figma
- **Nhãn công cụ Left Toolbar:** hiển thị chuẩn là `Element` (thay cho nhãn cũ `More` còn sót trên shell Figma).
- **Giá trị khởi tạo thanh trượt:** Đặt `Opacity` trong `Appearances` mặc định `100%` (thay cho `0%` trên mockup tĩnh) và đặt mức `Size` mặc định hiển thị rõ cho `Marker` khi vừa bật `+` (thay cho `0%` trên mockup).
- **Nhãn component `Marker`:** giữ đúng nhãn `Marker` ở mọi trạng thái tương tác (sửa lỗi nhãn `Pattern` ở trạng thái hover trên component Figma).
- **Thống nhất nhãn trên `Tab: Personalize`:** dùng thống nhất tên công tắc thứ hai là `Style` và mô tả `"Buyers can select style from files you choose below."` (thay cho nhãn cũ `Map style` và `Buyer's pattern choices` trên bản nháp `Quy hoạch map` cũ).
- **Hiển thị `Buyer preview`:** căn vị trí thẻ `Buyer preview` không bị che khuất bởi Right Property Panel khi ở độ phân giải màn hình chuẩn, đồng thời giữ thanh chuyển `Layer` và liên kết trực quan tới layer `Map` đang chọn.

## 6. Decisions

| Chủ đề | Quyết định |
|---|---|
| Kiến trúc 4 vùng và `Shared Layer` | `Element > Map` trên Left Toolbar chỉ dùng để thêm bản đồ đơn (`Add map`) hoặc chọn `Template`; toàn bộ thiết kế đặt ở tab `Design` và cá nhân hóa đặt ở tab `Personalize` trên Right Property Panel; Floating Toolbar luôn bật `Create share layer`. |
| Thứ tự và cấu trúc Tab `Design` | Xếp dọc `Transform`, `Appearances`, `Shape`, `Location`, `Style`, `Marker`; chỉ `Marker` có nút `+` / `−`; ô màu của `Marker` chỉ hỗ trợ màu đơn sắc `Solid`. |
| Shape chia nhiều mảnh và `Template` | Khi chọn `Template` nhiều ô hoặc `Shape` chia nhiều mảnh, tất cả nằm trong cùng `1` layer `Map`, tự động gán `Style` lên từng mảnh và sinh thêm các trường `Location` và `Style` tương ứng trên tab `Design`. |
| Tìm kiếm `Location` và custom `Style` | Modal `Choose location` hiển thị tối đa `5` địa điểm gợi ý, hỗ trợ kéo pan và phóng to/thu nhỏ `+` / `−`; custom style tích hợp trực tiếp qua `Mapbox style URL` công khai ở cả tab `Design` (`Upload style`) và tab `Personalize` (`Add your map style`). |
| Cấu hình `Tab: Personalize` | Gồm `2` công tắc độc lập mặc định bật (`Location` và `Style`); mục `Style` có sẵn `5` map style (`Default`, `Dark`, `Vintage`, `Blueprint`, `Forest`) với `Default` và `Dark` chọn sẵn và luôn giữ tối thiểu `1` style khi bật. |

## 7. References

- **Tài liệu cùng phân hệ:** [Tổng quan Elements](../overview.md) · [Tổng quan Artwork](../../overview.md)
- **Tài liệu nền tảng:** [FEATURE-MAP.md](../../../../FEATURE-MAP.md) · [CONTEXT.md](../../../../CONTEXT.md) · [DOMAIN-MODEL.md](../../../../DOMAIN-MODEL.md)
