# Đặc tả sản phẩm — Moonphase

- **Tính năng:** Moonphase (`3.8.11` trong [FEATURE-MAP.md](../../../../FEATURE-MAP.md))
- **Đối tượng sử dụng:** Seller (thiết kế, chọn ngày mẫu, cấu hình phong cách mặt trăng và tải bộ pha trăng tùy chỉnh) · Buyer (chọn ngày kỷ niệm và phong cách mặt trăng trên Storefront)
- **Trạng thái:** `ready-for-dev`
- **Cập nhật:** 2026-12-05
- **Thiết kế Figma:** [Create Artwork — 16. Moonphase](https://www.figma.com/design/vcGwy2vzC6VpcVLoghRrOE/Create-Artwork?node-id=4657-32981&m=dev)

## 1. Overview

Moonphase là công cụ tạo hình ảnh pha mặt trăng tự động theo ngày trong Artwork Editor, giúp Seller dựng các thiết kế kỷ niệm ngày sinh, ngày cưới hay quà tặng chiêm tinh mà không cần tra cứu và cắt ghép thủ công từng ảnh mặt trăng. Hệ thống tự tính chính xác 8 pha trăng chuẩn theo ngày, kết hợp kho phong cách đồ họa dựng sẵn và khả năng tải lên bộ 8 ảnh mặt trăng riêng của cửa hàng, đồng thời mở quyền cho Buyer tự chọn ngày kỷ niệm và phong cách trên Storefront.

**Phạm vi triển khai:**
- [x] Thêm hình ảnh pha mặt trăng vào bố cục thiết kế và hỗ trợ đồng bộ nhiều biến thể qua `Shared Layer`.
- [x] Tự động tính và hiển thị đúng một trong 8 pha trăng chuẩn theo ngày mẫu Seller nhập vào.
- [x] Cung cấp 10 bộ phong cách mặt trăng dựng sẵn (đủ 8 pha mỗi bộ) để Seller chọn mở bán cho Buyer.
- [x] Cho phép Seller tải lên bộ 8 ảnh mặt trăng riêng (báo thiếu hoặc tách ảnh thừa rõ ràng), kéo thả sắp xếp lại thứ tự 8 pha và tự chọn pha Trăng tròn làm ảnh đại diện.
- [x] Mở quyền chọn ngày kỷ niệm và phong cách mặt trăng cho Buyer trên Storefront kèm kiểm thử trực tiếp trên Canvas.

## 2. Context & Usecases

Tranh canvas, poster, áo thun, cốc sứ và trang sức kỷ niệm ngày sinh con, ngày cưới hay ngày gặp đầu tiên thường lấy hình mặt trăng tại đúng thời khắc đó làm tâm điểm. Nếu chèn ảnh tĩnh, Buyer không thể tự đổi ngày kỷ niệm trên Storefront; còn nếu chỉ cố định một kiểu mặt trăng tả thực, Seller khó đáp ứng các phong cách bán chạy trên Etsy và Pinterest như nét vẽ tối giản, vàng kim, màu nước hay dấu mực.

Các tình huống sử dụng chính:
- **Hiển thị pha trăng theo ngày kỷ niệm trên tranh hoặc áo thun:** Seller thêm mặt trăng vào bố cục, nhập ngày mẫu để căn kích thước cùng dòng chữ kỷ niệm rồi giữ bật quyền chọn ngày cho Buyer trên Storefront.
- **Mở nhiều phong cách mặt trăng cho Buyer chọn:** Seller bật đồng thời quyền chọn ngày và phong cách, chọn các bộ hợp tông nền thiết kế (tả thực, ánh đỏ, vàng kim, màu nước, dấu mực...) rồi kiểm thử ngay trên khung xem trước.
- **Tạo bộ mặt trăng độc quyền của cửa hàng:** Seller tải lên bộ 8 ảnh vẽ riêng từ Trăng non đến Trăng lưỡi liềm cuối tháng, sắp xếp đúng thứ tự chu kỳ để Buyer chọn ngày nào cũng nhận đúng pha từ bộ ảnh đó.

## 3. Expected Results

Sau khi sử dụng Moonphase, Seller có được:
- **Tạo được thiết kế Moonphase với đa dạng phong cách, ý tưởng cá nhân hóa:**
  - **Mặt trăng tả thực tương phản cao:** ánh sáng trắng hoặc ánh trăng đỏ huyền bí nổi bật trên nền tối của tranh và áo thun.
  - **Phong cách ánh kim và boho:** hiệu ứng ánh vàng kim, lá vàng hoặc bụi vàng cho quà kỷ niệm và trang trí nội thất.
  - **Phong cách nghệ thuật tối giản:** màu nước dịu nhẹ, nét vẽ mảnh, tối giản hoặc dấu mực cổ điển.
  - **Bộ pha trăng độc quyền của cửa hàng:** tải lên bộ 8 ảnh vẽ riêng để hệ thống tự đổi đúng pha theo ngày Buyer chọn.
- **Bắt đầu nhanh hơn từ kho phong cách dựng sẵn của MakeIt:** sử dụng ngay 10 bộ phong cách mặt trăng (đủ 80 biến thể cho 8 pha) được tổng hợp từ những thiết kế Moonphase đẹp trên Pinterest, Etsy và các cửa hàng cá nhân hóa mà không cần tự chuẩn bị từng pha.
- **Mở trải nghiệm chọn ngày và phong cách mượt mà cho Buyer trên Storefront:** cấu hình cá nhân hóa đã kiểm thử trực tiếp trên Canvas, hỗ trợ `Shared Layer` và sẵn sàng sinh tùy chọn chọn ngày, chọn phong cách trong Campaign.

## 4. Userflows

### 4.1 Khởi tạo pha mặt trăng (`Moonphase`) và tính pha theo ngày (`Date Input`)

| Bước 1: Mở công cụ pha trăng (`Moonphase`) | Bước 2: Chèn lên Canvas với ngày mặc định | Bước 3: Đổi ngày (`Date Input`) cập nhật pha trăng |
|---|---|---|
| ![Bảng Element trên Left Toolbar nơi bổ sung mục Moonphase](images/01-element-panel-entry.png) | ![Layer Moonphase chèn vào giữa Layout với mặc định ngày 01/01/2026 ở pha Waxing Gibbous](images/02-moonphase-added-canvas-design.png) | ![Đổi Date Input sang 09/01/2026 làm mặt trăng tự động chuyển sang pha Waning Gibbous](images/03-date-input-phase-updated.png) |
| Mở mục phần tử (`Element`) trên thanh công cụ bên trái và chọn pha mặt trăng (`Moonphase`). | Mặt trăng mới chèn khóa tỷ lệ vuông ở tâm bố cục (`Layout`), đặt sẵn ngày mẫu `01/01/2026` (pha `Waxing Gibbous`) và hỗ trợ đồng bộ qua `Shared Layer`. | Khi đổi ngày (`Date Input`), hệ thống tự tính lại góc pha thiên văn và đổi ảnh trên Canvas sang đúng pha tương ứng trong chu kỳ 8 pha. |

### 4.2 Kho 10 phong cách (`Style`), cá nhân hóa (`Personalize`) và khung xem trước (`Buyer preview`)

| Bộ 10 phong cách × 8 pha trăng (80 biến thể) | Mở chế độ cá nhân hóa (`Personalize`) |
|---|---|
| ![Ma trận 10 phong cách mặt trăng nhân 8 pha chuẩn từ New Moon đến Waning Crescent](images/04-moonphase-10-styles-8-phases.png) | ![Tab Personalize bật hai công tắc Date và Style cùng khung Buyer preview bên cạnh Canvas](images/05-personalize-tab-buyer-preview.png) |
| Kho chuẩn gồm 10 phong cách (tả thực, vàng kim, màu nước, nét vẽ, tối giản, dấu mực, ánh đỏ...), mỗi bộ đủ 8 pha từ Trăng non (`New Moon`) đến Trăng lưỡi liềm cuối tháng (`Waning Crescent`). | Hai công tắc ngày (`Date`) và phong cách (`Style`, tích sẵn `Light Moon`) mặc định bật sẵn kèm khung xem trước (`Buyer preview`) và thanh chuyển lớp (`Layer`). |

| Chọn nhiều phong cách (`Style`) cho Buyer | Thử đổi ngày và phong cách (`Buyer preview`) |
|---|---|
| ![Tích chọn nhiều Style ở Tab Personalize để đồng bộ thành dải chọn trên Buyer preview](images/06-personalize-style-multi-select.png) | ![Khung Buyer preview với ảnh mặt trăng xem trước, trường Date và dải swatch Style](images/07-buyer-preview-card.png) |
| Tích chọn các bộ phong cách (`Style`) muốn bán (hoặc bấm biểu tượng con mắt để xem trước); dải lựa chọn bên khung xem trước (`Buyer preview`) tự cập nhật ngay. | Nhập thử ngày (`Date`) và bấm chuyển từng mẫu phong cách (`Style`) trên khung xem trước (`Buyer preview`) để kiểm tra thực tế mà không ghi đè thiết kế gốc. |

### 4.3 Tải bộ 8 pha mặt trăng riêng (`Add your moonphase`)

| Bước 1: Chọn ảnh từ thiết bị (`Add your moonphase`) | Bước 2: Trường hợp tải thiếu (`< 8` ảnh) | Bước 3: Trường hợp tải thừa (`> 8` ảnh) |
|---|---|---|
| ![Hộp thoại chọn nhiều tệp ảnh từ thiết bị khi Seller bấm Add your moonphase](images/08-add-moonphase-file-picker.png) | ![Danh sách Untitled 6/8 hiển thị khối đề xuất Upload photo báo thiếu 2 ảnh](images/09-add-moonphase-missing-6of8.png) | ![Danh sách Untitled 8/8 và hộp Upload failed chứa các ảnh tải dư thừa](images/10-add-moonphase-excess-upload-failed.png) |
| Bấm nút thêm bộ mặt trăng riêng (`Add your moonphase`) để chọn ảnh từ máy tính; hệ thống tạo bộ mới tên mặc định `Untitled` và mở danh sách 8 pha bên trái cột thuộc tính. | Nếu tải chưa đủ 8 ảnh (ví dụ `6/8`), hệ thống hiện khung nhắc số ảnh còn thiếu (`Upload photo (0/2)`) để Seller bổ sung đủ chu kỳ. | Nếu chọn quá 8 ảnh cùng lúc, hệ thống chỉ nhận 8 ảnh đầu vào chu kỳ và tách toàn bộ ảnh dư sang hộp lỗi tải (`Upload failed`). |

| Bước 4: Kéo thả sắp xếp lại thứ tự 8 pha | Bước 5: Hoàn tất bộ đủ 8/8 pha |
|---|---|
| ![Kéo thả hàng ảnh trong popover Untitled để sắp xếp lại thứ tự 8 pha trăng](images/11-add-moonphase-reorder-phases.png) | ![Danh sách Untitled đủ 8/8 ảnh tương ứng 8 pha chuẩn từ New Moon đến Waning Crescent](images/12-add-moonphase-complete-8of8.png) |
| Kéo thả từng hàng để xếp lại đúng thứ tự từ pha 1 (`New Moon`) đến pha 8 (`Waning Crescent`), hoặc bấm `×` để gỡ ảnh sai. | Khi đủ 8 ảnh theo đúng thứ tự, hệ thống tự lấy ảnh ở vị trí thứ 5 (Trăng tròn, `Full Moon`) làm ảnh đại diện trên danh sách phong cách (`Style`). |

## 5. Business Rules & Data

### 5.1 Chu kỳ `8` pha trăng chuẩn và quy tắc Tab `Design`
- **Mô hình chu kỳ `8` pha (`0°–360°`):** mỗi bộ hình ảnh mặt trăng trong `Moonphase` là một tập hợp gồm đúng `8` ảnh ứng với `8` khoảng góc pha tính bằng thuật toán thiên văn từ `Date Input`:

| Thứ tự | Khoảng góc pha | Tên pha (Tiếng Việt) | Tên chuẩn (Tiếng Anh) |
|---:|---|---|---|
| `1` | `0° – 45°` | Trăng non / Sóc | `New Moon` |
| `2` | `45° – 90°` | Trăng lưỡi liềm đầu tháng | `Waxing Crescent` |
| `3` | `90° – 135°` | Trăng bán nguyệt đầu tháng / Thượng huyền | `First Quarter` |
| `4` | `135° – 180°` | Trăng khuyết lồi đầu tháng | `Waxing Gibbous` |
| `5` | `180° – 225°` | Trăng tròn / Rằm | `Full Moon` |
| `6` | `225° – 270°` | Trăng khuyết lồi cuối tháng | `Waning Gibbous` |
| `7` | `270° – 315°` | Trăng bán nguyệt cuối tháng / Hạ huyền | `Last Quarter` |
| `8` | `315° – 360°` | Trăng lưỡi liềm cuối tháng | `Waning Crescent` |

- **Khởi tạo mặc định khi thêm mới `Moonphase`:** chèn vào tâm `Layout` với kích thước mặc định `W 136`, `H 136` px, khóa tỷ lệ `1:1`, góc xoay `0°`; `Date Input` mặc định là `01/01/2026` (định dạng `DD/MM/YYYY`), hiển thị pha `Waxing Gibbous` với phong cách mặc định `Light Moon`.
- **Thứ tự nhóm trên Tab `Design`:** `Transform` (`px`) → `Date Input`. Các phong cách mặt trăng được hiển thị từ bộ tài nguyên đồ họa `8` pha dựng sẵn hoặc bộ ảnh Seller tự tải lên, không dùng bộ chọn màu rời ở tab `Design`.
- **Hỗ trợ `Shared Layer`:** nút `Create share layer` trên Floating Toolbar cho phép liên kết layer `Moonphase` giữa nhiều `Layout` trong cùng `Page` để dùng chung cấu hình `Personalize` và giữ nguyên ngày, phong cách Buyer đã chọn khi chuyển Layout.

### 5.2 Bộ `10` phong cách dựng sẵn và quy tắc `Add your moonphase`
- **Danh mục `10` bộ phong cách chuẩn (`80` biến thể ảnh):** thư viện thiết kế chứa `10` phong cách dựng sẵn đầy đủ `8` pha gồm `Light Moon` (`realistic`), `Blood Moon`, `Golden Glow`, `Rose Moon`, `Ink Stamp`, `Gold Foil`, `Watercolor`, `Line Art`, `Minimal` và `Boho Gold`.
- **Định dạng và dung lượng tệp tải lên cho `Add your moonphase`:** áp dụng thống nhất theo chuẩn Asset Libraries ([SPEC/assets/overview.md](../../../assets/overview.md)): hỗ trợ `PNG`, `JPG`, `WebP`, `SVG`, tối đa `20 MB`/tệp.
- **Tên mặc định và thumbnail đại diện:** khi tạo bộ tùy chỉnh qua `Add your moonphase`, hệ thống đặt tên mặc định `Untitled` và tự động chọn ảnh ở **vị trí pha thứ `5` (`Full Moon`)** làm ảnh thumbnail trên danh sách `Style`.
- **Xử lý số lượng ảnh tải lên (`8` ảnh chuẩn):**
  - Đủ `8` ảnh: nhận trọn bộ theo thứ tự `1..8`, hiển thị tiêu đề `Untitled (8/8)`.
  - Thiếu ảnh (`< 8`): hiển thị bộ đếm thực tế `Untitled (n/8)` và khối đề xuất `Upload photo (0/(8-n))` ghi rõ số lượng ảnh còn thiếu; khi xóa bớt ảnh bằng nút `×`, khối đề xuất bổ sung tự động xuất hiện lại.
  - Thừa ảnh (`> 8`): nhận `8` ảnh đầu tiên vào danh sách `Untitled (8/8)` và chuyển các ảnh vượt quá sang hộp `Upload failed` kèm biểu tượng `(i)` để Seller nhận biết ảnh không được đưa vào chu kỳ.
- **Sắp xếp thứ tự pha (`Reorder`):** hệ thống ánh xạ vị trí từ `1` đến `8` trong danh sách trực tiếp với `8` pha chuẩn từ `New Moon` đến `Waning Crescent`. Nếu Seller tải ảnh không theo đúng thứ tự pha, Seller phải kéo thả sắp xếp lại vị trí `1..8` để đảm bảo thuật toán tính pha hiển thị đúng mặt trăng tương ứng với ngày Buyer chọn.

### 5.3 Cấu hình `Tab: Personalize` và ánh xạ sang Option cho Buyer
- Hai công tắc **`Date`** và **`Style`** đều bật mặc định (`ON`) và hoạt động độc lập (không có công tắc tổng bọc ngoài).
- Khi công tắc `Style` đang bật, hệ thống mặc định tích chọn sẵn `Light Moon` và buộc giữ ít nhất `1` style được chọn. Khi chỉ tích chọn `1` style duy nhất trong danh sách, tùy chọn chọn `Style` không cần mở cho Buyer chọn lại; từ `2` style trở lên mới sinh tùy chọn chọn phong cách trên Storefront.

| Cài đặt trong `Tab: Personalize` | Hiển thị trên `Buyer preview` & Storefront | Tùy chọn tương ứng sinh ra cho Buyer (`Option Set` / `Scenario`) | Quy tắc dữ liệu & ràng buộc |
|---|---|---|---|
| **`Date`** (`ON`) | Trường nhập/chọn ngày `Date` (định dạng `DD/MM/YYYY`) | Tạo `1` tùy chọn chọn ngày (`Date Picker`) liên kết layer `Moonphase` | `Initial value` lấy từ `Date Input` đang lưu trong Artwork; khi Buyer đổi ngày, Live Preview tính lại góc pha thiên văn và đổi ảnh tương ứng trong bộ `8` pha. |
| **`Style`** (`ON`, chọn `>= 2` style) | Dải ô chọn `Style` gồm ảnh thumbnail các phong cách Seller đã tích chọn | Tạo `1` tùy chọn chọn phong cách (`Image Swatch` / `Dropdown`) với từng bộ `8` pha đi theo từng option value | Luôn giữ tối thiểu `1` style được chọn khi công tắc bật; mọi bộ custom `8` pha tải từ `Add your moonphase` đi kèm đầy đủ trong bộ dữ liệu Campaign. |
| **`Date` tắt, `Style` bật (`>= 2` style)** | Chỉ hiển thị dải chọn `Style`; ẩn trường `Date` | Chỉ sinh tùy chọn chọn `Style` | Giữ cố định ngày và pha trăng mặc định Seller đặt ở tab `Design`, Buyer chỉ đổi phong cách hiển thị cho pha đó. |
| **Cả hai công tắc đều tắt** | Ẩn toàn bộ trường nhập của `Moonphase` | Không sinh tùy chọn nào cho Buyer | Layer `Moonphase` trở thành phần tử tĩnh hoàn toàn trên Storefront. |

### 5.4 Chuẩn hóa UI và hành vi còn thiếu từ Figma khi triển khai
- **Bổ sung điểm vào `Moonphase` ở bảng `Element`:** thêm thẻ `Moonphase` vào danh sách công cụ trong panel `Element` trên Left Toolbar và thống nhất dùng nhãn `Element` (thay cho nhãn cũ `More` xuất hiện trên một số mockup Figma).
- **Sửa chuỗi mô tả bị sao chép nhầm:** cập nhật mô tả dưới công tắc `Date` ở tab `Personalize` từ *"Buyers can choose their own starmap to display on artwork"* sang mô tả đúng của Moonphase (*"Buyers can choose their own date to display the moonphase on artwork"*), đồng thời loại bỏ placeholder tìm kiếm Clipart ẩn (`Search cliparts...`) khỏi popover `Add your moonphase`.
- **Hiển thị đủ `10` style dựng sẵn và cho phép đổi tên custom style:** đồng bộ cả `10` bộ phong cách từ thư viện component (`Light Moon`, `Blood Moon`, `Golden Glow`, `Rose Moon`, `Ink Stamp`, `Gold Foil`, `Watercolor`, `Line Art`, `Minimal`, `Boho Gold`) lên danh sách `Style`, đồng thời cho phép Seller sửa tên custom style thay cho tên mặc định `Untitled`.
- **Ràng buộc đủ `8` ảnh cho custom style trước khi dùng:** nếu bộ ảnh custom chưa đủ `8/8` ảnh, hiển thị cảnh báo thiếu pha rõ ràng và không cho chọn làm style hợp lệ cho Buyer đến khi Seller tải đủ `8` ảnh.

## 6. Decisions

| Chủ đề | Quyết định |
|---|---|
| Kiến trúc 2 tab và vị trí cấu hình | `Element > Moonphase` trên Left Toolbar là điểm thêm layer vào tâm `Layout`; toàn bộ cấu hình hiển thị (`Transform`, `Date Input`) đặt tại tab `Design` và cấu hình cho Buyer đặt tại tab `Personalize` kèm `Buyer preview` trên Right Property Panel. |
| Mô hình `8` pha trăng & tính toán theo ngày | Chuẩn hóa mỗi bộ mặt trăng gồm `8` pha (`0°–360°`), mặc định khi thêm là ngày `01/01/2026` (`Waxing Gibbous`); tự động tính pha theo thuật toán thiên văn mỗi khi đổi `Date Input` hoặc khi Buyer chọn ngày trên Storefront. |
| Bộ `10` phong cách & `Add your moonphase` | Cung cấp `10` bộ phong cách dựng sẵn (`80` biến thể) và cho phép Seller tải bộ `8` ảnh riêng qua `Add your moonphase` (tự lấy pha thứ `5` `Full Moon` làm thumbnail, hỗ trợ kéo thả đổi thứ tự pha, đề xuất số ảnh thiếu khi `< 8` và tách ảnh thừa vào `Upload failed` khi `> 8`). |
| Cấu hình `Tab: Personalize` & `Shared Layer` | Tách `2` công tắc độc lập mặc định bật (`Date` và `Style`, chọn sẵn `Light Moon`); hỗ trợ `Create share layer` trên Floating Toolbar để đồng bộ giữa các `Layout` trong cùng `Page`. |
| Chuẩn hóa UI copy & mục nhập từ Figma | Bổ sung thẻ `Moonphase` vào bảng `Element`, sửa mô tả `Date` bị copy nhầm từ `Starmap`, hiển thị đủ `10` style dựng sẵn và cho phép đổi tên custom style `Untitled`. |

## 7. References

- **Tài liệu cùng phân hệ:** [Tổng quan Elements](../overview.md) · [Tổng quan Artwork](../../overview.md)
- **Tài liệu nền tảng:** [FEATURE-MAP.md](../../../../FEATURE-MAP.md) · [CONTEXT.md](../../../../CONTEXT.md) · [DOMAIN-MODEL.md](../../../../DOMAIN-MODEL.md)
