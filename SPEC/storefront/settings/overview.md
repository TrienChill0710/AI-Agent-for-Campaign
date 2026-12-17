# Đặc tả tổng quan — Storefront Settings (Admin MakeIt)

- **Tính năng:** Storefront Settings (Quản lý theme đa cửa hàng, Product Page & Cart Page) (`6.1` trong [FEATURE-MAP.md](../../../FEATURE-MAP.md))
- **Đối tượng sử dụng:** Seller (quản lý danh sách cửa hàng, tạo/áp dụng theme và thiết lập visual trên Admin MakeIt)
- **Trạng thái:** `production` (khung chỉnh sửa hai cột nền tảng) · `ready-for-dev` (danh sách quản lý đa cửa hàng, kho Template, `Save as template`, `Sync store styles`, `Undo`/`Redo`, `Reset`, bộ 4 nhóm Product Page mới và tab Cart Page)
- **Cập nhật:** 2026-12-05
- **Thiết kế Figma:** [Storefront Settings — Admin](https://www.figma.com/design/3XuvY9tydmlYj0jpKh8x1n/Storefront-Settings?node-id=1445-129016&m=dev)

## 1. Overview

Storefront Settings là khu vực thiết lập visual và hành vi hiển thị của MakeIt Widget trên Admin MakeIt. Vì một tài khoản MakeIt có thể kết nối đồng thời nhiều cửa hàng Shopify của Seller để quản lý tập trung tài nguyên và nhân bản Campaign nhanh chóng giữa các cửa hàng, Storefront Settings được xây dựng theo mô hình quản lý theo từng cửa hàng kết hợp hệ thống theme và template dùng lại.

Từ màn hình quản lý cửa hàng, Seller truy cập vào không gian chỉnh sửa trực quan hai cột của từng cửa hàng để thiết lập trọn vẹn trên 2 điểm chạm:
- **Trang sản phẩm (Product Page):** cấu hình 4 nhóm từ tổng quát đến chi tiết gồm thiết lập toàn cục (Global Settings), cách Buyer xem preview (Preview Behavior), UI cho list option và cho từng option (Option Styles) và UI cho các CTA buttons (CTA Button Styles).
- **Trang giỏ hàng (Cart Page):** bật tính năng chỉnh sửa cá nhân hóa ngay tại giỏ hàng, chọn bố cục cửa sổ theo thiết bị, kiểm chứng vị trí đặt nút và tùy chỉnh nhãn chữ.

**Phạm vi triển khai:**
- [x] Khung chỉnh sửa hai cột kiểu Theme Editor có chuyển đổi xem trước Desktop/Mobile, bảo vệ rời trang khi chưa lưu và lưu cấu hình theo cửa hàng.
- [x] Màn hình danh sách cửa hàng đã kết nối hỗ trợ tìm kiếm, sắp xếp, trạng thái trống dẫn tới kết nối cửa hàng đầu tiên và các thao tác chỉnh sửa hoặc xem nhanh cho từng cửa hàng.
- [x] Hệ thống quản lý theme/template tái sử dụng giữa nhiều cửa hàng: chọn áp dụng mẫu có sẵn hoặc mẫu tự tạo, lưu bộ thiết lập hiện tại thành mẫu mới, đồng bộ tự động phong cách từ theme cửa hàng gốc, hoàn tác/làm lại và khôi phục mặc định.
- [x] Trọn bộ 4 nhóm thiết lập chi tiết trên tab Trang sản phẩm ([product-page/product-spec.md](product-page/product-spec.md)).
- [x] Thiết lập bật mở rộng và kiểm chứng điểm gắn nút trên tab Trang giỏ hàng ([cart-page/product-spec.md](cart-page/product-spec.md)).

## 2. Context & Usecases

Seller vận hành nhiều cửa hàng ngách trên Shopify (ví dụ một cửa hàng quà tặng gia đình tông pastel mềm mại và một cửa hàng phụ kiện phong cách tối giản đậm nét) đều quản lý chung tài nguyên và Campaign trong một tài khoản MakeIt. Nếu không thể cấu hình theme riêng cho từng cửa hàng và lưu mẫu tái sử dụng, mỗi lần mở cửa hàng mới Seller sẽ phải lặp lại hàng chục thao tác chỉnh màu, phông chữ và nút bấm.

Các tình huống sử dụng chính:
- **Chọn đúng cửa hàng cần tùy biến giao diện:** Seller vào Storefront Settings, tìm cửa hàng mục tiêu trong danh sách các cửa hàng đã kết nối, bấm chỉnh sửa để mở không gian thiết lập riêng của cửa hàng đó hoặc bấm xem nhanh để kiểm tra giao diện hiện hành.
- **Khởi đầu siêu nhanh bằng mẫu giao diện hoặc đồng bộ trực tiếp từ cửa hàng Shopify:** Thay vì chỉnh từng màu từ đầu, Seller mở danh sách mẫu giao diện có sẵn (như Minimal, Soft Bloom, Bold) để áp dụng ngay, hoặc bấm đồng bộ phong cách từ cửa hàng gốc để MakeIt tự kéo màu sắc và phông chữ chủ đạo của theme Shopify vào Widget.
- **Đóng gói chuẩn nhận diện thương hiệu thành template riêng cho các cửa hàng cùng hệ thống:** Sau khi hoàn thiện một bộ thiết lập ưng ý cho cửa hàng đầu tiên, Seller bấm lưu làm template mới rồi mở cửa hàng thứ hai và áp dụng chỉ bằng một cú bấm.

## 3. Expected Results

Sau khi sử dụng Storefront Settings, Seller đạt được:
- **Quản lý giao diện tập trung cho toàn bộ hệ thống cửa hàng:**
  - **Độc lập từng cửa hàng:** mỗi cửa hàng giữ bộ cấu hình Product Page và Cart Page riêng phù hợp đúng tệp khách hàng và theme Shopify của cửa hàng đó.
  - **Tái sử dụng linh hoạt:** lưu và áp dụng nhanh template giao diện giữa nhiều cửa hàng trong cùng tài khoản MakeIt.
- **Thiết lập nhanh, trực quan và an toàn trước khi lưu:**
  - **Khởi tạo trong vài giây:** áp dụng template có sẵn hoặc đồng bộ tự động phong cách từ cửa hàng Shopify chỉ với 1 nút bấm.
  - **Chỉnh sửa không lo hỏng:** hỗ trợ hoàn tác/làm lại từng bước, khôi phục về mặc định, kiểm tra chéo Desktop/Mobile và cảnh báo rõ nếu rời trang khi chưa lưu.

## 4. Userflows

### 4.1 Điểm vào quản lý danh sách cửa hàng (`Entry`) & Không gian chỉnh sửa

| Danh sách cửa hàng đã kết nối (`Storefront settings`) | Trạng thái chưa có cửa hàng (`Empty state`) | Không gian chỉnh sửa cửa hàng (`Product page \| Cart page`) |
|---|---|---|
| ![Danh sách cửa hàng có tìm kiếm, sắp xếp, nút Edit và Preview](images/01-store-list.png) | ![Trạng thái trống No stores yet kèm nút Add store](images/02-store-list-empty.png) | ![Không gian chỉnh sửa 2 cột với menu 4 nhóm Product page và thanh công cụ trên cùng](images/03-product-page-menu.png) |
| Hiển thị bảng các cửa hàng Shopify đã kết nối gồm tên cửa hàng (`Store`), ngày sửa gần nhất (`Date modified`) và 2 nút thao tác `Edit` / `Preview`, kèm ô tìm kiếm (`Search stores...`) và bộ lọc sắp xếp (`Sort by`). | Khi tài khoản chưa kết nối cửa hàng nào, hiển thị thông báo trống (`No stores yet...`) kèm nút thêm cửa hàng (`Add store`) để dẫn Seller kết nối cửa hàng đầu tiên. | Bấm `Edit` mở trình chỉnh sửa của cửa hàng đang chọn: thanh trên cùng hiển thị tên cửa hàng, chuyển 2 điểm chạm (`Product page \| Cart page`) và nút `Save`; thanh công cụ dưới gồm chọn `Template`, `Undo`/`Redo`, `Sync store styles`, `Reset`, `Save as template` và chuyển `Desktop \| Mobile`. |

### 4.2 Quản lý Template & Đồng bộ phong cách cửa hàng (`Apply`, `Save`, `Sync`)

| Chọn & áp dụng mẫu (`Apply template`) | Lưu cấu hình hiện tại (`Save as template`) | Đồng bộ phong cách từ cửa hàng (`Sync store styles`) |
|---|---|---|
| ![Dropdown Template hiển thị thẻ xem trước các mẫu Minimal, Soft Bloom, Bold](images/04-apply-template.png) | ![Hộp thoại Save as template đặt tên mẫu mới](images/05-save-as-template.png) | ![Thông báo Store style synced successfully khi đồng bộ phong cách từ cửa hàng](images/06-sync-store-styles.png) |
| Bấm ô chọn mẫu góc trái trên (`Default template`) để tìm kiếm và chọn áp dụng mẫu có sẵn (`Minimal`, `Soft Bloom`, `Bold`, ...) hoặc các mẫu Seller tự lưu; mỗi thẻ hiển thị trước phông chữ, bảng màu, nút, ô nhập, swatch và khung cá nhân hóa. | Bấm lưu mẫu (`Save as template`) để mở hộp thoại nhập tên mẫu (ví dụ `e.g MakeIt Template`), bấm `Save` để lưu lại dùng cho các cửa hàng khác và nhận thông báo thành công (`Template saved successfully`). | Bấm đồng bộ từ cửa hàng (`Sync store styles`) để hệ thống tự lấy phong cách chủ đạo từ theme Shopify của cửa hàng hiện tại áp vào bộ thiết lập, kèm thông báo xác nhận (`Store style synced successfully`). |

## 5. Business Rules & Data

### 5.1 Quản lý đa cửa hàng & thanh công cụ chung của Editor
- **Phạm vi dữ liệu theo cửa hàng:** mỗi dòng trong danh sách `Storefront settings` tương ứng với `1` cửa hàng Shopify đã kết nối trong tài khoản MakeIt và lưu riêng 1 cấu hình `Product page` cùng 1 cấu hình `Cart page`.
- **Phạm vi kho `Template`:** các mẫu giao diện do hệ thống cung cấp (`Minimal`, `Soft Bloom`, `Bold`, ...) và các mẫu do Seller lưu qua `Save as template` được dùng chung ở cấp tài khoản MakeIt để áp dụng nhanh cho mọi cửa hàng đã kết nối.
- **Các công cụ trên thanh đầu khung xem trước:**
  - `Template` dropdown: chọn áp dụng nhanh một bộ thiết lập vào bản nháp hiện tại của cửa hàng (hỗ trợ tìm kiếm theo tên mẫu; chưa ghi đè lên Storefront thật cho tới khi Seller bấm `Save`).
  - `Undo` / `Redo`: hoàn tác hoặc làm lại từng bước chỉnh sửa trong phiên đang mở.
  - `Sync store styles`: kéo bộ màu sắc và kiểu chữ chủ đạo từ theme đang xuất bản của cửa hàng Shopify hiện tại để áp nhanh vào bản nháp (hiển thị toast `Store style synced successfully`).
  - `Reset`: đưa bản nháp hiện tại về trạng thái mặc định của template đang dùng.
  - `Save as template`: đóng gói toàn bộ bộ thiết lập visual hiện tại thành một mẫu đặt tên riêng (khóa nút `Save` trong hộp thoại khi tên trống; lưu thành công hiển thị toast `Template saved successfully`).
  - `Desktop` / `Mobile` toggle: chuyển nhanh khung xem trước bên phải giữa kích thước màn hình máy tính và điện thoại.

### 5.2 Bảo vệ bản nháp & trạng thái lưu
- **Giữ bản nháp độc lập giữa 2 điểm chạm:** chuyển qua lại giữa tab `Product page` và tab `Cart page` giữ nguyên các chỉnh sửa đang làm dở của cả hai tab.
- **Bảo vệ rời trang chưa lưu (`Unsaved changes guard`):** nếu bản nháp có thay đổi chưa lưu mà Seller bấm nút quay lại (`<`), dùng điều hướng quay lại của trình duyệt hoặc đóng tab, hệ thống bật hộp thoại xác nhận rời trang.
- **Trạng thái nút `Save`:** chỉ bật khi có thay đổi hợp lệ chưa lưu (khóa khi có trường bắt buộc bị thiếu hoặc lỗi xác thực như thiếu `CSS selector` ở chế độ định vị thủ công hoặc chưa đạt `Validate` ở tab `Cart page`).
- **Hiệu ứng làm nổi bật (`Hover Highlight`):** di chuột vào từng mục thiết lập ở cột trái làm nổi bật vùng thành phần tương ứng trên khung xem trước bên phải.

## 6. Decisions

| Chủ đề | Quyết định |
|---|---|
| Điểm vào theo danh sách đa cửa hàng | Bắt đầu từ màn hình danh sách các Store đã kết nối trong tài khoản MakeIt (`Edit` / `Preview`) để mỗi Store có cấu hình theme độc lập và vẫn dễ tái sử dụng qua `Template`. |
| Chia 2 điểm chạm trên thanh tab chính | Thanh trên cùng của Editor chuyển trực tiếp giữa 2 điểm chạm: `Product page` và `Cart page`, giữ độc lập bản nháp khi chuyển đổi. |
| Kho `Template` & `Sync store styles` | Hỗ trợ đồng thời 3 cách khởi tạo giao diện cho từng Store: chọn `Template` có sẵn/tự lưu, kéo phong cách trực tiếp từ cửa hàng Shopify qua `Sync store styles` hoặc tự tinh chỉnh chi tiết. |
| 4 nhóm cấu hình Product Page | Chuẩn hóa đúng 4 nhóm ở cột trái `Product page`: `Global setting`, `Preview behavior`, `Option styles`, `CTA button styles`. |

## 7. References

- **Đặc tả chi tiết 2 điểm chạm trên Admin:** [6.1.1 Thiết lập Product Page](product-page/product-spec.md) · [6.1.2 Thiết lập Cart Page](cart-page/product-spec.md)
- **Mảng đối ứng trên Storefront thực tế:** [6.2 Tổng quan Storefront Widget](../widget/overview.md) · [6.2.1 Product Page Widget](../widget/product-page/product-spec.md) · [6.2.2 Cart Page Editing](../widget/cart-page/product-spec.md)
- **Tài liệu nền tảng:** [Tổng quan Storefront](../overview.md) · [FEATURE-MAP.md](../../../FEATURE-MAP.md) · [Multi-Store Connection](../../store-setup/multi-store-sync/product-spec.md)
