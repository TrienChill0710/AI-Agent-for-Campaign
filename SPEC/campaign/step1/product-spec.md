# Đặc tả sản phẩm — Step 1: Add Artwork & Mockup

- **Tính năng:** Step 1: Add Artwork & Mockup (`5.2` trong [FEATURE-MAP.md](../../../FEATURE-MAP.md))
- **Đối tượng sử dụng:** Seller (chọn Artwork nguồn, chọn hoặc tải lên Mockups, gắn từng Page vào Print Area và căn chỉnh vị trí)
- **Trạng thái:** `production` (nền tảng Step 1 đơn Page) · `ready-for-dev` (bản thiết kế mới 3 nhánh Print Area, đa Page và điểm vào Dashboard)
- **Cập nhật:** 2026-12-05
- **Thiết kế Figma:** [Create Kampaign — 1. Add artwork and mockup](https://www.figma.com/design/4AvNnaaNPtHSowvSxdGsLg/Create-Kampaign?node-id=1-32&m=dev)

## 1. Overview

Step 1 là bước khởi đầu của quy trình tạo Campaign, giúp Seller chọn đúng 1 Artwork nguồn, chọn hoặc tải lên một hay nhiều Mockup sản phẩm, sau đó gắn từng Page của Artwork lên các vùng in tương ứng và tinh chỉnh vị trí hiển thị. Thiết kế mới xử lý đồng bộ cả Artwork đơn trang lẫn nhiều trang (mặt trước, mặt sau, tay áo) và hỗ trợ đầy đủ 3 tình huống thực tế của Mockup: tự động điền vùng in mặc định, thêm Page vào vùng in còn trống và đặt Artwork trực tiếp lên Mockup chưa định nghĩa vùng in.

**Phạm vi triển khai:**
- [x] Chọn 1 Artwork nguồn, chọn nhiều Mockup sản phẩm và căn chỉnh vị trí Artwork trên Mockup cho luồng đơn trang.
- [x] Bổ sung điểm vào đầy đủ từ cả màn hình chào mừng (chưa có Campaign) lẫn danh sách Campaign (đã có Campaign).
- [x] Hiển thị thông tin đa trang và xem trước từng Page của Artwork ngay trong bước chọn Artwork.
- [x] Cho phép tải trực tiếp ảnh sản phẩm từ máy tính ngay tại bước chọn Mockup.
- [x] Triển khai màn hình gắn Artwork vào vùng in theo 3 nhánh: tự động điền mặc định kèm đổi trang và tinh chỉnh hợp nhất, thêm trang vào vùng in còn trống, và đặt trang trực tiếp lên Mockup chưa có vùng in.
- [x] Áp dụng quy tắc đa trang (một Mockup gắn được nhiều trang, dùng lặp trang giữa các Mockup), cho phép lưu nháp khi còn trang trống và kiểm tra đủ trang khi xuất bản.

## 2. Context & Usecases

Một sản phẩm cá nhân hóa thường có nhiều góc chụp Mockup (mặt trước, mặt sau, góc nghiêng, nhiều màu áo) và nhiều mặt in khác nhau trong cùng một Artwork. Nếu hệ thống ép mỗi Page chỉ gắn cố định một vùng in hoặc không hỗ trợ ảnh sản phẩm mới tải chưa dựng sẵn vùng in, Seller sẽ phải quay đi quay lại thư viện Mockup nhiều lần.

Các tình huống sử dụng chính:
- **Chọn đúng Artwork nhiều trang ngay từ danh sách:** Seller di chuột lên cụm ảnh thu nhỏ số trang trên thẻ Artwork để xem trước mặt trước, mặt sau và tên từng Page trước khi quyết định chọn.
- **Gắn đồng thời nhiều Page lên một Mockup nhiều vùng in:** Trên Mockup áo có cả vùng in ngực và vùng in thân lớn, Seller giữ Page tự động điền ở vùng đầu tiên, sau đó bấm thêm trực tiếp trên vùng trống thứ hai để gắn tiếp Page khác (hoặc lặp lại cùng một Page trên nhiều Mockup màu áo khác nhau).
- **Dùng nhanh ảnh sản phẩm tải từ máy tính chưa có vùng in:** Seller kéo thả ảnh sản phẩm mới ngay tại bước chọn Mockup, sau đó đặt thẳng Page lên ảnh ở bước rà soát để kích thước và vị trí của chính Artwork làm vùng in.
- **Căn chỉnh đồng bộ cho nhiều Mockup màu áo:** Seller mở panel tinh chỉnh hợp nhất để căn giữa, đổi kích thước, xoay hoặc lật Page rồi áp dụng nhanh sang các Mockup khác thay vì chỉnh lặp lại từng ảnh.

## 3. Expected Results

Sau khi hoàn tất Step 1, Seller có được:
- **Bộ Mockup gắn Artwork chính xác cho mọi góc nhìn và mặt in:**
  - **Mockup có sẵn vùng in:** tự động điền vùng in đầu tiên và dễ dàng thêm, đổi từng Page vào các vùng in còn lại.
  - **Mockup ảnh mới tải chưa có vùng in:** đặt trực tiếp Page lên sản phẩm mà không cần thoát sang Mockup Editor.
  - **Tinh chỉnh trực quan, giữ ổn định khi đổi bố cục:** căn chỉnh vị trí, kích thước, xoay và lật gắn theo từng Page nên không bị lệch khi Buyer đổi Layout.
- **Tiết kiệm thao tác lặp khi làm việc với nhiều biến thể màu áo:** xem nhanh bằng cột ảnh thu nhỏ bên trái, cuộn dọc toàn bộ Mockup và đồng bộ căn chỉnh hàng loạt.
- **Tự động lưu bản nháp và mở khóa Step 2:** có thể tạm lưu kể cả khi còn Page chưa gắn Mockup và quay lại chỉnh sửa bất cứ lúc nào từ Campaign Overview.

## 4. Userflows

### 4.1 Điểm vào tạo Campaign & Step 1.1: Chọn Artwork (`Choose an artwork`)

| Bước 1: Mở từ danh sách (`+ Add`) hoặc Welcome | Bước 2: Lưới chọn Artwork & xem đa trang | Nhánh: Thư viện rỗng / Không khớp tìm kiếm |
|---|---|---|
| ![Điểm vào từ Campaign Dashboard bằng nút + Add](images/00-campaign-dashboard-entry.png) | ![Hover cụm thumbnail Page mở tooltip Pages of artwork](images/04-choose-artwork-pages-tooltip-hover.png) | ![Trạng thái thư viện Artwork rỗng với nút Create artwork](images/06-choose-artwork-empty-library.png) |
| Từ danh sách Campaign bấm thêm mới (`+ Add`) hoặc bấm tạo Campaign đầu tiên (`Create your first campaign`) trên màn chào mừng để mở modal chọn Artwork (`1/3`). Đóng sớm (`Cancel`) sẽ đưa về Campaign Overview với Step 1 đang mở nút `Start`. | Lưới 5 cột cho chọn đúng `1` Artwork; thẻ Artwork từ 2 trang trở lên hiện số trang (`Including N pages`) và cụm ảnh thu nhỏ. Di chuột vào cụm này mở chú giải xem trước các trang (`Pages of artwork`, cuộn ngang khi có `> 3` trang). | Nếu thư viện chưa có Artwork, ẩn thanh tìm kiếm và hiện nút điều hướng tạo mới (`Create artwork`); nếu tìm kiếm không khớp, giữ nguyên thanh tìm kiếm và báo không có kết quả (`No result found`). |

### 4.2 Step 1.2: Chọn và tải lên Mockup (`Choose product mockups`)

| Bước 1: Chọn nhiều Mockup & ô tải ảnh đầu lưới | Nhánh 1: Thư viện Mockup rỗng | Nhánh 2: Tìm kiếm không khớp kết quả |
|---|---|---|
| ![Modal Choose product mockups với ô Upload ở vị trí đầu và chọn nhiều Mockup](images/08-choose-mockups-grid.png) | ![Trạng thái thư viện Mockup rỗng kèm nút Create mockup](images/09-choose-mockups-empty-library.png) | ![Trạng thái No result found khi tìm Mockup không khớp](images/10-choose-mockups-no-result.png) |
| Lưới 5 cột đặt sẵn thẻ tải ảnh (`Drag and drop an image` / `Add files`) ở ô đầu tiên, cho phép tích chọn nhiều Mockup (có sẵn hoặc chưa có vùng in) mà không hiển thị thanh chọn Page ở bước này. Nút tiếp tục (`Next`) chỉ bật khi đã chọn ít nhất `1` Mockup. | Khi chưa có Mockup nào trong thư viện, hiện nút tạo mới (`Create mockup`). | Khi từ khóa không khớp, giữ nguyên thanh tìm kiếm và sắp xếp (`Sort by`) kèm thông báo không tìm thấy (`No result found`). |

### 4.3 Step 1.3 (Nhánh A): Tự động điền vùng in, đổi trang (`Change page`) & tinh chỉnh (`Adjust artwork`)

| Bước 1: Tự động điền & mở sẵn bảng chọn trang | Bước 2: Click ngoài đóng bảng, click lại mở thanh nổi | Bước 3: Đổi trang (`Change page`) |
|---|---|---|
| ![Tự động điền Print Area đầu trên Mockup 1 kèm bảng chọn Page đang mở](images/11-review-mockups-default.png) | ![Click lại vào ảnh Page mở Floating Toolbar Change page và Adjust artwork](images/13-review-mockups-change-page.png) | ![Nhấn Change page mở bảng chọn Page phía trên thanh công cụ nổi](images/15-review-mockups-adjust-artwork.png) |
| Khi vào màn gắn Artwork (`3/3`), hệ thống tự điền 1 vùng in mặc định trên Mockup 1 và mở sẵn bảng chọn trang (`Page Picker Panel`). Cột trái liệt kê dọc ảnh thu nhỏ các Mockup để nhảy nhanh hoặc đồng bộ khi cuộn. | Nhấn ra ngoài để đóng bảng chọn (giữ khung 4 góc co giãn trực tiếp); nhấn lại vào ảnh Page để mở thanh công cụ nổi gồm đổi trang (`Change page`, tự ẩn khi Artwork chỉ có 1 trang) và tinh chỉnh (`Adjust artwork`). | Chọn một trang khác trong bảng đổi trang (`Change page`, cuộn ngang `<` / `>` khi `> 3` trang) để thay thế tức thì nội dung trên vùng in. |

| Bước 4: Panel tinh chỉnh hợp nhất (`Adjust artwork`) & áp dụng hàng loạt |
|---|
| ![Panel Adjust artwork gồm 6 Alignment, kích thước, xoay lật và Apply for all mockups](images/16-review-mockups-apply-for-all.png) |
| Bấm tinh chỉnh (`Adjust artwork`) mở panel hợp nhất gồm 6 nút căn lề, kích thước `W`/`H` kèm khóa tỷ lệ, góc xoay, xoay `+90°`, lật ngang/dọc và nút áp dụng cho mọi Mockup (`Apply for all mockups`, tự ẩn khi Campaign chỉ có 1 Mockup). |

### 4.4 Step 1.3 (Nhánh B): Thêm trang vào vùng in trống (`Add new`)

| Bước 1: Vùng in trống & hover hiện `Add artwork` | Bước 2: Bấm `+` mở bảng chọn trang | Bước 3: Chọn trang điền vào khung nét đứt |
|---|---|---|
| ![Hover nút cộng trên vùng lưới xanh của Print Area trống hiện tooltip Add artwork](images/18-add-new-page-step2.png) | ![Bấm dấu cộng mở bảng chọn Page ngay phía trên Print Area](images/19-add-new-page-step3.png) | ![Chọn Page đặt vào Print Area và chuyển sang viền nét đứt](images/20-add-new-page-step4.png) |
| Mọi vùng in chưa gắn Page hiện nền lưới xanh kèm nút tròn `+`; di chuột vào nút chuyển xanh đậm và hiện chú giải thêm thiết kế (`Add artwork`). | Nhấn `+` mở bảng chọn trang ngay phía trên vùng in (cho phép chọn bất kỳ Page nào, kể cả Page đã gắn ở vùng in hoặc Mockup khác). | Chọn 1 Page sẽ gỡ nền lưới xanh, đặt trang vào trong khung nét đứt và đánh dấu chọn để Seller đổi nhanh nếu cần. |

### 4.5 Step 1.3 (Nhánh C): Đặt Artwork lên Mockup chưa có vùng in (`Mockup has no print areas`)

| Bước 1: Lớp phủ hướng dẫn & nút `+ Add artwork` | Bước 2: Bấm `+` mở bảng chọn trang | Bước 3: Đặt Page trực tiếp lên Mockup |
|---|---|---|
| ![Mockup chưa có Print Area hiển thị lớp phủ tối kèm nút cộng và dòng giải thích](images/21-no-print-area-step1.png) | ![Bấm dấu cộng trên lớp phủ tối mở bảng chọn Page](images/23-no-print-area-step3.png) | ![Chọn Page gỡ lớp phủ và đặt trực tiếp Artwork lên Mockup không có khung nét đứt](images/24-no-print-area-step4.png) |
| Áp dụng cho Mockup chưa có Print Area hoặc ảnh vừa tải ở Step 1.2: phủ nền tối kèm nút `+`, tiêu đề `Add artwork` và dòng giải thích kích thước cùng vị trí Artwork định nghĩa luôn vùng in. | Di chuột vào `+` hiện chú giải `Add artwork`; nhấn `+` mở bảng chọn trang trong khi vẫn giữ lớp phủ hướng dẫn tới khi chọn xong. | Khi chọn 1 Page, lớp phủ biến mất hoàn toàn và trang được đặt trực tiếp lên Mockup không có khung nét đứt để Seller tự kéo thả hoặc tinh chỉnh bằng `Adjust artwork`. |

## 5. Business Rules & Data

### 5.1 Quy tắc Step 1.1 (`Choose an artwork`) và Step 1.2 (`Choose product mockups`)
- **Ràng buộc Artwork nguồn (`1:1`):** mỗi Campaign chọn đúng `1` Artwork và đọc nguyên cấu trúc `Page` / `Layout` / `Layer` của Artwork đó.
- **Ảnh đại diện từng Page:** thumbnail của mỗi Page trong thẻ Artwork (`Including N pages`), tooltip `Pages of artwork` và `Change page panel` được lấy từ **Layout có nhiều Layer nhất** trong Page đó.
- **Cuộn ngang khi có `> 3` Pages:** hiển thị đủ 2–3 trang không cần mũi tên; khi `> 3` trang hiển thị mũi tên `>` (ở đầu), cả `<` và `>` (ở giữa), và `<` (ở cuối danh sách).
- **Quy tắc chọn và tải ảnh Mockup (đồng bộ với [SPEC/mockup/product-spec.md](../../mockup/overview.md)):**
  - Không hiển thị thanh chọn Page ở Step 1.2; cho phép chọn nhiều Mockup không giới hạn số lượng tối đa; nút `Next` chỉ bật khi đã chọn `>= 1` Mockup và không còn tiến trình tải ảnh dang dở.
  - Định dạng và giới hạn tải ảnh trực tiếp tại Step 1.2: chỉ nhận **`PNG`**, **`JPG` / `JPEG`**, tối đa **`5 MB`/tệp**, tối đa **`200` tệp/lần tải**. Lỗi đơn lẻ hiện toast (`"Only PNG and JPG files are supported"`, `"File size exceeds 5MB limit"`, `"Maximum 200 images per upload reached"`); tải hàng loạt có lỗi hiện `Upload Summary Popup`.
- **Tìm kiếm, sắp xếp và tải dữ liệu:** tìm kiếm kích hoạt khi nhấn `Enter` (khớp một phần, không phân biệt hoa/thường, bỏ khoảng trắng thừa); `Sort by` gồm 4 tùy chọn (`A → Z`, `Z → A`, `Date created`, `Last viewed`); lưới hiện skeleton khi tải và toast kèm nút `Retry` khi lỗi API.

### 5.2 Quy tắc ánh xạ `Page ↔ Print Area` và căn chỉnh ở Step 1.3
- **Quan hệ `Page ↔ Print Area`:**
  - Mỗi `Print Area` gắn tối đa `1` Page (hoặc để trống).
  - `1` Mockup có nhiều `Print Area` gắn được nhiều Page đồng thời.
  - Cùng `1` Page được phép gắn lặp trên nhiều `Print Area` hoặc nhiều Mockup khác nhau.
- **Phạm vi căn chỉnh và kiểm soát biên:**
  - Mọi thông số vị trí, kích thước, xoay và lật trong `Adjust artwork` gắn theo **Page** tại vùng in đó (đổi `Layout` trong cùng Page giữ nguyên căn chỉnh).
  - Cho phép kéo hoặc phóng Page tràn biên vùng in (`bleed`) kèm thanh cảnh báo vàng (`partial` / `full`), không khóa cứng biên; bật `Smart Guide` bắt dính vào tâm và 4 cạnh Print Area khi di chuyển.
  - Nút `Change page` ẩn hoàn toàn khi Artwork chỉ có `1` Page; nút `Apply for all mockups` ẩn hoàn toàn khi Campaign chỉ có `1` Mockup.
- **Lưu nháp, `Done`, `Back` và `Edit Step 1`:**
  - Nhấn `Done` tự động lưu bản nháp `Draft`, đóng modal, đánh dấu Step 1 hoàn tất (`✓` + nút `Edit`) và mở khóa Step 2. Nhấn `Edit` từ Campaign Overview mở thẳng vào Step 1.3 với dữ liệu vị trí đã lưu.
  - Khi nhấn `Back` từ Step 1.3 về Step 1.2 sửa danh sách Mockup, giữ nguyên thông số căn chỉnh cho các Mockup vẫn được giữ lại.
  - Cho phép lưu nháp khi còn Page chưa gắn Mockup; trước khi `Publish campaign`, mọi Page của Artwork đều phải gắn ít nhất `1` Mockup (chặn xuất bản và chỉ rõ tên Page thiếu).

### 5.3 Chuẩn hóa UI copy từ Figma khi triển khai
- Sửa đoạn mô tả màn `Welcome to campaign` (tránh lặp nội dung nháp về `Clipart Libraries`) và sửa nhãn `Step 4` trên nền mờ thành `Step 3` cho `Setup option sets`.
- Đổi placeholder tìm kiếm ở Step 1.2 từ `"Search artwork..."` thành `"Search mockups..."`, bỏ nút `Sort by` vẽ trùng trên màn `No result found`, khóa nút `Next` ở các trạng thái chưa chọn Mockup, và đồng bộ mũi tên `<` ở trạng thái cuối của tooltip `Pages of artwork`.

## 6. Decisions

| Chủ đề | Quyết định |
|---|---|
| Thiết kế Step 1.3 làm Source of Truth | Chốt UX 3 nhánh theo Figma `23/11/2026`: cột thumbnail Mockup trái + danh sách dọc Mockup + auto-fill 1 Print Area ở Mockup 1 mở sẵn Page Picker + nút `+` `Add artwork` trên Print Area trống và Mockup chưa có Print Area (`"Artwork's size and position define the print area."`). |
| Quan hệ `Page ↔ Print Area` & căn chỉnh theo Page | Bỏ giới hạn `1:1` cũ; cho gắn nhiều Page trên 1 Mockup và dùng lặp Page giữa các Mockup; căn chỉnh lưu theo Page (giữ nguyên khi đổi Layout). |
| Giới hạn tải ảnh Mockup | Giữ đồng bộ với Mockup Library: `PNG`, `JPG/JPEG`, tối đa `5 MB`/tệp, tối đa `200` tệp/lần tải. |
| Điều kiện lưu nháp vs. Publish | Cho lưu nháp khi còn Page trống; chặn `Publish campaign` kèm chỉ rõ tên Page nếu còn Page chưa gắn vào Mockup nào. |
| Hành vi ẩn cần PO chốt bổ sung trước khi dev | (1) Có bổ sung nút `Remove` gỡ Page khỏi Print Area về lại `+` không; (2) `Apply for all mockups` chỉ đồng bộ sang các Print Area gắn **cùng Page đó** (quy đổi `%`) hay áp cho mọi Print Area; (3) Mockup chưa có Print Area giới hạn tối đa `1` Page và chỉ lưu Print Area trong phạm vi Campaign hay ghi ngược về Mockup Library; (4) nút `Done` cho qua Step 2 ngay khi còn Page trống (chỉ chặn lúc Publish) hay yêu cầu gắn đủ ngay ở Step 1.3. |

## 7. References

- **Tài liệu cùng phân hệ:** [Tổng quan Campaign](../overview.md) · [Step 2: Link Shopify Products](../step2/product-spec.md) · [Step 3: Setup Option Sets](../step3-option-set/product-spec.md)
- **Tài liệu liên quan:** [Mockup Library & Editor](../../mockup/overview.md) · [Pages trong Artwork](../../artwork/layout-and-page/pages/product-spec.md)
- **Tài liệu nền tảng:** [FEATURE-MAP.md](../../../FEATURE-MAP.md) · [CONTEXT.md](../../../CONTEXT.md) · [DOMAIN-MODEL.md](../../../DOMAIN-MODEL.md)
