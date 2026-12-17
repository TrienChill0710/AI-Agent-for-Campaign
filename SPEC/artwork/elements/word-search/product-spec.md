# Đặc tả sản phẩm — Word Search

- **Tính năng:** Word Search (`3.8.7` trong [FEATURE-MAP.md](../../../../FEATURE-MAP.md))
- **Đối tượng sử dụng:** Seller (thiết kế và cấu hình) · Buyer (nhập danh sách từ khóa trên Storefront)
- **Trạng thái:** `ready-for-dev`
- **Cập nhật:** 2026-12-05
- **Thiết kế Figma:** [Create Artwork — 13. Word Search](https://www.figma.com/design/vcGwy2vzC6VpcVLoghRrOE/Create-Artwork?node-id=4657-32984&m=dev)

## 1. Overview

Word Search là công cụ tạo bảng tìm chữ tự động trong Artwork Editor, giúp Seller sắp xếp tên người thân hoặc từ khóa kỷ niệm vào ma trận chữ cái kèm vùng đánh dấu nổi bật ngay trên thiết kế. Seller tùy biến linh hoạt kích thước lưới, hình cắt khung, kiểu ô chữ, phông chữ và cách tô màu đánh dấu, đồng thời cho phép Buyer tự nhập danh sách từ riêng để bảng tự cập nhật tức thì trên Storefront.

**Phạm vi triển khai:**
- [x] Thêm bảng tìm chữ vào bố cục thiết kế từ nút tạo mặc định hoặc kho mẫu phong cách gợi ý và hỗ trợ đồng bộ qua `Shared Layer`.
- [x] Quản lý danh sách từ khóa dạng thẻ từ và tự động sắp xếp vào ma trận chữ cái kèm vùng đánh dấu.
- [x] Tùy chỉnh phông chữ (hỗ trợ tải nhiều tệp phông cùng lúc), cỡ chữ tự động/thủ công, căn lề và màu chữ đơn sắc.
- [x] Thay đổi kích thước lưới (chọn nhanh bằng chuột trên ma trận hoặc nhập số cột/hàng), hình dáng cắt khung và kiểu trình bày từng ô chữ.
- [x] Tùy chỉnh màu nền đơn sắc và kiểu đánh dấu từ khóa theo chế độ một màu hoặc phối nhiều màu.
- [x] Mở cấu hình cá nhân hóa cho Buyer tự nhập danh sách từ trên Storefront kèm xem trước cập nhật theo thời gian thực ngay trên Canvas.

## 2. Context & Usecases

Tranh treo tường gia đình, áo thun kỷ niệm, cốc quà tặng hay thiệp chủ đề dạng bảng tìm chữ có rất nhiều biến thể về bố cục, hình cắt lưới và kiểu đánh dấu từ khóa trên Pinterest và Etsy. Seller cần tự do phối hình dáng, kiểu ô và bảng màu đánh dấu ngay trong Editor mà vẫn giữ tính năng cho Buyer nhập danh sách tên riêng trên Storefront.

Các tình huống sử dụng chính:
- **Dựng nhanh bảng tìm chữ từ mẫu gợi ý hoặc từ đầu:** Seller thêm lưới vuông mặc định hoặc chọn một mẫu có sẵn khung ô, hình dáng và kiểu đánh dấu để rút ngắn thời gian dựng bố cục.
- **Biến tấu hình dáng và kiểu ô theo chủ đề sản phẩm:** Seller cắt lưới thành hình trái tim cho quà cặp đôi hoặc ngôi sao cho mùa lễ hội, chuyển sang kiểu thẻ ô nổi và bật đánh dấu nhiều màu để từng tên thành viên gia đình nổi bật rõ ràng.
- **Mở quyền nhập tên cho Buyer trên Storefront:** Seller bật chế độ cá nhân hóa và gõ thử danh sách tên ngay trên khung xem trước để kiểm tra bảng tìm chữ tự sắp xếp và đánh dấu theo đúng bố cục đã chọn.

## 3. Expected Results

Sau khi sử dụng Word Search, Seller có được:
- **Tạo được Word Search với đa dạng phong cách, ý tưởng cá nhân hóa:**
  - **Lưới vuông cổ điển hoặc tối giản:** hiển thị dạng chữ trần không viền, kẻ ô lưới, dòng kẻ ngang hoặc lưới chấm.
  - **Cắt hình theo chủ đề quà tặng:** cắt gọn ma trận chữ cái theo hình trái tim, ngôi sao, ngôi nhà hoặc khung hình khác cho quà gia đình và cặp đôi.
  - **Thẻ ô nổi có chiều sâu:** trình bày từng chữ cái trong ô tròn hoặc thẻ nổi có bóng đổ.
  - **Đánh dấu từ khóa đa dạng:** phối một màu hoặc nhiều màu bằng kiểu tô đặc, viền bao, nét khoanh tay, gạch chân hoặc trái tim từng chữ cái.
- **Bắt đầu nhanh hơn từ kho mẫu của MakeIt:** sử dụng ngay bộ 13 biến thể phong cách Word Search được tuyển chọn từ những thiết kế đẹp trên Pinterest, Etsy và các cửa hàng cá nhân hóa rồi chỉnh lại từ khóa, kích thước lưới và bảng màu theo nhu cầu.
- **Mở trải nghiệm nhập từ trực quan cho Buyer trên Storefront:** cấu hình cá nhân hóa đã kiểm thử tức thì trên Canvas, đồng bộ được qua `Shared Layer` và sẵn sàng sinh tùy chọn nhập danh sách từ khóa trong Campaign mà giữ nguyên hình dáng và kiểu đánh dấu của Seller.

## 4. Userflows

### 4.1 Khởi tạo bảng tìm chữ (`Word Search`) và bộ mẫu (`Template`)

| Bước 1: Chọn công cụ tìm chữ (`Wordsearch`) | Bước 2: Mở panel mẫu (`Template`) | Bước 3: Chèn bảng tìm chữ lên Canvas |
|---|---|---|
| ![Chọn công cụ Wordsearch trong bảng Element trên Left Toolbar](images/01-main-flow-select-word-search-element.png) | ![Panel trái Word Search gồm nút Add word search và danh mục Template](images/02-main-flow-word-search-drawer-and-templates.png) | ![Phần tử Word Search sau khi thêm vào tâm Layout kèm Floating Toolbar và Right Panel](images/03-main-flow-word-search-added-on-canvas.png) |
| Mở mục phần tử (`Element`) trên thanh công cụ bên trái và chọn bảng tìm chữ (`Wordsearch`). | Panel trái mở nút thêm mới (`Add word search`) và danh mục mẫu gợi ý (`Template`). | Bấm thêm mới chèn ngay lưới mặc định `10 × 10` vào tâm bố cục (`Layout`), hỗ trợ đồng bộ qua `Shared Layer`. |

| Kho 13 biến thể mẫu (`Template`) | Tổng quan bảng thiết kế (`Design`) |
|---|---|
| ![13 biến thể phong cách Word Search từ lưới vuông đến cắt hình trái tim, tròn, sao, nhà, thoi](images/37-templates-13-showcase-variants.png) | ![Toàn bộ các nhóm cài đặt trên Tab Design của Word Search](images/04-design-right-panel-full-overview.png) |
| Kho mẫu phối sẵn nhiều cách kết hợp hình dáng, kiểu ô và đánh dấu phổ biến (lưới vuông, thẻ nổi, đánh dấu từng ký tự, hình trái tim, ngôi sao, ngôi nhà, hình thoi). | Toàn bộ nhóm tùy chỉnh đặt thống nhất tại tab thiết kế (`Design`) bên phải để Seller chỉnh chi tiết sau khi khởi tạo. |

### 4.2 Quản lý từ khóa (`Content`) và kích thước lưới (`Grid`)

| Bước 1: Danh sách thẻ từ (`Content`) | Bước 2: Nhập thêm từ khóa mới | Bước 3: Xếp lại ma trận (`Generate`) |
|---|---|---|
| ![Ô Enter texts for Word Search hiển thị các word tags và nút xóa](images/05-content-existing-word-tags.png) | ![Gõ thêm từ khóa mới vào ô Enter texts for Word Search](images/06-content-typing-new-word.png) | ![Sau khi bấm Generate, lưới trên Canvas sắp xếp đủ các từ khóa mới](images/07-content-word-added-and-generated.png) |
| Ô nhập nội dung (`Enter texts for Word Search`) hiển thị từng từ dưới dạng thẻ từ có nút `×` xóa nhanh. | Thêm thẻ từ mới không làm thay đổi hình dáng, kiểu ô, đánh dấu hay bảng màu đang có. | Bấm tạo lưới (`Generate`) để hệ thống sắp xếp từ theo chiều ngang, dọc hoặc chéo, điền chữ cái nhiễu ngẫu nhiên và cập nhật vùng đánh dấu mới. |

| Bước 1: Mở bảng kích thước lưới (`Choose grid`) | Bước 2: Xem trước vùng thu nhỏ/mở rộng | Bước 3: Áp dụng lưới mới (`8 × 8`) |
|---|---|---|
| ![Bảng Choose grid với ô nhập cột, hàng và ma trận chọn nhanh](images/11-grid-choose-grid-flyout.png) | ![Ba trạng thái ma trận khi mặc định, thu nhỏ lưới 8x8 và mở rộng từ lưới 4x4](images/14-grid-action-states-down-up.png) | ![Lưới Word Search trên Canvas cập nhật ngay thành 8x8 sau khi click chọn](images/13-grid-applied-8x8-on-canvas.png) |
| Mở bảng kích thước lưới (`Choose grid`) gồm ô nhập số cột/hàng ở trên và ma trận chọn nhanh bằng chuột bên dưới. | Rê chuột trên ma trận hiện kích thước ngay tại con trỏ và click sẽ áp dụng tức thì; còn khi nhập số thủ công vào ô cột/hàng, cần bấm nút xác nhận (`Add grid`). | Lưới trên Canvas cập nhật sang kích thước mới nhưng vẫn giữ nguyên danh sách từ và toàn bộ kiểu hiển thị. |

### 4.3 Kiểu chữ (`Text style`), tải phông và màu sắc (`Text color`, `Background color`)

| Nhánh 1: Chọn phông chữ (`Fonts`) | Nhánh 2: Tải nhiều tệp phông (`Upload font`) | Nhánh 3: Đổi màu chữ (`Text color`) |
|---|---|---|
| ![Bảng Fonts gồm tìm kiếm, lọc kiểu chữ, Recently used, Uploaded fonts và All fonts](images/08-text-style-font-picker.png) | ![Hộp thoại chọn nhiều tệp font từ thiết bị khi bấm Upload font](images/09-text-style-upload-font-picker.png) | ![Bảng Choose color khi đổi màu chữ trong mục Text color](images/10-text-style-text-color-picker.png) |
| Chọn phông chữ hệ thống, thư viện hoặc phông đã tải trong bảng phông (`Fonts`); cỡ chữ mặc định tự co giãn (`Auto`) theo ô lưới. | Bấm tải phông (`Upload font`) cho phép chọn nhiều tệp phông cùng lúc từ máy tính để áp dụng ngay cho bảng tìm chữ. | Mở bảng màu (`Choose color`) để đổi màu đơn sắc (`Solid`) đồng loạt cho toàn bộ chữ cái trong lưới. |

| Bước 1: Mở màu nền (`Background color`) | Bước 2: Áp dụng màu nền lên Canvas |
|---|---|
| ![Mở bảng Choose color từ mục Background color](images/22-background-color-picker-open.png) | ![Màu nền mới phủ kín khung bao bảng Word Search trên Canvas](images/23-background-color-applied-on-canvas.png) |
| Mở bảng màu (`Choose color`) tại mục màu nền (`Background color`), hiển thị tối đa `4` hàng màu dùng gần đây (`Recently used`). | Màu nền đơn sắc phủ kín khung bao bảng tìm chữ theo thời gian thực trên Canvas. |

### 4.4 Hình dáng lưới (`Shape`) và kiểu hiển thị ô (`Style`)

| Bước 1: Mở kho hình dáng (`Choose shape`) | Bước 2: Xem toàn bộ danh sách (`View all`) | Bước 3: Áp dụng hình trái tim (`Heart`) |
|---|---|---|
| ![Bảng Choose shape với mục Recently used và All patterns](images/15-shape-choose-shape-flyout.png) | ![Giao diện mở rộng toàn bộ danh sách hình dáng khi bấm View all](images/17-shape-picker-recently-and-all.png) | ![Bảng Word Search được cắt gọn theo hình dáng trái tim trên Canvas](images/16-shape-heart-applied-on-canvas.png) |
| Mở bảng chọn hình dáng (`Choose shape`) để đổi đường bao lưới từ vuông sang trái tim, ngôi sao, vương miện, chiếc lá... | Bấm xem tất cả (`View all`) để mở rộng toàn bộ danh sách hình đã dùng hoặc quay lại danh sách chính. | Các ô nằm ngoài đường bao hình trái tim (`Heart`) bị ẩn đi; từ khóa và chữ nhiễu chỉ phân bổ trong vùng ô hợp lệ. |

| Bước 1: Mở kiểu ô lưới (`Choose style`) | Bước 2: So sánh các kiểu ô nền tảng | Bước 3: Áp dụng kiểu thẻ nổi (`Tile`) |
|---|---|---|
| ![Bảng Choose style hiển thị Recently used và All patterns các kiểu ô lưới](images/18-style-choose-style-flyout.png) | ![So sánh trực quan kiểu chữ trần, kẻ ô lưới và thẻ ô nổi](images/21-style-3-core-presets-comparison.png) | ![Áp dụng kiểu thẻ nổi Tile lên bảng Word Search trên Canvas](images/19-style-tile-applied-on-canvas.png) |
| Mở bảng kiểu ô (`Choose style`) để chuyển giữa chữ trần, kẻ lưới, dòng kẻ ngang, lưới chấm, ô tròn hoặc thẻ nổi. | Ba phong cách cốt lõi gồm chữ trần không viền (`Normal`), kẻ lưới (`Grid`) và thẻ ô nổi có bóng (`Tile`). | Đổi sang kiểu thẻ nổi (`Tile`) cập nhật ngay cấu trúc từng ô mà vẫn giữ nguyên từ khóa, hình dáng và phần đánh dấu. |

### 4.5 Đánh dấu từ khóa (`Highlight`): một màu (`Single color`) và nhiều màu (`Mix color`)

| Bước 1: Chọn kiểu đánh dấu (`Choose highlight`) | Bước 2: Đổi sang kiểu tô đặc (`Filled`) | Bước 3: Đổi một màu chung (`Single color`) |
|---|---|---|
| ![Bảng Choose highlight gồm Recently used và All patterns các kiểu đánh dấu](images/24-highlight-choose-highlight-flyout.png) | ![Chuyển kiểu đánh dấu từ Outline sang Filled trên Canvas](images/25-highlight-filled-applied-on-canvas.png) | ![Đổi màu cam đồng nhất cho toàn bộ từ khóa ở chế độ Single color](images/28-highlight-single-color-orange-applied.png) |
| Mở bảng kiểu đánh dấu (`Choose highlight`) với nhóm bao quanh cụm từ, đánh dấu từng ký tự, nét khoanh tay, gạch chân hoặc tắt đánh dấu (`None`). | Chọn kiểu tô đặc (`Filled`) cập nhật đồng loạt toàn bộ từ khóa mục tiêu trên Canvas. | Ở chế độ một màu (`Single color`), mọi từ khóa dùng chung 1 màu đơn sắc (`Solid`). |

| Bước 1: Thêm màu phối (`Mix color`) | Bước 2: Tự phân bổ nhiều màu lên lưới | Bước 3: Xóa màu & mở rộng (`Show all` / `Show less`) |
|---|---|---|
| ![Bấm nút + trong Mix color để mở Choose color thêm màu vào bộ phối](images/29-highlight-mix-color-add-swatch.png) | ![Mỗi từ khóa trên Canvas hiển thị một màu khác nhau từ bộ màu Mix color](images/30-highlight-mix-color-applied-on-canvas.png) | ![Trạng thái thu gọn 2 hàng, nút Show all và Show less của bảng màu Mix color](images/32-highlight-mix-color-show-all-less-states.png) |
| Chuyển sang chế độ nhiều màu (`Mix color`) và bấm `+` để thêm màu vào bảng phối. | Hệ thống tự chia các màu khác nhau cho từng từ khóa trên bảng; di chuột lên ô màu để xóa bằng nút `×`. | Bảng màu hiển thị tối đa `2` hàng trước khi hiện nút xem toàn bộ (`Show all`) và thu gọn (`Show less`). |

### 4.6 Cấu hình cá nhân hóa (`Personalize`) và khung xem trước (`Buyer preview`)

| Trạng thái 1: Bật nhập từ (`Personalize text`) | Trạng thái 2: Nhập thẻ từ trên khung xem trước (`Buyer preview`) | Trạng thái 3: Tắt cá nhân hóa (`OFF`) |
|---|---|---|
| ![Tab Personalize bật Personalize text mở khung Buyer preview và thanh chuyển Layer](images/33-personalize-tab-on-buyer-preview.png) | ![Chi tiết khung Buyer preview khi nhập word tags vào Enter Words for Puzzle kèm 3 hướng dẫn](images/35-personalize-buyer-preview-tags-mode.png) | ![Chi tiết khung Buyer preview khi tắt Personalize text báo Buyers can't customize](images/36-personalize-buyer-preview-disabled-state.png) |
| Quyền nhập từ (`Personalize text`) mặc định bật sẵn kèm khung xem trước (`Buyer preview`) và thanh chuyển lớp (`Layer`). | Gõ từ vào ô nhập (`Enter Words for Puzzle`) rồi tách bằng `Space`, `Enter` hoặc `,`; bảng xem trước tự xếp lại và cập nhật ngay theo thời gian thực. | Tắt quyền nhập từ sẽ ẩn ô nhập trên khung xem trước và khóa bảng tìm chữ thành tĩnh trên Storefront. |

## 5. Business Rules & Data

### 5.1 Cấu trúc thuộc tính thiết kế (`Tab: Design`) và giá trị mặc định
- **Các nhóm thuộc tính trên `Tab: Design`:** `Transform`, `Appearances` (`Opacity`, mặc định `100%`), `Content` (Word tags + `Generate`), `Text style` (`Fonts` mặc định `Inter`, cỡ chữ mặc định `Auto`, căn lề, `Advance setting`), `Grid` (mặc định `10 × 10`), `Shape` (mặc định `Square`), `Style` (mặc định `Normal`), `Background color` (`Solid`), `Text color` (`Solid`) và `Highlight` (mặc định `Single color`, kiểu `Outline`).
- **Hai cơ chế chọn kích thước `Grid` (`Choose grid`):**
  - **Chọn bằng chuột trên ma trận:** di chuột qua ô nào thì tooltip hiển thị kích thước tại vị trí con trỏ (ví dụ `8 × 8`, `6 × 6`) và phân biệt trạng thái thu nhỏ so với mở rộng; click vào ô áp dụng ngay kích thước mới lên `Canvas`.
  - **Nhập số cột (`Column`) và hàng (`Row`):** nhập giá trị trực tiếp không tự đổi ngay trên `Canvas` mà xác nhận thông qua nút `Add grid`.
- **Giới hạn tải tệp `Upload font` (đồng bộ với `Assets`):** chỉ chấp nhận định dạng `.ttf` và `.otf`, dung lượng tối đa `10 MB`/tệp; cho phép chọn nhiều tệp cùng lúc để tải lên `Uploaded fonts`; từ chối tệp sai định dạng hoặc tệp hỏng với thông báo lỗi rõ ràng (khi tải nhiều tệp cùng lúc, chỉ lưu các tệp hợp lệ).
- **Quy tắc màu sắc (`Solid`) và bảng màu:** toàn bộ `Background color`, `Text color` và `Highlight` chỉ sử dụng màu đơn sắc `Solid` (`HEX` và `Opacity 0%–100%`). Trong `Choose color`, mục `Recently used` hiển thị tối đa `4` hàng (ẩn `View all` khi chưa đủ `4` hàng). Ở chế độ `Mix color`, danh sách màu hiển thị tối đa `2` hàng (vượt quá mới hiện `Show all` / `Show less`) và luôn giữ tối thiểu `1` màu hợp lệ khi xóa swatch.

### 5.2 Quy tắc từ khóa, bảo toàn trạng thái và kiểm tra hợp lệ
- **Tách từ và ký tự hợp lệ:** nhập từ khóa và tách thành word tag khi bấm `Space`, `Enter` hoặc dấu phẩy `,`; không cho phép khoảng trắng bên trong một từ. Chỉ nhận ký tự chữ cái (`a–z`, `A–Z`), không nhận chữ số hoặc ký tự đặc biệt; ký tự không hợp lệ bị chặn hoặc loại bỏ kèm thông báo hướng dẫn rõ ràng.
- **Bảo toàn cấu hình khi thay đổi nội dung hoặc `Grid`:** khi Seller thay đổi word tags, bấm `Generate` hoặc đổi kích thước `Grid`, toàn bộ `Shape`, `Style`, `Text style`, `Background color`, `Text color`, `Highlight` và `Tab: Personalize` phải được giữ nguyên.
- **Xử lý từ không xếp vừa `Grid` / `Shape` hoặc danh sách rỗng:** Khi thuật toán không thể đặt toàn bộ từ vào vùng ô hợp lệ của `Grid` / `Shape` đang chọn, hệ thống cảnh báo rõ ràng (Inline Error hoặc Toast) và giữ trạng thái lưới hợp lệ gần nhất, không tự tăng `Grid` hoặc âm thầm bỏ từ. Khi xóa sạch word tags (`0` từ) rồi bấm `Generate`, hệ thống giữ lưới hiện tại và yêu cầu nhập tối thiểu `1` từ.
- **Liên kết `Shared Layer`:** hỗ trợ `Create share layer` trên `Floating Toolbar` để dùng chung thiết lập `Personalize` giữa các `Layout` trong cùng một `Page` và giữ nguyên danh sách từ Buyer đã nhập khi đổi `Layout` trên Storefront.

### 5.3 Ánh xạ `Tab: Personalize` sang Option của Buyer và quy tắc Scenario
- **Ánh xạ cài đặt `Tab: Personalize` sang danh sách Option trên Storefront:**

| Cài đặt trong `Tab: Personalize` | Trạng thái mặc định & mô tả | Tùy chọn tương ứng sinh ra cho Buyer trên Storefront |
|---|---|---|
| **`Personalize text`** | Mặc định bật (`ON`), luôn khả dụng (`Buyers can enter the words they want`) | Tạo `1` tùy chọn nhập danh sách từ khóa (`Enter Words for Puzzle`) dạng word tags kèm 3 hướng dẫn nhập liệu, cập nhật `Live Preview` theo thời gian thực khi tách tag bằng `Space`, `Enter` hoặc `,`. Khi tắt (`OFF`), lớp `Word Search` hiển thị tĩnh theo nội dung Seller đã tạo ở `Tab: Design`. |

- **Quy tắc áp dụng cho `Scenario` và `Option Set` trong `Campaign`:**
  - Chỉ sinh đầu vào word tags khi `Personalize text` đang bật; giữ nguyên `Grid`, `Shape` và toàn bộ thuộc tính trình bày của `Artwork`.
  - Kế thừa quy tắc tách từ (`Space`, `Enter`, `,`), tập ký tự chữ cái (`a–z`, `A–Z`) và giới hạn số từ/độ dài từ nguồn và cấu hình Seller; `Scenario` không tự đặt thêm giới hạn min/max riêng.
  - Kiểm tra từ trùng không phân biệt chữ hoa/thường, tự gộp từ trùng và thông báo cho Buyer, đồng thời giữ nguyên thứ tự xuất hiện đầu tiên của các từ còn lại. (Trong cấu hình thủ công tại `Buyer preview`, Buyer vẫn có thể chủ động nhập hai biến thể hoa/thường khác nhau như `Ashley` / `ashLey` theo hướng dẫn hiển thị nếu sản phẩm cho phép phân biệt chữ hoa/thường).
  - Nếu từ Buyer nhập không xếp vừa `Grid` / `Shape` Seller đã thiết kế, hệ thống báo rõ từ chưa xếp được và yêu cầu sửa trước khi mua; không tự mở rộng `Grid` hoặc âm thầm bỏ từ.
  - Sau khi áp dụng `Scenario`, Seller có toàn quyền chỉnh sửa lại option trong `Option Set Editor`.

### 5.4 Chuẩn hóa UI khi triển khai từ Figma
- **Giá trị khởi tạo trên `Tab: Design`:** Đặt `Opacity` mặc định `100%` (thay cho giá trị mẫu `0%` trên mockup); đồng bộ mã `HEX` với chấm màu cho `Background color` (trong suốt hoặc trắng) và `Text color` (đen tương phản); chuẩn hóa nhãn mặc định của `Style` là `Normal` (sửa khung tổng quan hiển thị nhầm `Square`); dùng bộ từ khóa mẫu có nghĩa và đồng nhất giữa ô `Content` và bảng chữ trên `Canvas`.
- **Đồng bộ `Left Toolbar` và `Floating Toolbar`:** Dùng nhãn chuẩn `Element` trên `Left Toolbar` (thay cho nhãn cũ `More`), bỏ thanh toolbar phụ ở đáy `Canvas`, và dùng thống nhất `Floating Toolbar` (`Create share layer`, `Fit to layout`, `Delete`, `Duplicate`, `More`) trên toàn bộ màn hình con.
- **Đồng bộ trạng thái công tắc & hoàn thiện UI:** Gạt công tắc `Personalize text` sang `OFF` khớp màn hình khóa `Buyer preview`; hiển thị nút `Add grid` khi nhập số thủ công vào ô cột/hàng; dùng một cách tắt `Highlight` duy nhất (`None` trong `Choose highlight`) thay cho tab ẩn; thay ảnh mẫu dính watermark trong `Template` (bấm `Template` chỉ áp dụng phong cách Word Search lên layer thay vì chèn bố cục nhiều layer).

## 6. Decisions

| Chủ đề | Quyết định |
|---|---|
| Kiến trúc `Left Panel` và `Right Panel` | Panel trái (`Element` → `Wordsearch`) chỉ dùng để bấm `Add word search` hoặc chọn `Template`; toàn bộ cấu hình đặt tại `Right Panel` (`Tab: Design`, `Tab: Personalize`) kèm `Buyer preview`. |
| Hỗ trợ `Shared Layer` | `Floating Toolbar` của `Word Search` luôn hỗ trợ `Create share layer` để dùng chung cấu hình cá nhân hóa giữa các `Layout` trong cùng một `Page`. |
| Hai cơ chế đổi kích thước `Grid` | Di chuột và click trên ma trận `Choose grid` áp dụng ngay lên `Canvas`; nhập số trực tiếp vào ô cột/hàng thì xác nhận qua nút `Add grid`. |
| Giới hạn hiển thị màu & màu `Solid` | Chỉ hỗ trợ màu `Solid`; `Recently used` trong `Choose color` hiển thị tối đa `4` hàng; `Mix color` hiển thị tối đa `2` hàng trước khi hiện `Show all` / `Show less`. |
| Tải nhiều tệp font (`Upload font`) | Cho phép chọn nhiều tệp `.ttf` / `.otf` cùng lúc với giới hạn tối đa `10 MB`/tệp đồng bộ với `Font Library`. |
| Tương tác nhập từ trên `Buyer preview` | Hỗ trợ tách tag bằng `Space`, `Enter` và dấu phẩy `,` (không chứa khoảng trắng trong `1` từ) và cập nhật bản xem trước theo thời gian thực. |
| Phạm vi `Tab: Personalize` giai đoạn đầu | Mở công tắc `Personalize text` (mặc định `ON`); công tắc `Choose shapes` chưa triển khai trong giai đoạn này. |

## 7. References

- **Tài liệu cùng phân hệ:** [Tổng quan Elements](../overview.md) · [Tổng quan Artwork](../../overview.md)
- **Tài liệu liên quan:** [Font Library](../../../assets/font/product-spec.md) · [Shared Layer](../../layer-panel-and-mask/shared-layer/product-spec.md) · [Scenario Generation Rules](../../../campaign/scenario/product-spec.md#53-quy-tắc-khởi-tạo-tham-số-tối-thiểu-và-đặc-thù-các-element)
- **Tài liệu nền tảng:** [FEATURE-MAP.md](../../../../FEATURE-MAP.md) · [CONTEXT.md](../../../../CONTEXT.md) · [DOMAIN-MODEL.md](../../../../DOMAIN-MODEL.md)
