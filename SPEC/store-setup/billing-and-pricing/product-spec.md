# Đặc tả sản phẩm — Subscription & Billing

- **Tính năng:** Subscription & Billing (`1.2` trong [FEATURE-MAP.md](../../../FEATURE-MAP.md))
- **Đối tượng sử dụng:** Seller (Chủ cửa hàng Shopify)
- **Trạng thái:** `production`
- **Cập nhật:** 2026-12-06
- **Thiết kế Figma:** Quản lý trực tiếp theo hệ thống thiết kế [MI-System](https://www.figma.com/design/9LVRqcPv8bjdhb17s9J3Zi/MI-System)

## 1. Overview

Subscription & Billing giúp Seller quản lý trọn vẹn vòng đời gói cước MakeIt và chi phí phát sinh theo sản lượng bán hàng ngay trên ứng dụng thông qua Shopify Billing. Thay vì chia nhiều gói khóa tính năng phức tạp, MakeIt áp dụng một gói duy nhất mở toàn bộ tính năng nền tảng kết hợp phí sử dụng lũy tiến giảm dần theo số lượng sản phẩm cá nhân hóa bán ra trong chu kỳ 30 ngày, đi kèm công cụ ước tính chi phí trực quan trước khi Seller ra quyết định.

**Phạm vi triển khai:**
- [x] Quản lý một gói cước duy nhất trọn bộ tính năng kèm thời gian dùng thử miễn phí và biểu phí bậc thang lũy tiến theo sản lượng cho Seller.
- [x] Hiển thị tổng quan trạng thái gói cước, chu kỳ thanh toán hiện tại, số lượng sản phẩm miễn phí và sản phẩm phát sinh phí thực tế cho Seller.
- [x] Cung cấp công cụ ước tính chi phí tháng tương tác với bảng phân bổ từng bậc giá và khung đối chiếu tách biệt khỏi hóa đơn thực tế cho Seller.
- [x] Tích hợp luồng đăng ký, gia hạn lại, cập nhật thanh toán quá hạn và hủy gói trực tiếp qua Shopify Billing kèm cơ chế đối soát tự động cho Seller.
- [x] Tự động ghi nhận sản lượng theo từng sản phẩm cá nhân hóa trong đơn hàng Shopify, chống tính trùng lặp và tự phục hồi khi kết nối Shopify gián đoạn cho hệ thống vận hành.

## 2. Context & Usecases

Khi kinh doanh POD cá nhân hóa trên Shopify, doanh thu của Seller thường biến động mạnh theo mùa lễ. Seller cần biết rõ chi phí hàng tháng ở từng mức sản lượng, không muốn bị cắt tính năng đột ngột khi vượt hạn mức miễn phí và ưu tiên thanh toán gộp qua hóa đơn Shopify quen thuộc.

Các tình huống sử dụng chính:
- **Đăng ký gói mới và bắt đầu dùng thử:** Seller vừa cài đặt MakeIt, xem cấu trúc phí minh bạch, kéo thử công cụ ước tính theo sản lượng dự kiến rồi xác nhận đăng ký trên Shopify để bắt đầu chu kỳ dùng thử miễn phí 14 ngày.
- **Theo dõi sản lượng thực tế trong tháng:** Giữa chu kỳ kinh doanh, Seller mở trang gói cước để kiểm tra tổng số sản phẩm cá nhân hóa đã bán, số lượng còn lại trong hạn mức miễn phí, số lượng tính phí thêm và ngày đặt lại bộ đếm chu kỳ mới.
- **Ước tính chi phí mùa cao điểm:** Trước các dịp lễ lớn, Seller kéo thanh trượt hoặc nhập trực tiếp sản lượng dự kiến (ví dụ 3.000 hoặc 15.000 sản phẩm) để xem đơn giá giảm theo từng bậc và tổng chi phí dự kiến mà không làm thay đổi số liệu hóa đơn thật.
- **Xử lý thanh toán quá hạn hoặc hủy gói cuối chu kỳ:** Khi thẻ thanh toán trên Shopify gặp sự cố khiến gói bị tạm đóng băng, Seller thấy ngay cảnh báo quá hạn và nút cập nhật thanh toán trên Shopify; khi tạm ngừng kinh doanh, Seller hủy gói và vẫn giữ quyền dùng hết phần thời gian đã trả tiền trong chu kỳ.

## 3. Expected Results

Sau khi sử dụng Subscription & Billing, Seller có được:
- **Minh bạch chi phí ngay từ ngày đầu:**
  - **Không khóa tính năng theo gói:** Mọi cửa hàng đều dùng đầy đủ tính năng thiết kế, tài nguyên và cá nhân hóa ngay khi kích hoạt gói cơ bản.
  - **Đơn giá giảm dần khi mở rộng:** Sản lượng càng cao, đơn giá mỗi sản phẩm cá nhân hóa càng giảm nhờ cơ chế tính lũy tiến từng bậc.
- **Chủ động dự báo ngân sách mà không nhầm với hóa đơn thật:** Công cụ ước tính tách biệt hoàn toàn giữa hóa đơn thực tế của chu kỳ đang chạy và con số mô phỏng theo mức sản lượng Seller nhập thử.
- **Vận hành liên tục, không gián đoạn bán hàng:** Khi dùng hết hạn mức sản phẩm miễn phí trong chu kỳ, ứng dụng vẫn chạy bình thường và chỉ tính phí theo biểu giá bậc thang cho phần sản lượng tăng thêm.
- **Trải nghiệm thanh toán an toàn qua Shopify:** Dù trình duyệt bị đóng giữa chừng hoặc đường truyền chậm sau khi Seller xác nhận trên Shopify, hệ thống vẫn tự động đối soát và kích hoạt đúng gói cước mà không yêu cầu Seller thanh toán lại.

## 4. Userflows

Các luồng nghiệp vụ chính trên màn hình gói cước (chưa có bộ ảnh chụp riêng trên Figma; hành vi và nhãn giao diện thống nhất theo tiêu chuẩn hệ thống thiết kế và sản phẩm thực tế).

### 4.1 Xem tổng quan chu kỳ và ước tính chi phí

| Bước 1: Mở màn hình gói cước | Bước 2: Kéo thanh trượt hoặc nhập sản lượng dự kiến | Bước 3: Đối chiếu tổng chi phí ước tính |
|---|---|---|
| Hệ thống tải trạng thái gói cước, bộ đếm sản phẩm thực tế của chu kỳ 30 ngày (`Items in cycle`, `Free items used`, `Extra items`), ngày đặt lại chu kỳ (`Reset items on ...`) và bảng hóa đơn hiện tại (`Your billing`). | Thanh trượt mặc định khớp đúng số sản phẩm thực tế của chu kỳ. Seller kéo thanh trượt hoặc nhập trực tiếp vào ô tổng sản lượng (`Total items`); các dòng bậc giá phía dưới tự động làm nổi bật và cập nhật thành tiền từng bậc. | Ngay khi Seller điều chỉnh sản lượng mô phỏng, khung tóm tắt bên phải chuyển nhãn từ hóa đơn thực (`Your billing`) sang hóa đơn ước tính (`Estimated billing`) để Seller không bao giờ nhầm số mô phỏng với số tiền phải trả thật. |

### 4.2 Đăng ký gói cước qua Shopify Billing và xử lý chờ xác nhận

| Bước 1: Khởi tạo đăng ký gói | Bước 2: Xác nhận thanh toán trên Shopify | Bước 3: Quay lại đối soát hoặc tự động phục hồi |
|---|---|---|
| Ở trạng thái chưa có gói hoạt động, Seller bấm nút đăng ký (`Subscribe`). Hệ thống ghi nhận yêu cầu chờ xác nhận, tạo liên kết chọn gói trên Shopify và chuyển nút sang trạng thái đang chuyển hướng (`Redirecting…`). | Trình duyệt chuyển Seller sang trang chọn gói và chấp thuận thanh toán của Shopify. | Khi quay lại ứng dụng, màn hình chờ hiển thị trạng thái xác nhận (`Confirming your subscription…`), đối soát trực tiếp với Shopify để kích hoạt gói và mở chu kỳ đầu tiên rồi đưa Seller về màn hình gói cước. Nếu quá `15 giây` hoặc gặp lỗi mạng, màn hình hiện thông báo an toàn kèm hai nút thử lại (`Retry`) và quay lại (`Back to pricing`); ngay cả khi Seller đóng tab sớm, tác vụ nền vẫn tự quét đối soát để kích hoạt gói. |

### 4.3 Hủy gói, đăng ký lại và xử lý thanh toán quá hạn

| Nhánh 1: Hủy gói đang hoạt động | Nhánh 2: Chờ hết chu kỳ và đăng ký lại | Nhánh 3: Thanh toán quá hạn trên Shopify |
|---|---|---|
| Khi gói đang ở trạng thái dùng thử hoặc đang hoạt động, Seller bấm hủy gói (`Cancel plan`). Hộp thoại xác nhận (`Cancel your plan?`) nêu rõ gói vẫn dùng được đến ngày kết thúc chu kỳ đã trả tiền, với hai lựa chọn giữ gói (`Keep plan`) và xác nhận hủy (`Cancel plan`). | Sau khi hủy thành công, gói chuyển sang trạng thái chờ kết thúc; hệ thống hiển thị ngày hết hạn chu kỳ (`Your plan ends on ...`) và nút đăng ký lại (`Resubscribe`) để Seller kích hoạt lại bất cứ lúc nào. | Khi Shopify tạm đóng băng gói do thanh toán thất bại, thẻ tổng quan hiện nhãn quá hạn (`Payment overdue`), hiển thị nút cập nhật thanh toán trên Shopify (`Update payment on Shopify`) và tạm giữ các bản ghi sử dụng mới cho đến khi thanh toán được khôi phục. |

## 5. Business Rules & Data

### 5.1 Mô hình gói cước và biểu phí bậc thang lũy tiến

- **Tên gói:** `MakeIt` (gói duy nhất mở toàn bộ tính năng).
- **Đơn vị tiền tệ:** `USD`.
- **Thời gian dùng thử miễn phí:** `14` ngày (`TRIAL_LENGTH_DAYS = 14`). Trong thời gian dùng thử, hệ thống vẫn đếm số lượng sản phẩm cá nhân hóa trong chu kỳ nhưng không tính phí sử dụng (`$0.00`).
- **Phí cố định hàng tháng (`Base plan`):** Đọc động từ cấu hình gói đang áp dụng và đối soát định kỳ với Shopify Partner Dashboard (xem ghi chú đồng nhất mức giá tại Mục 6).
- **Định nghĩa 1 đơn vị tính phí (`item` / `unit`):** Tính theo **tổng số lượng sản phẩm cá nhân hóa (`line-item quantity`)**, không tính theo số đơn hàng. Ví dụ: một đơn hàng gồm `2` áo thun cá nhân hóa và `1` cốc cá nhân hóa được tính là `3` items.
- **Biểu phí bậc thang lũy tiến theo chu kỳ 30 ngày (`Graduated Pricing`):** Mỗi bậc chỉ tính tiền cho số lượng sản phẩm rơi vào khoảng của bậc đó; một đơn hàng có thể vắt ngang ranh giới hai bậc (ví dụ sản phẩm thứ 99 và 100 miễn phí, sản phẩm thứ 101 và 102 tính giá bậc 2):

| Bậc | Khoảng sản lượng trong chu kỳ | Đơn giá mỗi sản phẩm | Nhãn hiển thị trên công cụ ước tính |
|---|---|---|---|
| Bậc 1 | `1 – 100 items` | `$0.00` (Miễn phí) | `Free first 100 items` |
| Bậc 2 | `101 – 1,000 items` | `$0.40 / item` | `101 – 1,000 items` |
| Bậc 3 | `1,001 – 10,000 items` | `$0.20 / item` | `1,001 – 10,000 items` |
| Bậc 4 | `10,001+ items` | `$0.10 / item` | `10,001+ items` |

### 5.2 Năm trạng thái gói cước và nút hành động tương ứng

Mỗi cửa hàng tại một thời điểm chỉ có tối đa `1` gói cước đang hiệu lực (`trialing`, `active` hoặc `frozen`) và tối đa `1` chu kỳ thanh toán đang mở.

| Trạng thái hiển thị | Điều kiện áp dụng | Nút hành động chính | Thông điệp đi kèm |
|---|---|---|---|
| `INACTIVE` | Chưa đăng ký, đã hủy xong hoặc hết hạn | `Subscribe` | `Includes a 14-day free trial.` (khi gói có dùng thử) |
| `TRIAL` | Đang trong 14 ngày dùng thử miễn phí | `Cancel plan` | Thông tin chu kỳ hiện tại và bộ đếm sản phẩm |
| `ACTIVE` | Gói đang hoạt động bình thường | `Cancel plan` | Thông tin chu kỳ hiện tại và bộ đếm sản phẩm |
| `CANCELLING` | Seller đã hủy gói, đang chờ hết chu kỳ đã trả tiền | `Resubscribe` | `Your plan ends on <MMM D, YYYY>` |
| `OVERDUE` | Shopify tạm đóng băng gói do thanh toán quá hạn (kèm nhãn `Payment overdue`) | `Update payment on Shopify` | `Some features are limited until your payment is resolved.` |

### 5.3 Quy tắc công cụ ước tính chi phí và khung hóa đơn

- **Giới hạn điều khiển trên giao diện (`Estimate your cost`):**
  - Thanh trượt (`Total items slider`) chạy từ `0` đến `50,000` với bước nhảy `1`.
  - Ô nhập số (`Total items`) chia sẻ chung một giá trị với thanh trượt. Nếu sản lượng thực tế của cửa hàng vượt quá `50,000`, con trượt ghim ở mốc cuối nhưng ô nhập số vẫn hiển thị đầy đủ con số thực và hệ thống tính đủ chi phí không giới hạn trần.
- **Tách biệt hóa đơn thực và ước tính:**
  - Khi Seller chưa tác động vào công cụ ước tính, khung bên phải hiển thị `Your billing` với số liệu thực tế từ hệ thống (`Base plan`, `Extra cost`, `Total cost / mo`, chính xác đến từng cent).
  - Ngay khi Seller kéo thanh trượt hoặc nhập số mới, khung bên phải chuyển thành `Estimated billing` tính theo bảng bậc giá hiện hành và không làm thay đổi bộ đếm thực tế ở thẻ tổng quan phía trên.
  - Khi số liệu thực tế từ hệ thống thay đổi (ví dụ sau lần tải đầu tiên hoặc sau khi đăng ký lại), trạng thái mô phỏng tự động đặt lại về số liệu thực tế.
- **Lịch sử thanh toán (`Billing History`):** Hệ thống đã có dữ liệu lịch sử theo từng chu kỳ đã đóng (ngày bắt đầu, ngày kết thúc, số lượng items, phí cơ bản, phí phát sinh, tổng tiền, trạng thái); hiện tạm ẩn khu vực bảng lịch sử trên giao diện chính và sẵn sàng mở lại khi có nhu cầu hiển thị.

### 5.4 Quy tắc ghi nhận sản lượng, đối soát và tự phục hồi

- **Chống tính trùng lặp theo đơn hàng:** Mỗi đơn hàng cá nhân hóa từ Shopify chỉ được ghi nhận tối đa `1` bản ghi sử dụng; đơn hàng không có sản phẩm cá nhân hóa sẽ bị bỏ qua.
- **Không hoàn lại usage khi hủy đơn Shopify:** Một khi đơn hàng đã được ghi nhận vào chu kỳ, việc hủy đơn trên Shopify sau đó không trừ ngược lại số lượng đã tính trong chu kỳ.
- **Hàng đợi gửi sang Shopify và cơ chế thử lại:**
  - Bản ghi sử dụng trạng thái chờ gửi (`PENDING`) được đẩy bất đồng bộ sang Shopify kèm khóa chống trùng lặp riêng cho từng bản ghi.
  - Thử lại tự động tối đa `5` lần cho mỗi đợt đẩy và tối đa `10` lần tổng cộng qua các đợt quét bổ sung; tác vụ quét định kỳ mỗi `5 phút` sẽ đẩy lại các bản ghi chờ quá `10 phút` và quét bổ sung các đơn hàng chưa kịp ghi nhận (bỏ qua đơn phát sinh trước thời điểm kích hoạt gói).
  - Khi gói đang ở trạng thái tạm đóng băng (`frozen`), bản ghi sử dụng mới được giữ lại ở trạng thái tạm giữ (`HELD`) và tự động chuyển sang gửi khi Shopify mở khóa lại gói.
- **Xử lý khi gỡ cài đặt ứng dụng:** Khi Seller gỡ cài đặt MakeIt trên Shopify, hệ thống lập tức cố gắng đẩy nốt các bản ghi đang chờ trong cửa sổ `24 giờ` mà Shopify cho phép trước khi đóng gói và kết thúc chu kỳ.
- **Hạn chờ xác nhận đăng ký:** Phiên chờ xác nhận sau khi bấm `Subscribe` có bước đối soát tự động sau `30 phút` và quét định kỳ mỗi `5 phút` cho các cửa hàng không quay lại màn hình callback; màn hình callback trên trình duyệt có ngưỡng chờ `15 giây` trước khi hiện nút `Retry` và `Back to pricing`.
- **Phát hiện lệch cấu hình (`Drift detection`):** Hệ thống định kỳ đối chiếu mức phí cơ bản, các bậc giá, chế độ tính lũy tiến (`GRADUATED`) và tổng sản lượng giữa MakeIt với Shopify Partner Dashboard để ghi nhận cảnh báo vận hành sớm nếu phát sinh sai lệch.
- **Bảo mật và phạm vi truy cập:** Mọi thao tác xem gói, đăng ký và hủy gói chỉ áp dụng cho cửa hàng đang đăng nhập hợp lệ của Seller.

## 6. Decisions

| Chủ đề | Quyết định |
|---|---|
| Một gói duy nhất kèm phí lũy tiến | Sử dụng mô hình một gói trọn tính năng kèm 4 bậc phí lũy tiến (`1–100` miễn phí, `101–1,000` giá `$0.40`, `1,001–10,000` giá `$0.20`, `>10,000` giá `$0.10`) để không cản trở Seller mở rộng quy mô. |
| Đơn vị tính phí là số lượng sản phẩm | Tính theo tổng số lượng sản phẩm cá nhân hóa trong đơn (`line-item quantity`), không tính theo số đơn hàng; đơn hàng hủy trên Shopify không hoàn lại usage đã ghi nhận. |
| Mức phí cơ bản (`$49/tháng` vs `$39/tháng`) | Định vị thương mại tại [PRODUCT.md](../../../PRODUCT.md) và bài toán đa cửa hàng là `$49/tháng`, trong khi cấu hình gói hiện chạy trên hệ thống đang đặt mặc định `$39/tháng`. Giao diện luôn đọc động đơn giá từ cấu hình thực tế của gói; PO sẽ chốt thống nhất một mức giá duy nhất giữa Shopify Partner Dashboard và cấu hình hệ thống trước khi công bố chính thức. |
| Chính sách hủy gói cuối chu kỳ | Hủy gói trên MakeIt thực hiện trực tiếp qua Shopify; quyền sử dụng gói vẫn duy trì đến hết ngày kết thúc chu kỳ đã thanh toán rồi ngừng gia hạn. |
| Tạm ẩn bảng lịch sử thanh toán | Giữ nguyên năng lực truy vấn lịch sử chu kỳ nhưng tạm ẩn bảng hiển thị trên màn hình gói cước để giữ giao diện gọn; mở lại khi cần thiết. |

## 7. References

- **Tài liệu cùng phân hệ:** [Tổng quan Store Setup](../overview.md) · [Printfile Storage & Quota Management](../storage-management/product-spec.md) · [Multi-Store Sync](../multi-store-sync/product-spec.md)
- **Phân hệ liên quan:** [Orders & Printfile Fulfillment](../../orders/product-spec.md)
- **Tài liệu nền tảng:** [PRODUCT.md](../../../PRODUCT.md) · [FEATURE-MAP.md](../../../FEATURE-MAP.md) · [CONTEXT.md](../../../CONTEXT.md) · [DOMAIN-MODEL.md](../../../DOMAIN-MODEL.md) · [USER-JOURNEYS.md](../../../USER-JOURNEYS.md)
