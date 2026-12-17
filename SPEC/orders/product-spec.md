# Đặc tả sản phẩm — Orders & Printfile Fulfillment

- **Tính năng:** Orders & Printfile Fulfillment (`7.1` và `7.2` trong [FEATURE-MAP.md](../../FEATURE-MAP.md))
- **Đối tượng sử dụng:** Seller (Chủ cửa hàng), Nhân sự vận hành và Fulfillment
- **Trạng thái:** `production` (`7.1` Tiếp nhận, quản lý đơn hàng & xuất CSV/ZIP) · `ready-for-dev` (`7.2` Tạo Printfile bất đồng bộ & Regenerate 2 chế độ)
- **Cập nhật:** 2026-12-06
- **Thiết kế Figma:** [Manage Orders — Design (Light Mode)](https://www.figma.com/design/4ijCFenXcOmsq6hLCF8huD/Manage-Orders?node-id=1-32&m=dev)

## 1. Overview

Orders & Printfile Fulfillment là trung tâm tiếp nhận, tra cứu và xử lý toàn bộ đơn hàng cá nhân hóa đồng bộ từ Shopify về MakeIt. Ngay khi Buyer hoàn tất thanh toán, hệ thống tự động ghi nhận đơn hàng cùng các lựa chọn cá nhân hóa, tính sản lượng vào chu kỳ cước và sinh Printfile độ phân giải cao ở hậu kỳ mà không làm chậm quy trình thanh toán; đồng thời cung cấp cho Seller bảng quản lý trực quan để kiểm tra từng đơn, xuất dữ liệu hàng loạt và dựng lại file in khi cần xử lý sự cố hoặc sửa thiết kế.

**Phạm vi triển khai:**
- [x] **Tiếp nhận đơn hàng tự động từ Shopify (7.1):** Tự động đồng bộ đơn hàng có sản phẩm MakeIt khi Buyer hoàn tất thanh toán, lưu đầy đủ thông tin khách hàng, dòng sản phẩm, tùy chọn cá nhân hóa và ghi nhận sản lượng tính phí cho hệ thống vận hành.
- [x] **Quản lý và tra cứu danh sách đơn hàng (7.1):** Cung cấp hai chế độ hiển thị dạng bảng và dạng lưới, tìm kiếm nhanh, lọc theo cửa hàng và ngày tạo đơn, sắp xếp, phân trang và xem chi tiết toàn diện từng đơn hàng cho Seller và nhân sự Fulfillment.
- [x] **Tải Printfile và xuất dữ liệu hàng loạt (7.1):** Cho phép chọn nhiều đơn hàng để tải hàng loạt Printfile hoặc xuất dữ liệu từng dòng sản phẩm ra tệp CSV (tự động chia nhỏ đóng gói ZIP khi dung lượng lớn) cho đội ngũ sản xuất.
- [x] **Sinh Printfile bất đồng bộ theo bản chụp lúc đặt hàng (7.2):** Tự động tạo Printfile độ phân giải cao sau khi đơn phát sinh dựa trên bản chụp dữ liệu và tài nguyên tại thời điểm Buyer đặt mua mà không chặn thanh toán Shopify Checkout cho Seller.
- [x] **Dựng lại Printfile theo 2 chế độ (7.2):** Cho phép Seller chủ động dựng lại Printfile cho một hoặc nhiều đơn hàng với hai lựa chọn rõ ràng là giữ nguyên bản chụp lúc đặt hàng hoặc cập nhật theo phiên bản Artwork mới nhất.

## 2. Context & Usecases

Trong kinh doanh POD cá nhân hóa, mỗi đơn hàng chứa bộ lựa chọn riêng của từng Buyer (tên, ngày kỷ niệm, ảnh tải lên, kiểu nhân vật, màu sắc, nhiều mặt in). Đội ngũ Fulfillment cần một nơi duy nhất để đối chiếu chính xác thông tin cá nhân hóa, nhận Printfile chuẩn sản xuất để gửi xưởng in và nhanh chóng khắc phục khi phát hiện lỗi chính tả hoặc lỗi bố cục trên thiết kế sau khi đơn đã phát sinh.

Các tình huống sử dụng chính:
- **Đồng bộ đơn mới và tự tạo file in ngay sau khi khách mua:** Buyer hoàn tất đặt mua sản phẩm cá nhân hóa trên Shopify; đơn hàng tự động xuất hiện trong bảng quản lý của MakeIt kèm Printfile được sinh bất đồng bộ đúng theo những gì Buyer đã xem và xác nhận lúc mua.
- **Rà soát đơn hàng trực quan trước khi gửi xưởng in:** Đầu ca làm việc, nhân sự Fulfillment lọc đơn theo ngày (hoặc theo cửa hàng khi vận hành đa cửa hàng), chuyển sang chế độ lưới để liếc nhanh toàn bộ ảnh Printfile, hoặc mở cửa sổ chi tiết đơn hàng để kiểm tra từng tùy chọn khách đã nhập và thông tin giao hàng.
- **Xuất lô đơn hàng và tải Printfile hàng loạt:** Cuối ngày hoặc vào mùa cao điểm, Seller chọn nhiều đơn hàng cùng lúc để tải toàn bộ Printfile về máy hoặc xuất bảng dữ liệu đơn hàng ra tệp CSV/ZIP gửi cho đối tác sản xuất.
- **Tạo lại Printfile khi gặp lỗi hạ tầng hoặc khi vừa sửa mẫu thiết kế:** Nếu một lô đơn bị lỗi tạo file in do sự cố mạng, Seller dựng lại theo bản chụp lúc đặt hàng để giữ nguyên lựa chọn gốc; nếu Seller vừa phát hiện và sửa lỗi chính tả trên Artwork mẫu, Seller dựng lại theo phiên bản Artwork mới nhất cho các đơn chưa in.

## 3. Expected Results

Sau khi sử dụng Orders & Printfile Fulfillment, Seller và đội ngũ vận hành đạt được:
- **Không gián đoạn trải nghiệm thanh toán của Buyer:** Toàn bộ quá trình đồng bộ chi tiết đơn hàng và dựng Printfile độ phân giải cao diễn ra bất đồng bộ phía sau, giữ nguyên tốc độ Shopify Checkout.
- **Kiểm tra nhanh và hạn chế tối đa sai sót in ấn:**
  - **Hiển thị trực quan số lượng file in:** Nhìn lướt qua bảng hoặc lưới là nhận biết ngay đơn có một hay nhiều Printfile nhờ kiểu ảnh đại diện xếp chồng và bố cục ghép ảnh thông minh.
  - **Đối chiếu đầy đủ trong một cửa sổ:** Mọi thông tin khách hàng, địa chỉ giao hàng, ảnh Printfile từng mặt in, bảng tùy chọn cá nhân hóa và liên kết tới Campaign gốc đều nằm gọn trong cửa sổ chi tiết đơn hàng.
- **Kiểm soát linh hoạt khi dựng lại Printfile:**
  - **An toàn mặc định:** Giữ đúng bản chụp lúc đặt hàng khi cần khắc phục lỗi kỹ thuật mà không làm thay đổi thiết kế khách đã chốt.
  - **Chủ động cập nhật khi cần:** Áp dụng nhanh bản sửa lỗi mới nhất trên Artwork cho các đơn hàng đã phát sinh mà không phải nhờ Buyer đặt lại.
- **Khép kín chuỗi vận hành POD:** Đơn hàng tự động liên thông với hệ thống tính cước theo sản lượng, đọc đúng chuẩn xuất Printfile của cửa hàng và kiểm soát dung lượng lưu trữ Printfile chặt chẽ.

## 4. Userflows

### 4.1 Xem danh sách đơn hàng (`List View`, `Grid View`) và trạng thái trống

| Bước 1: Trạng thái rỗng khi chưa có đơn hàng | Bước 2: Xem dạng bảng (`List View`) | Bước 3: Chuyển sang dạng lưới (`Grid View`) |
|---|---|---|
| ![Trạng thái rỗng khi chưa có đơn hàng](images/order-empty.png) | ![Danh sách đơn hàng dạng bảng List View](images/order-list-view.png) | ![Danh sách đơn hàng dạng lưới Grid View](images/order-grid-view.png) |
| Khi cửa hàng chưa phát sinh đơn hàng cá nhân hóa nào, trang đơn hàng (`Orders`) hiển thị màn hình hướng dẫn ngắn gọn cho biết Printfile sẽ tự xuất hiện tại đây ngay sau khi khách mua hàng để Seller kiểm tra trước khi gửi đối tác Fulfillment. | Chế độ mặc định hiển thị bảng gồm cột chọn, mã đơn (`Order Name`, hỗ trợ sắp xếp), ảnh xem trước file in (`Print file`), tên sản phẩm kèm số lượng (`Item`, `Qty`), tên và email khách hàng (`Customer`), thời gian đặt (`Date`) và nút mở chi tiết (`View Details`). Đơn có từ 2 Printfile trở lên hiển thị kiểu ảnh xếp chồng nghiêng để nhận diện ngay. | Seller bấm nút chuyển chế độ (`Grid View`) trên thanh tiêu đề để xem trực quan dạng thẻ lưới (4 cột trên màn hình `1440 px`). Vùng ảnh Printfile tự động ghép bố cục theo số lượng file in của đơn (`1`, `2`, `3` hoặc lưới `2×2` cho từ `4` file trở lên), giữ nguyên bộ lọc, từ khóa tìm kiếm và trang hiện tại. |

### 4.2 Tìm kiếm, lọc đơn hàng và phân trang

| Bước 1: Tìm kiếm có kết quả | Bước 2: Trạng thái không tìm thấy đơn hàng |
|---|---|
| ![Kết quả tìm kiếm đơn hàng kèm bộ đếm](images/search-results.png) | ![Trạng thái tìm kiếm không có kết quả](images/search-no-result.png) |
| Seller nhập mã đơn hàng, tên khách hàng hoặc email vào ô tìm kiếm (`Search order, customer name, email`) và có thể kết hợp bộ lọc cửa hàng (`Store`) hoặc ngày tạo đơn (`Date`). Hệ thống chờ ngừng gõ `300 ms` rồi truy vấn máy chủ, hiển thị tổng số kết quả ngay cạnh ô tìm kiếm, tự đưa về trang 1 và xóa trạng thái chọn hàng loạt trước đó để tránh thao tác nhầm. | Khi không có đơn hàng nào khớp với từ khóa hoặc bộ lọc đang chọn, danh sách hiển thị trạng thái không có kết quả (`No orders matched.`) kèm gợi ý thử từ khóa khác để Seller điều chỉnh nhanh. |

### 4.3 Xem chi tiết đơn hàng (`View Details`) và thao tác trực tiếp trên Printfile

| Bước 1: Mở cửa sổ chi tiết đơn hàng | Bước 2: Tải xuống hoặc dựng lại Printfile ngay trên ảnh xem trước |
|---|---|
| ![Cửa sổ chi tiết đơn hàng View Details](images/order-detail-modal.png) | ![Hover hiển thị tooltip Regenerate và Download trên ảnh Printfile](images/order-detail-hover-actions.png) |
| Bấm `View Details` (hoặc chọn thẻ đơn hàng) mở cửa sổ chi tiết giữ nguyên ngữ cảnh danh sách phía sau. Cột trái cố định hiển thị thông tin khách hàng (`Customer`: tên, số điện thoại, email, địa chỉ giao hàng và mốc `Ordered at`); cột phải cuộn dọc từng sản phẩm kèm ảnh Printfile có nhãn mặt in (`Front side`), nút `<` / `>` chuyển giữa các file, toàn bộ cặp tùy chọn cá nhân hóa của Buyer và thẻ thông tin Campaign (`Campaign` link, `SKU`, `Product Type`, `Variants`, `Collections`). Nút mũi tên lên/xuống trên thanh tiêu đề giúp chuyển nhanh qua lại giữa các sản phẩm/đơn mà không cần đóng cửa sổ. | Di chuột vào thanh công cụ nổi ở góc trên phải của khung ảnh Printfile để dùng hai thao tác nhanh: dựng lại (`Regenerate`) và tải file (`Download`) kèm chú thích tooltip tương ứng. Khi dựng lại thành công ngay trong cửa sổ chi tiết, ảnh Printfile tự động làm mới mà không đóng cửa sổ. |

### 4.4 Chọn nhiều đơn hàng, tải hàng loạt Printfile và xuất dữ liệu (`Export`)

| Bước 1: Chọn nhiều đơn ở `List View` | Bước 2: Chọn nhiều đơn ở `Grid View` | Bước 3: Tải hàng loạt Printfile thành công |
|---|---|---|
| ![Chọn nhiều đơn hàng ở chế độ List View](images/multiselect-list.png) | ![Chọn nhiều đơn hàng ở chế độ Grid View](images/multiselect-grid.png) | ![Thông báo tải Printfile hàng loạt thành công](images/batch-download-success.png) |
| Khi Seller tick chọn một hoặc nhiều đơn hàng, các dòng đã chọn nổi màu nền hồng nhạt và thanh thao tác hàng loạt (`N selected`, `Deselect`, `Regenerate`, `Download`) thay thế tạm cụm bộ lọc ở góc phải thanh công cụ. Nút xuất dữ liệu (`Export`) ở góc trên phải luôn sẵn sàng xuất danh sách đơn theo bộ lọc hiện hành ra tệp CSV/ZIP. | Trong `Grid View`, thẻ đơn hàng được chọn nổi viền và nền hồng nhạt. Với đơn có nhiều hơn `4` Printfile (như đơn `#SPF.1041`), ô thứ 4 trong lưới `2×2` hiển thị nhãn đếm số lượng file còn lại (ví dụ `+999`). | Bấm `Download` tải toàn bộ Printfile của các đơn đã chọn về máy và hiện thông báo góc dưới phải (`Download successfully`). Nếu có đơn chưa có Printfile hoặc chỉ tải được một phần, hệ thống hiện cảnh báo rõ ràng để Seller biết số lượng file đã lưu. |

### 4.5 Dựng lại Printfile hàng loạt (`Regenerate Printfile`)

| Bước 1: Đang tiến hành dựng lại Printfile | Bước 2: Hoàn tất và tải ngay file in mới |
|---|---|
| ![Cửa sổ tiến trình đang dựng lại Printfile](images/regenerating-progress.png) | ![Cửa sổ thông báo dựng lại Printfile thành công](images/regenerated-complete.png) |
| Sau khi bấm `Regenerate` (và chọn chế độ dựng lại theo quy tắc ở Mục 5.3 trong phạm vi `7.2`), hệ thống hiển thị cửa sổ tiến trình (`Regenerating print files of N orders` kèm thanh tiến trình và nút `Cancel`) và chạy tác vụ độc lập để không làm mất yêu cầu nếu đóng cửa sổ. | Khi tiến trình hoàn tất, cửa sổ báo thành công (`Print files regenerated`) nêu rõ số đơn đã dựng xong kèm hai nút tải ngay (`Download`) hoặc đóng (`Close`). Dung lượng Printfile tạo mới được ghi nhận vào hạn mức lưu trữ theo quy tắc của [Storage Management](../store-setup/storage-management/product-spec.md). |

## 5. Business Rules & Data

### 5.1 Tiếp nhận đơn hàng từ Shopify (`ORDERS_CREATE`)

- **Cơ chế bất đồng bộ:** Khi Buyer hoàn tất thanh toán trên Shopify, hệ thống nhận sự kiện `ORDERS_CREATE` và đưa vào hàng đợi xử lý bất đồng bộ, tuyệt đối không chặn luồng Shopify Checkout.
- **Lọc đơn hàng thuộc MakeIt:** Hệ thống kiểm tra siêu dữ liệu nhận diện đơn hàng của ứng dụng; chỉ các đơn hàng chứa sản phẩm cá nhân hóa từ MakeIt mới được lưu vào hệ thống.
- **Đồng bộ chi tiết đơn hàng:** Truy vấn đầy đủ thông tin `Line Items`, `Product`, `Variant`, `SKU`, `Product Type`, `Collections`, thuộc tính cá nhân hóa của Buyer (`Customize Options`) và thông tin giao hàng từ Shopify để lưu trữ.
- **Ghi nhận sản lượng tính phí:** Song song với việc lưu đơn hàng, hệ thống ghi nhận tổng số lượng sản phẩm cá nhân hóa (`line-item quantity`) vào chu kỳ cước hiện tại theo quy tắc tại [Subscription & Billing](../store-setup/billing-and-pricing/product-spec.md).
- **Cô lập dữ liệu theo cửa hàng:** Seller chỉ có quyền xem, tải Printfile, xuất dữ liệu và dựng lại Printfile cho các đơn hàng thuộc cửa hàng hợp lệ của mình.

### 5.2 Quy tắc danh sách, hiển thị Printfile, tìm kiếm, sắp xếp và xuất dữ liệu

- **Hiển thị ảnh đại diện Printfile (`Print File Display Rule`):**
  - **`List View`:** Đơn có `1` Printfile hiển thị 1 ảnh vuông; đơn có từ `2` Printfile trở lên hiển thị biểu tượng ảnh xếp chồng 2 lớp nghiêng.
  - **`Grid View`:**
    - `1` file: 1 ảnh toàn khung.
    - `2` file: 2 ảnh xếp chồng dọc (trên và dưới).
    - `3` file: 1 ảnh ngang lớn ở trên và 2 ảnh chia đôi ở dưới.
    - `4` file: lưới `2×2`.
    - `> 4` file: lưới `2×2` kèm nhãn đếm phần dư (`+N`, ví dụ `+999`) ở góc dưới phải ô thứ 4.
- **Tìm kiếm, lọc, sắp xếp và phân trang:**
  - **Tìm kiếm (`Search`):** Tìm theo mã đơn hàng (`Order Name`), tên khách hàng hoặc email; giới hạn tối đa `255` ký tự; độ trễ nhập liệu `300 ms` trước khi gửi yêu cầu.
  - **Lọc (`Filter`):** Hỗ trợ lọc theo ngày tạo đơn (`YYYY-MM-DD`) và bộ lọc cửa hàng (`Store`, kích hoạt đầy đủ khi mở [Multi-Store Sync](../store-setup/multi-store-sync/product-spec.md)).
  - **Sắp xếp (`Sort`):** Hỗ trợ sắp xếp tăng/giảm (`ASC` / `DESC`) theo `Order Name`, ngày tạo đơn trên Shopify (`Order Created At`) và ngày đồng bộ vào MakeIt.
  - **Phân trang và hành vi cuộn:** Số bản ghi mỗi trang cho phép cấu hình trong khoảng `1 – 100` (mặc định trên thiết kế là `10 / page`, máy chủ hỗ trợ tối đa `100`). Thanh tiêu đề và thanh bộ lọc giữ cố định phía trên vùng cuộn danh sách; khi danh sách vượt ngưỡng hiển thị màn hình sẽ bật thanh phân trang cố định ở chân trang.
  - **Tự đặt lại trạng thái chọn:** Mọi thay đổi về từ khóa tìm kiếm, bộ lọc ngày/cửa hàng, thứ tự sắp xếp hoặc chuyển trang đều tự động đưa về trang 1 (trừ khi chuyển trang) và xóa danh sách đang tick chọn để tránh thao tác nhầm trên các dòng không còn nhìn thấy.
- **Chọn hàng loạt và giới hạn xử lý:**
  - Chọn lẻ danh sách đơn hàng gửi tối đa **`250` đơn / lượt**.
  - Chọn toàn bộ kết quả theo bộ lọc (`Select All`) chỉ kích hoạt cờ chọn tất cả khi tổng số đơn đã chọn thực sự khớp toàn bộ tập kết quả đang lọc, tránh dựng lại nhầm các đơn ngoài trang đang xem.
- **Xuất dữ liệu đơn hàng (`Export CSV / ZIP`):**
  - Xuất theo đúng bộ lọc tìm kiếm và ngày tạo đơn đang áp dụng.
  - Tự động xuất tệp `.csv` cho từng dòng sản phẩm (kèm thông tin đơn, khách hàng, sản phẩm, thuộc tính cá nhân hóa và liên kết Printfile); khi tổng dung lượng dữ liệu vượt ngưỡng lớn, hệ thống tự động chia nhỏ và đóng gói thành các tệp `.zip` với kích thước tối đa **`4 GB` / phần**.

### 5.3 Sinh Printfile bất đồng bộ và 2 chế độ `Regenerate Printfile` (`7.2`)

- **Mặc định khi phát sinh đơn hàng mới (`ORDERS_CREATE`):**
  - Hệ thống kiểm tra trước hạn mức lưu trữ Printfile của tài khoản theo [Storage Management](../store-setup/storage-management/product-spec.md); nếu đã đạt `100% Cap`, chặn trước khi khởi chạy tác vụ với thông báo `Storage limit reached`.
  - Đọc thông số đầu ra cấp cửa hàng (hoặc bản ghi đè ở Campaign) từ [General Settings — Printfile Output](../store-setup/general-settings/product-spec.md) như định dạng, `300 DPI`, `Bleed`, `Trim marks`, `Color profile`.
  - Dựng Printfile **bất đồng bộ** từ **bản chụp dữ liệu và tài nguyên tại thời điểm Buyer đặt hàng (`Order-time Snapshot`)**, sau đó gắn tệp vào đơn hàng trên MakeIt và đồng bộ về Shopify Admin để chuyển tiếp tới đối tác Fulfillment.
- **Hai chế độ khi Seller chủ động bấm `Regenerate Printfile`:**
  - Trước khi khởi chạy tiến trình dựng lại, giao diện yêu cầu Seller chọn một trong hai chế độ:
    1. **Giữ bản chụp lúc đặt hàng (`Keep order-time snapshot`, mặc định khuyến nghị):** Dựng lại Printfile từ đúng dữ liệu cá nhân hóa và phiên bản Artwork/Asset tại thời điểm Buyer đặt mua. Dùng khi lần dựng trước bị lỗi mạng hoặc lỗi hạ tầng.
    2. **Cập nhật theo phiên bản Artwork mới nhất (`Update to latest Artwork version`):** Dựng lại Printfile theo cấu trúc và tài nguyên mới nhất hiện tại của Artwork gốc, vẫn giữ nguyên dữ liệu cá nhân hóa Buyer đã nhập. Dùng khi Seller vừa sửa lỗi chính tả, căn chỉnh bố cục hoặc thay tài nguyên hỏng trên Artwork mẫu cho đơn đã đặt.
- **Tác động dung lượng lưu trữ khi dựng lại:** File Printfile mới sinh ra từ thao tác `Regenerate` được **cộng dồn** vào dung lượng sử dụng thực tế nếu file cũ vẫn còn tồn tại trên hệ thống.

## 6. Decisions

| Chủ đề | Quyết định |
|---|---|
| Sinh Printfile bất đồng bộ từ Order-time Snapshot (PO chốt 04/11/2026) | Không chặn Shopify Checkout; khi nhận sự kiện `ORDERS_CREATE`, luôn dựng Printfile bất đồng bộ từ bản chụp dữ liệu và tài nguyên tại đúng thời điểm Buyer đặt mua để bảo toàn cam kết với khách hàng. |
| Hai chế độ khi bấm `Regenerate Printfile` (PO chốt 08/11/2026) | Bắt buộc cho Seller chọn giữa `Keep order-time snapshot` (mặc định an toàn) và `Update to latest Artwork version` (áp dụng bản sửa Artwork mới nhất) trước khi khởi chạy tác vụ dựng lại. |
| Giới hạn lô xử lý và đóng gói xuất dữ liệu | Chọn danh sách đơn lẻ hỗ trợ tối đa `250` đơn mỗi lượt (hoặc dùng chế độ chọn toàn bộ tập kết quả); xuất dữ liệu hỗ trợ `.csv` và tự động chia nhỏ đóng gói `.zip` tối đa `4 GB` mỗi phần. |
| Ranh giới với các phân hệ liên quan | Việc Buyer tự sửa nội dung cá nhân hóa trước khi thanh toán thuộc [Cart Page Personalization Editing](../storefront/widget/cart-page/product-spec.md); cấu hình định dạng/DPI/Bleed thuộc [General Settings](../store-setup/general-settings/product-spec.md); quản lý hạn mức dung lượng và tự động xóa file cũ thuộc [Storage Management](../store-setup/storage-management/product-spec.md). |
| Chuẩn hóa copy và chi tiết UI từ Figma khi triển khai | (1) Trên màn hình không tìm thấy đơn hàng, sửa chuỗi `"Please try another key words"` thành `"Please try different keywords"` và chuẩn hóa số ít/số nhiều `"0 results"`; (2) Bổ sung màn hình/bước chọn 2 chế độ `Regenerate` (`Keep order-time snapshot` vs `Update to latest Artwork version`) ngay trước cửa sổ tiến trình `Regenerating print files`; (3) Bộ lọc `Store` trên thanh công cụ chỉ mở hiển thị khi tài khoản kích hoạt nhiều cửa hàng ([Multi-Store Sync](../store-setup/multi-store-sync/product-spec.md)); (4) Đảm bảo khối thông tin `Customer` cột trái trong cửa sổ `View Details` giữ khoảng cách dòng cố định khi cuộn cột phải. |

## 7. References

- **Phân hệ liên quan:**
  - [Subscription & Billing](../store-setup/billing-and-pricing/product-spec.md): ghi nhận sản lượng đơn hàng cá nhân hóa theo chu kỳ cước.
  - [General Settings: Printfile Output](../store-setup/general-settings/product-spec.md): thông số định dạng, DPI, vùng bù xén và hệ màu đầu ra.
  - [Printfile Storage & Quota Management](../store-setup/storage-management/product-spec.md): kiểm tra hạn mức trước khi sinh Printfile và cộng dồn dung lượng khi dựng lại.
  - [Multi-Store Connection & Resource Sync](../store-setup/multi-store-sync/product-spec.md): danh sách đơn hàng hợp nhất và bộ lọc cửa hàng.
  - [Cart Page Personalization Editing](../storefront/widget/cart-page/product-spec.md): sửa tùy chọn cá nhân hóa trước khi hoàn tất đơn hàng.
- **Tài liệu nền tảng:** [PRODUCT.md](../../PRODUCT.md) · [FEATURE-MAP.md](../../FEATURE-MAP.md) · [CONTEXT.md](../../CONTEXT.md) · [DOMAIN-MODEL.md](../../DOMAIN-MODEL.md) · [USER-JOURNEYS.md](../../USER-JOURNEYS.md)
