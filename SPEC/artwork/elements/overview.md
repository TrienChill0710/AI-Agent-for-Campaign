# Đặc tả tổng quan — Elements

- **Phân hệ:** Elements (`3.8` trong [FEATURE-MAP.md](../../../FEATURE-MAP.md))
- **Đối tượng sử dụng:** Seller (thiết kế, chọn mẫu và cấu hình cá nhân hóa) · Buyer (nhập chữ, tải ảnh/vector, chọn hình hoặc tùy biến dữ liệu kỷ niệm trên Storefront)
- **Trạng thái:** `production` (nhóm Core Elements: Text, Image, Vector; cùng Tab `Design` v1 của `Star Map` & `Crossword`) · `ready-for-dev` (mở rộng `Apply effects` trên `Image Placeholder`, chuyển đổi `.eps` trên `Vector Placeholder`, Tab `Design` v2 & `Personalize` của `Star Map` & `Crossword`, cùng `QR Code`, `Word Search`, `Word Cloud`, `Calendar`, `Spotify`, `Moonphase`, `Map`)
- **Cập nhật:** 2026-12-05
- **Thiết kế Figma:** [Create Artwork — Elements](https://www.figma.com/design/vcGwy2vzC6VpcVLoghRrOE/Create-Artwork)

## 1. Overview

Elements là toàn bộ hệ thống phần tử thiết kế đặt trên Canvas trong Artwork Editor, chia thành hai nhóm chính:

- **Nhóm Core Elements (6 công cụ nền tảng trên Left Toolbar):**
  - **Văn bản (Text):** khung văn bản (Textbox) và 7 kiểu chữ nghệ thuật biến dạng hình học (Special Text).
  - **Hình ảnh (Image):** khung chờ cho Buyer tự tải ảnh kèm hiệu ứng (Image Placeholder) và vùng ảnh động chọn từ thư viện Clipart (Dynamic Image).
  - **Đồ họa vector (Vector):** khung chờ cho Buyer tự tải tệp vector (Vector Placeholder) và vùng vector động chọn từ thư viện Vector (Dynamic Vector), đều hỗ trợ chế độ giữ màu gốc hoặc ép màu đơn sắc.
- **Nhóm Personalize Elements (9 công cụ tạo đồ họa cá nhân hóa tự động trong mục Element):**
  - **Bản đồ sao (Star Map):** dựng bầu trời đêm theo ngày và địa điểm kỷ niệm.
  - **Ô chữ (Crossword):** tự ghép tên thành viên gia đình hoặc từ khóa thành lưới kiểu Scrabble.
  - **Mã QR (QR Code):** mã hóa đường dẫn/thông điệp kèm tùy biến hình dáng và logo trung tâm.
  - **Bảng tìm chữ (Word Search):** ẩn từ khóa trong ma trận chữ cái theo hình dáng và kiểu đánh dấu tùy chọn.
  - **Đám mây từ (Word Cloud):** sắp xếp từ khóa chính và phụ theo khuôn hình, hướng chữ và kiểu uốn khối.
  - **Lịch kỷ niệm (Calendar):** dựng bố cục lịch theo ngày mốc với 5 thành phần lắp ghép tự do.
  - **Thẻ bài hát (Spotify):** hiển thị thông tin bài hát, mã quét, thanh phát nhạc và ảnh bìa đồng bộ.
  - **Pha mặt trăng (Moonphase):** tính tự động pha trăng theo ngày sinh hoặc ngày kỷ niệm.
  - **Bản đồ địa điểm (Map):** hiển thị bản đồ 1 hoặc nhiều địa điểm với khuôn hình, phong cách và điểm đánh dấu.

Mọi Element dùng chung một triết lý thống nhất: kết hợp kho mẫu dựng sẵn, thư viện tài nguyên dùng chung và các nhóm tùy chỉnh chi tiết (hình dáng, bố cục, chất liệu, màu đơn sắc hoặc tải tệp riêng). Nhờ đó, Seller tự dựng được mọi ý tưởng thiết kế thịnh hành từ Pinterest, Etsy hay các cửa hàng cá nhân hóa mà vẫn giữ trải nghiệm nhập liệu gọn nhẹ cho Buyer trên Storefront.

**Phạm vi triển khai:**
- [x] Nhóm Core Elements cốt lõi: khung văn bản, chữ nghệ thuật 7 kiểu, khung chờ ảnh, vùng ảnh động, khung chờ vector `.svg` và vùng vector động.
- [x] Phần thiết kế v1 cho Star Map và Crossword.
- [x] Mở rộng áp hiệu ứng ảnh trên Image Placeholder và chuyển đổi `.eps` trên Vector Placeholder.
- [x] Phần thiết kế v2 mở rộng và chế độ cá nhân hóa cho Buyer kèm khung xem trước của Star Map và Crossword.
- [x] Trọn bộ thiết kế, cá nhân hóa và khung xem trước cho 7 công cụ tự động mới:
  - QR Code, Word Search và Word Cloud.
  - Calendar và Spotify (cụm nhóm kèm thành phần rời).
  - Moonphase và Map.

## 2. Context & Usecases

Một sản phẩm POD cá nhân hóa hoàn chỉnh thường kết hợp nhiều loại phần tử trên cùng một Artwork: tiêu đề chữ uốn cong, ảnh chân dung do Buyer tải lên, nhân vật chọn từ thư viện Clipart, khung viền vector đổi màu cùng một đồ họa kỷ niệm tự động như bản đồ sao, ô chữ tên gia đình, thẻ bài hát Spotify hay bản đồ địa điểm.

Các tình huống sử dụng chính:
- **Phối hợp linh hoạt Core Elements và Personalize Elements trên cùng một bố cục:** Seller đặt khung ảnh cá nhân hoặc ảnh động kết hợp tiêu đề chữ uốn cong và lịch kỷ niệm, khóa chặt vùng in rồi kiểm thử toàn bộ trong một luồng thống nhất.
- **Dựng lại mẫu thịnh hành từ Pinterest và Etsy trong vài phút:** Seller chọn mẫu bố cục gần ý tưởng nhất (như bản đồ ghép 4 địa điểm, lịch đánh dấu trái tim, khung ảnh Spotify hay cụm chữ mẫu), rồi tinh chỉnh hình dáng, chất liệu, phông chữ và màu đơn sắc theo thương hiệu cửa hàng.
- **Lắp ghép tự do thành phần rời với Calendar và Spotify:** Seller thêm riêng từng khối (thứ, ngày, tháng, năm, lưới lịch; hoặc tên bài, nghệ sĩ, mã quét, thanh phát nhạc, ảnh bìa) và sắp xếp tự do trên Canvas mà vẫn cập nhật đồng bộ khi Buyer đổi ngày hoặc bài hát.
- **Kiểm thử trải nghiệm mua hàng ngay trên Canvas:** Seller mở chế độ cá nhân hóa, bật từng quyền muốn mở cho Buyer và nhập thử chữ, tải thử ảnh, đổi ngày, địa điểm hoặc bài hát trực tiếp trên khung xem trước trước khi đưa Artwork vào Campaign.

## 3. Expected Results

Sau khi sử dụng hệ thống Elements, Seller có được:
- **Tạo được sản phẩm cá nhân hóa với đa dạng phong cách, ý tưởng ngay trong MakeIt (không cần phần mềm đồ họa ngoài):**
  - **Nhóm văn bản, hình ảnh và vector nền tảng:** chữ thẳng gọn khung, chữ nghệ thuật 7 kiểu uốn/biến dạng, khung tải ảnh áp hiệu ứng, ghép nhân vật từ thư viện ảnh và đồ họa vector sắc nét đổi màu đơn sắc.
  - **Nhóm kỷ niệm ngày và địa điểm:** bản đồ sao thiên văn, chu kỳ 8 pha mặt trăng, lịch kỷ niệm đánh dấu ngày đặc biệt và bản đồ 1 hoặc nhiều chặng hành trình.
  - **Nhóm tên riêng và từ khóa:** ô chữ gỗ Scrabble gia đình, bảng tìm chữ lồng hình trái tim và đám mây từ uốn theo khuôn.
  - **Nhóm âm nhạc và liên kết tương tác:** thẻ bài hát Spotify ghép ảnh kỷ niệm và mã QR phối màu lồng logo/ảnh cá nhân.
- **Bắt đầu nhanh hơn từ kho mẫu, phong cách và thư viện tài nguyên của MakeIt:** dùng ngay các bộ mẫu và giao diện được tổng hợp từ những thiết kế bán chạy trên Pinterest, Etsy và các cửa hàng cá nhân hóa, đồng bộ trực tiếp với kho Clipart, Vector, Font, Pattern và Color.
- **Mở trải nghiệm cá nhân hóa mượt mà cho Buyer trên Storefront:** cấu hình đã kiểm thử trực tiếp trên Canvas, đồng bộ được qua `Shared Layer` và sẵn sàng sinh đúng bộ tùy chọn khi tạo Campaign.

## 4. Userflows

Toàn bộ các Element trong Artwork Editor tuân theo cùng một luồng thao tác 3 bước:

| Bước 1: Chọn công cụ ở cột trái & thêm vào Canvas | Bước 2: Tùy chỉnh chi tiết (`Design`) | Bước 3: Mở quyền cho Buyer (`Personalize`) |
|---|---|---|
| ![Chọn phần tử trong bảng Element trên Left Toolbar](qr-code/images/01-main-flow-select-qr-code-element.png) | ![Chỉnh sửa chi tiết thuộc tính của phần tử trên Tab Design](word-search/images/04-design-right-panel-full-overview.png) | ![Cấu hình Tab Personalize và kiểm thử trực tiếp trên Buyer preview](starmap/images/16-personalize-tab-and-buyer-preview.png) |
| Thanh công cụ bên trái (`Text`, `Image`, `Vector`, `Element`) và panel trái chỉ dùng để thêm phần tử mặc định, thêm thành phần rời (`Calendar`, `Spotify`) hoặc áp dụng mẫu bố cục (`Template`). | Mọi thiết lập nội dung, hình dáng, bố cục, chất liệu và màu đơn sắc (`Solid`) đặt thống nhất ở tab thiết kế (`Design`) bên phải; mọi phần tử đều hỗ trợ đồng bộ qua `Shared Layer`. | Chuyển sang tab cá nhân hóa (`Personalize`) để bật từng quyền độc lập cho Buyer; mỗi công tắc ánh xạ sang tùy chọn tương ứng trên Storefront và kiểm thử ngay trên khung xem trước (`Buyer preview`). |

## 5. Business Rules & Data

### 5.1 Quy tắc kiến trúc chung
- **Phân vai 2 panel cố định:** Left Toolbar (`Text`, `Image`, `Vector`, `Element`) và Left Panel chỉ dùng để thêm phần tử, khối lắp ghép hoặc `Template`. Toàn bộ cấu hình `Design` và `Personalize` đặt tại Right Property Panel.
- **Phân biệt `Template` và `Style`:** `Template` là mẫu khởi tạo nhanh (bố cục hoặc bộ style dựng sẵn trong Editor); `Style` là các tùy chỉnh hình thức chi tiết trên từng thuộc tính ở `Tab: Design`.
- **Chỉ dùng màu `Solid`:** Mọi ô chọn màu trong toàn bộ Elements chỉ hỗ trợ màu đơn sắc `Solid`, chưa hỗ trợ `Gradient`.
- **Đồng bộ giới hạn tải tệp với Assets:** Mọi thao tác tải tệp trực tiếp trong Elements dùng chung giới hạn tại [SPEC/assets/overview.md](../../assets/overview.md):
  - Ảnh / Clipart: `PNG`, `JPG`, `WebP` (+ `SVG` với Clipart/Icon), tối đa `20 MB`/tệp.
  - Vector: `.svg`, `.eps`, tối đa `20 MB`/tệp.
  - Font: `.ttf`, `.otf`, tối đa `10 MB`/tệp.
  - Pattern: `PNG`, `JPG`, `WebP`, tối đa `20 MB`/tệp.
- **Hỗ trợ `Shared Layer` cấp Global:** Mọi Element đều hỗ trợ `Create share layer` (hoặc `Create multiple share layer` với cụm `Group` của `Calendar`, `Spotify`) để đồng bộ cấu hình cá nhân hóa giữa các Layout trong cùng một Page.
- **Bảo toàn thiết kế gốc & dữ liệu Scenario:** Thử nghiệm trên `Buyer preview` không ghi đè `Tab: Design`. Khi sinh Option Set trong Campaign, mỗi công tắc bật ở `Tab: Personalize` chỉ sinh đúng tùy chọn tương ứng và chỉ kế thừa giá trị mặc định đã lưu trong Artwork.

### 5.2 Ma trận tổng hợp 6 Core Elements (`Text`, `Image`, `Vector`)

| Phần tử | Vai trò nghiệp vụ | Điểm nhấn tùy biến (`Tab: Design`) | Quyền cá nhân hóa (`Tab: Personalize`) |
|---|---|---|---|
| **Textbox** | Khung văn bản động giữ an toàn vùng in | `Scale`/`Manual`, `Advance settings` (`Min`/`Max size`, `Line`/`Letter spacing`, `Prefix`/`Surfix`), `Color Fill` (`Solid`), `Stroke`, `Pattern`, `Shadow` (`Drop`/`Echo`/`Glow`) | `Personalize text`, `Font`, `Text color` hoặc `Text pattern` (loại trừ lẫn nhau) |
| **Special Text** | 7 kiểu chữ nghệ thuật (`Circle`, `Arch`/`Angle`/`Rise`/`Wave`/`Flag`, `Distort`) | Kéo điểm neo trên chu vi `Circle`, thanh trượt `Curve` (`-100%..100%`), `Edit transform` lưới Bezier trên `Distort`, `Reset`; kế thừa toàn bộ style của `Textbox` | Thống nhất như `Textbox`: `Personalize text`, `Font`, `Text color` hoặc `Text pattern` |
| **Image Placeholder** | Khung chờ cho Buyer tải ảnh cá nhân | Tải/gỡ ảnh kiểm thử (session-only), `Transform`, `Appearances` (`Opacity`, `Blending mode`) | `Upload image`, `Apply effects` (`1` effect tự áp; `>= 2` effects sinh Swatch chọn effect) |
| **Dynamic Image** | Vùng ảnh động chọn từ `Clipart Library` | `Choose image` tìm kiếm 4 thẻ lọc (`Library → Collection → Clipart`), `Change`/`Remove image`, `Transform`, `Appearances` | `Personalize image` + chọn 1 hoặc nhiều `Clipart Collection` trong `Clipart sources` |
| **Vector Placeholder** | Khung chờ cho Buyer tải tệp vector | Tải/đổi/gỡ tệp `.svg` (`.eps` `ready-for-dev`), `Color mode` (`Full color` / `Single color` cho mọi vector), `Choose color` (`Custom` / `Libraries`) | `Personalize upload`, `Allow adjust color` + `Color sources` (khi ở `Single color`) |
| **Dynamic Vector** | Vùng vector động chọn từ `Vector Library` | `Choose vector` tìm kiếm đa tầng, `Full color` / `Single color`, `Choose color` (`Custom` / `Libraries`) | `Personalize vector` + `Vector sources`, `Allow adjust color` + `Color sources` (khi ở `Single color`) |

### 5.3 Ma trận tổng hợp 9 Personalize Elements (`Element`)

| Phần tử | Kiến trúc thành phần | Điểm nhấn tùy biến (`Tab: Design`) | Quyền cá nhân hóa (`Tab: Personalize`) |
|---|---|---|---|
| **Star Map** | 1 layer độc lập | 6 lớp thiên văn bật/tắt độc lập (`Sky background`, `Stars`, `Milky way`, `Constellation`, `Graticule`, `Atmosphere`) | `Date and Location` (tối đa 5 gợi ý địa điểm), `Style` (15 theme + `Add your own theme` + `Edit style`) |
| **Crossword** | 1 layer độc lập | `Template`, Word tags + `Generate`, `Spacing`/`Radius`, `Show score` Scrabble, `Background` (`Shape`, 35 chất liệu ảnh xen kẽ từng ô), `Stroke`, `Shadow` | `Personalize text` (Buyer nhập danh sách từ/tên, tự xếp lại lưới ô chữ) |
| **QR Code** | 1 layer độc lập | `Template`, tự sinh QR từ `Link`, `Shape` (`Square`/`Circle`), tùy biến màu/dáng độc lập cho `Dot`, `Corner border`, `Corner dot`, `Icon` (21 `Select frame` + tải khung SVG) | `Personalize link` (đổi URL/text), `Upload icon/logo` (tự cắt theo khung đã chọn) |
| **Word Search** | 1 layer độc lập | `Template`, Word tags + `Generate`, `Grid` (ma trận trực quan + nhập số), `Shape`, `Style` ô, `Text style`, `Highlight` (`Single color` / `Mix color` nhiều kiểu đánh dấu) | `Personalize text` (Buyer nhập từ khóa tách tag bằng `Space`/`Enter`/`,`, preview tức thì) |
| **Word Cloud** | 1 layer độc lập | `Template`, tách `Main word` và `Other words`, `Shape` (+ tải shape), `Direction`, `Word warp`, phối màu `Single`/`Mix color` riêng cho chữ chính/phụ, `Word setting` (`Density`, `Repeat word`) | `Personalize text` (Buyer nhập từ khóa chính và từ khóa phụ) |
| **Calendar** | Cụm `Group` + 5 thành phần rời | `Template` (14 mẫu), 5 khối lắp ghép (`Weekday`, `Day`, `Month`, `Year`, `Date grid`), `Week start day`, `Checkmark` (+ tải riêng), `Highlight weekend` | `Date` (1 bộ chọn ngày cập nhật đồng bộ toàn bộ các khối lịch) |
| **Spotify** | Cụm `Group` + 5 thành phần rời | `Template` (13 mẫu, gồm mẫu kèm `Image Placeholder`), 5 khối lắp ghép (`Track Title`, `Song Code`, `Artist Name`, `Player Control`, `Album Artwork`), `Choose song`, `Barcode`/`QR Code`, 30 mẫu `Player Control` | `Song` (tìm và chọn bài hát đồng bộ toàn bộ thông tin, mã quét và ảnh bìa) |
| **Moonphase** | 1 layer độc lập | 8 pha trăng chuẩn (`0°–360°`) tính tự động theo `Date Input`, 10 bộ style dựng sẵn (`80` biến thể) | `Date` (chọn ngày đổi pha trăng), `Style` (chọn trong bộ style + `Add your moonphase` tải đủ bộ 8 ảnh pha trăng riêng) |
| **Map** | 1 layer độc lập (hỗ trợ đa mảnh) | `Template` (gồm mẫu nhiều bản đồ), `Choose location` (tối đa 5 gợi ý + zoom/pan), `Shape` đơn/đa mảnh (+ tải shape), `Style` (+ thêm `Mapbox style URL`), `Marker` (21 biểu tượng) | `Location` (tìm địa điểm cho từng vùng bản đồ), `Style` (mặc định 5 mẫu + `Add your map style`) |

## 6. Decisions

| Chủ đề | Quyết định |
|---|---|
| Quy hoạch chung vào `SPEC/artwork/elements/` | Gom toàn bộ Core Elements (`text/`, `image/`, `vector/`) và 9 Personalize Elements về chung dưới phân hệ `Elements` (`3.8`) vì cùng bản chất là phần tử đặt trên Canvas và dùng chung kiến trúc `Design` / `Personalize`. |
| Định hướng tùy biến nhóm Elements | Kết hợp `Template`, thư viện tài nguyên và tùy chỉnh sâu từng thuộc tính để Seller tự dựng mọi ý tưởng từ cửa hàng cá nhân hóa, Pinterest và Etsy. |
| Phân vai Left Panel & Right Panel | Left Toolbar và Left Panel chỉ dùng để thêm phần tử, khối lắp ghép hoặc chọn `Template`; toàn bộ cấu hình `Design` và `Personalize` đặt tại Right Property Panel kèm `Buyer preview`. |
| Màu sắc & Shared Layer | Toàn bộ Elements chỉ dùng màu đơn sắc `Solid` (chưa hỗ trợ `Gradient`) và hỗ trợ `Shared Layer` trên Floating Toolbar. |

## 7. References

### Danh mục đặc tả toàn bộ Elements (`3.8`)

| Mã | Nhóm / Tính năng | Trạng thái | Đặc tả chi tiết |
|---|---|---|---|
| 3.8.1.1 | Textbox | `production` | [text/textbox/product-spec.md](text/textbox/product-spec.md) |
| 3.8.1.2 | Special Text | `production` | [text/special-text/product-spec.md](text/special-text/product-spec.md) |
| 3.8.2.1 | Image Placeholder | `production` / `ready-for-dev` | [image/image-placeholder/product-spec.md](image/image-placeholder/product-spec.md) |
| 3.8.2.2 | Dynamic Image | `production` | [image/dynamic-image/product-spec.md](image/dynamic-image/product-spec.md) |
| 3.8.3.1 | Vector Placeholder | `production` / `ready-for-dev` | [vector/vector-placeholder/product-spec.md](vector/vector-placeholder/product-spec.md) |
| 3.8.3.2 | Dynamic Vector | `production` | [vector/dynamic-vector/product-spec.md](vector/dynamic-vector/product-spec.md) |
| 3.8.4 | Star Map | `production` (Design v1) · `ready-for-dev` (Design v2 & Personalize) | [starmap/product-spec.md](starmap/product-spec.md) |
| 3.8.5 | Crossword | `production` (Design v1) · `ready-for-dev` (Design v2 & Personalize) | [crossword/product-spec.md](crossword/product-spec.md) |
| 3.8.6 | QR Code | `ready-for-dev` | [qr-code/product-spec.md](qr-code/product-spec.md) |
| 3.8.7 | Word Search | `ready-for-dev` | [word-search/product-spec.md](word-search/product-spec.md) |
| 3.8.8 | Word Cloud | `ready-for-dev` | [word-cloud/product-spec.md](word-cloud/product-spec.md) |
| 3.8.9 | Calendar | `ready-for-dev` | [calendar/product-spec.md](calendar/product-spec.md) |
| 3.8.10 | Spotify | `ready-for-dev` | [spotify/product-spec.md](spotify/product-spec.md) |
| 3.8.11 | Moonphase | `ready-for-dev` | [moonphase/product-spec.md](moonphase/product-spec.md) |
| 3.8.12 | Map | `ready-for-dev` | [map/product-spec.md](map/product-spec.md) |

### Tài liệu nền tảng và liên quan

- **Tổng quan phân hệ Artwork:** [SPEC/artwork/overview.md](../overview.md)
- **Mở rộng công cụ dưới dạng Plugin:** [SPEC/artwork/personalization-plugins/product-spec.md](../personalization-plugins/product-spec.md)
- **Tài liệu nền tảng:** [FEATURE-MAP.md](../../../FEATURE-MAP.md) · [CONTEXT.md](../../../CONTEXT.md) · [DOMAIN-MODEL.md](../../../DOMAIN-MODEL.md)
