# Đặc tả tổng quan — Storefront Widget (Storefront thực tế)

- **Tính năng:** Storefront Widget & Buyer Experience (`6.2` trong [FEATURE-MAP.md](../../../FEATURE-MAP.md))
- **Đối tượng sử dụng:** Buyer (cá nhân hóa sản phẩm trên trang sản phẩm và chỉnh sửa trực tiếp tại trang giỏ hàng Shopify)
- **Trạng thái:** `ready-for-dev`
- **Cập nhật:** 2026-12-05
- **Thiết kế Figma:** [PDP Storefront (Widget)](https://www.figma.com/design/3XuvY9tydmlYj0jpKh8x1n/Storefront-Settings?node-id=700-83159&m=dev)

## 1. Overview

Storefront Widget là lớp hiển thị và tương tác trực tiếp của MakeIt trên cửa hàng Shopify thực tế của Seller. Toàn bộ UIUX của Widget được ánh xạ chính xác 1:1 theo cấu hình Seller đã thiết lập tại [6.1 Storefront Settings](../settings/overview.md), kết hợp với dữ liệu tùy chọn và thiết kế của từng Campaign đang xuất bản.

Widget hiện diện trên đúng 2 điểm chạm trong hành trình mua hàng của Buyer:
- **Trang sản phẩm (Product Page Widget):** hiển thị khung tùy chọn cá nhân hóa, các nút hành động và ảnh Live Preview cập nhật tức thời theo từng thao tác nhập/chọn, từng trang in và từng biến thể sản phẩm trên cả Mobile và Desktop.
- **Trang giỏ hàng (Cart Page Editing):** cho phép Buyer mở lại đầy đủ lựa chọn và ảnh đã tải của một dòng sản phẩm MakeIt hợp lệ để chỉnh sửa kèm Live Preview và cập nhật tại chỗ ngay trên trang giỏ hàng.

**Phạm vi triển khai:**
- [x] Product Page Widget đầy đủ trên Mobile và Desktop, ánh xạ đúng bộ Global Settings, Preview Behavior (kèm đa trang), Option Styles (Box & Swatch) và CTA Button Styles từ Admin ([product-page/product-spec.md](product-page/product-spec.md)).
- [x] Cart Page Personalization Editing nhận diện đúng dòng hàng MakeIt hợp lệ, khôi phục trạng thái đầy đủ, đối chiếu Campaign mới nhất và lưu cập nhật tại chỗ ([cart-page/product-spec.md](cart-page/product-spec.md)).

## 2. Context & Usecases

Buyer không nhìn thấy màn hình quản trị của MakeIt; toàn bộ ấn tượng về độ chuyên nghiệp của cửa hàng và sự tự tin khi đặt mua sản phẩm cá nhân hóa đến từ Storefront Widget. Mọi chi tiết từ màu sắc, phông chữ, kiểu ô chọn, nút bấm, cách phóng to ảnh đến khả năng sửa nhanh trong giỏ hàng đều cần phản ánh đúng những gì Seller đã thiết kế và vận hành mượt trên điện thoại.

Các tình huống sử dụng chính:
- **Buyer cá nhân hóa trực quan trên trang sản phẩm Shopify:** Buyer chọn biến thể sản phẩm, nhập tên, chọn mẫu, chọn ngày, tìm bài hát hoặc tải ảnh cá nhân; ảnh Live Preview thay đổi ngay theo từng lựa chọn trong khi UIUX của list option và nút bấm hòa hợp hoàn toàn với cửa hàng.
- **Buyer tự sửa sai sót ngay tại trang giỏ hàng:** Trước khi thanh toán, Buyer rà soát lại giỏ hàng, bấm nút chỉnh sửa ngay trên dòng sản phẩm MakeIt để sửa chính tả hoặc đổi ảnh, kiểm tra bản xem trước mới và lưu cập nhật trực tiếp mà không phải làm lại từ đầu.

## 3. Expected Results

Sau khi triển khai Storefront Widget, Buyer và Seller đạt được:
- **Khớp tuyệt đối giữa thiết kế của Seller và trải nghiệm Buyer:**
  - **Ánh xạ 1:1 từ Admin Settings:** mọi token thiết kế toàn cục, cách Buyer xem preview, UI cho list option và cho từng option, UI cho các CTA buttons và cấu hình giỏ hàng đều thực thi đúng trên Storefront thực tế.
  - **Nhất quán giữa Mobile và Desktop:** giữ đầy đủ chức năng cá nhân hóa, chỉnh ảnh và kiểm tra chất lượng ảnh trên mọi kích thước màn hình.
- **Dữ liệu đầu ra chính xác cho đơn hàng và in ấn:**
  - **Đồng bộ một bộ quy tắc chung:** ràng buộc nhập liệu, điều kiện ẩn/hiện, khôi phục theo bố cục và lớp dùng chung vận hành giống hệt nhau trên cả trang sản phẩm lẫn trình chỉnh sửa giỏ hàng.
  - **Tách bạch sạch với Shopify:** giữ nguyên ảnh tĩnh không cá nhân hóa, sản phẩm thường, số lượng và mã giảm giá của cửa hàng Shopify.

## 4. Userflows

### 4.1 Hai điểm chạm của Storefront Widget trên cửa hàng Shopify

| Điểm chạm 1A: Trang sản phẩm trên Mobile | Điểm chạm 1B: Trang sản phẩm trên Desktop | Điểm chạm 2: Chỉnh sửa tại trang giỏ hàng |
|---|---|---|
| ![Trải nghiệm Buyer cá nhân hóa trên trang sản phẩm Mobile](product-page/images/mobile-17.png) | ![Trải nghiệm Buyer đối chiếu 2 cột trên trang sản phẩm Desktop](product-page/images/desktop-01.png) | ![Tham chiếu Buyer mở trình chỉnh sửa cá nhân hóa ngay tại trang giỏ hàng](cart-page/images/01-cart-buyer-edit-reference.png) |
| Trên điện thoại, Buyer thao tác các tùy chọn phẳng theo từng trang, xem Live Preview cập nhật tức thời, chỉnh ảnh tải lên và phóng to soi chi tiết. | Trên máy tính, Buyer vừa nhập/chọn ở cột tùy chọn vừa đối chiếu liên tục Live Preview (kèm cố định ảnh khi cuộn nếu Seller bật). | Tại trang giỏ hàng, Buyer bấm nút `Edit personalization` trên dòng sản phẩm MakeIt để khôi phục dữ liệu đã nhập, sửa và lưu trực tiếp tại chỗ. |

## 5. Business Rules & Data

### 5.1 Bảng ánh xạ từ `6.1 Storefront Settings` sang `6.2 Storefront Widget`
| Nhóm cài đặt trên Admin (`6.1`) | Biểu hiện ánh xạ trên Storefront Widget (`6.2`) |
|---|---|
| `Global Settings` (`Typography`, `Colors`, `UI Styling`) | Áp dụng phông chữ chính/phụ, cỡ chữ, 6 token màu hệ thống và phong cách viền/bo góc đồng loạt cho toàn bộ nút, ô nhập, ô mẫu và hộp cá nhân hóa trên Widget. |
| `Preview Behavior` (`Sticky preview`, `Upload manipulation`, `Zoom`, `Pages behavior`) | Điều khiển chế độ mở khung cá nhân hóa theo thiết bị, giữ ảnh cố định trên Desktop (`On Product page`), hiển thị đúng 4 quyền chỉnh ảnh tải lên, chế độ phóng to `2×` và thanh điều hướng/sao chép thiết kế cho Artwork nhiều trang. |
| `Option Styles` (`Box` & `Swatch`) | Hiển thị dải tiêu đề hộp cá nhân hóa (`Header`), nền/viền/bo góc/hiệu ứng nền của hộp (`Box`), hình dáng/kích thước/dấu tích chọn của ô Swatch, chế độ Tooltip (đọc nội dung `per-swatch` từ Campaign Option Set), thu gọn nhóm, thanh cuộn và vị trí chèn form trên DOM trang sản phẩm. |
| `CTA Button Styles` | Hiển thị đúng nhãn, biểu tượng, màu sắc, viền và bo góc cho các CTA buttons (`Preview Personalization` / `Personalized`, `Add to cart`) và bật/tắt kèm UI nút `Share`. |
| `Cart Page Settings` | Quyết định có hiển thị nút `Edit personalization` trên trang giỏ hàng hay không, kiểu khung mở trên Desktop (`Modal`) / Mobile (`Modal` hoặc `Bottom sheet`), vị trí gắn nút đã kiểm chứng (`Auto detect` / `Manual selector`) và 3 nhãn văn bản hiển thị. |

### 5.2 Quy tắc dữ liệu dùng chung giữa Product Page và Cart Page
- **Ranh giới MakeIt ↔ Shopify:** MakeIt chỉ kiểm soát `Customize Options`, các nút CTA thuộc MakeIt và ảnh `Live Preview` có cá nhân hóa; ảnh sản phẩm tĩnh không cá nhân hóa, bộ chọn biến thể Shopify (`Shopify Variant`), giá bán và luồng thanh toán thuộc quyền Shopify.
- **Hai loại tùy chọn:** `From design element` cập nhật Live Preview, lưu vào đơn hàng và xuất ra Printfile; `Custom Option` chỉ điều hướng `Condition`, không đổi Live Preview và không đi vào Order/Printfile.
- **Điều kiện ẩn/hiện (`Option Conditional`) thống nhất:** ẩn tùy chọn phụ thuộc khỏi giao diện, bỏ qua kiểm tra `Required`, trả thuộc tính Artwork về mặc định nếu không còn tùy chọn hiệu lực và **giữ tạm giá trị trong cùng phiên** để tự khôi phục nếu tùy chọn hiện lại (không bật popup cảnh báo xóa; chỉ loại bỏ giá trị bị ẩn khi thêm vào giỏ hoặc lưu giỏ hàng).

## 6. Decisions

| Chủ đề | Quyết định |
|---|---|
| Ánh xạ 1:1 từ Admin Settings sang Widget | Storefront Widget không dùng bộ kiểu dáng cứng riêng mà đọc trực tiếp theme theo từng cửa hàng từ `6.1 Storefront Settings` kết hợp dữ liệu tùy chọn từ `Campaign / Option Set`. |
| Đồng bộ quy tắc giữa Product Page và Cart Page | Validation, Conditional Logic, thao tác ảnh tải lên và cấu trúc dữ liệu cá nhân hóa dùng chung một tập quy tắc duy nhất cho cả hai điểm chạm. |

## 7. References

- **Đặc tả chi tiết 2 điểm chạm trên Storefront thực tế:** [6.2.1 Product Page Widget & Live Preview](product-page/product-spec.md) · [6.2.2 Cart Page Personalization Editing](cart-page/product-spec.md)
- **Mảng cấu hình đối ứng trên Admin MakeIt:** [6.1 Tổng quan Storefront Settings](../settings/overview.md) · [6.1.1 Thiết lập Product Page](../settings/product-page/product-spec.md) · [6.1.2 Thiết lập Cart Page](../settings/cart-page/product-spec.md)
- **Tài liệu nền tảng:** [Tổng quan Storefront](../overview.md) · [FEATURE-MAP.md](../../../FEATURE-MAP.md)
