# Đặc tả sản phẩm — QR Code

- **Tính năng:** QR Code (`3.8.6` trong [FEATURE-MAP.md](../../../../FEATURE-MAP.md))
- **Đối tượng sử dụng:** Seller (thiết kế, chọn mẫu và cấu hình cá nhân hóa) · Buyer (nhập liên kết và tải logo trung tâm trên Storefront)
- **Trạng thái:** `ready-for-dev`
- **Cập nhật:** 2026-12-05
- **Thiết kế Figma:** [Create Artwork — 14. QR Code](https://www.figma.com/design/vcGwy2vzC6VpcVLoghRrOE/Create-Artwork?node-id=4657-32982&m=dev)

## 1. Overview

QR Code là công cụ tạo mã QR tương tác ngay trong Artwork Editor, giúp Seller biến một khối mã quét kỹ thuật thành điểm nhấn đồ họa hòa hợp với thiết kế sản phẩm. Seller tùy biến độc lập khung bao, hạt dữ liệu, mắt định vị, màu sắc và ảnh/biểu tượng ở tâm mã mà vẫn giữ khả năng quét chính xác khi in, đồng thời mở quyền cho Buyer tự nhập liên kết hoặc tải logo cá nhân trên Storefront.

**Phạm vi triển khai:**
- [x] Thêm mã QR trực tiếp vào bố cục thiết kế từ nút tạo mặc định hoặc kho mẫu phong cách và hỗ trợ đồng bộ nhiều biến thể qua `Shared Layer`.
- [x] Tự động mã hóa liên kết hoặc văn bản thành ma trận QR kèm trạng thái tải, thông báo kết quả và mã dự phòng khi ô nhập trống.
- [x] Tùy biến độc lập hình dáng tổng thể (vuông/tròn), kiểu và màu đơn sắc cho hạt dữ liệu, viền mắt định vị và nhân mắt định vị.
- [x] Thêm biểu tượng hoặc tải ảnh logo vào tâm mã QR, phóng thu tỷ lệ và cắt theo 21 khung chuẩn hoặc khung vector tải lên.
- [x] Mở cấu hình cá nhân hóa độc lập cho Buyer đổi liên kết và tải ảnh trung tâm, kiểm thử trực tiếp trên Canvas và tự động sinh tùy chọn sang Campaign.

## 2. Context & Usecases

Áo thun sự kiện, thiệp mời, cốc quà tặng dẫn tới bài hát/video kỷ niệm, bảng Wi-Fi hay menu đều cần mã QR ăn nhập với thiết kế thay vì khối vuông đen trắng đơn điệu. Seller muốn bo góc mắt định vị, đổi hình hạt dữ liệu, uốn khung tròn hoặc lồng logo vào tâm như các mẫu trên Pinterest và Etsy, nhưng nếu xuất ảnh QR tĩnh từ công cụ ngoài thì Buyer không thể đổi link hay ảnh riêng, còn chỉnh đồ họa thủ công lại dễ làm mã QR không quét được khi in.

Các tình huống sử dụng chính:
- **Phối kiểu mã QR hòa hợp với Artwork:** Seller chọn nhanh một mẫu dựng sẵn hoặc thêm mã QR mặc định, đổi sang khung tròn, rồi chọn kiểu dáng và màu riêng cho hạt dữ liệu, khung mắt ngoài và nhân mắt trong mà vẫn giữ khả năng quét chuẩn.
- **Tạo quà tặng gắn bài hát, video hoặc thông điệp riêng:** Seller nhập liên kết mẫu ở phần thiết kế, bật quyền đổi liên kết cho Buyer và gõ thử đường dẫn mới trên khung xem trước để kiểm tra.
- **Lồng ảnh cá nhân hoặc logo vào tâm mã QR:** Seller bật biểu tượng trung tâm, chọn 1 trong 21 khung cắt (hoặc tải khung vector riêng), căn tỷ lệ rồi bật quyền tải ảnh để ảnh Buyer tải lên trên Storefront tự động cắt đúng khung đã định sẵn.

## 3. Expected Results

Sau khi sử dụng QR Code, Seller có được:
- **Tạo được QR Code với đa dạng phong cách, ý tưởng cá nhân hóa (mà vẫn quét chuẩn trên thành phẩm in):**
  - **Mã QR tối giản hiện đại:** hạt dữ liệu và mắt định vị bo tròn tinh tế, ăn nhập với áo thun và thiệp mời.
  - **Mã QR khung tròn mềm mại:** chuyển bố cục tổng thể sang hình tròn cho cốc, ornament hoặc nhãn quà tặng.
  - **Mã QR phối màu nổi bật:** chọn màu đơn sắc riêng cho hạt dữ liệu, viền mắt ngoài và nhân mắt trong theo bảng màu thương hiệu.
  - **Mã QR lồng ảnh hoặc logo trung tâm:** đặt chân dung, biểu tượng hoặc logo cắt theo hình trái tim, ngôi sao hay khung vector riêng.
- **Bắt đầu nhanh hơn từ kho mẫu của MakeIt:** áp dụng ngay các bộ phong cách QR Code đẹp tổng hợp từ Pinterest, Etsy và các cửa hàng cá nhân hóa rồi tinh chỉnh lại màu sắc và biểu tượng theo sản phẩm.
- **Mở trải nghiệm cá nhân hóa linh hoạt cho Buyer trên Storefront:** cho phép Buyer tự đổi đường dẫn/thông điệp hoặc tải ảnh vào tâm mã theo đúng khung cắt Seller đã định sẵn, kiểm thử trực tiếp trên Canvas và sẵn sàng sinh tùy chọn trong Campaign.

## 4. Userflows

### 4.1 Khởi tạo mã QR (`QR Code`) và mẫu phong cách (`Template`)

| Bước 1: Chọn công cụ mã QR (`QR Code`) | Bước 2: Mở panel mẫu (`Template`) | Bước 3: Chèn mã QR lên Canvas |
|---|---|---|
| ![Bảng Element trên Left Toolbar hiển thị thẻ QR Code](images/01-main-flow-select-qr-code-element.png) | ![Panel QR Code với nút Add a QR Code và lưới Template](images/02-main-flow-qr-code-drawer-and-templates.png) | ![Layer QR Code trên Canvas kèm Floating Toolbar và Right Property Panel](images/03-main-flow-qr-code-added-on-canvas.png) |
| Mở mục phần tử (`Element`) trên thanh công cụ bên trái và chọn mã QR (`QR Code`). | Panel trái hiển thị nút thêm mới (`Add a QR Code`) và lưới mẫu phong cách (`Template`) giúp áp dụng nhanh bộ hình dáng, mắt định vị và biểu tượng. | Bấm thêm mới hoặc chọn mẫu để đặt mã QR khóa tỷ lệ vuông `1:1` vào tâm bố cục (`Layout`), hỗ trợ đồng bộ qua `Shared Layer`. |

### 4.2 Nhập đường dẫn (`Link`) và tự động sinh mã QR

| Bước 1: Ô đường dẫn trống (`Link`) | Bước 2: Tự sinh mã khi nhập xong | Bước 3: Lỗi tạo mã (`Generation failed`) |
|---|---|---|
| ![Ô nhập Link trống hiển thị placeholder URL mẫu](images/05-generate-qr-empty-link-input.png) | ![Đang sinh mã QR trên Canvas và thông báo Generated successfully](images/06-generate-qr-loading-and-success-toast.png) | ![Thông báo lỗi Generation failed nhưng giữ nguyên mã QR hợp lệ trên Canvas](images/07-generate-qr-generation-failed-toast.png) |
| Khi ô đường dẫn (`Link`) để trống, Canvas vẫn hiển thị ma trận QR hợp lệ từ URL dự phòng để Seller tiếp tục thiết kế kiểu dáng. | Nhập hoặc dán URL/văn bản sẽ tự động sinh lại ma trận (không cần nút bấm rời), hiển thị trạng thái tải và báo thành công (`Generated successfully`). | Nếu dữ liệu vượt dung lượng chuẩn QR hoặc dịch vụ gặp lỗi, hệ thống báo thất bại (`Generation failed`) và giữ nguyên mã QR hợp lệ gần nhất trên Canvas. |

### 4.3 Tùy biến hình dáng (`Shape`), hạt dữ liệu (`Dot`) và mắt định vị

| Bước 1: Chọn khung tổng thể (`Shape`) | Bước 2: Đổi sang khung tròn (`Circle`) | Bước 3: Đổi kiểu hạt dữ liệu (`Dot`) |
|---|---|---|
| ![Dropdown Shape với hai lựa chọn Square và Circle](images/08-shape-dropdown-square-circle.png) | ![Mã QR trên Canvas chuyển sang bố cục hình tròn ngoại tiếp](images/09-shape-circle-qr-applied.png) | ![Flyout chọn kiểu dáng hạt dữ liệu với Recently used và All shapes](images/10-dot-choose-shape-flyout.png) |
| Chuyển khung tổng thể (`Shape`) giữa dạng vuông truyền thống (`Square`) và dạng tròn (`Circle`). | Khi chọn dạng tròn (`Circle`), hạt mã trải theo vòng tròn ngoại tiếp nhưng vẫn bảo toàn dữ liệu, 3 cụm mắt định vị, màu sắc và biểu tượng trung tâm. | Mở bảng chọn kiểu hạt (`Choose dot`) gồm nhóm dùng gần đây (`Recently used`) và toàn bộ kiểu dáng (`All shapes`) để đổi hình học của các chấm mã. |

| Bước 4: Đổi màu hạt dữ liệu (`Dot`) | Bước 5: Tùy biến viền mắt ngoài (`Corner border`) | Bước 6: Tùy biến nhân mắt trong (`Corner dot`) |
|---|---|---|
| ![Flyout Choose color đổi màu Solid độc lập cho Dot](images/11-dot-choose-color-flyout.png) | ![Flyout Choose corner đổi kiểu dáng 3 khung viền mắt ngoài](images/13-corner-border-choose-corner-flyout.png) | ![Flyout Choose corner đổi kiểu dáng 3 nhân mắt trong](images/16-corner-dot-choose-corner-flyout.png) |
| Chọn màu đơn sắc (`Solid`) riêng cho hạt dữ liệu (`Dot`) qua bảng chọn màu (`Choose color`). | Đổi đồng thời kiểu dáng (`Choose corner`) và màu đơn sắc cho cả 3 khung viền mắt ngoài (`Corner border`). | Đổi đồng thời kiểu dáng và màu cho cả 3 nhân mắt trong (`Corner dot`), độc lập hoàn toàn với viền mắt ngoài và hạt dữ liệu. |

### 4.4 Quản lý biểu tượng trung tâm (`Icon`) và khung cắt (`Select frame`)

| Bước 1: Mục biểu tượng thu gọn (`+`) | Bước 2: Thêm biểu tượng mặc định (`Star`) | Bước 3: Chọn mẫu hoặc tải ảnh (`Choose icon`) |
|---|---|---|
| ![Right Panel với mục Icon ở trạng thái thu gọn có nút dấu cộng](images/19-icon-default-collapsed-state.png) | ![Nhấn dấu cộng thêm icon Star mặc định trong khung tròn ở tâm QR](images/20-icon-default-star-icon-added.png) | ![Flyout Choose icon hiển thị Uploaded icon, Recently used, All icons và nút Upload icon](images/21-icon-choose-icon-flyout.png) |
| Mã QR mới tạo chưa có biểu tượng ở tâm; mục biểu tượng (`Icon`) thu gọn chỉ hiển thị nút `+`. | Bấm `+` tự động đặt biểu tượng ngôi sao (`Star`) trong khung tròn (`Circle`) vào giữa mã QR; bấm `−` để gỡ bỏ và khôi phục hạt dữ liệu ở tâm. | Mở bảng chọn biểu tượng (`Choose icon`) để dùng lại ảnh đã tải (`Uploaded icon`), mẫu sẵn (`All icons`) hoặc bấm tải mới (`Upload icon`). |

| Bước 4: Chọn tệp ảnh từ thiết bị | Bước 5: Căn tỷ lệ (`Scale`) & chọn khung cắt (`Select frame`) | Bước 6: Lưu biểu tượng và chỉnh sửa lại (`Edit Icon`) |
|---|---|---|
| ![Hộp thoại chọn tệp ảnh từ thiết bị khi bấm Upload icon](images/22-icon-os-file-picker.png) | ![Modal chỉnh tỉ lệ Scale, chọn 21 khung Select frame và Upload SVG/Vector](images/23-icon-crop-and-select-frame-modal.png) | ![Mục Icon sau khi lưu ảnh tải lên hiển thị tên tệp và nút Edit Icon](images/24-icon-uploaded-icon-with-edit-button.png) |
| Chọn tệp ảnh hoặc logo từ máy tính khi bấm tải biểu tượng (`Upload icon`). | Cửa sổ cắt ảnh mở sẵn khung tròn (`Circle`), thanh phóng thu (`Scale`), 21 khung cắt (`Select frame`) và nút tải khung vector tùy chỉnh (`Upload SVG/Vector`). | Bấm lưu (`Save`) để đưa ảnh vào tâm mã QR và hiện nút sửa lại (`Edit Icon`) ngay dưới mục biểu tượng (`Icon`) mỗi khi cần đổi tỷ lệ hoặc đổi khung cắt. |

### 4.5 Cấu hình cá nhân hóa (`Personalize`) và khung xem trước (`Buyer preview`)

| Bước 1: Bật quyền đổi link & tải logo | Bước 2: Đối chiếu hiển thị theo trạng thái công tắc |
|---|---|
| ![Tab Personalize với hai công tắc và khung Buyer preview trên Canvas](images/27-personalize-settings-and-buyer-preview.png) | ![So sánh Buyer preview khi bật một hoặc cả hai công tắc Personalize](images/28-personalize-panel-toggle-states-and-previews.png) |
| Hai công tắc đổi liên kết (`Personalize link`) và tải ảnh trung tâm (`Upload icon/logo`) mặc định bật độc lập, đồng bộ trực tiếp sang ô nhập đường dẫn (`Your link`) và tải ảnh (`Upload image`) trên khung xem trước (`Buyer preview`). | Tắt quyền tải ảnh sẽ ẩn ô tải ảnh và giữ nguyên tâm mã QR của Seller; tắt cả hai công tắc sẽ biến mã QR thành tĩnh hoàn toàn trên Storefront. |

## 5. Business Rules & Data

### 5.1 Kiến trúc layer, cấu trúc `Design` và quy tắc quét
- **Layer độc lập & `Shared Layer`:** QR Code là `1` layer độc lập trong `Element` (không tách các mắt góc hay icon trung tâm thành layer con trên `Layer Panel`), luôn hỗ trợ nút `Create share layer` trên Floating Toolbar để đồng bộ qua nhiều `Layout` trong cùng `Page`.
- **Khóa tỷ lệ `1:1` & độ mờ mặc định:** layer QR Code luôn khóa tỷ lệ chiều rộng/chiều cao (`W = H`) khi kéo giãn để tránh biến dạng ma trận; độ mờ (`Opacity` trong `Appearances`) mặc định là `100%` khi mới khởi tạo.
- **Thứ tự nhóm trên Right Property Panel (Tab `Design`):** xếp từ trên xuống gồm `Transform` → `Appearances` (`Opacity`) → `Link` → `Icon` → `Shape` → `Dot` → `Corner border` → `Corner dot`. Quy tắc nút tiêu đề: chỉ `Icon` dùng nút `+` (chưa thêm) và `−` (đã thêm và có thể gỡ); 5 nhóm còn lại là thành phần cố định nên không có `+` hay `−`.
- **Hành vi chọn `Template`:** nhấn vào thẻ mẫu trong lưới `Template` của panel `QR Code` chỉ chèn hoặc áp dụng bộ style QR (`Shape`, `Dot`, `Corner border`, `Corner dot`, `Icon`) lên layer QR Code, không chèn bố cục poster nhiều layer.
- **Tự động sinh `Link` & QR dự phòng:** chấp nhận cả URL và chuỗi văn bản (không tự đặt thêm giới hạn ký tự ngoài dung lượng tối đa của chuẩn QR); tự động sinh lại khi ngừng nhập hoặc xác nhận ô nhập (không dùng nút bấm `Generate QR` rời). Khi ô `Link` trống, Canvas dùng URL mẫu dự phòng để hiển thị ma trận QR hợp lệ. Khi sinh lỗi, bật toast `Generation failed` và giữ nguyên ma trận QR hợp lệ gần nhất.
- **Màu sắc `Solid` & bảo toàn khi đổi `Shape`:** bảng `Choose color` cho `Dot`, `Corner border` và `Corner dot` chỉ hỗ trợ màu đơn sắc `Solid` (`HEX` + `Opacity` `0–100%`), cập nhật độc lập cho từng thành phần. Khi chuyển đổi `Shape` (`Square` ↔ `Circle`), hệ thống giữ nguyên `Link`, kiểu dáng và màu của `Dot`, `Corner border`, `Corner dot`, `Icon` (`Scale`, `Select frame`) cùng cấu hình `Personalize`.
- **Bảo toàn khả năng quét:** mức sửa lỗi của mã QR, khoảng đệm quanh vùng `Icon` trung tâm và cấu trúc 3 cụm mắt định vị khi đặt `Shape = Circle` phải đảm bảo camera điện thoại quét được chính xác trên thành phẩm in.
- **Flyout `Choose dot` / `Choose corner` / `Choose icon`:** chỉ mở tối đa `1` flyout tại một thời điểm bên trái Right Panel. Nhóm `Recently used` mặc định thu gọn (`2` hàng), bấm `View all` mở rộng tối đa `4` hàng và tự động ẩn `View all` nếu số mục chưa vượt ngưỡng thu gọn.

### 5.2 Quy tắc `Icon`, Modal `Select frame` và giới hạn tệp tải lên
- **Preset Icon mặc định:** nhấn `+` ở mục `Icon` tự động chèn icon đầu tiên (`Star`) trong khung mặc định `Circle`; các icon chọn từ `All icons` trong `Choose icon` cũng dùng khung `Circle`. Nhấn `−` gỡ icon khỏi tâm và khôi phục hạt dữ liệu QR tại vùng giữa, nhưng vẫn giữ lại các tệp đã tải lên trong nhóm `Uploaded icon`.
- **Modal chỉnh sửa & `21` khung `Select frame`:** tải tệp mới qua `Upload icon` hoặc bấm `Edit Icon` sẽ mở Modal gồm thanh `Scale` (`0%–100%`), `21` khung hình chuẩn (`Square`, `Squircle`, `Circle`, `Badge`, `Octagon`, `Hexagon`, `Heart`, `Diamond`, `Club`, `Star`, `Cloud`, `Flower`, `Clover`, `Shield`, `Arch`, `Triangle`, `Pentagon`, `Scallop`, `Burst`, `Cross`, `Moon`) và nút `Upload SVG/Vector` để tải thêm khung cắt tùy chỉnh. Nút `Edit Icon` chỉ hiển thị khi Seller đang dùng icon tải lên (`Uploaded icon`).
- **Định dạng và dung lượng tệp tải lên (đồng bộ với [SPEC/assets/overview.md](../../../assets/overview.md)):**
  - **Tải ảnh/icon (`Upload icon` của Seller và `Upload image` của Buyer):** hỗ trợ `PNG`, `JPG`, `WebP`, `SVG`, dung lượng tối đa `20 MB`/tệp; trên Storefront áp dụng chính sách tải ảnh chung của sản phẩm theo [SPEC/campaign/scenario/product-spec.md](../../../campaign/scenario/product-spec.md#53-quy-tắc-khởi-tạo-tham-số-tối-thiểu-và-đặc-thù-các-element).
  - **Tải khung cắt tùy chỉnh (`Upload SVG/Vector`):** hỗ trợ `.svg`, `.eps`, dung lượng tối đa `20 MB`/tệp; kiểm tra cấu trúc XML hợp lệ và loại bỏ mã kịch bản không an toàn đối với tệp `.svg`.

### 5.3 Cấu hình `Tab: Personalize` và ánh xạ sang Option cho Buyer (Scenario)
- Hai công tắc **`Personalize link`** và **`Upload icon/logo`** mặc định đều `ON` và bật/tắt độc lập (không có công tắc tổng bọc ngoài).
- Khi sinh Scenario trong Campaign hoặc xem thử trên `Buyer preview`, cấu hình từ Artwork ánh xạ sang Customize Option cho Buyer như sau:

| Cài đặt trong `Tab: Personalize` | Hiển thị trên `Buyer preview` & Storefront | Tùy chọn tương ứng sinh ra cho Buyer trong Scenario | Quy tắc dữ liệu & ràng buộc Scenario |
|---|---|---|---|
| **`Personalize link`** (`ON`) | Ô nhập `Your link` (`Enter your link here`, helper `Type/Paste a URL or text to encode`) | Sinh `1` tùy chọn nhập văn bản (`Input Text`) cho Buyer nhập URL hoặc văn bản vào mã QR | `Initial value` lấy từ `Link` đã lưu trong Artwork; không đặt thêm giới hạn ngoài chuẩn QR. Nội dung không render được phải báo lỗi tại option và chặn mua cho tới khi sửa hợp lệ. |
| **`Upload icon/logo`** (`ON`) | Ô tải ảnh `Upload image` (`Upload photo (0/1)`) | Sinh `1` tùy chọn tải ảnh (`Image Upload`) cho Buyer tải ảnh hoặc logo vào tâm mã QR | Ảnh Buyer tải lên tự động cắt theo đúng `Select frame` (mặc định `Circle`) và khoảng đệm ở tab `Design`. Buyer không chọn lại frame, `Shape`, `Dot` hay `Corner`. |
| Cả hai công tắc đều `OFF` | Ẩn toàn bộ trường nhập của layer QR Code | Không sinh tùy chọn nào cho Buyer (mã QR tĩnh) | Giữ cố định toàn bộ `Link`, kiểu dáng và `Icon` Seller đã thiết kế. |

- **Ràng buộc icon mặc định & `Required` khi sinh Scenario:** Trước khi Buyer tải logo, giữ nguyên icon/logo của Artwork nếu có (hình `YOUR LOGO` trên preview chỉ minh họa bố cục, không phải `Initial image`). Icon thiết kế sẵn trong Artwork không được tính là Buyer đã tải ảnh để thỏa `Required`; nếu Seller đặt option không `Required`, Buyer có thể tiếp tục với icon Artwork.
- Seller chỉnh sửa được mọi option sau khi chọn Scenario; nếu layer QR Code bật `Shared Layer` trên nhiều Layout của cùng Page, hệ thống đồng bộ cấu hình và chỉ sinh `1` bộ option dùng chung.

### 5.4 Chuẩn hóa UI copy từ Figma khi triển khai
- **Tiêu đề Right Property Panel:** luôn hiển thị `QR Code` ở cả 2 tab `Design` và `Personalize` (sửa lỗi hiển thị nhầm nhãn `Calendar` trên một số màn hình tab `Design` trong Figma).
- **Tiêu đề và nhãn nhóm trong các Flyout:** chuẩn hóa tiêu đề flyout của `Dot` thành `Choose dot` (thay cho `Choose shape` ở vài frame); sửa nhãn nhóm `All dot` bị sao chép nhầm trên Figma thành `All corners` (cho `Corner border`) và `All corner dots` (cho `Corner dot`).
- **Độ mờ `Opacity` mặc định:** hiển thị giá trị khởi tạo `100%` ở mục `Appearances` thay cho giá trị `0%` trên mockup tĩnh của Figma.
- **Công cụ Left Toolbar & bỏ toolbar đáy Canvas:** dùng nhãn chuẩn `Element` trên Left Toolbar (thay cho nhãn cũ `More` xuất hiện trong ảnh minh họa cũ) và bỏ thanh toolbar phụ ở đáy Canvas từ bản nháp cũ; mọi thao tác chỉnh sửa chỉ đặt trên Floating Toolbar phía trên layer và Right Property Panel.
- **Đồng bộ nhãn 2 công tắc `Tab: Personalize`:** thống nhất nhãn và mô tả theo bản component mới nhất trên Figma (`Personalize link` / `Link`: *"Buyers add the link that opens when someone scans the QR code"*; `Upload icon/logo` / `Upload image`: *"Buyers upload an image to show in the middle of the QR code"*).

## 6. Decisions

| Chủ đề | Quyết định |
|---|---|
| Kiến trúc layer QR Code | QR Code là một layer độc lập thuộc `Element`, không tách mắt góc hay icon thành layer con; hỗ trợ `Create share layer`. |
| Panel `Element > QR Code` | Gồm nút CTA `Add a QR Code` và lưới `Template`; bấm thẻ `Template` chỉ áp dụng bộ style QR (`Shape`, `Dot`, `Corner border`, `Corner dot`, `Icon`), không chèn poster nhiều layer. |
| Sinh mã QR khi nhập `Link` | Tự động sinh lại khi nhập xong kèm QR dự phòng khi ô trống (không có nút `Generate QR` rời); lỗi hiển thị `Generation failed` và giữ nguyên QR hợp lệ gần nhất. |
| Cấu trúc tab `Design` & màu `Solid` | Thứ tự `Transform`, `Appearances`, `Link`, `Icon`, `Shape`, `Dot`, `Corner border`, `Corner dot`; chỉ `Icon` có nút `+`/`−`; chỉ hỗ trợ màu `Solid` độc lập cho `Dot`, `Corner border`, `Corner dot`. |
| Flyout & Modal `Select frame` | `Recently used` mở rộng tối đa `4` hàng và tự ẩn `View all` khi chưa tràn; thêm `Icon` mặc định chọn `Star` trong khung `Circle`; Modal cung cấp `Scale`, `21` khung `Select frame` và `Upload SVG/Vector`; nút `Edit Icon` chỉ hiện khi dùng icon tải lên. |
| Cấu hình `Tab: Personalize` & Scenario | Dùng trực tiếp `2` công tắc độc lập mặc định `ON` (`Personalize link`, `Upload icon/logo`); ảnh Buyer tự cắt theo `Select frame` của Seller; không dùng hình `YOUR LOGO` làm `Initial image` và chặn mua nếu `Link` của Buyer không render được. |

## 7. References

- **Tài liệu cùng phân hệ:** [Tổng quan Elements](../overview.md) · [Tổng quan Artwork](../../overview.md)
- **Tài liệu liên quan:** [Tổng quan Asset Libraries](../../../assets/overview.md) · [Scenario & Option Generation](../../../campaign/scenario/product-spec.md) · [Shared Layer](../../layer-panel-and-mask/shared-layer/product-spec.md)
- **Tài liệu nền tảng:** [FEATURE-MAP.md](../../../../FEATURE-MAP.md) · [CONTEXT.md](../../../../CONTEXT.md) · [DOMAIN-MODEL.md](../../../../DOMAIN-MODEL.md)
