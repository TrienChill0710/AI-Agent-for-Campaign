# Đặc tả sản phẩm — Storefront Widget: Product Page & Live Preview

- **Tính năng:** Product Page Widget & Live Preview (`6.2.1` trong [FEATURE-MAP.md](../../../../FEATURE-MAP.md))
- **Đối tượng sử dụng:** Buyer (cá nhân hóa sản phẩm và xem Live Preview trên trang sản phẩm Shopify, cả Mobile và Desktop)
- **Trạng thái:** `ready-for-dev`
- **Cập nhật:** 2026-12-05
- **Thiết kế Figma:** [PDP Storefront (Widget)](https://www.figma.com/design/3XuvY9tydmlYj0jpKh8x1n/Storefront-Settings?node-id=700-83159&m=dev)

## 1. Overview

Product Page Widget là tiện ích cá nhân hóa của MakeIt nhúng trực tiếp vào trang sản phẩm Shopify, hiển thị đúng UIUX mà Seller đã thiết lập tại [6.1.1 Thiết lập Product Page](../../settings/product-page/product-spec.md) và kết nối trực tiếp với dữ liệu thiết kế, Mockup cùng bộ tùy chọn của Campaign đang xuất bản.

Widget chỉ tác động đúng phần cá nhân hóa để giữ nguyên vẹn cấu trúc bán hàng của Shopify:
- **Khối tùy chọn cá nhân hóa và nút hành động:** hiển thị hộp tùy chọn phẳng theo từng trang in của Artwork với đúng bảng màu, phông chữ, kiểu khung, ô mẫu Swatch và nút CTA do Seller cấu hình.
- **Ảnh Live Preview có cá nhân hóa:** cập nhật tức thời mọi thay đổi của Buyer lên đúng Mockup sản phẩm (bao gồm tự đổi Mockup khi Buyer chọn biến thể Shopify khác nhau), trong khi giữ nguyên mọi ảnh sản phẩm tĩnh không cá nhân hóa.

**Phạm vi triển khai:**
- [x] Ánh xạ 1:1 toàn bộ UIUX từ Product Page Settings: Global Settings, cách Buyer xem preview (chế độ mở theo thiết bị, giữ ảnh cố định trên máy tính, phóng to, điều hướng và nhân bản/áp dụng đa trang), UI cho list option và cho từng option (Box & Swatch) và UI cho các CTA buttons.
- [x] Tương tác đầy đủ với mọi loại tùy chọn trên Mobile và Desktop: nhập chữ, chọn ô mẫu ảnh/màu/chữ, danh sách thả xuống, chọn ngày, tìm và chọn bài hát, tải ảnh và tải vector.
- [x] Chọn bố cục (Layout) cho Artwork nhiều bố cục, ghi nhớ và khôi phục lựa chọn riêng theo từng bố cục hoặc bộ sưu tập, đồng bộ tự động giá trị trên lớp dùng chung (Shared Layer).
- [x] Luồng tải ảnh cá nhân gồm chỉnh vị trí/xoay/tỷ lệ theo 4 quyền Seller cấp, cảnh báo ảnh dung lượng thấp có nguy cơ mờ khi in và áp dụng hiệu ứng AI đúng theo cấu hình Image Placeholder.
- [x] Thực thi đầy đủ điều kiện ẩn/hiện tùy chọn, giữ tạm giá trị khi bị ẩn trong phiên và xuất bộ dữ liệu cá nhân hóa hợp lệ của bố cục chốt mua sang giỏ hàng, đơn hàng và Printfile.

## 2. Context & Usecases

Buyer mua quà tặng cá nhân hóa thường truy cập từ điện thoại và quyết định chốt đơn dựa trên trải nghiệm nhìn thấy tên, ngày kỷ niệm, bài hát hoặc hình ảnh của chính mình hiển thị rõ nét trên sản phẩm. Sự khớp tuyệt đối giữa giao diện Widget với theme cửa hàng cùng khả năng phản hồi tức thì, không mất dữ liệu khi thử qua lại nhiều phương án là yếu tố quyết định tỷ lệ chuyển đổi.

Các tình huống sử dụng chính:
- **Cá nhân hóa trọn bộ sản phẩm trên điện thoại:** Buyer mở trang sản phẩm, chọn bố cục số người, nhập tên, chọn ngày kỷ niệm và tìm bài hát yêu thích trong khi theo dõi ảnh Live Preview cập nhật ngay sau từng thao tác và bấm phóng to để soi kỹ chi tiết.
- **Tải ảnh cá nhân, căn chỉnh khung và xử lý cảnh báo mờ ảnh:** Buyer tải ảnh từ thiết bị lên, kéo chỉnh vị trí, xoay và phóng to trong phạm vi công cụ Seller bật, nhận cảnh báo nếu ảnh dưới ngưỡng chất lượng có nguy cơ mờ lúc in, rồi xác nhận áp dụng lên thiết kế.
- **Thử nghiệm đa biến thể, đa trang và đa bố cục mà không phải nhập lại:** Buyer đổi màu sản phẩm trên Shopify để thấy ảnh Mockup tương ứng đổi theo, chuyển qua lại giữa các trang in hoặc giữa bố cục 2 người và 3 người trong khi vẫn giữ nguyên các tên và lựa chọn đã nhập trước đó.

## 3. Expected Results

Sau khi triển khai Product Page Widget & Live Preview, Buyer và Seller đạt được:
- **Trải nghiệm cá nhân hóa mượt, trực quan và đồng bộ với cấu hình cửa hàng:**
  - **Ánh xạ chính xác theo Admin Settings:** màu sắc, phông chữ, hộp cá nhân hóa, dấu chọn Swatch, nút CTA, chế độ phóng to và điều hướng đa trang hiển thị đúng như Seller đã xem trước.
  - **Không mất công sức nhập liệu:** giữ tạm lựa chọn theo từng bố cục, từng bộ sưu tập, lớp dùng chung và nhánh tùy chọn tạm ẩn trong cùng phiên cá nhân hóa.
  - **Kiểm soát tốt chất lượng ảnh đầu vào:** Buyer tự căn chỉnh ảnh tải lên, được cảnh báo sớm ảnh có nguy cơ mờ và thấy rõ hiệu ứng AI áp dụng trước khi mua.
- **Dữ liệu đơn hàng chính xác tuyệt đối với Live Preview:**
  - **Một nguồn sự thật cho giỏ hàng và in ấn:** chỉ dữ liệu hợp lệ của các tùy chọn gắn thiết kế thuộc bố cục Buyer chốt mua mới truyền sang giỏ hàng, đơn hàng và Printfile.

## 4. Userflows

### 4.1 Luồng cá nhân hóa cốt lõi trên Mobile (tùy chọn văn bản, ngày, bài hát & soi chi tiết)

| Bước 1: Mở khung tùy chọn (`Customize Options`) | Bước 2: Tìm & chọn bài hát (`Song Selector`) | Bước 3: Soi chi tiết trên Live Preview (`Zoom`) |
|---|---|---|
| ![Trạng thái tổng thể trước khi Buyer cung cấp nội dung trên Mobile](images/mobile-17.png) | ![Kết quả tìm kiếm bài hát kèm tên bài và nghệ sĩ trên Mobile](images/mobile-23.png) | ![Phóng to kiểm tra chi tiết sản phẩm trên Live Preview Mobile](images/mobile-09.png) |
| Buyer thấy hộp tùy chọn áp dụng đúng `Global Settings` và `Option Styles` từ Admin; các trường văn bản, ô mẫu (`Swatch`), chọn ngày (`Date Picker`) và chọn bài hát hiển thị phẳng theo từng Page của Artwork. | Với tùy chọn bài hát (`Song Selector`), Buyer tìm và phân biệt kết quả theo tên bài cùng tên nghệ sĩ; chọn xong cập nhật ngay lên Live Preview. | Buyer dùng tính năng phóng to (`Zoom preview`) để kiểm tra chi tiết chữ, hình ảnh và bố cục; thao tác phóng to quan sát này tách biệt hoàn toàn với việc căn chỉnh ảnh tải lên. |

### 4.2 Luồng tải ảnh cá nhân, chỉnh bố cục & cảnh báo chất lượng

| Bước 1: Chỉnh vị trí, xoay & tỷ lệ ảnh (`Edit image`) | Bước 2: Cảnh báo chất lượng ảnh thấp (`Quality warning`) | Bước 3: Hoàn tất lựa chọn trên Mobile |
|---|---|---|
| ![Giao diện chỉnh ảnh cá nhân trên Mobile](images/mobile-03.png) | ![Cảnh báo khi ảnh tải lên có nguy cơ mờ lúc in trên Mobile](images/mobile-04.png) | ![Trạng thái bài hát và tùy chọn đã chọn trên Mobile](images/mobile-24.png) |
| Sau khi tải ảnh lên vùng `Image Upload`, Buyer điều chỉnh vị trí, hướng xoay và tỷ lệ trong phạm vi 4 quyền Seller bật ở `Preview Behavior`, sau đó xác nhận chỉnh sửa. | Khi ảnh tải lên có nguy cơ bị mờ lúc in (dung lượng dưới `500 KB`), hệ thống hiển thị cảnh báo chất lượng thấp để Buyer cân nhắc thay ảnh nét hơn. | Sau khi hoàn thiện mọi tùy chọn và kiểm tra kết quả trên Live Preview, dữ liệu cá nhân hóa hợp lệ sẵn sàng đồng bộ cùng thao tác mua hàng Shopify. |

### 4.3 Luồng đối chiếu liên tục trên Desktop

| Trải nghiệm 2 cột trên Desktop (`Customize & Preview`) | Kiểm tra & cảnh báo chất lượng ảnh trên Desktop |
|---|---|
| ![Giao diện Customization hai cột đối chiếu trực tiếp Live Preview trên Desktop](images/desktop-01.png) | ![Giao diện chỉnh ảnh kèm cảnh báo chất lượng trên Desktop](images/desktop-10.png) |
| Bố cục hai cột giúp Buyer vừa thao tác tùy chọn vừa đối chiếu liên tục Live Preview (hỗ trợ `Sticky preview` khi Seller bật ở chế độ `On Product page`). | Luồng tải ảnh, căn chỉnh ảnh và cảnh báo chất lượng thấp trên Desktop giữ cùng ý nghĩa nghiệp vụ và quy tắc hợp lệ như trên Mobile. |

## 5. Business Rules & Data

### 5.1 Tương tác theo từng loại tùy chọn, đồng bộ Mockup & Đa trang
- **Ánh xạ UIUX từ [6.1.1 Thiết lập Product Page](../../settings/product-page/product-spec.md):**
  - Áp dụng trực tiếp `Global Settings` (Typography, 6 token màu, UI Styling), `Option Styles` (Header, Box, Background effect, Swatch shape/size/border/checkmark/tooltip, Accordion, Scrollbar, DOM placement) và `CTA Button Styles` (nhãn, biểu tượng, màu, viền, bo góc của nút hành động chính và nút `Share`).
  - Thực thi `Preview Behavior`: chế độ mở theo thiết bị, `Sticky preview` trên Desktop (`On Product page`), 4 quyền chỉnh ảnh tải lên, `Zoom preview` và các thiết lập đa trang `Pages behavior` (`Navigation style`, `Separation style`, `Sticky page navigation`, `Allow duplicate design`, `Allow apply design to all`).
- **Hành vi theo loại nội dung Customize Option:**
  - `Text input` / `Text area`: áp dụng đúng giới hạn độ dài, dòng, viết hoa/thường, lọc ký tự (`Restrict input` / `Regex`), `Allow emojis`, `Add chains to nameplate` và `Trim text` từ Campaign Option Set.
  - `Dropdown`, `Dropdown swatch`, `Image/Vector Swatch`, `Text Swatch`: hiển thị đúng thứ tự, nhãn, thumbnail, `Display font` và `per-swatch Tooltip` theo chế độ Tooltip cấp cửa hàng.
  - `Date Picker` & `Song Selector`: cung cấp giá trị ngày cho Calendar/Moonphase/Star Map và tìm/chọn bài hát theo tên bài kèm nghệ sĩ cho Spotify.
  - `Image Upload` & `Vector Upload`: hỗ trợ đầy đủ trạng thái chưa có ảnh, đã có ảnh, thay ảnh, loại bỏ ảnh; kiểm tra chiều rộng `Min./Max. Image width` từ Option Set và cảnh báo chất lượng thấp khi ảnh tải lên **dưới `500 KB`**.
- **Hiệu ứng AI trên `Image Placeholder`:**
  - Chỉ áp dụng `Apply effects` (không có `Apply tools` và không có thanh chỉnh độ mạnh bổ sung).
  - Đúng `1` hiệu ứng được bật → tự áp dụng khi Buyer tải ảnh; `>= 2` hiệu ứng → sinh `Swatch Option` riêng chọn mặc định giá trị đầu tiên (không có `Original`/`No effect`), hiển thị sẵn trước khi tải ảnh nếu không bị ẩn bởi `Condition`, hiện loading trong lúc xử lý và dùng đúng hiệu ứng có hiệu lực cho cả Preview lẫn Printfile.
- **Đồng bộ Page & biến thể Mockup trên Live Preview:**
  - Chỉ cập nhật **ảnh Live Preview có cá nhân hóa**; các ảnh sản phẩm tĩnh không cá nhân hóa giữ nguyên.
  - Artwork nhiều `Page` phân tách tùy chọn theo từng `Page`; thao tác ở `Page` nào thì Live Preview hiển thị đúng `Page` và Mockup tương ứng.
  - Khi Campaign gắn Mockup theo từng `Shopify Variant`, đổi biến thể Shopify tự động chuyển sang đúng ảnh Mockup tương ứng trên Live Preview.
  - **Phóng to Live Preview** tách biệt hoàn toàn với thao tác **chỉnh ảnh tải lên**.

### 5.2 Quy tắc dữ liệu, điều kiện ẩn/hiện và khôi phục trong phiên
- **Phân tách 2 nguồn tùy chọn:** `From design element` cập nhật Live Preview, lưu vào đơn hàng và xuất ra Printfile; `Custom Option` chỉ điều hướng `Condition`, không đổi Live Preview và không đi vào Order/Printfile.
- **Danh sách phẳng phía Buyer:** mọi tùy chọn hiển thị phẳng (chia theo từng `Page` nếu đa trang); nhóm quản lý nội bộ của Seller không tự sinh phân cấp nhiều tầng trên Storefront.
- **Thực thi `Option Conditional`:**
  - Khi điều kiện không thỏa mãn: ẩn hoàn toàn tùy chọn khỏi danh sách Buyer, bỏ qua kiểm tra `Required`; thuộc tính Artwork không còn tùy chọn hiệu lực quay về mặc định thiết kế.
  - Nhánh `Collection` đang có hiệu lực được ưu tiên; nhánh ẩn không được đặt lại hoặc ghi đè nhánh đang hiệu lực.
  - **Giữ tạm giá trị trong phiên:** khi tùy chọn bị ẩn, không xóa giá trị Buyer đã nhập/chọn; nếu hiện lại trong cùng phiên thì khôi phục và áp lại vào Live Preview.
- **Khôi phục theo `Layout`, `Collection` và `Shared Layer`:**
  - Nhớ riêng lựa chọn của từng `Layout` và từng `Collection` trong cùng phiên để khôi phục khi chuyển qua lại; đồng bộ tự động giá trị trên `Shared Layer` giữa các Layout.
  - Chỉ dữ liệu hợp lệ của `Layout` Buyer chốt mua đi vào Order và Printfile; dữ liệu tạm của các Layout khác chỉ giữ trong phiên để khôi phục.
- **Xử lý xung đột `Text color` / `Text pattern`:** Artwork chặn bật đồng thời trên cùng thuộc tính nền; nếu dữ liệu cũ còn cả hai tùy chọn thì lựa chọn Buyer thao tác sau thay thế lựa chọn trước, đồng nhất giữa Preview và Printfile.

## 6. Decisions

| Chủ đề | Quyết định |
|---|---|
| Phạm vi Storefront Widget | Chỉ quản lý `Customize Options`, nút CTA MakeIt và ảnh Live Preview có cá nhân hóa (responsive đầy đủ Mobile & Desktop), ánh xạ chính xác theo cấu hình [6.1.1 Thiết lập Product Page](../../settings/product-page/product-spec.md). |
| Đồng bộ Mockup theo biến thể Shopify | Đổi biến thể Shopify tự động chuyển sang ảnh Mockup đã liên kết tương ứng trong Campaign. |
| Ngưỡng cảnh báo chất lượng ảnh | Ảnh tải lên dưới `500 KB` hiển thị cảnh báo chất lượng thấp cho Buyer. |
| `Image Placeholder` AI effects | Đúng `1` effect tự áp dụng; `>= 2` effects sinh `Swatch Option` chọn mặc định giá trị đầu tiên, không có `Original`/`No effect` và không có `Apply tools`. |
| Khôi phục trong phiên & đầu ra đơn hàng | Nhớ theo từng `Layout`/`Collection`, đồng bộ `Shared Layer`, giữ tạm giá trị tùy chọn bị ẩn bởi `Condition`; chỉ dữ liệu hợp lệ của `Layout` chốt mua mới đi vào Order và Printfile. |
| Các điểm mở cần chốt trước khi nghiệm thu (`Design & Engineering Handoff`) | (1) Phản hồi lỗi chi tiết khi Buyer bỏ trống trường `Required` hoặc ảnh đang xử lý AI chưa xong; (2) Quy tắc giữ/hủy khi rời khung chỉnh ảnh chưa xác nhận, thay ảnh hoặc xóa ảnh; (3) Phạm vi đặt lại dữ liệu của hành động bắt đầu lại (nếu có); (4) Thiết kế luồng kiểm tra phóng to Live Preview riêng trên Desktop và duy trì ngữ cảnh xem Preview khi bàn phím Mobile bật lên. |

## 7. References

- **Tài liệu bổ trợ trong thư mục:** [Quy tắc hành vi thành phần](component-behavior.md) · [Design Handoff](design-handoff.md) · [Engineering Handoff](engineering-handoff.md) · [Nguồn & phạm vi kiểm chứng (44 ảnh)](source-review.md)
- **Tài liệu cùng mảng Widget:** [6.2 Tổng quan Storefront Widget](../overview.md) · [6.2.2 Cart Page Editing](../cart-page/product-spec.md)
- **Mảng cấu hình đối ứng trên Admin:** [6.1.1 Thiết lập Product Page](../../settings/product-page/product-spec.md)
- **Tài liệu liên quan:** [Step 3: Setup Option Sets](../../../campaign/step3-option-set/product-spec.md) · [Tự động sinh Scenario từ Artwork](../../../campaign/scenario/product-spec.md) · [FEATURE-MAP.md](../../../../FEATURE-MAP.md)
