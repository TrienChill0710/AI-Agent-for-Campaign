# Đặc tả tổng quan — Store Setup, Settings & Billing

- **Phân hệ:** Store Setup, Settings & Billing (`1.1` đến `1.5` trong [FEATURE-MAP.md](../../FEATURE-MAP.md))
- **Đối tượng sử dụng:** Seller (Chủ cửa hàng, Nhân sự vận hành và Fulfillment, Developer)
- **Trạng thái:** `production` (`1.1`, `1.2`) · `ready-for-dev` (`1.3`, `1.4`, `1.5`)
- **Cập nhật:** 2026-12-06
- **Thiết kế Figma:** [Storefront Settings — Printfile output & Developer Settings](https://www.figma.com/design/3XuvY9tydmlYj0jpKh8x1n/Storefront-Settings)

## 1. Overview

Phân hệ Store Setup, Settings & Billing là nền tảng thiết lập, vận hành và thương mại ở cấp cửa hàng của MakeIt. Phân hệ này giúp Seller kết nối cửa hàng Shopify vào MakeIt, kích hoạt ứng dụng trên Storefront, quản lý gói cước minh bạch qua Shopify Billing, thiết lập các cấu hình kỹ thuật dùng chung (xuất Printfile, kết nối đối tác Fulfillment, mã tùy chỉnh nâng cao), kiểm soát dung lượng lưu trữ Printfile và mở rộng vận hành nhiều cửa hàng trên cùng một tài khoản.

**Phạm vi triển khai:**
- [x] **Store Onboarding & Shopify OAuth (`1.1`):** Cài đặt MakeIt từ Shopify App Store, xác thực kết nối cửa hàng, định tuyến khởi tạo gói cước và bật ứng dụng trên Shopify Storefront cho Seller.
- [x] **Subscription & Billing (`1.2`):** Quản lý gói cước duy nhất trọn bộ tính năng kèm biểu phí bậc thang lũy tiến theo sản lượng, công cụ ước tính chi phí và thanh toán trực tiếp qua Shopify Billing cho Seller.
- [x] **Settings (`1.3`):** Cấu hình mặc định cấp cửa hàng cho định dạng xuất Printfile, kết nối đối tác Fulfillment và nền tảng thương mại điện tử, mã tùy chỉnh nâng cao (CSS/JS) cùng quy tắc kế thừa và ghi đè ở cấp Campaign cho Seller và đội vận hành.
- [x] **Printfile Storage & Quota Management (`1.4`):** Theo dõi dung lượng lưu trữ các file in thành phẩm theo hạn mức gói, xóa thủ công hoặc thiết lập tự động dọn dẹp theo lịch và bảo vệ hệ thống qua ngưỡng cảnh báo sớm cho Seller.
- [x] **Multi-Store Connection & Resource Sync (`1.5`):** Kết nối nhiều cửa hàng Shopify vào một tài khoản MakeIt duy nhất, dùng chung kho tài nguyên thiết kế (Assets, Artwork, Mockup, Campaign, Option Set) và theo dõi đơn hàng tập trung cho Seller đa cửa hàng.

## 2. Cấu trúc phân hệ và ranh giới với Storefront

### 2.1 Danh mục 5 tính năng trong phân hệ

| Mã | Tính năng | Trạng thái | Vai trò chính | Tài liệu đặc tả |
|---|---|---|---|---|
| `1.1` | Store Onboarding & Shopify OAuth | `production` | Cài đặt ứng dụng, xác thực cửa hàng Shopify và kích hoạt MakeIt trên Storefront để sẵn sàng tạo Campaign. | Mục 3 của tài liệu này · [USER-JOURNEYS.md](../../USER-JOURNEYS.md#11-onboarding) |
| `1.2` | Subscription & Billing | `production` | Quản lý vòng đời gói cước, thời gian dùng thử, phí sử dụng theo bậc sản lượng và công cụ ước tính chi phí qua Shopify Billing. | [billing-and-pricing/product-spec.md](./billing-and-pricing/product-spec.md) |
| `1.3` | Settings | `ready-for-dev` | Thiết lập các cấu hình kỹ thuật cấp cửa hàng gồm xuất Printfile, kết nối đối tác Fulfillment và nền tảng bán hàng, mã CSS/JS nâng cao và chính sách phạm vi ghi đè. | [general-settings/product-spec.md](./general-settings/product-spec.md) |
| `1.4` | Printfile Storage & Quota Management | `ready-for-dev` | Kiểm soát hạn mức dung lượng lưu trữ file in đã tạo, cảnh báo ngưỡng sử dụng, chặn minh bạch khi đầy và tự động dọn dẹp theo lịch. | [storage-management/product-spec.md](./storage-management/product-spec.md) |
| `1.5` | Multi-Store Connection & Resource Sync | `ready-for-dev` | Kết nối nhiều cửa hàng Shopify vào cùng một tài khoản, đồng bộ tài nguyên thiết kế và liên kết Campaign vào sản phẩm riêng của từng cửa hàng. | [multi-store-sync/product-spec.md](./multi-store-sync/product-spec.md) |

### 2.2 Ranh giới rõ ràng giữa Store Setup và Storefront

Để tránh trùng lặp khi thiết kế và triển khai, cấu hình ở cấp cửa hàng được tách thành hai khu vực độc lập:
- **Cài đặt hiển thị và trải nghiệm mua hàng trên Storefront (thuộc Module 6):** Toàn bộ thiết lập UIUX, màu sắc, kiểu chữ, cách Buyer xem preview, UI cho list option và cho từng option, UI cho các CTA buttons trên trang sản phẩm và trang giỏ hàng nằm tại [SPEC/storefront/settings/overview.md](../storefront/settings/overview.md).
- **Cài đặt vận hành, thương mại và kỹ thuật cấp cửa hàng (thuộc Module 1):** Kết nối cửa hàng, thanh toán gói cước, thông số xuất Printfile cho đối tác in, tích hợp Fulfillment, chèn mã CSS/JS nâng cao, hạn mức lưu trữ Printfile và quản lý đa cửa hàng nằm trong phân hệ này.

## 3. Store Onboarding & Shopify OAuth (`1.1`)

### 3.1 Bối cảnh và mục tiêu

Seller mới cài đặt MakeIt cần hoàn tất kết nối cửa hàng Shopify và kích hoạt MakeIt Widget trên giao diện cửa hàng nhanh nhất có thể mà không phải chỉnh sửa mã theme thủ công.

Các tình huống sử dụng chính:
- **Cài đặt lần đầu từ Shopify App Store:** Seller cài ứng dụng MakeIt cho cửa hàng Shopify, xác nhận quyền truy cập qua Shopify OAuth, chọn kích hoạt gói dùng thử miễn phí qua Shopify Billing và vào thẳng không gian làm việc.
- **Đăng nhập lại từ không gian độc lập:** Seller đăng nhập bằng tên miền cửa hàng cùng mật khẩu hoặc chuyển sang xác thực từ Shopify Admin để tiếp tục quản lý Artwork và Campaign.
- **Kích hoạt MakeIt trên Storefront:** Seller bật tiện ích nhúng của MakeIt trong phần tùy chỉnh giao diện cửa hàng Shopify để các Campaign sau khi xuất bản hiển thị ngay trên trang sản phẩm.

### 3.2 Quy tắc vận hành chính

- **Tự động định tuyến theo trạng thái gói cước:** Ngay sau khi xác thực Shopify OAuth thành công, nếu cửa hàng chưa có gói cước hoạt động, hệ thống tự động chuyển Seller tới luồng kích hoạt gói cước để hoàn tất bước đăng ký; nếu đã có gói hoạt động, hệ thống đưa thẳng Seller về trang chính của ứng dụng.
- **Xử lý khi xác thực thiếu tham số hoặc gặp lỗi:** Khi đường dẫn trả về từ Shopify thiếu thông tin xác thực hoặc phiên kết nối bị gián đoạn, hệ thống hiển thị thông báo lỗi rõ ràng kèm nút quay lại trang đăng nhập để Seller thử lại mà không bị kẹt màn hình chờ.
- **Tách bạch giữa tài khoản MakeIt và cửa hàng Shopify:** Ở giai đoạn hiện tại, mỗi cửa hàng gắn với một phiên kết nối độc lập; khi mở rộng sang tính năng `1.5`, nhiều cửa hàng Shopify sẽ được gắn vào cùng một tài khoản MakeIt duy nhất mà không phải tạo lại dữ liệu thiết kế.

## 4. Liên kết tác động liên phân hệ

Store Setup, Settings & Billing là tầng nền cung cấp cấu hình và điều kiện vận hành cho các phân hệ còn lại:
- **Sang Asset Libraries, Artwork, Mockup và Campaign:** Mô hình đa cửa hàng (`1.5`) cho phép toàn bộ tài nguyên thiết kế được chia sẻ chung trong một tài khoản, còn cấu hình Printfile (`1.3`) đóng vai trò mặc định để Campaign kế thừa hoặc ghi đè khi cần.
- **Sang Storefront (`6.1`, `6.2`):** Cài đặt nâng cao trong `1.3` (như mã CSS/JS tùy chỉnh và cơ chế nạp script từ theme) tác động trực tiếp tới cách Storefront Widget vận hành trên cửa hàng Shopify.
- **Sang Orders & Printfile Fulfillment (`7.1`, `7.2`):**
  - **Đo đếm sản lượng tính phí:** Mỗi đơn hàng cá nhân hóa phát sinh sẽ tự động ghi nhận số lượng sản phẩm vào chu kỳ thanh toán hiện tại của `1.2`.
  - **Kiểm soát định dạng và dung lượng file in:** Hệ thống sinh Printfile đọc thông số định dạng, độ phân giải, vùng bù xén và hệ màu từ `1.3`, đồng thời kiểm tra hạn mức lưu trữ trước khi khởi chạy tác vụ theo quy tắc của `1.4`.

## 5. Decisions

| Chủ đề | Quyết định |
|---|---|
| Phân tách Storefront Settings và General Settings | Toàn bộ cấu hình UIUX trang sản phẩm và trang giỏ hàng quản lý tại Module 6 ([SPEC/storefront/settings/overview.md](../storefront/settings/overview.md)); Module 1 tập trung vào kết nối cửa hàng, Billing, Printfile Output, Integrations, Developer Settings, Storage Management và Multi-Store Sync. |
| Mô hình thương mại đơn giản | Áp dụng một gói tính năng duy nhất mở toàn bộ năng lực nền tảng kết hợp phí sử dụng lũy tiến theo sản lượng, kèm thời gian dùng thử miễn phí qua Shopify Billing. |
| Phạm vi tài nguyên đa cửa hàng | Một tài khoản MakeIt kết nối nhiều cửa hàng Shopify và dùng chung tài nguyên thiết kế; việc liên kết Campaign với sản phẩm Shopify thực hiện riêng theo từng cửa hàng, MakeIt không quản lý sản phẩm gốc của Shopify. |

## 6. References

- **Đặc tả chi tiết trong phân hệ:**
  - [1.2 Subscription & Billing](./billing-and-pricing/product-spec.md)
  - [1.3 Settings](./general-settings/product-spec.md)
  - [1.4 Printfile Storage & Quota Management](./storage-management/product-spec.md)
  - [1.5 Multi-Store Connection & Resource Sync](./multi-store-sync/product-spec.md)
- **Phân hệ liên quan:** [Storefront Settings](../storefront/settings/overview.md) · [Orders & Printfile Fulfillment](../orders/product-spec.md)
- **Tài liệu nền tảng:** [PRODUCT.md](../../PRODUCT.md) · [FEATURE-MAP.md](../../FEATURE-MAP.md) · [CONTEXT.md](../../CONTEXT.md) · [DOMAIN-MODEL.md](../../DOMAIN-MODEL.md) · [USER-JOURNEYS.md](../../USER-JOURNEYS.md)
