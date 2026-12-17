# Đặc tả sản phẩm — Textbox

- **Tính năng:** Textbox (`3.8.1.1` trong [FEATURE-MAP.md](../../../../../FEATURE-MAP.md))
- **Đối tượng sử dụng:** Seller (thiết kế và cấu hình) · Buyer (nhập chữ, chọn phông, màu hoặc họa tiết trên Storefront)
- **Trạng thái:** `production`
- **Cập nhật:** 2026-12-05
- **Thiết kế Figma:** [Create Artwork — Text](https://www.figma.com/design/vcGwy2vzC6VpcVLoghRrOE/Create-Artwork?node-id=2053-70209&m=dev)

## 1. Overview

Textbox là công cụ đặt khung văn bản lên Canvas cho phép Buyer nhập nội dung cá nhân hóa đúng tại vị trí và trong phạm vi khung hộp mà Seller đã thiết lập. Seller toàn quyền định dạng kiểu chữ, co giãn chữ theo khung, tiền tố/hậu tố cố định, màu đơn sắc, viền, họa tiết phủ chữ và bóng đổ, đồng thời mở quyền cho Buyer nhập chữ, đổi phông, đổi màu hoặc đổi họa tiết ngay trên Storefront.

**Phạm vi triển khai:**
- [x] Khởi tạo khung văn bản tại tâm bố cục, sửa chữ trực tiếp trên Canvas và tự dọn lớp khi xóa trắng nội dung.
- [x] Kiểm soát co giãn chữ theo khung (tự động hoặc thủ công) kèm giới hạn cỡ chữ, khoảng cách dòng/ký tự, căn dọc và tiền tố/hậu tố cố định.
- [x] Chọn phông chữ từ kho hệ thống, thư viện phông đã tạo hoặc tải tệp phông riêng từ máy tính.
- [x] Định dạng hiển thị thân chữ bằng màu đơn sắc, viền chữ tương phản tự động, họa tiết phủ chữ (hỗ trợ tải ảnh riêng) và 3 kiểu đổ bóng chuẩn.
- [x] Mở cấu hình cá nhân hóa cho Buyer nhập nội dung, đổi phông chữ, đổi màu hoặc đổi họa tiết kèm kiểm thử trực tiếp trên Canvas.

## 2. Context & Usecases

Trong POD cá nhân hóa, độ dài tên riêng, ngày kỷ niệm hay lời chúc thay đổi rất mạnh giữa từng đơn hàng của Buyer. Seller cần khóa chặt vùng in để tên dài không tràn lề hay đè lên hình minh họa, giữ cố định các cụm từ mở đầu/kết thúc và chỉ mở đúng bộ phông chữ, bảng màu hoặc họa tiết hợp thẩm mỹ thiết kế.

Các tình huống sử dụng chính:
- **Khóa vùng in cho tên Buyer dài ngắn khác nhau:** Seller bật chế độ tự co giãn chữ theo khung kèm cỡ chữ nhỏ nhất và lớn nhất để dù Buyer nhập `"Bo"` hay `"Christopher"` thì chữ vẫn vừa khít vùng in.
- **Gắn cụm từ cố định trước và sau phần Buyer nhập:** Seller đặt sẵn tiền tố (`"Est. "`) hoặc hậu tố (`"'s Kitchen"`) để Buyer chỉ gõ tên gia đình mà không lo xóa nhầm phần cố định.
- **Mở quyền đổi phông, màu hoặc họa tiết theo bộ sưu tập:** Seller chọn các bộ phông, bảng màu hoặc họa tiết từ thư viện tài nguyên rồi kiểm thử gõ chữ và đổi kiểu ngay trên khung xem trước.

## 3. Expected Results

Sau khi sử dụng Textbox, Seller có được:
- **Tạo được văn bản cá nhân hóa với đa dạng phong cách trình bày:**
  - **Chữ tối giản gọn khung:** tên riêng, câu chúc hoặc ngày kỷ niệm tự động thu phóng an toàn trong vùng in cố định.
  - **Chữ nổi khối có viền và bóng đổ:** chữ có viền tương phản rõ trên mọi nền sản phẩm kết hợp bóng đổ kiểu thả, lặp hoặc phát sáng.
  - **Chữ phủ họa tiết nổi bật:** mặt chữ phủ họa tiết caro, da báo, hoa văn hoặc ảnh tự tải theo tỷ lệ phóng thu tùy chỉnh.
  - **Cụm chữ ghép tiền tố/hậu tố:** giữ cố định cấu trúc câu (như năm thành lập, tên gia đình) trong khi Buyer chỉ điền phần biến đổi.
- **Bắt đầu nhanh hơn từ các cụm chữ mẫu của MakeIt:** dùng ngay các bộ mẫu chữ dựng sẵn trong panel chữ bên trái hoặc tái sử dụng bộ phông, bảng màu và họa tiết từ thư viện tài nguyên.
- **Mở trải nghiệm nhập và đổi kiểu chữ mượt mà cho Buyer trên Storefront:** cấu hình đã kiểm thử trực tiếp trên Canvas, hỗ trợ đồng bộ qua `Shared Layer` và sẵn sàng sinh bộ tùy chọn nhập chữ, chọn phông, chọn màu hoặc họa tiết trong Campaign.

## 4. Userflows

### 4.1 Tạo khung chữ (`Textbox`) và cài đặt nâng cao (`Advance settings`)

| Bước 1: Mở panel chữ (`Text`) & thêm khung chữ | Bước 2: Chỉnh khung chữ trên Canvas & cột phải | Bước 3: Mở cài đặt nâng cao (`Advance settings`) |
|---|---|---|
| ![Panel Text bên trái gồm nút Add a textbox, Special Text và Template](images/06-add-textbox-step2-text-preset-panel.png) | ![Textbox mặc định được tạo tại tâm Layout kèm thanh công cụ và Right Panel](images/07-add-textbox-step3-default-textbox-created.png) | ![Cấu hình Prefix và Surfix trong Advance settings tự ghép lên Canvas](images/11-advance-setting-prefix-suffix.png) |
| Mở công cụ chữ (`Text`) trên thanh công cụ bên trái để thấy nút thêm khung chữ (`Add a textbox`), 7 mẫu chữ nghệ thuật (`Special Text`) và các cụm chữ mẫu (`Template`). | Bấm thêm mới (`Add a textbox`) tạo lớp chữ mặc định `Text` (phông `Inter`, bật sẵn tự co giãn `Scale`) tại tâm bố cục (`Layout`). Nháy đúp để gõ trực tiếp; nếu xóa trắng rồi nhấp ra ngoài, lớp chữ tự bị xóa. | Mở cài đặt nâng cao (`Advance settings`) để chỉnh giãn dòng (`Line spacing`), giãn ký tự (`Letter spacing`), căn dọc (`Vertical align`), giới hạn cỡ chữ (`Min size` / `Max size`) và gắn tiền tố/hậu tố cố định (`Prefix` / `Surfix`). |

### 4.2 Chọn phông chữ (`Fonts`), màu chữ (`Color Fill`) và viền (`Stroke`)

| Nhánh 1: Chọn hoặc tải phông chữ (`Fonts`) | Nhánh 2: Chọn màu đơn sắc (`Color Fill`) | Nhánh 3: Bật & chỉnh viền chữ (`Stroke`) |
|---|---|---|
| ![Chọn phông chữ theo danh mục, tìm kiếm hoặc Upload font](images/14-choose-font-step1-open-picker.png) | ![Bảng chọn màu chữ ở mục Color Fill](images/20-choose-font-color-screen.png) | ![Bật Stroke và chỉnh màu viền, độ dày nét viền](images/24-add-stroke-step2-customize-color-weight.png) |
| Tìm kiếm, lọc nhóm chữ, chọn từ thư viện phông (`Libraries`) hoặc tải tệp phông riêng (`Upload font`). | Chọn màu đơn sắc (`Solid`) tùy chỉnh hoặc từ bảng màu trong thư viện (`Libraries`). | Bấm `+` để bật viền (màu mặc định tự tương phản Đen/Trắng theo nền bố cục), chỉnh màu, vị trí viền (`Inside`/`Center`/`Outside`) và độ dày; bấm `−` để tắt. |

### 4.3 Áp dụng họa tiết (`Pattern`) và đổ bóng (`Shadow`)

| Nhánh 1: Phủ họa tiết lên mặt chữ (`Pattern`) | Nhánh 2: Tải họa tiết mới (`Upload pattern`) | Nhánh 3: Đổ bóng 3 kiểu chuẩn (`Shadow`) |
|---|---|---|
| ![Phủ họa tiết Pattern lên mặt chữ và chỉnh tỷ lệ Scale](images/28-add-pattern-step2-select-pattern.png) | ![Hộp thoại tải họa tiết mới từ máy tính](images/29-add-pattern-step3-upload-modal.png) | ![Cấu hình kiểu đổ bóng chữ trên Right Panel](images/31-add-shadow-type1-blur.png) |
| Chọn họa tiết từ kho sẵn, thư viện (`Libraries`) hoặc ảnh đã tải (`Uploaded patterns`) và chỉnh tỷ lệ (`Scale`). Khi bật họa tiết (`Pattern`), lớp họa tiết phủ đè lên màu chữ (`Color Fill`); tắt đi sẽ tự hiện lại màu cũ. | Tải ảnh họa tiết từ máy tính để áp dụng ngay và lưu lại dùng cho các lớp chữ khác trong Artwork. | Hỗ trợ 3 kiểu đổ bóng (`Drop`, `Echo`, `Glow`). Chuyển qua lại giữa các kiểu bóng vẫn giữ nguyên các thông số chung vừa chỉnh. |

### 4.4 Cấu hình cá nhân hóa (`Personalize`) và khung xem trước (`Buyer preview`)

| Màn hình `Tab: Personalize` & tương tác trực tiếp trên `Buyer preview` |
|---|
| ![Tab Personalize ở cột phải và khung Buyer preview trên vùng làm việc](images/36-text-personalize-canvas-screen.png) |
| Seller bật/tắt quyền nhập chữ (`Personalize text`, mặc định bật) và các quyền đổi phông (`Font`), màu chữ (`Text color`) hoặc họa tiết (`Text pattern`). Kiểm thử gõ chữ, đổi phông/màu/họa tiết ngay trên khung xem trước (`Buyer preview`) mà không ghi đè thiết kế gốc, rồi bấm quay lại thiết kế (`Back to design`). |

## 5. Business Rules & Data

### 5.1 Quy tắc văn bản, co giãn khung và định dạng tệp tải lên
- **Khởi tạo & dọn dẹp rỗng:** nút tạo là `Add a textbox`, nội dung mặc định `Text`, phông mặc định `Inter`, mặc định bật `Scale` (`Scale text to fit the box`). Xóa sạch nội dung khi `Inline Editing` rồi rời khỏi sẽ tự xóa Text Layer.
- **Thông số Typography & biên hợp lệ:**
  - `Font Size`: `1–1000` (khóa `Auto` khi ở chế độ `Scale`); `Min size` / `Max size`: `8–1000` và luôn đảm bảo `Min size <= Max size`.
  - `Line spacing`: mặc định `Auto` (`1.2×`), phạm vi `1%–500%` (xóa trắng tự trả về `Auto`).
  - `Letter spacing`: mặc định `0%`, phạm vi `-100%` đến `500%`.
  - Đổi `Font Family`: nếu phông mới không có `Font Weight` hiện tại thì tự chuyển về `Regular (400)`.
  - `Prefix` / `Surfix`: hiển thị ghép đầy đủ trên Canvas và Printfile, nhưng ô nhập của Buyer chỉ chứa phần nội dung chính để tránh xóa nhầm phần cố định.
- **Định dạng và dung lượng tệp tải lên (đồng bộ với Assets):**
  - `Upload font`: chỉ nhận `.ttf`, `.otf`, tối đa `10 MB`/tệp; chặn trùng tên (`This font already exists.`) và từ chối tệp hỏng (`Corrupted font file. Unable to load`).
  - `Upload pattern`: chỉ nhận `PNG`, `JPG`, `WebP`, tối đa `20 MB`/tệp; `Pattern Scale` từ `1%` đến `500%`.

### 5.2 Quy tắc màu sắc, hiệu ứng và ánh xạ `Tab: Personalize` sang Option của Buyer
- **Chỉ hỗ trợ màu `Solid`:** toàn bộ `Color Fill` và `Stroke` của Textbox chỉ hỗ trợ màu đơn sắc `Solid` (`HEX` + `Opacity 0%–100%`), chưa hỗ trợ `Gradient`. Nhập mã HEX sai tự hoàn tác về mã hợp lệ trước đó.
- **Ưu tiên hiển thị `Pattern > Color Fill`:** bật `Pattern` sẽ che lớp `Color Fill` bên trong thân chữ (không ảnh hưởng `Stroke` và `Shadow`); tắt `Pattern` tự khôi phục `Color Fill` cũ.
- **Ánh xạ từng cài đặt `Personalize` sang danh sách Option của Buyer:**

| Cài đặt trong `Tab: Personalize` | Tùy chọn tương ứng sinh ra cho Buyer trên Storefront |
|---|---|
| **`Personalize text`** (mặc định bật) | Tạo `1` tùy chọn nhập văn bản (`Input Text`) trong danh sách Option để Buyer tự gõ nội dung mong muốn vào đúng vị trí và phạm vi khung hộp. Khi tắt công tắc này, Textbox trở thành chữ tĩnh trên Storefront. |
| **`Font`** | Tạo `1` tùy chọn chọn phông chữ kèm bộ giá trị từ các `Font Collection` trong `Libraries` mà Seller đã chọn. Nếu Textbox chưa dùng phông từ `Libraries`, hệ thống hiện gợi ý `Select a font from Libraries to enable this option.` |
| **`Text color`** | Tạo `1` tùy chọn chọn màu chữ kèm bộ giá trị màu `Solid` từ các `Color Collection` trong `Libraries` mà Seller đã chọn. |
| **`Text pattern`** | Tạo `1` tùy chọn chọn họa tiết chữ kèm bộ giá trị họa tiết từ các `Pattern Collection` trong `Libraries` mà Seller đã chọn. |

- **Ràng buộc loại trừ giữa `Text color` và `Text pattern`:** không cho bật đồng thời `Text color` và `Text pattern` trên cùng một Textbox (Seller phải tắt mục đang bật trước khi bật mục còn lại). Với dữ liệu cũ nếu còn cả hai, lựa chọn Buyer bấm sau sẽ ghi đè lựa chọn trước và không pha màu lên Pattern.
- **Hỗ trợ `Shared Layer`:** đồng bộ toàn bộ thiết lập `Personalize` giữa các Layout trong cùng một Page và chỉ sinh `1` bộ tùy chọn dùng chung trên Storefront.

## 6. Decisions

| Chủ đề | Quyết định |
|---|---|
| Nhãn nút tạo & chữ mặc định | Dùng nút `Add a textbox` và chuỗi mặc định `Text` trên Canvas. |
| Phạm vi màu chữ (`Color Fill` & `Stroke`) | Chỉ hỗ trợ màu `Solid` (chưa hỗ trợ `Gradient` trên toàn sản phẩm). |
| Bảng `Advance settings` & 3 kiểu `Shadow` | Gom `Line spacing`, `Letter spacing`, `Vertical align`, `Prefix`/`Surfix`, `Min`/`Max size` vào Popover `Advance settings`; chuẩn hóa 3 kiểu đổ bóng `Drop`, `Echo`, `Glow`. |
| Dung lượng tải lên Font & Pattern | Đồng bộ theo Assets: Font `.ttf`/`.otf` tối đa `10 MB`; Pattern `PNG`/`JPG`/`WebP` tối đa `20 MB` (`Scale 1%–500%`). |
| Cá nhân hóa `Text color` vs `Text pattern` | Không cho bật đồng thời `Text color` và `Text pattern` trên cùng một Textbox; chọn Font cá nhân hóa theo `Font Collection` từ `Libraries`. |

## 7. References

- **Tổng quan phân hệ:** [Tổng quan Elements](../../overview.md) · [Tổng quan Artwork](../../../overview.md)
- **Hiệu ứng chữ nghệ thuật:** [Special Text](../special-text/product-spec.md)
- **Thư viện tài nguyên liên quan:** [Font Library](../../../../assets/font/product-spec.md) · [Color Library](../../../../assets/color/product-spec.md) · [Pattern Library](../../../../assets/pattern/product-spec.md)
- **Tài liệu nền tảng:** [FEATURE-MAP.md](../../../../../FEATURE-MAP.md) · [CONTEXT.md](../../../../../CONTEXT.md) · [SPEC/campaign/scenario/product-spec.md](../../../../campaign/scenario/product-spec.md#53-quy-tắc-khởi-tạo-tham-số-tối-thiểu-và-đặc-thù-các-element)
