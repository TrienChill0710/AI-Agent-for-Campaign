# Đặc tả sản phẩm — Settings (Cài đặt cấp cửa hàng)

- **Tính năng:** Settings (`1.3` trong [FEATURE-MAP.md](../../../FEATURE-MAP.md))
- **Đối tượng sử dụng:** Seller (Chủ cửa hàng), Nhân sự vận hành và Fulfillment, Developer
- **Trạng thái:** `ready-for-dev`
- **Cập nhật:** 2026-12-06
- **Thiết kế Figma:** [Storefront Settings — Printfile output & Developer Settings](https://www.figma.com/design/3XuvY9tydmlYj0jpKh8x1n/Storefront-Settings)

## 1. Overview

Settings là trung tâm thiết lập các cấu hình kỹ thuật và vận hành dùng chung ở cấp cửa hàng, tách biệt hoàn toàn với khu vực tùy biến UIUX của Storefront Widget (thuộc [SPEC/storefront/settings/overview.md](../../storefront/settings/overview.md)). Tính năng giúp Seller cấu hình một lần các thông số mặc định cho đầu ra Printfile, kết nối đối tác Fulfillment và nền tảng thương mại điện tử, chèn mã tùy chỉnh nâng cao an toàn và quản lý quy tắc kế thừa xuống từng Campaign.

**Phạm vi triển khai:**
- [x] **Printfile Output:** Cấu hình mặc định cấp cửa hàng cho định dạng file in, độ phân giải, vùng bù xén, dấu cắt xén và hệ màu kèm khung xem minh họa trực quan cho Seller và đội Fulfillment.
- [x] **Integrations:** Kết nối API với các đối tác sản xuất Fulfillment (POD Providers) và các nền tảng thương mại điện tử để tự động hóa luồng đẩy đơn hàng cho Seller.
- [x] **Developer Settings:** Cho phép chèn mã CSS tùy chỉnh, mã JavaScript tùy chỉnh trong môi trường cô lập an toàn và bật tùy chọn nạp script từ theme cửa hàng để tối ưu tốc độ tải cho Developer và Seller nâng cao.
- [x] **Scope Policy:** Áp dụng cơ chế phân tầng quyền ghi đè rõ ràng giữa mặc định cấp cửa hàng, phạm vi cho phép Campaign ghi đè và giới hạn cứng cấp cửa hàng cho toàn hệ thống.

## 2. Context & Usecases

Trong vận hành POD thực tế, mỗi đối tác in ấn yêu cầu định dạng, độ phân giải và hệ màu file in khác nhau; đồng thời nhiều cửa hàng có nhu cầu tích hợp đối tác Fulfillment riêng hoặc tinh chỉnh sâu giao diện và hành vi ngoài bộ thiết lập có sẵn. Nếu không có cấu hình mặc định ở cấp cửa hàng, Seller phải lặp lại cùng một thiết lập ở từng Campaign và dễ gặp lỗi bị xưởng in từ chối file.

Các tình huống sử dụng chính:
- **Chuẩn hóa thông số file in theo xưởng sản xuất:** Nhân sự Fulfillment thiết lập mặc định toàn cửa hàng xuất file in độ phân giải 300 DPI, bật vùng bù xén và chọn hệ màu phù hợp để mọi Campaign mới sinh ra file in đúng chuẩn ngay lập tức mà không cần chuyển đổi thủ công.
- **Kết nối đối tác Fulfillment tự động:** Seller nhập khóa kết nối API của đối tác in đang dùng (như Printify, Printful, ShineOn, Gelato hoặc Merchize) để đơn hàng cá nhân hóa sau khi tạo xong Printfile có thể đẩy thẳng sang xưởng sản xuất.
- **Tinh chỉnh nâng cao bằng mã CSS/JS mà không làm hỏng cửa hàng:** Developer của cửa hàng cần chỉnh một vài chi tiết kiểu dáng đặc thù hoặc bổ sung hành vi tương tác riêng ngoài bộ thiết lập sẵn, đồng thời cần cơ chế cô lập lỗi và tắt nhanh để không ảnh hưởng quy trình thanh toán trên Shopify.
- **Ghi đè ngoại lệ cho một Campaign đặc thù:** Cửa hàng đặt mặc định file in PNG 300 DPI, nhưng một Campaign sản phẩm in khổ lớn cần độ phân giải 150 DPI hoặc định dạng vector riêng; cơ chế Scope Policy cho phép ghi đè đúng tại Campaign đó mà không làm thay đổi mặc định toàn cửa hàng.

## 3. Expected Results

Sau khi sử dụng Settings, Seller và đội vận hành có được:
- **File in đạt chuẩn sản xuất ngay từ đầu:** Giảm tối đa tình trạng xưởng in từ chối Printfile do sai định dạng, thiếu vùng bù xén, sai độ phân giải hoặc lệch hệ màu.
- **Thiết lập một lần, áp dụng xuyên suốt:**
  - **Mặc định thông minh:** Mọi cài đặt đều có giá trị mặc định hợp lý và hoạt động ngay sau khi cài ứng dụng.
  - **Tránh cấu hình mâu thuẫn:** Các tùy chọn phụ thuộc lẫn nhau tự động bật, tắt hoặc hiển thị giải thích rõ ràng khi điều kiện gốc chưa khớp.
- **Linh hoạt mở rộng nhưng vẫn an toàn:**
  - **Kết nối đa đối tác:** Sẵn sàng nối với hệ sinh thái đối tác Fulfillment và các kênh bán hàng phổ biến.
  - **Lối mở an toàn cho Developer:** Cho phép tùy biến sâu bằng CSS/JS và tối ưu hiệu năng tải trang mà vẫn bảo vệ Storefront khỏi lỗi mã nguồn.

## 4. Userflows

### 4.1 Thiết lập thông số đầu ra file in (`Printfile Output`)

| Bước 1: Mở cài đặt đầu ra file in và xem minh họa vùng in | Bước 2: Chọn định dạng file in và các thông số kỹ thuật |
|---|---|
| ![Cài đặt đầu ra file in Printfile Output](images/printfile-output-settings.png) | ![Danh sách chọn định dạng Printfile format](images/printfile-format-dropdown.png) |
| Seller vào mục đầu ra file in (`Printfile Output`). Cột trái hiển thị đầy đủ các nhóm thông số (`Printfile format`, `Printfile DPI`, `Bleed`, `Trim marks`, `Color profile`); khung phải hiển thị hình minh họa trực quan ranh giới vùng bù xén (`Bleed area`), vùng cắt (`Trim area`) và dải thông số tóm tắt ở chân khung. | Seller mở danh sách định dạng (`Printfile format`) để chọn chuẩn xuất file phù hợp với xưởng in, sau đó chọn độ phân giải (`150 DPI` hoặc `300 DPI`), bật hoặc tắt bù xén (`Bleed`), dấu cắt (`Trim marks`) và chọn hệ màu (`sRGB` hoặc `CMYK`), rồi bấm lưu (`Save`). Các tùy chọn không tương thích với định dạng đã chọn sẽ tự động vô hiệu hóa kèm giải thích ngắn gọn. |

### 4.2 Tùy chỉnh nâng cao cho Developer (`Developer Settings`)

| Bước 1: Chèn mã kiểu dáng tùy chỉnh (`Custom CSS`) | Bước 2: Chèn mã hành vi (`Custom JavaScript`) và tối ưu tải script |
|---|---|
| ![Màn hình Developer Settings tab Custom CSS](images/developer-custom-css.png) | ![Màn hình Developer Settings tab Custom JavaScript](images/developer-custom-js.png) |
| Seller hoặc Developer mở mục cài đặt nhà phát triển (`Developer Settings`), chọn mục `Custom CSS` để nhập mã ghi đè giao diện Storefront Widget trong khung soạn thảo bên phải. Nút lưu (`Save`) chỉ kích hoạt khi có thay đổi mới; mã CSS được cô lập trong phạm vi widget để tránh ảnh hưởng phần còn lại của cửa hàng. | Khi cần thêm hành vi đặc thù ngoài Conditional Logic, Developer chuyển sang mục `Custom JavaScript` để nhập mã trong môi trường cô lập an toàn, hoặc bật công tắc nạp script từ theme cửa hàng (`Load scripts from store's theme`) nhằm tối ưu tốc độ hiển thị Storefront. |

### 4.3 Kết nối đối tác Fulfillment và nền tảng thương mại điện tử (`Integrations`)

*(Chưa có màn hình thiết kế hoàn chỉnh trên trang `Integrations` của Figma; luồng dưới đây đặc tả hành vi chuẩn để Design và Engineering triển khai.)*

| Bước 1: Chọn nhóm đối tác cần kết nối | Bước 2: Nhập khóa API và kiểm tra kết nối | Bước 3: Áp dụng cho quy trình đẩy đơn |
|---|---|---|
| Seller mở mục tích hợp (`Integrations`), chọn tab đối tác in ấn (`POD Providers`) hoặc nền tảng bán hàng (`E-commerce Platforms`), tìm kiếm và chọn đối tác mong muốn. | Seller nhập thông tin xác thực hoặc khóa API của đối tác rồi bấm kiểm tra và lưu kết nối. Hệ thống xác thực kết nối theo thời gian thực và báo rõ trạng thái đã kết nối hoặc lý do lỗi khóa. | Sau khi kết nối thành công, đối tác sẵn sàng để nhận đơn hàng kèm Printfile tự động theo cấu hình định tuyến của cửa hàng; Seller có thể tạm ngắt hoặc cập nhật lại khóa API bất cứ lúc nào. |

## 5. Business Rules & Data

### 5.1 Nhóm `Printfile Output`

Thông số `Printfile Output` tác động tới tiến trình dựng Printfile bất đồng bộ ở hậu kỳ ([SPEC/orders/product-spec.md](../../orders/product-spec.md)), không ảnh hưởng trực tiếp tới tốc độ hiển thị Live Preview trên Storefront.

| Cài đặt (nhãn UI) | Các giá trị hỗ trợ | Mặc định | Phạm vi áp dụng | Quy tắc phụ thuộc và kiểm tra hợp lệ |
|---|---|---|---|---|
| `Printfile format` | Giai đoạn đầu trên thiết kế: `PNG`, `EPS`; lộ trình mở rộng theo năng lực pipeline: `JPG`, `PDF`, `AI`, `DXF`, `OFM`, `EMB` | `PNG` | `Store default` (cho phép ghi đè theo Campaign/Artwork) | Chỉ hiển thị các định dạng đã được pipeline xuất file hỗ trợ ổn định. Thay đổi định dạng sẽ tự động cập nhật trạng thái khả dụng của `Bleed`, `Trim marks` và `Color profile`. |
| `Printfile DPI` | `150 DPI` (`Smaller file`), `300 DPI` (`Recommended for print`), tùy chọn `Custom` khi pipeline hỗ trợ | `300 DPI` | `Store default` | Thanh tóm tắt dưới khung minh họa phải đồng bộ tức thì theo giá trị DPI, định dạng và hệ màu đang chọn. |
| `Bleed` | Bật / Tắt (`Extend artwork beyond the trim edge.`) | `ON` | `Store default` | Tự động vô hiệu hóa kèm thông báo giải thích nếu `Printfile format` đang chọn không hỗ trợ vùng bù xén. |
| `Trim marks` | Bật / Tắt (`Add guides showing where the artwork will be cut.`) | `OFF` | `Store default` | Tự động vô hiệu hóa nếu `Printfile format` đang chọn không hỗ trợ dấu cắt xén. |
| `Color profile` | `sRGB`, `CMYK` | `sRGB` | `Store default` | Chế độ `CMYK` chỉ bật khi định dạng xuất và pipeline hỗ trợ (ưu tiên các định dạng vector/in ấn chuyên dụng); nếu chọn định dạng chỉ hỗ trợ `sRGB`, tự động khóa `CMYK` kèm lý do. |

### 5.2 Nhóm `Integrations`

- **Đối tác sản xuất Fulfillment (`POD Providers`):** Hỗ trợ cấu hình khóa API riêng cho từng đối tác trong danh mục 21 nhà cung cấp phổ biến:
  - BurgerPrints, Casestry, Completeful, CustomCat, Digital on Demand, Gearment, Gelato, Gooten, JetPrint, Merchize, MerchOne, Monjo, PixPOD, Posterflow, Printbelle, Printed Simply, Printful, Printify, ShineOn, Teelaunch, The Full Color Company.
- **Nền tảng thương mại điện tử (`E-commerce Platforms`):**
  - **Tích hợp tự động:** Shopify (ưu tiên giai đoạn đầu), định hướng mở rộng sang Etsy và WooCommerce.
  - **Danh mục mở rộng:** BigCommerce, Magento 2, Walmart DSV, Wix, Amazon (app), Custom/Others API.
- **Bảo mật thông tin kết nối:** Khóa API và mã xác thực của đối tác phải được mã hóa khi lưu trữ, ẩn ký tự nhạy cảm trên giao diện sau khi lưu và không lộ ra phía Storefront của Buyer.

### 5.3 Nhóm `Developer Settings`

| Cài đặt (nhãn UI) | Hành vi và mục đích | Mặc định | Phạm vi áp dụng | Quy tắc an toàn và khôi phục |
|---|---|---|---|---|
| `Custom CSS` | Khung soạn thảo mã (monospace, tô màu cú pháp) để chèn luật CSS tùy biến giao diện widget ngoài bộ thiết lập sẵn (`Storefront Settings`). | Trống | `Store guardrail` (chỉ chủ cửa hàng) | Cô lập phạm vi selector trong container của MakeIt Widget; kiểm tra cú pháp cơ bản trước khi lưu; có cơ chế tắt nhanh (safe mode) nếu mã gây vỡ bố cục. |
| `Custom JavaScript` | Khung soạn thảo mã để bổ sung hành vi tương tác tùy chỉnh trên trang sản phẩm cá nhân hóa. Khuyến nghị dùng Conditional Logic trước và chỉ dùng JS như phương án sau cùng. | Trống | `Store guardrail` (chỉ chủ cửa hàng) | Chạy trong ngữ cảnh cô lập, bắt lỗi runtime an toàn để tuyệt đối không làm hỏng nút thêm giỏ hàng hoặc luồng thanh toán của Shopify Storefront; có nút tắt nhanh khi xảy ra sự cố. |
| `Load scripts from store's theme` | Công tắc bật/tắt cơ chế nạp script từ theme hoặc app block của cửa hàng thay vì nạp động từ xa nhằm tối ưu tốc độ tải trang. | `OFF` | `Store default` | Yêu cầu theme cửa hàng tương thích app block; nếu theme chưa hỗ trợ hoặc không phát hiện tệp script hợp lệ, hệ thống tự động lùi về cơ chế nạp động chuẩn và tránh nạp trùng lặp hai lần. |

### 5.4 Chính sách phạm vi và phụ thuộc (`Scope Policy` & `Dependencies`)

Mọi cài đặt cấp cửa hàng đều thuộc một trong ba mức phạm vi và hiển thị nhãn trạng thái rõ ràng (`Default` khi chưa chỉnh sửa, kèm nhãn phạm vi khi Campaign cho phép ghi đè):

| Mức phạm vi | Ý nghĩa | Quyền thiết lập ở Store | Quyền ghi đè ở Campaign |
|---|---|---|---|
| `Store default` | Giá trị mặc định cho toàn cửa hàng; Campaign tự động kế thừa nếu không thiết lập riêng. | Thiết lập mặc định | Được phép ghi đè |
| `Campaign override allowed` | Cửa hàng đặt mặc định và biên an toàn; Campaign được ghi đè trong giới hạn cho phép. | Thiết lập mặc định và giới hạn | Được phép ghi đè trong biên an toàn |
| `Store guardrail` | Chính sách cứng hoặc cài đặt kỹ thuật nhạy cảm ở cấp cửa hàng (như `Custom CSS`, `Custom JavaScript`). | Chỉ chủ cửa hàng thiết lập | Không được phép ghi đè ở Campaign |

- **Hành vi khi xóa ghi đè ở Campaign:** Tự động quay về giá trị mặc định cấp cửa hàng (`Store default`).
- **Hành vi phụ thuộc (`Dependency Enforcement`):** Khi cài đặt A phụ thuộc cài đặt B mà B chưa ở trạng thái hỗ trợ, giao diện tự động vô hiệu hóa A kèm thông điệp giải thích rõ lý do và đường dẫn tới B; phía máy chủ đồng thời kiểm tra và từ chối dữ liệu vi phạm phụ thuộc.

## 6. Decisions

| Chủ đề | Quyết định |
|---|---|
| Phân tách ranh giới với Storefront Settings | Các cài đặt hiển thị và tương tác trên trang sản phẩm và trang giỏ hàng quản lý tại [SPEC/storefront/settings/overview.md](../../storefront/settings/overview.md); tài liệu này chỉ quản lý `Printfile Output`, `Integrations`, `Developer Settings` và `Scope Policy`. |
| Ba mức Scope Policy và kiểm tra phụ thuộc hai lớp | Thống nhất ba mức `Store default`, `Campaign override allowed`, `Store guardrail`; mọi phụ thuộc giữa các cài đặt phải được kiểm soát đồng thời ở giao diện và phía máy chủ. |
| Cô lập lỗi cho Custom CSS/JS | Mọi đoạn mã tùy chỉnh của Seller bắt buộc chạy trong phạm vi cô lập và có công tắc tắt nhanh để bảo vệ luồng checkout của Shopify Storefront. |
| Chuẩn hóa copy và trạng thái trên thiết kế Figma | Khi đưa vào bản chính thức, cần: (1) đồng bộ dòng tóm tắt chân khung minh họa `Printfile Output` theo đúng giá trị `Printfile DPI` đang chọn (hiện trên khung Figma chọn `150 DPI` nhưng chân khung vẫn ghi `300 DPI`), và (2) thay bỏ dòng ghi chú thử nghiệm trên màn hình `Developer Settings` (`This demo does not validate, sandbox, save, or run code.` / `This demo does not inspect your theme...`) cũng như chuỗi placeholder `.product-form` đang lặp lại ở mục `Custom JavaScript` bằng hướng dẫn thực tế cho Seller. |
| Hạng mục cân nhắc ở giai đoạn sau | Công cụ nhập cài đặt từ Customily, phân quyền chi tiết theo từng nhân sự cửa hàng và thống kê hiệu quả sử dụng từng cài đặt sẽ xem xét ở các phiên bản kế tiếp. |

## 7. References

- **Tài liệu nghiên cứu trong thư mục:** [MakeIt Setting Specs v2.1 (Research)](./research/SETTING.md) · [Đối chiếu Customily Settings](./research/RESEARCH-customily-personalize-option-settings.md)
- **Tài liệu cùng phân hệ:** [Tổng quan Store Setup](../overview.md) · [Printfile Storage & Quota Management](../storage-management/product-spec.md) · [Multi-Store Sync](../multi-store-sync/product-spec.md)
- **Phân hệ liên quan:** [Storefront Settings](../../storefront/settings/overview.md) · [Orders & Printfile Fulfillment](../../orders/product-spec.md)
- **Tài liệu nền tảng:** [FEATURE-MAP.md](../../../FEATURE-MAP.md) · [CONTEXT.md](../../../CONTEXT.md) · [DOMAIN-MODEL.md](../../../DOMAIN-MODEL.md)
