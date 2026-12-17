# Đặc tả sản phẩm — Storefront Settings: Cart Page

- **Tính năng:** Thiết lập Cart Page trên Admin MakeIt (`6.1.2` trong [FEATURE-MAP.md](../../../../FEATURE-MAP.md))
- **Đối tượng sử dụng:** Seller (bật, cấu hình bố cục, tùy chỉnh nhãn và kiểm chứng vị trí nút sửa cá nhân hóa trên trang giỏ hàng cho từng cửa hàng)
- **Trạng thái:** `ready-for-dev`
- **Cập nhật:** 2026-12-05
- **Thiết kế Figma:** [Storefront Settings — Cart page](https://www.figma.com/design/3XuvY9tydmlYj0jpKh8x1n/Storefront-Settings)

## 1. Overview

Cart Page Settings là điểm chạm thứ hai trong Storefront Settings (nằm trên tab trang giỏ hàng cạnh tab trang sản phẩm), giúp Seller bật và cấu hình nút cho phép Buyer chỉnh sửa nội dung cá nhân hóa ngay trên trang giỏ hàng Shopify của từng cửa hàng.

Để đảm bảo không gây xung đột bất ngờ với giao diện giỏ hàng của các theme Shopify khác nhau, màn hình cài đặt vận hành theo nguyên tắc bật mở rộng kèm cổng kiểm chứng:
- **Mặc định tắt và mở rộng khi bật:** công tắc hiển thị nút chỉnh sửa tắt mặc định; chỉ khi Seller bật công tắc, toàn bộ biểu mẫu cấu hình chi tiết mới mở rộng.
- **Tùy biến bố cục, vị trí và nhãn chữ:** chọn kiểu khung chỉnh sửa riêng cho máy tính và điện thoại, chọn chế độ định vị tự động hoặc nhập bộ chọn CSS thủ công và tùy chỉnh 3 nhãn văn bản hiển thị cho Buyer.
- **Kiểm chứng điểm gắn trước khi kích hoạt:** Seller bấm kiểm chứng vị trí nút trên theme đã xuất bản trước khi lưu áp dụng ra Storefront thật, đồng thời tự động bảo vệ nếu theme thay đổi về sau.

**Phạm vi triển khai:**
- [x] Giao diện tab trang giỏ hàng trên Admin hai cột kèm khung xem trước giỏ hàng mẫu cho cả Desktop và Mobile.
- [x] Cơ chế bật mở rộng (Progressive Disclosure) với công tắc kích hoạt tắt mặc định.
- [x] Cấu hình kiểu khung chỉnh sửa theo thiết bị (Modal trên máy tính; Modal mặc định hoặc Bottom sheet trên điện thoại).
- [x] Cấu hình vị trí đặt nút chỉnh sửa gồm chế độ tự động nhận diện và chế độ bộ chọn CSS thủ công (4 vị trí tương đối) kèm nút kiểm chứng điểm neo và cảnh báo trạng thái cần chú ý khi theme thay đổi.
- [x] Tùy chỉnh 3 nhãn hiển thị cho nút chỉnh sửa, tiêu đề cửa sổ và nút lưu thay đổi.

## 2. Context & Usecases

Trang giỏ hàng của các cửa hàng Shopify có cấu trúc DOM rất đa dạng tùy theo từng theme (Dawn, Impulse, Prestige hoặc theme tự thiết kế). Nếu MakeIt tự động chèn nút chỉnh sửa mà không cho Seller xem trước và kiểm chứng vị trí, nút có thể bị gắn sai chỗ (như đè lên tổng tiền, nút thanh toán hoặc xuất hiện nhầm trên sản phẩm thông thường không cá nhân hóa).

Các tình huống sử dụng chính:
- **Bật nhanh bằng chế độ nhận diện tự động:** Seller chuyển sang tab trang giỏ hàng, gạt bật công tắc hiển thị nút, giữ chế độ tự động nhận diện, kiểm tra khung xem trước ở cả Desktop và Mobile rồi bấm lưu để kích hoạt ngay.
- **Gắn đúng vị trí trên theme tùy chỉnh bằng bộ chọn CSS và kiểm chứng:** Trên theme có cấu trúc dòng giỏ hàng đặc thù, Seller chọn chế độ định vị thủ công, nhập bộ chọn CSS của điểm neo trong dòng hàng, chọn đặt nút phía trên/dưới/trái/phải rồi bấm kiểm chứng đến khi đạt trạng thái hợp lệ mới lưu áp dụng.
- **Đồng bộ ngôn ngữ cửa hàng:** Seller đổi 3 nhãn văn bản mặc định sang ngôn ngữ hoặc giọng điệu riêng của cửa hàng (ví dụ tiếng Đức, tiếng Pháp hoặc câu kêu gọi hành động thân thiện hơn) và thấy nhãn cập nhật ngay trên khung xem trước.

## 3. Expected Results

Sau khi hoàn tất thiết lập Cart Page Settings, Seller đạt được:
- **Kích hoạt tính năng sửa cá nhân hóa trong giỏ hàng an toàn cho mọi theme:**
  - **Không làm hỏng bố cục giỏ hàng:** bắt buộc kiểm chứng điểm gắn nút trước khi hiển thị ra Storefront và không cho phép chạy JavaScript tùy chỉnh.
  - **Tự động phát hiện khi theme thay đổi:** nếu cửa hàng đổi theme làm sai lệch bộ chọn đã lưu, hệ thống tự ẩn nút và báo trạng thái cần chú ý để Seller kiểm chứng lại thay vì chèn bừa sang vị trí khác.
- **Tối ưu trải nghiệm đúng thiết bị và đúng ngôn ngữ thương hiệu:**
  - **Linh hoạt trên điện thoại:** chủ động chọn mở cửa sổ nổi hoặc bảng trượt từ cạnh dưới cho tệp khách hàng di động.
  - **Kiểm tra trực quan trước khi lưu:** quan sát ngay vị trí và nhãn nút trên cả Desktop và Mobile ngay trong Admin MakeIt.

## 4. Userflows

### 4.1 Luồng bật, định vị và kiểm chứng trên tab `Cart Page`

| Bước 1: Mặc định tắt (`OFF`) | Bước 2: Bật mở rộng (`ON`, `Auto detect`) | Bước 3: Định vị thủ công & kiểm chứng (`Manual selector`) |
|---|---|---|
| ![Tab Cart Page mặc định tắt Show Edit Personalization Button](images/01-cart-settings-off.png) | ![Bật Show Edit Personalization Button mở rộng Editor layout, Placement và Text & labels](images/02-cart-settings-on-auto.png) | ![Chế độ Manual selector với Cart-item anchor, CTA position và trạng thái Selector validated](images/03-cart-settings-manual-validated.png) |
| Tính năng tắt mặc định (`Show Edit Personalization Button = OFF`); ẩn toàn bộ mục cấu hình bên dưới và không hiện nút sửa trên giỏ hàng mẫu. | Gạt bật công tắc lập tức mở rộng 3 khối: `Editor layout`, `Edit button placement` (mặc định `Auto detect`) và `Text & labels`, đồng thời hiển thị nút `Edit personalization` trên khung xem trước. | Chọn định vị thủ công (`Manual selector`), nhập `Cart-item anchor` (chỉ chấp nhận CSS selector), chọn vị trí tương đối (`CTA position`) rồi bấm `Validate` đạt trạng thái `Selector validated` trước khi bấm `Save`. |

### 4.2 Kiểm tra hiển thị giỏ hàng trên Mobile

| Xem trước giỏ hàng trên Mobile (`Mobile preview`) |
|---|
| ![Xem trước hiển thị nút Edit personalization trên giao diện giỏ hàng Mobile](images/04-cart-settings-mobile-preview.png) |
| Bấm công tắc chuyển sang Mobile ở thanh trên khung xem trước để kiểm tra bố cục nút `Edit personalization` và kiểu mở khung chỉnh sửa (`Modal` hoặc `Bottom sheet`) trên màn hình nhỏ. |

## 5. Business Rules & Data

### 5.1 Chi tiết các cài đặt trên tab `Cart Page`
| Cài đặt | Tùy chọn & mặc định | Chức năng & quy tắc |
|---|---|---|
| `Show Edit Personalization Button` | Mặc định `OFF` | Công tắc bật/tắt tính năng cho toàn cửa hàng đang chọn. Khi tắt, ẩn toàn bộ cấu hình chi tiết bên dưới và ngừng mở phiên chỉnh sửa mới trên Storefront (phiên Buyer đã mở sẵn trước lúc tắt vẫn được hoàn tất lưu nếu còn hợp lệ). |
| `Editor layout` | **Desktop:** `Modal` · **Mobile:** `Modal` (mặc định) \| `Bottom sheet` | Quy định hình thức khung chỉnh sửa mở ra trên từng thiết bị khi Buyer bấm sửa tại giỏ hàng; khung xem trước bên phải phản ánh trực tiếp bố cục tương ứng. |
| `Edit button placement` | `Auto detect` (mặc định) \| `Manual selector` (`Cart-item anchor` CSS selector + `CTA position`: `Above` / `Below` / `Left` / `Right` + nút `Validate`) | Xác định điểm neo gắn nút chỉnh sửa trên từng dòng sản phẩm MakeIt hợp lệ. Không cho phép nhập hoặc thực thi mã JavaScript tùy chỉnh. |
| `Text & labels` | `Edit button label` (mặc định `"Edit personalization"`), `Editor title` (mặc định `"Edit your personalization"`), `Save button label` (mặc định `"Save changes"`) | Tùy chỉnh 3 nhãn văn bản hiển thị cho Buyer; cập nhật tức thời trên khung xem trước kèm hiệu ứng làm nổi bật thành phần đang chỉnh. |

### 5.2 Quy tắc cổng kiểm chứng (`Validate Gate`) & phát hiện thay đổi theme
- **Điều kiện kích hoạt ra Storefront:** nút chỉnh sửa chỉ hiển thị cho Buyer sau khi cấu hình vượt qua bước `Validate` hợp lệ và được Seller bấm `Save`. Nếu `Validate` thất bại, hiển thị lỗi rõ ràng để Seller chỉnh sửa tiếp và không kích hoạt nút ra Storefront.
- **Điều kiện hợp lệ của `Manual selector`:**
  - Khớp **đúng `1` điểm neo hợp lệ** bên trong mỗi dòng sản phẩm cá nhân hóa của MakeIt.
  - Không trỏ vào sản phẩm Shopify thông thường, vùng tổng tiền giỏ hàng (`Cart total`) hoặc nút thanh toán (`Checkout`).
  - Không tự động chọn phần tử khớp đầu tiên khi kết quả mơ hồ; nếu để trống, không tìm thấy hoặc khớp nhiều vị trí thì báo lỗi và chặn kích hoạt.
- **Bảo vệ khi theme cửa hàng thay đổi sau khi đã bật:** nếu theme thay đổi làm bộ chọn đã lưu mất hiệu lực hoặc không còn ánh xạ được điểm neo an toàn, hệ thống tự động ngừng hiển thị nút chỉnh sửa (không tự đoán vị trí khác), đánh dấu trạng thái `Needs attention` trên tab `Cart page` để Seller cập nhật bộ chọn và kiểm chứng lại.
- **Phạm vi cài đặt:** áp dụng ở cấp cửa hàng (`Store-level`) và chỉ cho trang giỏ hàng chính thức của Shopify (không áp dụng cho Cart Drawer, trang thanh toán hay ghi đè riêng theo từng Campaign).

## 6. Decisions

| Chủ đề | Quyết định |
|---|---|
| Định dạng khung theo thiết bị (`08/11/2026`) | Desktop dùng `Modal`; Mobile hỗ trợ `Modal` (mặc định) và `Bottom sheet` (thay thế phương án cũ `Side drawer`). |
| Cơ chế `Progressive Disclosure + Validate Gate` (`08/11/2026`) | Tắt mặc định; bật `Show Edit Personalization Button` mới mở rộng biểu mẫu cấu hình, và bắt buộc qua nút `Validate` kiểm chứng điểm neo trên theme trước khi `Save` áp dụng ra Storefront. |
| An toàn bộ chọn CSS | Chỉ chấp nhận CSS selector thuần (không thực thi JavaScript), không tự lấy match đầu tiên khi mơ hồ, và tự động ẩn nút + báo `Needs attention` khi theme thay đổi làm hỏng điểm neo. |

## 7. References

- **Tài liệu cùng mảng Settings:** [6.1 Tổng quan Storefront Settings](../overview.md) · [6.1.1 Thiết lập Product Page](../product-page/product-spec.md)
- **Mảng trải nghiệm Buyer tương ứng trên Storefront thật:** [6.2.2 Cart Page Personalization Editing](../../widget/cart-page/product-spec.md)
- **Tài liệu nền tảng:** [Tổng quan Storefront](../../overview.md) · [FEATURE-MAP.md](../../../../FEATURE-MAP.md)
