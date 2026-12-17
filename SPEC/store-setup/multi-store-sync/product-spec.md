# Đặc tả sản phẩm — Multi-Store Connection & Resource Sync

- **Tính năng:** Multi-Store Connection & Resource Sync (`1.5` trong [FEATURE-MAP.md](../../../FEATURE-MAP.md))
- **Đối tượng sử dụng:** Seller đa cửa hàng (Chủ shop), Designer, Nhân sự vận hành và Fulfillment
- **Trạng thái:** `ready-for-dev`
- **Cập nhật:** 2026-12-06
- **Thiết kế Figma:** Chờ thiết kế UI hoàn chỉnh (kế thừa trải nghiệm quản lý đa cửa hàng đồng bộ cùng [Storefront Settings](../../storefront/settings/overview.md))

## 1. Overview

Multi-Store Connection & Resource Sync cho phép một tài khoản MakeIt kết nối và vận hành đồng thời nhiều cửa hàng Shopify. Toàn bộ kho tài nguyên thiết kế (Assets, Artwork, Mockup, Campaign, Option Set) được chia sẻ tự động ở cấp tài khoản để Seller thiết kế một lần và mở bán trên mọi cửa hàng, trong khi việc liên kết sản phẩm Shopify, cài đặt riêng và định tuyến Fulfillment vẫn tách biệt sạch sẽ theo từng cửa hàng.

**Phạm vi triển khai:**
- [x] **Kết nối nhiều cửa hàng vào một tài khoản (`1 Account : N Stores`):** Cho phép cài đặt MakeIt trên nhiều cửa hàng Shopify và gắn vào cùng một tài khoản MakeIt duy nhất mà không phải trả nhiều gói cước riêng lẻ cho Seller.
- [x] **Chia sẻ tài nguyên thiết kế dùng chung:** Tự động dùng chung kho Asset Libraries, Artwork, Mockup, Campaign và Option Set giữa toàn bộ cửa hàng đã kết nối cho Seller và Designer.
- [x] **Liên kết Campaign theo từng cửa hàng:** Cho phép gắn một Campaign với một hoặc nhiều sản phẩm Shopify có sẵn trên một hoặc nhiều cửa hàng kèm ánh xạ Variant riêng cho từng sản phẩm (MakeIt không tạo hoặc quản lý sản phẩm gốc của Shopify) cho Seller.
- [x] **Đồng bộ tức thì khi chỉnh sửa Campaign:** Khi chỉnh sửa Artwork hoặc Campaign, Live Preview trên mọi sản phẩm đã liên kết ở tất cả các cửa hàng tự động cập nhật theo thời gian thực mà không phải xuất bản lại thủ công cho Seller.
- [x] **Quản lý đơn hàng hợp nhất kèm lọc theo cửa hàng:** Hiển thị tập trung đơn hàng cá nhân hóa từ tất cả các cửa hàng trong một danh sách duy nhất, gắn nhãn cửa hàng và hỗ trợ lọc hoặc tải Printfile hàng loạt cho nhân sự Fulfillment.

## 2. Context & Usecases

Các đội ngũ POD quy mô vừa và lớn thường vận hành đồng thời nhiều cửa hàng Shopify theo thị trường (Mỹ, châu Âu, Canada), theo thương hiệu ngách (quà tặng gia đình, quà tặng thú cưng) hoặc có riêng một cửa hàng thử nghiệm trước khi đẩy ra cửa hàng chính. Nếu mỗi cửa hàng phải dùng một tài khoản riêng, Seller vừa tốn nhiều lần chi phí gói cước, vừa phải dựng lại thiết kế lặp đi lặp lại, dễ bỏ sót cập nhật khi sửa mẫu và dễ sót đơn hàng khi phải chuyển qua lại nhiều bảng điều khiển.

Các tình huống sử dụng chính:
- **Mở rộng sang cửa hàng thị trường mới trong vài phút:** Seller đang bán tốt ở cửa hàng Mỹ và mở thêm cửa hàng châu Âu; sau khi cài MakeIt lên cửa hàng mới và xác nhận gắn vào tài khoản hiện tại, toàn bộ kho Artwork, Assets và Campaign sẵn sàng dùng ngay lập tức.
- **Đưa một Campaign bán chạy lên nhiều cửa hàng với Variant riêng:** Seller mở Campaign sẵn có, chọn hai cửa hàng đích, chọn các sản phẩm Shopify tương ứng trên mỗi cửa hàng và ánh xạ đúng Variant được cá nhân hóa cho từng cửa hàng do danh mục kích cỡ hoặc màu sắc giữa các thị trường khác nhau.
- **Sửa thiết kế một lần, cập nhật đồng loạt mọi cửa hàng:** Designer đổi font chữ hoặc bổ sung hình minh họa mới vào Artwork rồi lưu Campaign; Buyer trên cả ba cửa hàng đã liên kết đều thấy Live Preview mới ngay lập tức mà không ảnh hưởng tới các đơn hàng đã đặt trước đó.
- **Vận hành đơn hàng tập trung không sót đơn:** Nhân sự Fulfillment mở một màn hình đơn hàng duy nhất, thấy đơn từ tất cả cửa hàng kèm nhãn nhận diện rõ ràng, lọc riêng từng cửa hàng khi cần đối soát và tải Printfile hàng loạt mà không cần đăng xuất chuyển tài khoản.

## 3. Expected Results

Sau khi sử dụng Multi-Store Connection & Resource Sync, đội ngũ Seller có được:
- **Thiết kế một lần, bán ở mọi cửa hàng:**
  - **Rút ngắn thời gian dựng cửa hàng mới:** Không phải nhân bản thủ công Assets, Artwork, Mockup hay Option Set khi mở thêm cửa hàng.
  - **Đồng bộ nhất quán không cần re-publish:** Mọi chỉnh sửa trên Campaign tự động phản ánh ra toàn bộ cửa hàng đã liên kết, giảm tối đa rủi ro lệch bản in giữa các shop.
- **Tối ưu chi phí khi mở rộng quy mô:**
  - **Một gói cước cho nhiều cửa hàng Shopify:** Không bị nhân chi phí thuê bao theo từng cửa hàng trên cùng nền tảng.
  - **Gộp sản lượng tính bậc phí tốt hơn:** Tổng sản lượng cá nhân hóa của tất cả cửa hàng trong tài khoản được gộp chung để nhanh đạt các bậc đơn giá thấp hơn.
- **Kiểm soát vận hành tập trung nhưng không lẫn ngữ cảnh:** Dễ dàng nhìn toàn cảnh đơn hàng đa cửa hàng trong một nơi, đồng thời vẫn giữ ranh giới chặt chẽ cho danh mục sản phẩm, cài đặt giao diện Storefront và định tuyến Fulfillment của riêng từng cửa hàng.

## 4. Userflows

*(Chưa có màn hình thiết kế UI hoàn chỉnh trên Figma cho toàn bộ luồng Multi-Store Sync; các bảng dưới đây mô tả luồng thao tác chuẩn để Design và Engineering đồng bộ triển khai.)*

### 4.1 Kết nối cửa hàng Shopify mới vào tài khoản hiện tại

| Bước 1: Khởi tạo kết nối cửa hàng mới | Bước 2: Cài đặt và xác thực trên Shopify | Bước 3: Gắn vào tài khoản và sẵn sàng dùng tài nguyên |
|---|---|---|
| Từ bộ chuyển đổi cửa hàng (`Store switcher`) hoặc màn hình quản lý cửa hàng (`Store Manager`), Seller chọn thêm cửa hàng mới (`Connect New Store`) để mở hướng dẫn cài đặt, mở Shopify App Store hoặc sao chép liên kết cài đặt gửi cho thành viên trong đội. | Trên cửa hàng Shopify mới, Seller cài đặt ứng dụng MakeIt và chấp thuận quyền kết nối qua Shopify OAuth. | MakeIt phát hiện phiên đăng nhập hiện có và hỏi xác nhận gắn cửa hàng mới vào tài khoản đang dùng (hoặc yêu cầu đăng nhập nếu chưa mở phiên). Sau khi xác nhận, cửa hàng mới xuất hiện trong danh sách, toàn bộ tài nguyên thiết kế dùng chung sẵn sàng ngay lập tức. Nếu cửa hàng đó đã gắn với tài khoản MakeIt khác, hệ thống báo lỗi từ chối gắn trùng. |

### 4.2 Liên kết một Campaign với sản phẩm trên một hoặc nhiều cửa hàng

| Bước 1: Chọn cửa hàng đích | Bước 2: Chọn sản phẩm và ánh xạ Variant | Bước 3: Xác nhận và kích hoạt đồng loạt |
|---|---|---|
| Trong chi tiết Campaign, Seller bấm liên kết sản phẩm (`Link to Products`). Nếu tài khoản chỉ có 1 cửa hàng, hệ thống bỏ qua bước chọn shop; nếu có từ 2 cửa hàng trở lên, Seller chọn một hoặc nhiều cửa hàng đích. | Với từng cửa hàng đã chọn, Seller tìm và chọn trong danh sách sản phẩm Shopify hiện có (những sản phẩm đã gắn sẵn sẽ hiển thị trạng thái đã liên kết), chọn sản phẩm cần gắn và thiết lập ánh xạ Variant riêng (cùng tùy chọn ghi đè Option Set nếu cần). | Hệ thống hiển thị bước xác nhận nêu rõ tổng số sản phẩm trên từng cửa hàng để tránh gắn nhầm. Khi xác nhận, hệ thống chạy liên kết theo từng cửa hàng, báo tiến độ và kết quả chi tiết (kèm cảnh báo nếu có Variant không khớp để Seller ánh xạ lại). |

### 4.3 Sửa Campaign tự động đồng bộ và quản lý đơn hàng hợp nhất

| Luồng 1: Chỉnh sửa Campaign tự động đồng bộ | Luồng 2: Theo dõi đơn hàng hợp nhất đa cửa hàng | Luồng 3: Xử lý ngắt kết nối hoặc sản phẩm bị xóa |
|---|---|---|
| Seller chỉnh sửa Artwork hoặc cấu hình Campaign rồi lưu. Vì Storefront Widget đọc dữ liệu trực tiếp từ MakeIt, mọi sản phẩm đã liên kết ở tất cả các cửa hàng tự động hiển thị phiên bản mới ngay lập tức (chỉ hỏi xác nhận bổ sung nếu thay đổi kích thước vùng in hoặc định dạng xuất có nguy cơ ảnh hưởng sản xuất). | Khi mở trang đơn hàng (`Orders`), mặc định hiển thị đơn từ tất cả cửa hàng (`All Stores`) kèm nhãn cửa hàng trên từng dòng. Nhân sự Fulfillment lọc theo một hoặc nhiều cửa hàng, lọc theo thời gian hoặc trạng thái Printfile và tải file lẻ hoặc nén ZIP hàng loạt. | Nếu một sản phẩm bị xóa trên Shopify, liên kết tương ứng chuyển sang trạng thái lỗi (`Broken`) và phát cảnh báo để Seller biết, tránh phát sinh đơn lỗi. Nếu Seller gỡ cài đặt hoặc ngắt kết nối một cửa hàng, chỉ cửa hàng đó bị ngắt, các cửa hàng còn lại hoạt động bình thường, tài nguyên dùng chung vẫn nguyên vẹn và lịch sử đơn hàng của cửa hàng cũ vẫn được giữ ở chế độ chỉ đọc. |

## 5. Business Rules & Data

### 5.1 Ma trận phạm vi tài nguyên (`Global Shared` vs `Per-Store`)

| Tài nguyên / Cấu hình | Phạm vi | Quy tắc hoạt động |
|---|---|---|
| Asset Libraries (`Clipart`, `Vector`, `Font`, `Pattern`, `Color`, `Character`) | Dùng chung toàn tài khoản (`Global`) | Tạo hoặc cập nhật một lần, dùng được ngay trên tất cả cửa hàng thuộc tài khoản. |
| Artwork, Layout, Mockup, Campaign, Option Set | Dùng chung toàn tài khoản (`Global`) | Không bị tách biệt khi Seller chuyển cửa hàng trên `Store switcher`. |
| Liên kết `Campaign → Shopify Product` và ánh xạ Variant | Riêng từng cửa hàng (`Per-Store`) | Mỗi cửa hàng có danh mục và mã sản phẩm Shopify độc lập; một Campaign có thể gắn nhiều sản phẩm trong cùng một shop hoặc xuyên nhiều shop. Không tự động gắn toàn bộ sản phẩm trong v1. |
| Trạng thái cài đặt app và kích hoạt Widget trên theme | Riêng từng cửa hàng (`Per-Store`) | Shopify yêu cầu cài app qua OAuth và bật Widget riêng trên từng cửa hàng. |
| Cấu hình Storefront Settings (`UIUX`, màu sắc, ngôn ngữ, preview) | Mặc định toàn tài khoản, cho phép ghi đè riêng từng cửa hàng | Khớp với mô hình quản lý đa cửa hàng và template tại [SPEC/storefront/settings/overview.md](../../storefront/settings/overview.md). |
| Cấu hình kỹ thuật cấp cửa hàng (email thông báo, Printfile Output, định tuyến Fulfillment) | Riêng từng cửa hàng (`Per-Store`) | Mỗi cửa hàng có thể định tuyến đơn hàng sang xưởng in hoặc cấu hình đầu ra khác nhau. |
| Khóa API đối tác Fulfillment (`POD Providers`) | Dùng chung toàn tài khoản (`Global`) | Thiết lập một bộ khóa API chung, định tuyến xưởng xử lý riêng theo từng cửa hàng. |
| Đơn hàng (`Orders`) | Hợp nhất toàn tài khoản kèm bộ lọc từng cửa hàng (`Unified + Filter`) | Mặc định xem tất cả cửa hàng để tránh sót đơn; cho phép lọc theo từng cửa hàng. |
| Gói cước và sản lượng tính phí (`Subscription & Usage`) | Toàn tài khoản (`Account-level`) | Một gói cước bao phủ nhiều cửa hàng Shopify trong cùng tài khoản và gộp chung sản lượng tính bậc phí (tránh gắn gói cước chết vào một cửa hàng duy nhất gây rủi ro đứt dịch vụ khi đóng shop đó). |
| Thành viên nhóm (`Team members`) | Toàn tài khoản (`Global` trong v1) | Phân quyền theo vai trò chung ở cấp tài khoản trong giai đoạn 1. |

### 5.2 Ranh giới với Shopify và đồng bộ dữ liệu

- **Không quản lý sản phẩm gốc của Shopify:** MakeIt chỉ liên kết Campaign với các `Shopify Product` đã tồn tại trên từng cửa hàng, không tạo mới hoặc đồng bộ danh mục sản phẩm gốc giữa các cửa hàng Shopify.
- **Bảo toàn đơn hàng lịch sử khi sửa Campaign:** Việc chỉnh sửa Campaign chỉ áp dụng cho trải nghiệm Live Preview và các đơn hàng phát sinh sau thời điểm lưu; mọi đơn hàng đã đặt trước đó giữ nguyên dữ liệu cá nhân hóa và Printfile của bản đã mua.
- **Giám sát lỗi đồng bộ chủ động:** Hệ thống lắng nghe sự kiện gỡ ứng dụng, xóa cửa hàng và thay đổi/xóa sản phẩm từ Shopify để cập nhật trạng thái liên kết (`Live`, `Warning`, `Broken`, `Disconnected`) và thông báo cho Seller thay vì để lỗi âm thầm.
- **Hành vi chuyển cửa hàng (`Store switcher`):** Việc đổi ngữ cảnh cửa hàng chỉ lọc hiển thị các dữ liệu gắn với cửa hàng đó (sản phẩm đã liên kết, cài đặt cửa hàng, đơn hàng khi lọc), tuyệt đối không làm thay đổi cài đặt hay mất dữ liệu thiết kế đang dùng chung.

## 6. Decisions

| Chủ đề | Quyết định |
|---|---|
| Kiến trúc `1 Account : N Stores` | Một tài khoản MakeIt kết nối nhiều cửa hàng Shopify và chia sẻ tự động Assets, Artwork, Mockup, Campaign, Option Set giữa tất cả cửa hàng. |
| Ranh giới liên kết sản phẩm theo từng cửa hàng | MakeIt chỉ liên kết Campaign với `Shopify Product` có sẵn riêng trên từng cửa hàng kèm xác nhận và ánh xạ Variant độc lập; không tạo hay quản lý sản phẩm gốc Shopify. |
| Tự động đồng bộ khi chỉnh sửa Campaign | Chỉnh sửa Campaign tự cập nhật Live Preview trên toàn bộ sản phẩm đã liên kết ở mọi cửa hàng mà không cần bước re-publish thủ công; chỉ hỏi xác nhận khi thay đổi thông số vùng in hoặc định dạng xuất ảnh hưởng sản xuất. |
| Hợp nhất đơn hàng và gói cước cấp tài khoản | Danh sách đơn hàng mặc định hợp nhất toàn bộ cửa hàng kèm bộ lọc cửa hàng; một gói cước bao phủ nhiều cửa hàng Shopify và gộp sản lượng chung bậc phí (mở rộng đa nền tảng như Etsy/WooCommerce sẽ tính theo nền tảng ở giai đoạn sau). |
| Hạng mục cần xác nhận chi tiết trước khi mở rộng | (1) Chế độ `All Stores` trên `Store switcher` áp dụng mặc định cho `Orders` và tổng quan, còn `Linked Products` bắt buộc chọn cửa hàng cụ thể; (2) Hộp thoại xác nhận liệt kê danh sách cửa hàng/sản phẩm bị ảnh hưởng khi xóa Campaign đang gắn nhiều cửa hàng; (3) Gắn nhãn cửa hàng thử nghiệm (`Development / Staging store`); (4) Phân quyền thành viên theo từng cửa hàng, gắn hàng loạt tất cả cửa hàng 1 lần bấm và phân tích so sánh hiệu suất giữa các cửa hàng để dành cho giai đoạn sau. |

## 7. References

- **Tài liệu nghiên cứu trong thư mục:** [Multi-Store Sync & Management (Research)](./research/MULTI-STORE-SYNC-SPEC.md)
- **Tài liệu cùng phân hệ:** [Tổng quan Store Setup](../overview.md) · [Subscription & Billing](../billing-and-pricing/product-spec.md) · [Settings](../general-settings/product-spec.md)
- **Phân hệ liên quan:** [Storefront Settings — Quản lý đa cửa hàng](../../storefront/settings/overview.md) · [Step 2: Shopify Products & Variant Linking](../../campaign/step2/product-spec.md) · [Orders & Printfile Fulfillment](../../orders/product-spec.md)
- **Tài liệu nền tảng:** [PRODUCT.md](../../../PRODUCT.md) · [FEATURE-MAP.md](../../../FEATURE-MAP.md) · [CONTEXT.md](../../../CONTEXT.md) · [DOMAIN-MODEL.md](../../../DOMAIN-MODEL.md)
