# Đặc tả sản phẩm — Word Cloud

- **Tính năng:** Word Cloud (`3.8.8` trong [FEATURE-MAP.md](../../../../FEATURE-MAP.md))
- **Đối tượng sử dụng:** Seller (thiết kế, chọn mẫu và cấu hình cá nhân hóa) · Buyer (nhập từ khóa chính và từ khóa phụ trên Storefront)
- **Trạng thái:** `ready-for-dev`
- **Cập nhật:** 2026-12-05
- **Thiết kế Figma:** [Create Artwork — 12. Word Cloud](https://www.figma.com/design/vcGwy2vzC6VpcVLoghRrOE/Create-Artwork?node-id=4657-32983&m=dev)

## 1. Overview

Word Cloud là công cụ tạo đồ họa đám mây từ tự động trong Artwork Editor, giúp Seller biến danh sách tên, kỷ niệm hay lời chúc thành một khối chữ nghệ thuật phân cấp rõ ràng giữa từ khóa chính và từ khóa phụ. Seller tùy biến tự do hình bao, hướng xoay, độ uốn khối chữ, mật độ lặp từ và bảng màu cho từng nhóm từ, đồng thời mở quyền cho Buyer tự nhập bộ từ khóa riêng trên Storefront.

**Phạm vi triển khai:**
- [x] Thêm đám mây từ vào bố cục thiết kế từ nút tạo mặc định hoặc kho mẫu dựng sẵn và hỗ trợ đồng bộ nhiều bố cục qua `Shared Layer`.
- [x] Quản lý tách biệt từ khóa chính và danh sách từ khóa phụ dạng thẻ từ kèm thao tác sắp xếp lại bố cục.
- [x] Điều chỉnh phông chữ (hỗ trợ tải phông riêng), ngưỡng cỡ chữ nhỏ nhất/lớn nhất, số từ tối đa, mật độ phân bổ và lặp từ phụ để lấp đầy hình.
- [x] Tùy biến hình dáng đường bao (chọn mẫu sẵn hoặc tải khung vector riêng), hướng xoay từ và kiểu uốn khối chữ.
- [x] Phối màu đơn sắc hoặc đa sắc độc lập cho từ khóa chính, từ khóa phụ và màu nền khung bao.
- [x] Mở quyền nhập từ khóa chính và từ khóa phụ cho Buyer trên Storefront kèm khung xem trước trực tiếp trên Canvas.

## 2. Context & Usecases

Tranh treo tường, áo thun kỷ niệm, gối tựa, cốc quà tặng hay túi tote dạng đám mây từ ghép tên người thân, sở thích và lời chúc thành một khối hình thống nhất. Khi tham khảo các mẫu trên Pinterest và Etsy, Seller thường cần nhấn nổi từ khóa chính, uốn khối chữ, xoay hướng đa chiều, lồng vào hình trái tim hay ngôi sao và phối màu riêng cho từng nhóm từ. Nếu dựng chữ thành ảnh tĩnh ở công cụ ngoài, Buyer không thể tự thay bằng danh sách từ của gia đình mình trên Storefront.

Các tình huống sử dụng chính:
- **Nhấn mạnh tên chính giữa các từ khóa kỷ niệm:** Seller nhập tên gia đình hoặc sự kiện làm từ chính, nhập các từ mô tả làm từ phụ, xếp lại bố cục rồi mở quyền nhập từ để Buyer thay bằng danh sách riêng trên Storefront.
- **Tạo đám mây từ theo hình khối và độ uốn nghệ thuật:** Seller chọn một mẫu dựng sẵn hoặc bật khung bao hình trái tim, ngôi sao, đám mây (hoặc hình tải riêng), kết hợp xoay hướng và uốn vòm/cánh bướm cho hợp Artwork.
- **Tinh chỉnh mật độ và bảng màu:** Seller đặt cỡ chữ, số từ tối đa và mật độ hiển thị, bật lặp từ phụ khi danh sách từ ngắn để lấp kín hình, rồi phối bảng màu riêng cho từ chính, từ phụ và màu nền.

## 3. Expected Results

Sau khi sử dụng Word Cloud, Seller có được:
- **Tạo được Word Cloud với đa dạng phong cách, ý tưởng cá nhân hóa:**
  - **Khối chữ phân cấp từ chính và từ phụ:** nhấn nổi tên gia đình hoặc tên sự kiện ở cỡ lớn, bao quanh bởi các từ kỷ niệm cỡ nhỏ hơn.
  - **Đám mây từ cắt theo khuôn hình:** lồng toàn bộ khối chữ vào hình trái tim, ngôi sao, đám mây hoặc khung vector tải riêng.
  - **Uốn khối và xoay hướng nghệ thuật:** biến dạng khối chữ theo hình vòm, cánh bướm, sóng hoặc zíc zắc kết hợp hướng chữ ngang, dọc, chéo và ngẫu nhiên.
  - **Phối bảng màu tách lớp:** áp dụng đơn sắc hoặc đa sắc độc lập cho từ chính, từ phụ và màu nền khung bao.
- **Bắt đầu nhanh hơn từ kho mẫu của MakeIt:** khởi tạo ngay từ các mẫu bố cục Word Cloud được tổng hợp từ những thiết kế đẹp trên Pinterest, Etsy và các cửa hàng cá nhân hóa, sau đó tinh chỉnh lại phông chữ, mật độ và bảng màu.
- **Mở trải nghiệm nhập từ khóa đơn giản cho Buyer trên Storefront:** cấu hình cá nhân hóa đã kiểm thử trực tiếp trên Canvas, hỗ trợ `Shared Layer` và sẵn sàng sinh cặp tùy chọn nhập từ chính, từ phụ trong Campaign.

## 4. Userflows

### 4.1 Khởi tạo đám mây từ (`Word Cloud`) và mẫu dựng sẵn (`Template`)

| Bước 1: Chọn công cụ đám mây từ (`Wordcloud`) | Bước 2: Mở panel mẫu (`Template`) | Bước 3: Chèn đám mây từ lên Canvas |
|---|---|---|
| ![Bảng Element trên Left Toolbar hiển thị thẻ Wordcloud](images/01-main-flow-select-word-cloud-element.png) | ![Panel Word Cloud với nút Add a Word Cloud và lưới 2 cột Template](images/02-main-flow-word-cloud-drawer-and-templates.png) | ![Layer Word Cloud mặc định trên Canvas kèm Floating Toolbar và Right Property Panel](images/03-main-flow-word-cloud-added-on-canvas.png) |
| Mở mục phần tử (`Element`) trên thanh công cụ bên trái và chọn đám mây từ (`Wordcloud`). | Panel trái mở nút thêm mới (`Add a Word Cloud`) và lưới mẫu dựng sẵn (`Template`). | Bấm thêm mới chèn đám mây từ mặc định vào tâm bố cục (`Layout`), hỗ trợ đồng bộ qua `Shared Layer`. |

| Bước 4: Áp dụng mẫu bố cục (`Template`) lên Canvas |
|---|
| ![Áp dụng mẫu Template từ panel Word Cloud lên Canvas](images/04-apply-template-on-canvas.png) |
| Chọn một mẫu trong lưới (`Template`) sẽ áp dụng trọn bộ hình dáng, hướng chữ, độ uốn, phông chữ, mật độ và bảng màu lên lớp đám mây từ trên Canvas. |

### 4.2 Nhập nội dung (`Content`) và tinh chỉnh cài đặt từ (`Word setting`)

| Bước 1: Nhập từ chính, từ phụ & xếp lại (`Generate`) | Bước 2: Đổi hoặc tải phông chữ (`Fonts`) | Bước 3: Chỉnh mật độ (`Density`) & lặp từ (`Repeat word`) |
|---|---|---|
| ![Cấu hình Content tách biệt Enter main word và Enter other words rồi Generate](images/05-change-content-main-and-other-words.png) | ![Flyout Fonts hiển thị tìm kiếm, lọc nhóm, Recently used, Uploaded fonts, All fonts và Upload font](images/06-word-setting-fonts-flyout.png) | ![Mục Word setting với Min size, Max size, Max words, Density và tooltip Repeat word](images/07-word-setting-density-and-repeat-word.png) |
| Nhập từ khóa nổi bật vào ô từ chính (`Enter main word`) và các từ xung quanh vào ô từ phụ (`Enter other words`), tách thẻ bằng `Space`, `,` hoặc `Enter` rồi bấm xếp lại (`Generate`). | Chọn phông chữ trong bảng phông (`Fonts`) hoặc tải tệp phông riêng (`Upload font`) ngay trong mục cài đặt từ (`Word setting`). | Đặt cỡ chữ nhỏ nhất/lớn nhất (`Min size`, `Max size`), số từ tối đa (`Max words`), mật độ (`Density`) và bật lặp từ (`Repeat word`) để tự lặp từ phụ lấp đầy hình khối. |

### 4.3 Tùy biến hình bao (`Shape`), độ uốn (`Word warp`) và hướng chữ (`Direction`)

| Bước 1: Bật và chọn hình bao (`Choose shape`) | Bước 2: Chọn kiểu uốn khối (`Choose warp`) | Bước 3: Chọn hướng sắp chữ (`Choose direction`) |
|---|---|---|
| ![Mục Shape mở rộng với flyout Choose shape gồm Recently used, Uploaded patterns và All patterns](images/08-shape-choose-shape-flyout.png) | ![Mục Word warp mở flyout Choose warp với danh sách mẫu biến dạng khối chữ](images/09-word-warp-choose-warp-flyout.png) | ![Mục Direction mở flyout Choose direction với các mẫu hướng ngang, dọc, chéo và ngẫu nhiên](images/10-direction-choose-direction-flyout.png) |
| Hình bao (`Shape`) mặc định tắt để chữ xếp trong khung chữ nhật; bấm `+` để chọn hình sẵn hoặc hình đã tải (`Uploaded patterns`) trong bảng chọn hình (`Choose shape`), bấm `−` để quay về khung mặc định. | Mở bảng kiểu uốn (`Choose warp`) để biến dạng toàn bộ khối chữ theo hình vòm, cánh bướm, sóng hoặc zíc zắc thay vì xếp thẳng (`Straight`). | Mở bảng hướng chữ (`Choose direction`) để chọn cách sắp chữ ngang, dọc, chéo lên/xuống, hỗn hợp hoặc ngẫu nhiên. |

### 4.4 Phối màu từ chính (`Main word`), từ phụ (`Other words`) và màu nền (`Background color`)

| Bước 1: Phối màu riêng cho từ chính và từ phụ | Bước 2: Đổi màu nền khung bao (`Background color`) |
|---|---|
| ![Mục Main word và Other words chọn chế độ Mix color kèm bảng nhiều màu Solid](images/11-color-main-and-other-words-mix-color.png) | ![Mục Background color đổi màu nền Solid áp dụng trực tiếp lên vùng Word Cloud trên Canvas](images/12-background-color-applied.png) |
| Cả từ chính (`Main word`) lẫn từ phụ (`Other words`) đều chuyển được giữa một màu (`Single color`) và nhiều màu (`Mix color`); di chuột vào ô màu để xóa bằng `×` và dùng `Show all` / `Show less` khi danh sách dài. | Mở bảng chọn màu (`Choose color`) tại mục màu nền (`Background color`) để tô màu đơn sắc (`Solid`) kèm độ mờ cho khung bao đám mây từ. |

### 4.5 Cấu hình cá nhân hóa (`Personalize`) và khung xem trước (`Buyer preview`)

| Bước 1: Trạng thái bật/tắt nhập từ (`Personalize text`) | Bước 2: Kiểm thử trong khung xem trước (`Buyer preview`) |
|---|---|
| ![So sánh Tab Personalize khi bật và tắt Personalize text kèm khung Buyer preview tương ứng](images/13-personalize-toggle-and-buyer-preview-states.png) | ![Không gian Buyer preview gồm thanh chuyển Layer, đường nối tới thẻ nhập liệu và Tab Personalize](images/14-personalize-editor-buyer-preview.png) |
| Quyền nhập từ (`Personalize text`) mặc định bật để hiện hai ô nhập từ chính và từ phụ; khi tắt, các ô nhập ẩn đi và đám mây từ trở thành cố định trên Storefront. | Khung xem trước (`Buyer preview`) mở kèm thanh chuyển lớp (`Layer`) để Seller gõ thử từ chính, từ phụ và xem kết quả cập nhật trực tiếp mà không ghi đè thiết kế gốc. |

## 5. Business Rules & Data

### 5.1 Kiến trúc layer, cấu trúc `Design` và hành vi `Template` / `Content`
- **Layer độc lập & `Shared Layer`:** Word Cloud là `1` layer độc lập trong `Element` (không tách từng từ khóa bên trong thành layer con trên `Layer Panel`), luôn hỗ trợ `Create share layer` trên Floating Toolbar để đồng bộ cấu hình cá nhân hóa giữa nhiều `Layout` trong cùng `Page`.
- **Thứ tự nhóm chuẩn trên Right Property Panel (Tab `Design`):** xếp từ trên xuống gồm `Transform` → `Appearances` (`Opacity`, mặc định khởi tạo `100%`) → `Content` → `Word setting` → `Shape` (mặc định thu gọn `+`) → `Direction` → `Word warp` → `Main word` → `Other words` → `Background color`.
- **Hành vi `Template`:** bấm một thẻ mẫu trong lưới `Template` của panel `Word Cloud` sẽ áp dụng bộ thiết lập phong cách của mẫu (phông chữ, cỡ chữ, mật độ, `Shape`, `Direction`, `Word warp`, màu sắc) vào layer Word Cloud trên Canvas.
- **Tách biệt hai nhóm từ khóa trong `Content`:**
  - `Enter main word`: nhóm từ khóa chính được ưu tiên hiển thị cỡ lớn, nổi bật và dùng bảng màu riêng tại mục `Main word`. Hỗ trợ nhập một hoặc nhiều thẻ từ.
  - `Enter other words`: nhóm từ khóa phụ lấp đầy các khoảng không gian xung quanh theo cỡ chữ từ `Min size` đến `Max size` và dùng bảng màu tại mục `Other words`.
  - Cả hai ô đều tách từ khóa thành tag khi gõ `Space`, `,` hoặc `Enter` (hoặc dán danh sách phân tách bằng dấu phẩy); bấm `×` trên từng tag để xóa và bấm `Generate` để sinh lại bố cục trên Canvas.

### 5.2 Quy tắc `Word setting`, `Shape`, `Direction`, `Word warp` và bảng màu `Solid`
- **Giá trị mặc định của `Word setting`:** `Font` mặc định `Inter`; `Min size` mặc định `20`; `Max size` mặc định `80`; `Max words` mặc định `80`; `Density` mặc định `Normal` (gồm 3 mức `Sparse`, `Normal`, `Dense`); `Repeat word` mặc định `OFF` (khi bật `ON`, lặp lại các từ trong `Enter other words` cho đến khi đạt ngưỡng `Max words` để lấp đầy hình khối).
- **Ràng buộc dữ liệu số trong `Word setting`:** `Min size` phải nhỏ hơn hoặc bằng `Max size` và lớn hơn `0`; `Max words` phải là số nguyên dương lớn hơn `0`. Nếu số từ thực tế ít hơn `Max words` và `Repeat word` đang `OFF`, hệ thống chỉ xếp đúng số từ hiện có.
- **Tải phông chữ (`Upload font`):** đồng bộ giới hạn với [SPEC/assets/overview.md](../../../assets/overview.md), hỗ trợ tệp `.ttf` và `.otf`, dung lượng tối đa `10 MB`/tệp, lưu vào nhóm `Uploaded fonts` trong flyout `Fonts`.
- **Flyout `Choose shape`, `Choose direction`, `Choose warp`:** chỉ mở tối đa `1` flyout tại một thời điểm ở bên trái Right Property Panel. Nhóm `Recently used` hiển thị lưới 3 cột (`2` hàng) kèm nút `View all` để mở rộng toàn bộ danh mục và nút quay lại (`←`). Riêng `Choose shape` có thêm nhóm `Uploaded patterns` chứa các hình bao Seller đã tải lên (định dạng vector `.svg` / `.eps`, tối đa `20 MB`/tệp, kiểm tra cấu trúc XML hợp lệ đối với `.svg`). Khi bấm `−` ở mục `Shape`, lớp chữ quay về khung bao chữ nhật mặc định nhưng vẫn lưu giữ danh sách hình đã tải trong `Uploaded patterns`.
- **Chỉ hỗ trợ màu `Solid`:** toàn bộ bộ chọn màu (`Choose color`) của `Main word`, `Other words` và `Background color` chỉ sử dụng màu đơn sắc `Solid` kèm `Opacity` (`0–100%`), bảng `Recently used` và `Solid colors`. Trong chế độ `Mix color`, hệ thống phân bổ ngẫu nhiên các màu từ danh sách Seller đã thêm; nếu danh sách chỉ còn `1` màu thì giữ hành vi tương đương đơn sắc, khi số màu vượt quá `2` hàng mới hiển thị nút `Show all` / `Show less`.

### 5.3 Cấu hình `Tab: Personalize` và ánh xạ sang Option cho Buyer (Scenario)
- Tab `Personalize` chỉ có **1 công tắc độc lập `Personalize text`** (mặc định `ON`), cho phép Buyer tự nhập bộ từ khóa cá nhân trên Storefront; các thuộc tính thiết kế (`Word setting`, `Shape`, `Direction`, `Word warp`, màu chữ, màu nền) do Seller cố định ở tab `Design`.
- Khi sinh Scenario trong Campaign hoặc mô phỏng trên `Buyer preview`, cấu hình từ Artwork ánh xạ sang Customize Option cho Buyer như sau:

| Cài đặt trong `Tab: Personalize` | Hiển thị trên `Buyer preview` & Storefront | Tùy chọn tương ứng sinh ra cho Buyer trong Scenario | Quy tắc dữ liệu & ràng buộc Scenario |
|---|---|---|---|
| **`Personalize text`** (`ON`) | Hai trường nhập: `Enter main word` (gợi ý `e.g. Family`) và `Enter other words` (gợi ý `e.g. Love, Home, Summer 2024`) | Sinh cặp tùy chọn nhập văn bản (`Input Text`) cho phép Buyer nhập từ khóa chính và danh sách từ khóa phụ | `Initial value` lấy từ danh sách từ đang lưu trong `Content` của Artwork. Buyer nhập danh sách phân tách theo dấu phẩy hoặc xuống dòng; Live Preview và Printfile tự động sắp lại Word Cloud theo đúng `Word setting`, `Shape`, `Direction`, `Word warp` và bảng màu của Seller. Nếu để trống khi trường đặt `Required`, hệ thống chặn mua và yêu cầu nhập từ khóa. |
| **`Personalize text`** (`OFF`) | Ẩn toàn bộ ô nhập liệu và hiển thị thông báo không cho phép tùy biến | Không sinh Customize Option nào cho Buyer (Word Cloud tĩnh hoàn toàn) | Giữ cố định toàn bộ nội dung từ khóa, kiểu chữ, hình dáng và màu sắc Seller đã thiết kế trong Artwork. |

- Nếu layer Word Cloud bật `Shared Layer` trên nhiều `Layout` trong cùng `Page`, hệ thống đồng bộ trạng thái `Personalize text` và chỉ sinh `1` bộ Customize Option dùng chung trong Campaign.

### 5.4 Chuẩn hóa giao diện và nội dung từ Figma khi triển khai
- **Nhãn Left Toolbar & tên tính năng thống nhất:** dùng nhãn chuẩn `Element` trên Left Toolbar (thay cho nhãn cũ `More` trong một số mockup) và thống nhất tên hiển thị `Word Cloud` ở cả danh sách `Element` lẫn tiêu đề tab `Design` và `Personalize`.
- **Hợp nhất mục cấu hình chữ:** loại bỏ khối `Text style` cũ (gồm `Auto`, căn lề, `Advance setting`) còn sót trên vài frame `Main flow` / `Change content` / `Add template`; giữ duy nhất cấu trúc panel chuẩn gồm `Word setting` (`Font`, `Min size`, `Max size`, `Max words`, `Density`, `Repeat word`) đặt ngay dưới `Content`.
- **Độ mờ `Opacity` mặc định:** khởi tạo `Opacity` ở `100%` trong mục `Appearances` thay cho giá trị `0%` hiển thị trên mockup tĩnh của Figma.
- **Sửa lỗi sao chép nhãn ở `Tab: Personalize` & `Buyer preview`:**
  - Sửa tiêu đề Right Panel ở tab `Personalize` từ `Word Search` (bị sao chép nhầm) thành `Word Cloud`.
  - Sửa nội dung trạng thái khi tắt `Personalize text` trên `Buyer preview` từ *"Personalize word search / Buyers can't customize their word search"* thành *"Personalize word cloud / Buyers can't customize their word cloud"*.
  - Đảm bảo thẻ `Buyer preview` căn khoảng cách phù hợp trên Canvas để không bị Right Property Panel che khuất hai ô nhập liệu như trên mockup tĩnh.

## 6. Decisions

| Chủ đề | Quyết định |
|---|---|
| Kiến trúc layer & `Shared Layer` | Word Cloud là một layer độc lập thuộc `Element`, không tách từng từ thành layer con; hỗ trợ đầy đủ `Create share layer` và Floating Toolbar chuẩn. |
| Cấu trúc Right Panel (`Design`) | Hợp nhất phần cấu hình chữ vào `Word setting` (`Font`, `Min size`, `Max size`, `Max words`, `Density`, `Repeat word`), bỏ khối `Text style` dư thừa; thứ tự chuẩn gồm `Transform`, `Appearances`, `Content`, `Word setting`, `Shape` (`+`/`−`), `Direction`, `Word warp`, `Main word`, `Other words`, `Background color`. |
| Phân cấp nội dung & `Repeat word` | Tách hai nhóm nhập từ khóa `Enter main word` và `Enter other words` kèm nút `Generate`; hỗ trợ lặp lại từ khóa phụ tới `Max words` qua công tắc `Repeat word`. |
| Hệ thống màu sắc | Chỉ hỗ trợ màu đơn sắc `Solid` cho `Main word`, `Other words` (mỗi nhóm chuyển độc lập giữa `Single color` và `Mix color` nhiều màu) và `Background color`. |
| Cá nhân hóa trên `Tab: Personalize` | Dùng duy nhất công tắc `Personalize text` mặc định `ON` cho phép Buyer nhập từ khóa chính và từ khóa phụ; cố định toàn bộ cấu hình hình dáng, phông chữ, mật độ, độ uốn và màu sắc theo thiết kế của Seller. |

## 7. References

- **Tài liệu cùng phân hệ:** [Tổng quan Elements](../overview.md) · [Tổng quan Artwork](../../overview.md)
- **Tài liệu nền tảng:** [FEATURE-MAP.md](../../../../FEATURE-MAP.md) · [CONTEXT.md](../../../../CONTEXT.md) · [DOMAIN-MODEL.md](../../../../DOMAIN-MODEL.md)
