# Đặc tả tổng quan — Storefront (Settings & Widget)

- **Phân hệ:** Storefront (`Module 6` trong [FEATURE-MAP.md](../../FEATURE-MAP.md))
- **Đối tượng sử dụng:** Seller (quản lý theme và thiết lập visual trên Admin MakeIt cho từng cửa hàng) · Buyer (trải nghiệm cá nhân hóa trực tiếp trên Storefront Widget của cửa hàng Shopify)
- **Trạng thái:** `production` (nền tảng Storefront Settings trang sản phẩm) · `ready-for-dev` (quản lý theme đa cửa hàng, Global Settings, Pages Behavior, Template/Sync styles, Cart Page Settings, Storefront Widget trên Product Page và Cart Page)
- **Cập nhật:** 2026-12-05
- **Thiết kế Figma:** [Storefront Settings (Admin)](https://www.figma.com/design/3XuvY9tydmlYj0jpKh8x1n/Storefront-Settings?node-id=1445-129016&m=dev) · [PDP Storefront (Widget)](https://www.figma.com/design/3XuvY9tydmlYj0jpKh8x1n/Storefront-Settings?node-id=700-83159&m=dev)

## 1. Overview

Phân hệ Storefront kết nối trọn vẹn giữa khâu cấu hình UIUX của Seller trên Admin MakeIt và trải nghiệm mua hàng cá nhân hóa thực tế của Buyer trên cửa hàng Shopify. Mọi thay đổi visual hay hành vi mà Seller thiết lập đều được ánh xạ chính xác ra Storefront Widget theo từng cửa hàng mà không cần can thiệp mã nguồn theme.

Phân hệ gồm 2 mảng lớn đối xứng nhau qua đúng 2 điểm chạm (Product Page và Cart Page):
- **Thiết lập Storefront trên Admin MakeIt (Storefront Settings):** nơi Seller quản lý tập trung cấu hình giao diện và hành vi cho nhiều cửa hàng đã kết nối trong cùng một tài khoản, tạo và áp dụng các theme/template dùng lại nhanh giữa các cửa hàng, đồng thời tùy chỉnh chi tiết cho 2 điểm chạm:
  - **Trang sản phẩm (Product Page Settings):** thiết lập hệ thống màu sắc và phông chữ dùng chung (Global Settings), cách Buyer xem preview (Preview Behavior), UI cho list option và cho từng option (Option Styles) cùng UI cho các CTA buttons (CTA Button Styles).
  - **Trang giỏ hàng (Cart Page Settings):** bật nút chỉnh sửa cá nhân hóa tại giỏ hàng, chọn bố cục cửa sổ theo thiết bị, kiểm chứng vị trí gắn nút và tùy biến nhãn chữ.
- **Hiển thị trên Storefront thực tế (Storefront Widget):** tiện ích của MakeIt nhúng trực tiếp vào cửa hàng Shopify, hiển thị đúng theo bộ theme và quy tắc Seller đã cấu hình trên 2 điểm chạm:
  - **Widget trang sản phẩm (Product Page Widget):** hiển thị bộ tùy chọn cá nhân hóa từ Campaign cùng Live Preview cập nhật tức thời trên cả Mobile và Desktop.
  - **Trình chỉnh sửa tại trang giỏ hàng (Cart Page Editing):** cho phép Buyer mở lại, sửa nội dung cá nhân hóa kèm Live Preview và cập nhật trực tiếp dòng hàng tại chỗ.

**Phạm vi triển khai:**
- [x] Nền tảng cấu hình Storefront Settings cho trang sản phẩm và lưu cấu hình theo từng cửa hàng ([settings/overview.md](settings/overview.md)).
- [x] Quản lý danh sách nhiều cửa hàng trong Storefront Settings, áp dụng/lưu template theme, đồng bộ phong cách từ cửa hàng gốc, Global Settings, Pages Behavior, Option Styles (Box & Swatch) và CTA Button Styles mới ([settings/product-page/product-spec.md](settings/product-page/product-spec.md)).
- [x] Cài đặt tab trang giỏ hàng theo cơ chế bật mở rộng và cổng kiểm chứng vị trí gắn nút trên theme ([settings/cart-page/product-spec.md](settings/cart-page/product-spec.md)).
- [x] Storefront Widget trên trang sản phẩm Shopify ánh xạ 1:1 theo Storefront Settings và Campaign Option Set trên Mobile & Desktop ([widget/product-page/product-spec.md](widget/product-page/product-spec.md)).
- [x] Trình chỉnh sửa cá nhân hóa trực tiếp của Buyer trên trang giỏ hàng Shopify ([widget/cart-page/product-spec.md](widget/cart-page/product-spec.md)).

## 2. Context & Usecases

Một tài khoản MakeIt thường kết nối nhiều cửa hàng Shopify của cùng một Seller để quản lý tập trung tài nguyên (Assets, Artwork, Mockup) và nhân bản Campaign nhanh chóng giữa các cửa hàng. Tuy nhiên mỗi cửa hàng lại có bộ nhận diện thương hiệu, bảng màu, phông chữ và phong cách theme riêng. Seller cần một nơi duy nhất để quản lý theme riêng cho từng cửa hàng, đồng bộ nhanh phong cách hoặc lưu làm template tái sử dụng, và đảm bảo giao diện thực tế Buyer nhìn thấy trên Storefront khớp hoàn toàn với những gì Seller đã thiết lập.

Các tình huống sử dụng chính:
- **Quản lý nhiều cửa hàng với nhiều phong cách thương hiệu khác nhau:** Seller mở danh sách cửa hàng trong Storefront Settings, chọn từng cửa hàng để gán template phù hợp (tối giản, mềm mại hoặc đậm nét), chỉnh nhanh bảng màu và phông chữ ở Global Settings rồi lưu lại thành template riêng để áp dụng cho cửa hàng tiếp theo.
- **Ánh xạ chính xác từ Admin ra trang sản phẩm Shopify:** Seller tinh chỉnh khung tùy chọn, ô chọn mẫu, nút xem trước cá nhân hóa và nút thêm vào giỏ trên Admin; ngay sau khi lưu, Buyer truy cập trang sản phẩm trên Mobile hoặc Desktop thấy đúng UIUX, cách xem preview và điều hướng trang đã thiết lập.
- **Hoàn thiện vòng khép kín đến tận giỏ hàng:** Seller bật và kiểm chứng nút chỉnh sửa trên tab trang giỏ hàng; Buyer lỡ gõ sai tên có thể sửa ngay tại giỏ hàng với cùng quy tắc hợp lệ và Live Preview như trên trang sản phẩm.

## 3. Expected Results

Sau khi hoàn thiện trọn bộ 2 mảng của phân hệ Storefront, Seller và Buyer đạt được:
- **Vận hành đa cửa hàng nhanh và đồng bộ thiết kế ở cấp hệ thống:**
  - **Quản lý theme tập trung theo từng cửa hàng:** tạo, lưu và áp dụng template hoặc đồng bộ phong cách trực tiếp từ cửa hàng Shopify mà không phải cấu hình lặp lại từng thành phần.
  - **Đồng bộ Design System qua Global Settings:** đổi bảng màu, phông chữ và phong cách giao diện một chỗ để áp dụng đồng loạt cho toàn bộ nút, ô nhập, ô mẫu và khung cá nhân hóa.
- **Trải nghiệm Buyer nhất quán tuyệt đối giữa Admin Preview và Storefront thật:**
  - **Ánh xạ 1:1 trên trang sản phẩm:** Live Preview, điều hướng đa trang, khung tùy chọn và các nút hành động hiển thị khớp hoàn toàn với thiết lập của Seller trên cả điện thoại và máy tính.
  - **Giảm bỏ giỏ hàng nhờ sửa trực tiếp tại chỗ:** Buyer tự sửa nhanh sai sót ngay trong giỏ hàng mà vẫn bảo toàn dữ liệu đơn hàng và Printfile chính xác.

## 4. Userflows

### 4.1 Kiến trúc đối xứng 2 mảng (Admin Settings ↔ Storefront Widget)

| Mảng 1A: Quản lý đa cửa hàng & Theme (`Storefront Settings`) | Mảng 1B: Thiết lập chi tiết 2 điểm chạm (`Product page \| Cart page`) | Mảng 2: Hiển thị thực tế trên Storefront (`MakeIt Widget`) |
|---|---|---|
| ![Danh sách cửa hàng đã kết nối trong Storefront Settings](settings/images/01-store-list.png) | ![Không gian thiết lập Product page gồm 4 nhóm cài đặt và thanh công cụ Template](settings/images/03-product-page-menu.png) | ![Storefront Widget thực tế trên trang sản phẩm Shopify Desktop](widget/product-page/images/desktop-01.png) |
| Từ danh sách cửa hàng đã kết nối, Seller tìm kiếm, sắp xếp và bấm chỉnh sửa (`Edit`) hoặc xem nhanh (`Preview`) theme của từng cửa hàng độc lập. | Trong cửa hàng đang chọn, chuyển giữa 2 điểm chạm (`Product page \| Cart page`), áp dụng/lưu `Template`, đồng bộ từ store (`Sync store styles`) và cấu hình 4 nhóm của Product Page hoặc cài đặt Cart Page. | Storefront Widget trên trang sản phẩm và trang giỏ hàng Shopify tự động đọc đúng theme của cửa hàng kết hợp dữ liệu Campaign để hiển thị cho Buyer. |

## 5. Business Rules & Data

### 5.1 Quan hệ phân cấp đa cửa hàng và ánh xạ Admin ↔ Storefront
- **Quan hệ `1 Account → N Stores → Theme Settings`:** mỗi cửa hàng Shopify đã kết nối trong tài khoản MakeIt sở hữu bộ cấu hình Storefront Settings riêng (gồm cài đặt `Product page` và cài đặt `Cart page`), đồng thời dùng chung kho `Template` đã lưu trong tài khoản để tái sử dụng nhanh giữa các cửa hàng.
- **Cơ chế kế thừa từ `Global Settings` xuống từng nhóm chi tiết:** `Global Settings` định nghĩa hệ thống token thiết kế dùng chung (Typography, Colors, UI Styling) giúp đồng bộ nhanh nhiều thành phần cùng lúc; Seller vẫn có thể tinh chỉnh ghi đè chi tiết ở `Option styles` hoặc `CTA button styles` khi cần.
- **Ánh xạ trực tiếp sang Widget:** mọi thiết lập đã bấm `Save` tại `6.1 Storefront Settings` được phân phối ra `6.2 Storefront Widget` của đúng cửa hàng tương ứng. Widget kết hợp **dữ liệu nội dung từ Campaign / Option Set** (tùy chọn nào, quy tắc hợp lệ, điều kiện ẩn/hiện, Mockup theo biến thể) với **UIUX từ Storefront Settings** (màu sắc, phông chữ, UI cho list option và từng option, UI cho các CTA buttons, cách Buyer xem preview, chỉnh ảnh, nút sửa giỏ hàng).

### 5.2 Ranh giới MakeIt Widget và Shopify
- **Bề mặt chịu trách nhiệm:** trên trang sản phẩm, Widget chỉ kiểm soát khối tùy chọn cá nhân hóa (`Customize Options`), các nút CTA thuộc MakeIt và ảnh Live Preview có cá nhân hóa (giữ nguyên các ảnh tĩnh không cá nhân hóa và luồng thanh toán Shopify); trên trang giỏ hàng, chỉ tác động lên các dòng sản phẩm cá nhân hóa hợp lệ của MakeIt (không can thiệp Cart Drawer, Checkout hay sản phẩm Shopify thường).
- **Quy tắc dữ liệu nhất quán:** điều kiện ẩn/hiện (`Option Conditional`) giữ tạm giá trị trong cùng phiên chỉnh sửa ở cả trang sản phẩm lẫn giỏ hàng (không bật popup cảnh báo xóa), và chỉ dữ liệu hợp lệ của bố cục Buyer chọn mua đi vào đơn hàng cùng Printfile.

## 6. Decisions

| Chủ đề | Quyết định |
|---|---|
| Cấu trúc 2 mảng của Module Storefront (`05/12/2026`) | Tách rõ **6.1 Storefront Settings (Admin MakeIt)** quản lý visual/theme đa cửa hàng trên 2 điểm chạm (`Product page`, `Cart page`) và **6.2 Storefront Widget (Storefront thực tế)** hiển thị cho Buyer ánh xạ 1:1 theo cấu hình Admin. |
| Quản lý theme theo từng Store trong mô hình đa cửa hàng | Một tài khoản MakeIt kết nối nhiều Store của Seller; Storefront Settings bắt đầu từ danh sách Store để mỗi Store có cấu hình riêng, đồng thời hỗ trợ `Apply template`, `Save as template` và `Sync store styles`. |
| 4 nhóm cấu hình Product Page trên Admin | Tổ chức theo đúng thiết kế mới: `Global Settings`, `Preview Behavior` (kèm `Pages behavior`), `Option Styles` (`Box` & `Swatch`), `CTA Button Styles`. |
| Quy tắc `Condition` thống nhất PDP ↔ Cart | Giữ tạm giá trị tùy chọn bị ẩn trong cùng phiên chỉnh sửa (không hiện popup cảnh báo xóa) và chỉ loại bỏ giá trị bị ẩn khi chốt thêm giỏ hoặc lưu giỏ hàng. |

## 7. References

### Danh mục đặc tả chi tiết phân hệ Storefront (`Module 6`)

| Mã | Tính năng | Trạng thái | Đặc tả chi tiết |
|---|---|---|---|
| 6.1 | **Storefront Settings (Admin MakeIt):** Quản lý đa cửa hàng & Theme | `production` / `ready-for-dev` | [settings/overview.md](settings/overview.md) |
| 6.1.1 | Thiết lập Product Page (Global, Preview, Option, CTA) | `production` / `ready-for-dev` | [settings/product-page/product-spec.md](settings/product-page/product-spec.md) |
| 6.1.2 | Thiết lập Cart Page (Bật nút sửa & Kiểm chứng vị trí) | `ready-for-dev` | [settings/cart-page/product-spec.md](settings/cart-page/product-spec.md) |
| 6.2 | **Storefront Widget (Storefront thực tế):** Tổng quan ánh xạ | `ready-for-dev` | [widget/overview.md](widget/overview.md) |
| 6.2.1 | Product Page Widget & Live Preview (Mobile & Desktop) | `ready-for-dev` | [widget/product-page/product-spec.md](widget/product-page/product-spec.md) |
| 6.2.2 | Cart Page Personalization Editing (Trải nghiệm Buyer) | `ready-for-dev` | [widget/cart-page/product-spec.md](widget/cart-page/product-spec.md) |

### Tài liệu liên thông và nền tảng
- **Tài liệu liên quan:** [Tổng quan Campaign](../campaign/overview.md) · [Step 3: Setup Option Sets](../campaign/step3-option-set/product-spec.md) · [Cài đặt cấp cửa hàng (General Settings)](../store-setup/general-settings/product-spec.md) · [Quản lý đơn hàng & Printfile](../orders/product-spec.md)
- **Tài liệu nền tảng:** [FEATURE-MAP.md](../../FEATURE-MAP.md) · [PRODUCT.md](../../PRODUCT.md) · [CONTEXT.md](../../CONTEXT.md) · [DOMAIN-MODEL.md](../../DOMAIN-MODEL.md) · [USER-JOURNEYS.md](../../USER-JOURNEYS.md)
