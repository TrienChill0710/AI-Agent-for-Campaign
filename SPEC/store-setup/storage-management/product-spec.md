# Đặc tả sản phẩm — Printfile Storage & Quota Management

- **Tính năng:** Printfile Storage & Quota Management (`1.4` trong [FEATURE-MAP.md](../../../FEATURE-MAP.md))
- **Đối tượng sử dụng:** Seller (Chủ cửa hàng), Nhân sự vận hành và Fulfillment, Đội ngũ Support
- **Trạng thái:** `ready-for-dev`
- **Cập nhật:** 2026-12-06
- **Thiết kế Figma:** Chờ thiết kế UI chi tiết (theo hệ thống thiết kế [MI-System](https://www.figma.com/design/9LVRqcPv8bjdhb17s9J3Zi/MI-System))

## 1. Overview

Printfile Storage & Quota Management giúp Seller theo dõi, quản lý và dọn dẹp dung lượng lưu trữ dành riêng cho các Printfile đã được hệ thống tạo ra sau khi có đơn hàng. Tính năng cung cấp cái nhìn minh bạch về dung lượng đã dùng theo hạn mức gói, công cụ lọc và xóa file an toàn theo ngữ cảnh đơn hàng, cơ chế dọn dẹp tự động theo lịch, cảnh báo sớm trước khi đầy và cơ chế chặn sinh file mới minh bạch kèm lối khôi phục rõ ràng.

**Phạm vi triển khai:**
- [x] **Tổng quan dung lượng theo hạn mức gói:** Hiển thị dung lượng đã dùng, dung lượng còn lại, mức trần gói, tỷ lệ phần trăm sử dụng và phạm vi loại file được tính vào hạn mức cho Seller.
- [x] **Quản lý danh sách file in đã tạo:** Cho phép tìm kiếm, lọc, sắp xếp, mở nhanh đơn hàng liên quan, tải hoặc sao chép liên kết file in và xóa lẻ hoặc xóa hàng loạt kèm cập nhật dung lượng theo thời gian thực cho Seller và nhân sự vận hành.
- [x] **Tự động dọn dẹp theo lịch:** Cho phép tạo, sửa, tạm dừng, kích hoạt lại, xóa và chạy ngay các quy tắc tự động xóa file in cũ hơn số ngày cài đặt theo chu kỳ định kỳ cho Seller.
- [x] **Cảnh báo sớm và chặn cứng minh bạch:** Phát cảnh báo khi chạm ngưỡng 80% và 90%, chặn tạo Printfile mới trước khi khởi chạy tác vụ khi chạm 100% hạn mức kèm hướng xử lý rõ ràng (xóa file, chạy dọn dẹp hoặc nâng gói) cho Seller.

## 2. Context & Usecases

Mỗi đơn hàng cá nhân hóa đều sinh ra một hoặc nhiều Printfile độ phân giải cao phục vụ in ấn. Theo thời gian, hàng nghìn file in của các đơn đã giao xong tích tụ lại làm phình dung lượng lưu trữ. Nếu thiếu lớp quản trị hạn mức rõ ràng, Seller không biết file nào đang chiếm chỗ, lo ngại xóa nhầm file đang chờ in và bất ngờ gặp lỗi không tạo được file in vào mùa cao điểm.

Các tình huống sử dụng chính:
- **Kiểm tra tình trạng dung lượng định kỳ:** Chủ cửa hàng mở khu vực quản lý lưu trữ để xem mình đã dùng bao nhiêu GB trên tổng hạn mức gói, hiểu rõ chỉ các Printfile thành phẩm mới tính vào dung lượng và đánh giá mức độ an toàn hiện tại.
- **Dọn dẹp thủ công file cũ an toàn:** Nhân sự Fulfillment lọc danh sách Printfile theo cửa hàng, ngày tạo và trạng thái đơn hàng (ví dụ các đơn đã hoàn tất giao hàng), sắp xếp theo file cũ nhất hoặc dung lượng lớn nhất, mở nhanh đơn hàng để kiểm tra lại khi cần rồi xóa hàng loạt để giải phóng dung lượng ngay lập tức.
- **Thiết lập dọn dẹp tự động duy trì ngưỡng an toàn:** Seller tạo quy tắc tự động xóa các Printfile cũ hơn 60 hoặc 90 ngày vào mỗi tuần cho các đơn đã hoàn tất giao hàng, xem được lịch chạy kế tiếp và kết quả lần chạy gần nhất mà không phải vào xóa thủ công mỗi tháng.
- **Xử lý khi nhận cảnh báo 80% / 90% hoặc bị chặn ở 100%:** Khi nhận thông báo sắp đầy hoặc gặp màn hình chặn tạo file mới lúc đang xuất đơn, Seller nhìn rõ nguyên nhân chạm trần hạn mức và chọn ngay một trong ba hướng: xóa file ngay, chạy quy tắc dọn dẹp hoặc nâng gói, sau đó bấm thử lại để tiếp tục sinh file.
- **Tình huống hạ gói xuống hạn mức thấp hơn dung lượng đang dùng:** Khi Seller đổi sang gói có hạn mức lưu trữ nhỏ hơn tổng dung lượng file hiện có, hệ thống giữ nguyên toàn bộ file cũ không tự xóa, chỉ chặn tạo file in mới cho đến khi Seller dọn đủ chỗ hoặc nâng gói lại.

## 3. Expected Results

Sau khi sử dụng Printfile Storage & Quota Management, Seller và hệ thống đạt được:
- **Minh bạch và kiểm soát chủ động:**
  - **Không nhầm lẫn phạm vi đo:** Seller hiểu rõ các ảnh sản phẩm, Mockup, thư viện Assets và Artwork nguồn không bị tính vào hạn mức Printfile.
  - **Không xóa nhầm đơn đang xử lý:** Mỗi file in đều gắn kèm thông tin đơn hàng, cửa hàng, ngày tạo và dung lượng để đối chiếu trực tiếp trước khi xóa.
- **Giảm thao tác lặp nhờ tự động hóa:**
  - **Dọn dẹp định kỳ an toàn:** Quy tắc chạy theo lịch tự giữ dung lượng ổn định; hệ thống tuyệt đối không tự ý xóa file khi Seller chưa chủ động bật quy tắc.
  - **Thu hồi dung lượng tức thì:** Ngay khi xóa file thủ công hoặc bấm chạy dọn dẹp ngay, dung lượng khả dụng cập nhật theo thời gian thực để khôi phục luồng tạo Printfile.
- **Bảo vệ trải nghiệm vận hành và chi phí hạ tầng:** Không xảy ra tình trạng lỗi âm thầm giữa chừng khi đang sinh Printfile, đồng thời giúp MakeIt kiểm soát chi phí lưu trữ ổn định theo quy mô từng gói cước.

## 4. Userflows

*(Chưa có màn hình thiết kế UI trên Figma; các bảng dưới đây đặc tả luồng thao tác chuẩn của Seller theo 4 lớp: Visibility, Control, Automation và Protection.)*

### 4.1 Theo dõi tổng quan hạn mức và dọn dẹp thủ công

| Bước 1: Xem tổng quan dung lượng (`Overview`) | Bước 2: Tìm, lọc và rà soát file (`Generated Assets`) | Bước 3: Xác nhận xóa và thu hồi dung lượng tức thì |
|---|---|---|
| Seller vào mục lưu trữ trong cài đặt cửa hàng (`Settings > Storage & Assets > Overview`) để xem tên gói, mức trần, dung lượng đã dùng, còn lại, phần trăm sử dụng và chú thích chỉ tính `generated print files`. | Seller chuyển sang tab danh sách file in (`Generated Assets`), tìm theo tên đơn, mã đơn hoặc tên file; lọc theo cửa hàng, ngày tạo và trạng thái đơn hàng; sắp xếp theo cũ nhất, mới nhất hoặc nặng nhất; có thể mở nhanh trang chi tiết đơn hàng để kiểm tra ngữ cảnh. | Seller chọn một hoặc nhiều file không còn cần thiết, xác nhận trong hộp thoại cảnh báo xóa. Hệ thống xóa file và trừ ngay dung lượng tương ứng theo thời gian thực để Seller thấy số GB vừa thu hồi. |

### 4.2 Thiết lập và theo dõi quy tắc tự động dọn dẹp (`Cleanup Settings`)

| Bước 1: Tạo hoặc sửa quy tắc dọn dẹp | Bước 2: Theo dõi lịch chạy và kết quả gần nhất | Bước 3: Điều khiển linh hoạt khi cần |
|---|---|---|
| Seller mở tab cài đặt dọn dẹp (`Cleanup Settings`), tạo quy tắc `Delete generated files older than X days`, chọn chu kỳ chạy (`daily`, `weekly`, `monthly`), số ngày tuổi file và bộ lọc tùy chọn theo cửa hàng hoặc trạng thái đơn hàng rồi lưu lại. | Quy tắc chuyển sang trạng thái hoạt động (`Active`) và hiển thị thời điểm chạy kế tiếp (`Next run time`). Sau mỗi đợt chạy tự động, hệ thống ghi nhận kết quả lần chạy gần nhất (`Last run result`: thành công hoặc thất bại). | Bất cứ lúc nào cần giải phóng gấp hoặc tạm giữ toàn bộ file trong mùa khiếu nại, Seller có thể bấm chạy ngay (`Run now`), tạm dừng (`Pause`), kích hoạt lại (`Resume`) hoặc xóa quy tắc. |

### 4.3 Cảnh báo ngưỡng sớm, chặn cứng 100% và hạ gói vượt trần

| Nhánh 1: Cảnh báo sớm ở ngưỡng `80%` và `90%` | Nhánh 2: Chặn cứng khi đạt `100%` hạn mức | Nhánh 3: Hạ gói xuống trần thấp hơn dung lượng hiện có |
|---|---|---|
| Khi dung lượng chạm ngưỡng `80%` (`Warning`) hoặc `90%` (`Critical`), banner cảnh báo xuất hiện ở trang tổng quan lưu trữ và xuất hiện dạng nhắc trực tiếp trong ngữ cảnh tạo Printfile, kèm gợi ý mở `Delete Files`, `Set Cleanup` hoặc `Upgrade Plan`. | Khi có yêu cầu tạo hoặc tạo lại Printfile mới mà `Used Storage >= Cap`, hệ thống chặn ngay trước khi khởi chạy job và hiện hộp thoại `Storage limit reached` nêu rõ mức đã dùng/mức trần cùng 3 nút khôi phục (`Delete Files`, `Run Cleanup`, `Upgrade Plan`). Nút thử lại (`Retry`) chỉ bật khi dung lượng đã hạ xuống dưới mức trần. | Khi Seller hạ gói làm mức trần mới thấp hơn dung lượng đang dùng, toàn bộ file cũ vẫn được giữ nguyên (tuyệt đối không tự xóa); trạng thái chuyển sang vượt hạn mức và chặn tạo Printfile mới cho đến khi `Used Storage <= Cap` hoặc Seller nâng gói trở lại. |

## 5. Business Rules & Data

### 5.1 Kiến trúc thông tin và các điểm truy cập

- **Điều hướng chính:** `Settings > Storage & Assets`, gồm 3 tab: `Overview`, `Generated Assets`, `Cleanup Settings`.
- **Điểm truy cập phụ:**
  - Chi tiết đơn hàng (`Orders > Order Detail > Generated Files`) để quản lý file trong ngữ cảnh từng đơn.
  - Trang gói cước (`Billing / Plan > Storage summary`) để thấy hạn mức lưu trữ theo gói.
  - Cảnh báo trực tiếp hoặc hộp thoại bị chặn trong luồng tạo Printfile và trung tâm thông báo.

### 5.2 Quy tắc tính toán hạn mức (`Quota Counting Policy`)

- **Phạm vi hạn mức:** Tính ở cấp tài khoản (`Account-level`) theo gói cước đang sử dụng; đơn vị đo là **GB thực tế**.
- **Được tính vào hạn mức:** Chỉ các `generated print files` đã tạo hoàn tất (`finalized`) thành công.
- **Không tính vào hạn mức trong v1:**
  - Ảnh sản phẩm (`Product images`) và ảnh Mockup (`Mockup images`).
  - Thư viện tài nguyên (`Asset Libraries`) và Artwork nguồn do Seller tải lên.
  - Ảnh đại diện (`Thumbnails`), hóa đơn (`Invoices`), nhật ký hệ thống (`Logs`).
  - Các tệp tạm hoặc kết quả sinh file bị lỗi chưa hoàn tất.
- **Quy tắc cộng trừ theo thời gian thực:**
  - Sinh Printfile thành công: cộng ngay dung lượng file vào `Used Storage`.
  - Xóa file thành công: trừ ngay dung lượng file khỏi `Used Storage` theo thời gian thực.
  - Tạo lại Printfile (`Regenerate Printfile` từ [SPEC/orders/product-spec.md](../../orders/product-spec.md)): dung lượng file mới **cộng dồn** vào `Used Storage` nếu file cũ vẫn còn tồn tại.
  - Các file đang tồn tại vẫn xem, tải xuống hoặc sao chép liên kết bình thường chừng nào chưa bị xóa.

### 5.3 Quy tắc ngưỡng cảnh báo và thực thi chặn cứng (`Enforcement Policy`)

| Trạng thái | Ngưỡng sử dụng | Hành vi hệ thống |
|---|---|---|
| `No assets` | `0%` (chưa có file) | Hiển thị trạng thái trống, cho phép sinh Printfile bình thường. |
| `Healthy` | `< 80%` | Hoạt động bình thường, không hiện cảnh báo. |
| `Warning` | `80% – < 90%` | Hiện banner cảnh báo sớm tại `Overview` và nhắc nhẹ trong ngữ cảnh tạo Printfile. |
| `Critical` | `90% – < 100%` | Hiện cảnh báo mức cao nhấn mạnh nguy cơ sắp bị chặn tạo Printfile. |
| `Blocked` | `>= 100%` | Kiểm tra trước khi chạy job (`pre-check`) và chặn hoàn toàn mọi yêu cầu tạo Printfile mới với lý do `Storage limit reached`. Không tự động xóa bất kỳ file nào nếu Seller chưa bật `Cleanup rule`. |

### 5.4 Dữ liệu và trạng thái từng màn hình

- **Màn hình `Overview`:**
  - **Trường hiển thị:** `Plan name`, `Storage cap`, `Used storage`, `Available storage`, `Percent used` (kèm mốc thời gian cập nhật nếu việc làm mới bị trễ).
  - **Hành động chính:** `View Assets`, `Set Cleanup Rule`, `Upgrade Plan`.
- **Màn hình `Generated Assets`:**
  - **Cột dữ liệu:** `File name`, `Order name / order ID`, `Store`, `Created date`, `File size`, `Status`, `Last generated`.
  - **Thao tác:** Tìm kiếm (`order name`, `order ID`, `file name`), lọc (`store`, `created date`, `order status`), sắp xếp (`oldest`, `newest`, `largest`), xóa lẻ (`Single delete`), xóa hàng loạt (`Bulk delete`), mở đơn hàng (`Open order`), xem/tải/sao chép liên kết Printfile.
  - **Trạng thái giao diện:** `Loading`, `Empty`, `No result`, `Delete success`, `Delete partial failure`.
- **Màn hình `Cleanup Settings`:**
  - **Quy tắc v1:** `Delete generated files older than X days`.
  - **Tham số cấu hình:** Tần suất (`daily` / `weekly` / `monthly`), ngưỡng tuổi file (`X days`), bộ lọc cửa hàng (tùy chọn), bộ lọc trạng thái đơn hàng (tùy chọn).
  - **Thông tin đầu ra:** `Next run time`, `Last run result`.
  - **Thao tác:** `Create`, `Edit`, `Pause / Resume`, `Delete rule`, `Run now`.
  - **Trạng thái quy tắc:** `Active rule`, `Paused rule`, `Last run success`, `Last run failed`.
- **Hộp thoại / Cảnh báo bị chặn (`Storage limit reached`):**
  - **Nội dung:** Tiêu đề `Storage limit reached`, số liệu đã dùng so với mức trần, lý do bị chặn và các hướng khôi phục (`Delete Files`, `Run Cleanup`, `Upgrade Plan`, nút `Retry` chỉ mở khi đã đủ hạn mức).

## 6. Decisions

| Chủ đề | Quyết định |
|---|---|
| Đơn vị đo và phạm vi tính hạn mức | Đơn vị tính là GB thực tế, chỉ tính các `generated print files` đã hoàn tất; không tính Assets, Artwork nguồn, Mockup, ảnh sản phẩm, Thumbnail, hóa đơn, log hay file lỗi. |
| Cập nhật real-time và cộng dồn khi Regenerate | Dung lượng cập nhật theo thời gian thực khi sinh hoặc xóa file; thao tác `Regenerate Printfile` cộng dồn dung lượng nếu file cũ chưa bị xóa. |
| Ngưỡng cảnh báo và chặn trước khi chạy job | Cảnh báo ở ngưỡng `80%` và `90%`; chặn cứng trước khi bắt đầu job ở ngưỡng `>= 100%`; tuyệt đối không tự xóa file khi Seller chưa bật quy tắc dọn dẹp. |
| Bộ lọc trạng thái đơn hàng và phân quyền v1 | Hỗ trợ bộ lọc theo trạng thái đơn hàng (`order-status filter`) trong v1 ở cả `Generated Assets` và `Cleanup Settings`; chưa tách phân quyền riêng cho thao tác xóa file/tạo quy tắc và chưa làm màn hình Merchant Audit Log trong v1. |
| Điểm cần BA và Dev chốt chi tiết khi triển khai | (1) Cách hiển thị nếu xóa file thành công nhưng số liệu dung lượng làm mới chậm bất thường; (2) Cách báo cáo khi một lần chạy `Cleanup` chỉ xóa thành công một phần; (3) Cách hiển thị khi Seller đang bị chặn nhưng lượng file vừa xóa vẫn chưa đủ đưa dung lượng về dưới mức trần; (4) Danh sách cụ thể các giá trị `order status` được hỗ trợ trong bộ lọc v1. |

## 7. References

- **Tài liệu cùng phân hệ:** [Tổng quan Store Setup](../overview.md) · [Subscription & Billing](../billing-and-pricing/product-spec.md) · [Settings](../general-settings/product-spec.md)
- **Phân hệ liên quan:** [Orders & Printfile Fulfillment](../../orders/product-spec.md)
- **Tài liệu nền tảng:** [FEATURE-MAP.md](../../../FEATURE-MAP.md) · [CONTEXT.md](../../../CONTEXT.md) · [DOMAIN-MODEL.md](../../../DOMAIN-MODEL.md)
