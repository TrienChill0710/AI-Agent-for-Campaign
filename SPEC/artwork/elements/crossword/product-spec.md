# Đặc tả sản phẩm — Crossword

- **Tính năng:** Crossword (`3.8.5` trong [FEATURE-MAP.md](../../../../FEATURE-MAP.md))
- **Đối tượng sử dụng:** Seller (thiết kế và cấu hình) · Buyer (nhập danh sách từ hoặc tên riêng trên Storefront)
- **Trạng thái:** `production` (Tab `Design` v1) · `ready-for-dev` (Tab `Design` v2 mở rộng & Tab `Personalize`)
- **Cập nhật:** 2026-12-05
- **Thiết kế Figma:** [Create Artwork — 8. Crossword](https://www.figma.com/design/vcGwy2vzC6VpcVLoghRrOE/Create-Artwork?node-id=2145-47812&m=dev)

## 1. Overview

Crossword là công cụ tạo lưới ô chữ giao nhau kiểu Scrabble trong Artwork Editor, giúp hệ thống tự động sắp xếp tên các thành viên gia đình hoặc từ khóa kỷ niệm thành bố cục hoàn chỉnh ngay trên Canvas. Seller tùy biến tự do hình dáng, chất liệu, phông chữ, điểm số, viền và bóng đổ cho từng ô chữ, đồng thời mở quyền để Buyer tự nhập danh sách tên riêng trên Storefront mà lưới vẫn tự xếp lại đúng thẩm mỹ đã thiết kế.

**Phạm vi triển khai:**
- [x] Khởi tạo bảng ô chữ mặc định, nhập và tách danh sách thẻ từ, tự động chuẩn hóa chữ in hoa, hỗ trợ tiếng có dấu Latin mở rộng với quy tắc khớp chính xác và giữ nguyên kiểu dáng khi xếp lại lưới.
- [x] Tùy chỉnh kích thước co giãn đồng bộ ô/chữ/điểm số, kiểu chữ, màu đơn sắc hoặc họa tiết lặp trên từng ô, khoảng cách, bo góc, điểm số Scrabble, viền ô và chỉnh sửa đồng loạt nhiều bảng ô chữ.
- [x] Mở rộng kho mẫu bố cục gợi ý, bộ từ mặc định kiểu thẻ gỗ sồi kèm điểm số, cùng mục độ mờ và cài đặt chữ nâng cao đồng bộ với Textbox.
- [x] Mở rộng nền từng ô với hình dáng tùy chọn và kho 35 ảnh chất liệu (cho phép ghép nhiều ảnh hiển thị xen kẽ giữa các ô).
- [x] Mở rộng viền ô và bổ sung đổ bóng từng ô với 3 kiểu chuẩn.
- [x] Mở cấu hình cá nhân hóa cho Buyer tự nhập danh sách từ trên Storefront kèm khung xem trước trực tiếp trên Canvas.

## 2. Context & Usecases

Các mẫu quà tặng gia đình, cặp đôi hay thú cưng dạng ô chữ Scrabble bán rất chạy trên Etsy và Pinterest, từ kiểu gỗ mộc cổ điển đến đá cẩm thạch, kim tuyến hay ô chữ hình trái tim. Nếu Seller ghép lưới chữ thành ảnh tĩnh từ công cụ ngoài, Buyer không thể tự nhập tên các thành viên gia đình trên Storefront.

Các tình huống sử dụng chính:
- **Dựng bảng tên gia đình kiểu Scrabble gỗ cổ điển:** Seller nhập tên các thành viên, chọn chất liệu gỗ sồi hoặc ghép xen kẽ nhiều loại gỗ cho từng ô, bật điểm Scrabble, thêm bóng đổ nổi khối rồi mở quyền nhập tên cho Buyer.
- **Tạo biến thể theo mẫu Pinterest và Etsy:** Seller đổi ô sang hình trái tim hoặc hình tròn cho áo thun và ornament cặp đôi, hoặc dùng nền caro, đá cẩm thạch, kim tuyến kèm viền trắng nổi trên nền tối.
- **Kiểm thử nhập tên trước khi bán:** Seller mở chế độ cá nhân hóa, gõ thử danh sách tên ngay trên khung xem trước để kiểm tra cách lưới tự xếp lại trước khi chuyển sang Campaign.
- **Khóa cụm chữ trang trí cố định:** Khi bảng ô chữ đóng vai trò thông điệp cố định trên Artwork, Seller tắt quyền cá nhân hóa để giữ nguyên nội dung trên Storefront.

## 3. Expected Results

Sau khi sử dụng Crossword, Seller có được:
- **Tạo được Crossword với đa dạng phong cách, ý tưởng cá nhân hóa:**
  - **Thẻ gỗ Scrabble cổ điển:** bảng tên gia đình có điểm số góc ô, bo góc mềm và bóng đổ nổi khối tự nhiên.
  - **Ghép xen kẽ nhiều chất liệu:** phối đồng thời nhiều ảnh gỗ, đá cẩm thạch, vải hoặc kim tuyến lần lượt trên từng ô chữ.
  - **Ô chữ theo hình dáng chủ đề:** đổi từng ô sang hình trái tim, hình tròn hoặc khung hình khác cho quà cặp đôi và ornament.
  - **Phong cách tối giản tương phản cao:** dùng ô đơn sắc kết hợp viền sáng nổi rõ trên phôi nền tối.
- **Bắt đầu nhanh hơn từ kho mẫu và bộ chất liệu của MakeIt:** chọn nhanh các mẫu bố cục Crossword tổng hợp từ những thiết kế bán chạy trên Pinterest và Etsy, kết hợp 35 chất liệu ô chữ dựng sẵn để hoàn thiện sản phẩm chỉ trong vài phút.
- **Mở trải nghiệm nhập tên mượt mà và an toàn cho Buyer trên Storefront:** dữ liệu nhập được tự chuẩn hóa, lọc ký tự sai và báo lỗi rõ ràng mà không làm hỏng bố cục; cấu hình đã kiểm thử trên Canvas và sẵn sàng sinh tùy chọn nhập danh sách tên trong Campaign.

## 4. Userflows

### 4.1 Mở công cụ ô chữ và khởi tạo mặc định lên Canvas

| Bước 1: Mở panel ô chữ (`Crossword`) | Bước 2: Chèn bảng ô chữ mặc định lên Canvas |
|---|---|
| ![Panel Crossword với nút Add crossword và lưới Template tham khảo](images/01-add-crossword-panel.png) | ![Crossword mặc định hiển thị trên Canvas kèm Floating Toolbar và Right Panel](images/02-crossword-canvas-design-panel.png) |
| Mở mục phần tử (`Element`) trên thanh công cụ bên trái và chọn ô chữ (`Crossword`) để thấy nút thêm nhanh (`Add crossword`) cùng lưới mẫu gợi ý (`Template`). | Bấm thêm mới (`Add crossword`) để đặt bảng ô chữ mẫu 5 từ theo phong cách thẻ gỗ sồi kèm điểm Scrabble vào tâm bố cục (`Layout`), hỗ trợ đồng bộ nhiều bố cục qua `Shared Layer`. |

### 4.2 Nhập danh sách từ khóa (`Content`) và xếp lại lưới (`Generate`)

| Bước 1: Nhập và chỉnh sửa thẻ từ (`Word Tags`) | Bước 2: Tạo lưới ô chữ mới (`Generate`) |
|---|---|
| ![Nhập các thẻ từ mới trong mục Content của Right Panel](images/03-content-typing-words.png) | ![Lưới Crossword mới được tạo trên Canvas sau khi bấm Generate](images/04-content-generate-grid.png) |
| Gõ từ vào ô nội dung (`Content`) rồi bấm `Space` hoặc `Enter` để tạo thẻ từ (hỗ trợ dán nhiều từ cách nhau bằng dấu phẩy hoặc khoảng trắng). Lưới cũ trên Canvas được giữ nguyên cho tới khi Seller bấm tạo mới. | Bấm tạo lưới (`Generate`) để hệ thống tự tìm điểm giao cắt vuông góc và cập nhật bố cục mà vẫn giữ nguyên toàn bộ kiểu chữ, màu sắc, chất liệu và viền; bấm lại nhiều lần sẽ đổi ngẫu nhiên các phương án giao cắt hợp lệ. |

### 4.3 Tùy chỉnh bố cục ô (`Layout`) và kiểu chữ (`Text style`)

| Bước 1: Chỉnh khoảng cách, bo góc và điểm số (`Layout`) | Bước 2: Chọn hoặc tải phông chữ (`Fonts`) |
|---|---|
| ![Mục Layout chỉnh khoảng cách giữa các ô, bo góc và bật Show score](images/05-layout-spacing-radius.png) | ![Bảng Fonts tìm kiếm, lọc nhóm chữ, xem Recently used, Uploaded fonts và Upload font](images/06-text-font-picker.png) |
| Chỉnh khoảng cách ô (`Cell Spacing`), độ bo góc (`Corner Radius`) và bật điểm Scrabble (`Show score`). Khi bo góc đạt ngưỡng tối đa, ô tự giới hạn thành hình tròn chuẩn và tự dịch nhẹ điểm số vào trong để không bị cắt góc. | Chọn phông chữ có sẵn, phông trong thư viện (`Libraries`) hoặc tải tệp phông riêng (`Upload font`). Cỡ chữ mặc định tự co giãn (`Auto`) vừa khít ô chữ. |

### 4.4 Tùy chỉnh nền từng ô (`Background`): hình dáng, màu đơn sắc và nhiều ảnh xen kẽ

| Nhánh 1: Đổi hình dáng ô (`Shape`) và màu (`Solid`) | Nhánh 2: Chọn ảnh chất liệu ô (`Image`) | Nhánh 3: Ghép nhiều ảnh xen kẽ từng ô |
|---|---|---|
| ![Bảng Choose shape và chọn hình dáng ô Circle hoặc Heart](images/07-background-shape-picker.png) | ![Bảng Choose image gồm Recently used, Uploaded và All images](images/08-background-image-presets.png) | ![Chọn hai ảnh chất liệu gỗ để các ô Crossword hiển thị xen kẽ](images/09-background-multi-image-tiles.png) |
| Đổi hình dáng từng ô (vuông, tròn, trái tim hoặc mở bảng `Choose shape`) kết hợp tô màu đơn sắc (`Solid`) riêng cho từng ô thay vì phủ chung cả khung. | Chuyển sang tab ảnh (`Image`) để mở kho chất liệu (`Choose image`) gồm ảnh đã dùng, ảnh tự tải (`Uploaded`) và 35 chất liệu gỗ, đá cẩm thạch, kim tuyến, vải, giấy kraft. | Chọn từ 2 ảnh trở lên để các ô trong lưới tự hiển thị xen kẽ lần lượt theo danh sách ảnh đã chọn; khi vượt quá 2 hàng, bấm xem thêm (`Show all`) để mở rộng danh sách. |

### 4.5 Viền ô (`Stroke`) và đổ bóng ô (`Shadow`)

| Bật viền cho từng ô (`Stroke`) | Bật đổ bóng cho từng ô (`Shadow`) |
|---|---|
| ![Mục Stroke mở bảng chọn màu Solid và thanh trượt Thickness](images/10-tile-stroke-color.png) | ![Mục Shadow với 3 kiểu Drop, Echo, Glow, màu Solid và các thanh trượt](images/11-tile-shadow-presets.png) |
| Bấm `+` để thêm viền bao quanh từng ô riêng lẻ, chỉnh màu đơn sắc và độ dày nét viền (`Thickness`); bấm `−` để tắt. | Bấm `+` để bật bóng đổ từng ô theo 1 trong 3 kiểu (`Drop`, `Echo`, `Glow`), chỉnh hướng, độ mờ và màu bóng; khi đổi kiểu bóng, các thông số chung vẫn được giữ nguyên. |

### 4.6 Cấu hình cá nhân hóa (`Personalize`) và khung xem trước (`Buyer preview`)

| Trạng thái 1: Bật nhập từ mặc định (`Personalize text`) | Trạng thái 2: Nhập thử tên trên khung xem trước (`Buyer preview`) | Trạng thái 3: Tắt cá nhân hóa (`OFF`) |
|---|---|---|
| ![Tab Personalize bật Personalize text kèm thanh chuyển Layer và Buyer preview](images/12-personalize-on-canvas.png) | ![Thẻ Buyer preview với danh sách thẻ từ đã nhập và bản xem trước lưới cập nhật](images/13-personalize-buyer-preview-tags.png) | ![Tab Personalize tắt công tắc và Buyer preview hiển thị thông báo khóa](images/14-personalize-off-state.png) |
| Quyền nhập từ (`Personalize text`) mặc định bật sẵn và mở khung xem trước (`Buyer preview`) cùng thanh chuyển lớp (`Layer`) để kiểm thử ngay trên Canvas. | Gõ thử danh sách tên vào ô nhập (`Enter words for crossword`) cách nhau bằng `Space`, `Enter` hoặc dấu phẩy `,` để xem lưới tự xếp lại theo đúng kiểu dáng đã thiết kế ở tab thiết kế (`Design`). | Tắt quyền nhập từ sẽ ẩn ô nhập trên khung xem trước và khóa nội dung bảng ô chữ thành cố định trên Storefront. |

## 5. Business Rules & Data

### 5.1 Khởi tạo mặc định, nhập thẻ từ và thuật toán ghép ô chữ
- **Khởi tạo mặc định:**
  - Bản `production` v1 khởi tạo 3 từ giao cắt (`CROSSWORD`, `MAKEIT`, `ARTWORK`).
  - Bản thiết kế mới v2 khởi tạo 5 từ giao cắt (`Makeit`, `Mockup`, `Print`, `Seller`, `Craft`) ở kiểu thẻ gỗ sồi (`Square`, bo góc `8`, khoảng cách `4`, bật sẵn `Show score`).
- **Chuẩn hóa chuỗi & tạo thẻ từ (`Word Tags`):**
  - Nhấn `Space` hoặc `Enter` sau khi gõ cụm chữ sẽ chuyển thành `Tag Word` kèm nút `×` xóa riêng từng từ. Dán hàng loạt (bulk paste) tự động tách chuỗi theo dấu phẩy (`,`) hoặc khoảng trắng.
  - Toàn bộ văn bản đầu vào tự động chuyển thành chữ in hoa (`UPPERCASE`) và loại bỏ toàn bộ chữ số (`0–9`), ký tự đặc biệt, khoảng trắng thừa; chỉ giữ lại ký tự chữ cái thuộc bảng chữ cái cơ bản và `Latin Extended` có dấu (`É`, `Ñ`, `Ø`, ...).
- **Thuật toán ghép lưới (`Generate`):**
  - **Tính ngẫu nhiên:** Mỗi lần bấm `Generate`, nếu bộ từ có nhiều phương án giao cắt hợp lệ, hệ thống ưu tiên sinh một bố cục khác nhau ngay cả khi danh sách từ không thay đổi.
  - **Khớp chính xác ký tự có dấu (`Exact Match`):** Ký tự `Latin Extended` chỉ giao cắt với đúng chính nó kể cả dấu phụ (ví dụ `É` chỉ giao cắt với `É`, không giao cắt với `E` không dấu).
  - **Bảo toàn thiết kế (`Retention`):** Bấm `Generate` lại chỉ cập nhật cấu trúc lưới và kích thước khung bao tương ứng, giữ nguyên toàn bộ `Transform`, `Appearances`, `Text style`, `Text color`, `Background`, `Layout`, `Show score`, `Stroke` và `Shadow`.
  - **Trạng thái nút `Generate`:** Luôn cho phép bấm để nhận phản hồi lỗi nếu dữ liệu chưa hợp lệ; chỉ vô hiệu hóa tạm thời trong lúc đang xử lý thuật toán phức tạp để tránh bấm liên tục.

### 5.2 Quy tắc kiểm tra dữ liệu nhập và xử lý ngoại lệ

| Tình huống | Tác nhân | Hành vi hệ thống và thông báo chính xác |
|---|---|---|
| Chỉ nhập số hoặc ký tự đặc biệt | Nhập `123 !@#` vào ô từ khóa | Tự lọc ký tự không hợp lệ, không chạy `Generate` và hiện Inline Message: `"Words must contain alphabetic characters"`. |
| Nội dung rỗng | Xóa hết `Tag Word` rồi bấm `Generate` | Giữ nguyên lưới hiện tại trên Canvas, viền đỏ ô nhập và hiện Inline Message: `"Content cannot be empty"`. |
| Không đủ số lượng từ (`< 2` từ) | Chỉ có `1` `Tag Word` hợp lệ khi bấm `Generate` | Không chạy `Generate`, giữ nguyên lưới cũ và hiện Toast lỗi: `"Please enter at least 2 words to generate a crossword"`. |
| Từ quá ngắn (`1` ký tự) | Có `Tag Word` chỉ dài `1` ký tự | Không chạy `Generate`, hiện Toast lỗi: `"Each word must contain at least 2 characters"`. |
| Trùng lặp từ khóa | Nhập nhiều `Tag Word` giống hệt nhau | Giữ các thẻ trùng, vẫn `Generate` và hiện Toast cảnh báo: `"Duplicate words detected: \"[Word]\""`. Trên `Buyer preview`, ô nhập tách thẻ cho phép đổi chữ hoa/thường (`Ashley` và `ashLey`) khi cần nhập lặp cùng một tên, còn chữ hiển thị trên ô vẫn in hoa. |
| Từ không có điểm giao cắt | Ít nhất một từ không có chữ cái chung với phần còn lại | Không chạy `Generate`, giữ nguyên lưới cũ và hiện Toast lỗi: `"Cannot generate: \"[Word]\" does not intersect with any other words"`. |
| Số từ vượt `12` hoặc từ dài hơn `12` ký tự | Nhập từ thứ `13+` hoặc từ dài `> 12` ký tự | Vẫn cho phép `Generate` nhưng hiện Toast cảnh báo tương ứng: `"Exceeding 12 words may affect layout"` hoặc `"Word length exceeds 12 characters and may affect layout"`. |
| Phông tải lên thiếu ký tự `Latin Extended` | Chọn phông không hỗ trợ ký tự có dấu đang có trong lưới | Hiện Toast cảnh báo `"This font does not support some of the current characters"` và hoàn tác về phông hợp lệ trước đó. |
| Phông tải lên thiếu chữ số (`0–9`) khi bật `Show score` | Đang bật `Show score` và chọn phông chỉ có chữ cái | Không báo lỗi chặn luồng; chữ cái chính giữ phông đã chọn, riêng điểm số tự lùi về phông hệ thống (`Inter`) để luôn hiển thị rõ. |

### 5.3 Quy tắc thiết kế từng ô, màu `Solid`, điểm Scrabble và `Multi-select`
- **Co giãn đồng bộ (`Transform`):** Kéo khung hoặc sửa `W`/`H` làm kích thước ô, chữ cái và điểm số co giãn tỷ lệ thuận mượt mà theo khung phần tử mà không khóa kích thước tối thiểu.
- **Khoảng cách và bo góc (`Layout`):** `Cell Spacing` và `Corner Radius` nhận giá trị số nguyên trong khoảng `0–100` (Figma mặc định khoảng cách `4`, bo góc `8`). Khi xóa trắng ô nhập sẽ hiện viền đỏ; nếu rời con trỏ (`blur`) mà vẫn trống thì tự khôi phục giá trị mặc định hợp lệ. Khi `Corner Radius` đạt từ `50%` cạnh ngắn nhất trở lên, ô tự giới hạn thành hình tròn chuẩn không vỡ lưới.
- **Điểm Scrabble (`Show score`):** Hiển thị điểm chữ cái chuẩn Scrabble ở góc dưới bên phải từng ô, đồng bộ phông và màu theo `Text style`/`Text color`. Với ký tự `Latin Extended`, điểm số quy chiếu về chữ cái Latin gốc không dấu (ví dụ `É` tính điểm như `E`) hoặc gán `1` điểm nếu không có chữ cái gốc tương đương. Khi `Corner Radius` lớn, vị trí điểm số tự dịch nhẹ vào tâm ô để không bị cắt bởi đường bo.
- **Chỉ hỗ trợ màu đơn sắc `Solid`:** Toàn bộ `Text color`, `Background > Shape`, `Stroke color` và `Shadow color` chỉ hỗ trợ màu đơn sắc `Solid` (`HEX` + `Opacity 0%–100%`, `Recently used`, `Solid colors` từ `Libraries`).
- **Quy tắc nền độc lập trên từng ô (`Tile per Cell`):**
  - Dù chọn `Shape` (màu `Solid` trên hình `Square`, `Circle`, `Heart` hoặc `All patterns`) hay `Image`, nền luôn áp dụng độc lập trên từng ô chữ, không trải thành một tấm nền chung cắt ngang qua lưới.
  - Ở tab `Image`, chọn từ `2` ảnh trở lên (trong `35` mẫu tích hợp hoặc ảnh tải lên `PNG`/`JPG`/`WebP` tối đa `20 MB`) sẽ áp dụng xen kẽ tuần tự qua từng ô. Danh sách đã chọn hiển thị tối đa `2` hàng (`6` ô/hàng gồm nút `+`); di chuột lên ô ảnh để bấm `×` xóa; khi vượt quá `2` hàng tự xuất hiện nút `Show all` / `Show less`.
- **Viền (`Stroke`) và Đổ bóng (`Shadow`):** Áp dụng độc lập cho từng ô. Khi đặt `Cell Spacing = 0` và độ dày viền ngoài (`Outside` / `Thickness` lớn) cao, các viền ô cạnh nhau giao đè lên nhau theo chuẩn hình học. Khi chuyển qua lại giữa 3 kiểu bóng (`Drop`, `Echo`, `Glow`), màu bóng và các tham số chung giữ nguyên theo cấu hình hiện tại.
- **Chọn nhiều đối tượng (`Multi-select`):** Chọn từ `2` lớp `Crossword` trở lên sẽ tự ẩn Tab `Personalize`; Tab `Design` hiển thị nhãn `Mixed` tại các thuộc tính có giá trị khác nhau và chỉ ghi đè đồng loạt lên thuộc tính được Seller chỉnh sửa mới.

### 5.4 Cấu hình `Tab: Personalize` và ánh xạ sang Option cho Buyer

| Cài đặt trong `Tab: Personalize` | Trạng thái mặc định & mô tả | Tùy chọn tương ứng sinh ra cho Buyer trên Storefront |
|---|---|---|
| **`Personalize text`** | Mặc định bật (`ON`): *"Buyers can enter the words they want"* | Sinh `1` tùy chọn nhập thẻ từ (`Word Tags Input`, nhãn `Enter words for crossword`, gợi ý `e.g. Family`). Buyer nhập các từ chữ cái tách bằng `Space`, `Enter` hoặc dấu phẩy `,`; Live Preview tự xếp lại lưới theo đúng kiểu dáng ở Tab `Design`. Khi tắt (`OFF`), Crossword trở thành phần tử tĩnh trên Storefront. |

- **Chuẩn hóa UI khi triển khai từ Figma:** Left Toolbar dùng nhãn `Element` (thay cho nhãn `More` còn sót trên một số màn hình Figma).

## 6. Decisions

| Chủ đề | Quyết định |
|---|---|
| Thông báo lỗi khi `Content` rỗng | Dùng chuỗi Inline Error `"Content cannot be empty"` kèm viền cảnh báo quanh ô nhập từ khóa. |
| Quy tắc ghép ký tự `Latin Extended` | Áp dụng khớp chính xác (`Exact Match`) cả dấu phụ (ví dụ `É` chỉ giao cắt với `É`, không giao với `E`). |
| Điểm Scrabble cho ký tự `Latin Extended` | Quy chiếu điểm về ký tự Latin gốc không dấu tương ứng; gán `1` điểm nếu không có ký tự gốc tương đương. |
| Bộ từ mặc định, `Template` & mở rộng `Background` / `Shadow` | Cập nhật bộ mặc định mới (`Makeit`, `Mockup`, `Print`, `Seller`, `Craft`) kèm lưới `Template`, tab `Shape` (`Square`, `Circle`, `Heart`, `Choose shape`), tab `Image` hỗ trợ nhiều ảnh xen kẽ và `Shadow` 3 kiểu (`Drop`, `Echo`, `Glow`). |
| Phạm vi màu sắc trên Crossword | Toàn bộ `Text color`, `Background`, `Stroke` và `Shadow` chỉ hỗ trợ màu đơn sắc `Solid`. |
| Cấu trúc `Tab: Personalize` | Thống nhất theo thiết kế mới chỉ giữ `1` công tắc `Personalize text` mặc định bật (`ON`) kèm vùng kiểm thử `Buyer preview` trực quan cho cả 2 trạng thái bật/tắt. |

## 7. References

- **Tổng quan nhóm Elements:** [SPEC/artwork/elements/overview.md](../overview.md)
- **Tổng quan phân hệ Artwork:** [SPEC/artwork/overview.md](../../overview.md)
- **Tài liệu nền tảng:** [FEATURE-MAP.md](../../../../FEATURE-MAP.md) · [CONTEXT.md](../../../../CONTEXT.md) · [DOMAIN-MODEL.md](../../../../DOMAIN-MODEL.md)
