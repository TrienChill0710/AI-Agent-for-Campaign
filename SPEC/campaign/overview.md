# Đặc tả tổng quan — Campaign & Option Set

- **Phân hệ:** Campaign & Option Set (`Module 5` / `5.1` trong [FEATURE-MAP.md](../../FEATURE-MAP.md))
- **Đối tượng sử dụng:** Seller (tạo, cấu hình, quản lý và xuất bản Campaign) · Buyer (trải nghiệm kết quả trên Storefront sau khi xuất bản)
- **Trạng thái:** `production` (quản lý Campaign, vòng đời trạng thái và luồng Step 1–3 đơn Page) · `ready-for-dev` (cập nhật Step 1 ba nhánh Print Area, nối dữ liệu đa cửa hàng & trạng thái `Used` ở Step 2, luồng Multi-Page Option List & Auto-save ở Step 3, engine tự động sinh Scenario và hoàn thiện bước kiểm tra trước khi Publish / xem Storefront)
- **Cập nhật:** 2026-12-05
- **Thiết kế Figma:** [Create Kampaign](https://www.figma.com/design/4AvNnaaNPtHSowvSxdGsLg/Create-Kampaign?m=dev)

## 1. Overview

Campaign & Option Set là phân hệ kết nối toàn bộ tài nguyên đã chuẩn bị (Artwork, Mockup và sản phẩm trên cửa hàng Shopify) thành một sản phẩm cá nhân hóa hoàn chỉnh để mở bán trên Storefront. Một Campaign luôn xoay quanh đúng 1 Artwork nguồn, ghép lên một hoặc nhiều Mockup theo từng Page in ấn, liên kết với một hoặc nhiều sản phẩm Shopify cùng các biến thể (màu sắc, kích cỡ), và cấu hình bộ tùy chọn cá nhân hóa (`Option Set`) dành cho Buyer.

Quy trình tạo một Campaign gồm 3 bước chính trên màn hình tổng quan, nối tiếp tới bước xuất bản và kiểm tra trên Storefront:
- **Step 1 (Chọn Artwork, Mockup và đặt thiết kế lên vùng in):** chọn 1 Artwork nguồn, chọn hoặc tải lên nhiều Mockup sản phẩm, gắn từng Page của Artwork vào các vùng in (hoặc đặt trực tiếp lên Mockup chưa có vùng in) và căn chỉnh vị trí.
- **Step 2 (Chọn sản phẩm Shopify và liên kết biến thể):** chọn một hoặc nhiều sản phẩm khả dụng từ một hoặc nhiều cửa hàng Shopify đã kết nối và gắn Mockup tương ứng cho các biến thể sản phẩm.
- **Step 3 (Thiết lập danh sách tùy chọn cá nhân hóa):** khởi tạo từ bộ kịch bản gợi ý sinh tự động từ Artwork (hoặc tự tạo từ đầu), tinh chỉnh kiểu hiển thị, thứ tự, điều kiện ẩn/hiện theo từng trang và xem thử như Buyer.
- **Quản lý vòng đời, xuất bản và kiểm tra Storefront:** quản lý toàn bộ danh sách Campaign theo vòng đời trạng thái, lưu nháp tự động qua từng bước, kiểm tra điều kiện hợp lệ trước khi xuất bản và mở xem sản phẩm trên cửa hàng Shopify.

**Phạm vi triển khai:**
- [x] Quản lý danh sách Campaign (tìm kiếm, sắp xếp, tạo mới, nhân bản, xóa) và vòng đời trạng thái chuẩn từ bản nháp đến đang mở bán hoặc tạm ngưng.
- [x] Màn hình tổng quan Campaign điều phối tuần tự 3 bước, hỗ trợ đổi tên Campaign trực tiếp trên thanh tiêu đề và lưu bản nháp.
- [x] Luồng nền tảng Step 1, Step 2 và Step 3 cho Artwork đơn trang.
- [x] Cập nhật Step 1 hỗ trợ đa trang và 3 nhánh gắn vùng in (tự động điền mặc định, thêm vào vùng in trống và Mockup chưa có vùng in) ([step1](step1/product-spec.md)).
- [x] Hoàn thiện nối dữ liệu Shopify thật ở Step 2 gồm khóa sản phẩm đã dùng và chọn gộp sản phẩm từ nhiều cửa hàng trong cùng 1 Campaign ([step2](step2/product-spec.md)).
- [x] Mở rộng Step 3 hỗ trợ Artwork nhiều trang, tự động lưu khi đóng, tooltip riêng cho từng ô chọn và cảnh báo phụ thuộc điều kiện ([step3-option-set](step3-option-set/product-spec.md)).
- [x] Engine tự động sinh kịch bản tùy chọn từ toàn bộ khả năng cá nhân hóa của Artwork ([scenario](scenario/product-spec.md)).
- [x] Hoàn thiện giao diện tổng hợp kiểm tra trước khi xuất bản và luồng mở xem trực tiếp trên trang sản phẩm Shopify (phát hiện trạng thái Theme App Embed).

## 2. Context & Usecases

Sau khi chuẩn bị xong Artwork và kho Mockup, Seller cần nhanh chóng ghép chúng lên các sản phẩm gốc đang quản lý trên Shopify để mở bán mà không bị lệch vị trí in, gắn nhầm ảnh sản phẩm cho biến thể màu hoặc tạo ra bảng tùy chọn rườm rà khiến Buyer khó chọn.

Các tình huống sử dụng chính:
- **Mở bán một thiết kế lên nhiều dòng sản phẩm và nhiều cửa hàng Shopify:** Seller chọn 1 Artwork (ví dụ mẫu gia đình gồm mặt trước và mặt sau), ghép lên bộ Mockup áo thun và áo hoodie, chọn cùng lúc nhiều sản phẩm từ các cửa hàng Shopify đã kết nối rồi gắn đúng Mockup theo màu áo cho từng biến thể.
- **Làm việc theo từng chặng với cơ chế tự động lưu bản nháp:** Seller hoàn tất Step 1 hoặc Step 2 có thể tạm dừng mà không mất dữ liệu (kể cả khi một số Page chưa gắn hết Mockup), sau đó quay lại chỉnh sửa tiếp từng bước trên màn hình tổng quan trước khi xuất bản.
- **Tối ưu trải nghiệm chọn lựa cho Buyer trước khi mở bán:** Tại Step 3, Seller nhận bộ tùy chọn sinh sẵn từ Artwork, sắp xếp lại theo từng mặt in, thêm tùy chọn tùy chỉnh làm công tắc điều kiện ẩn/hiện rồi kiểm thử toàn bộ trên chế độ xem như Buyer trước khi xuất bản.

## 3. Expected Results

Sau khi sử dụng phân hệ Campaign & Option Set, Seller có được:
- **Quy trình xuất bản sản phẩm cá nhân hóa gọn gàng, kiểm soát lỗi trước khi lên sóng:**
  - **Ánh xạ chính xác từng mặt in:** mọi Page của Artwork được đặt đúng vị trí trên Print Area của Mockup trước khi cho phép xuất bản.
  - **Không xung đột sản phẩm giữa các Campaign:** sản phẩm Shopify đã gắn cho Campaign khác được khóa tự động để tránh đè cấu hình trên Storefront.
  - **Bộ tùy chọn gọn nhẹ cho Buyer:** sinh tự động từ Artwork và tối ưu bằng điều kiện ẩn/hiện, sẵn sàng hiển thị Live Preview theo thời gian thực.
- **Linh hoạt mở rộng quy mô bán hàng:** dùng cùng 1 Artwork cho nhiều sản phẩm gốc, kết hợp nhiều cửa hàng Shopify trong cùng 1 Campaign và dễ dàng tạm ngưng hoặc cập nhật lại khi cần.
- **Bảo toàn công sức cấu hình khi thiết kế thay đổi:** mọi chỉnh sửa trên Option Set được giữ nguyên khi quay lại; khi Artwork thay đổi, hệ thống cảnh báo phần bị ảnh hưởng để Seller chủ động xem và cập nhật thay vì ghi đè.

## 4. Userflows

### 4.1 Luồng tổng thể từ danh sách Campaign đến Storefront

| Bước 1: Tạo mới & gắn Artwork lên Mockup (Step 1) | Bước 2: Chọn sản phẩm Shopify & nối biến thể (Step 2) | Bước 3: Thiết lập tùy chọn & Xuất bản (Step 3) |
|---|---|---|
| ![Step 1: Đặt Page của Artwork lên Print Area của Mockup](step1/images/11-review-mockups-default.png) | ![Step 2: Gắn Mockup vào các biến thể sản phẩm Shopify](step2/images/28-link-mockup-linked-hover-actions.png) | ![Step 3: Cấu hình Option Set nhiều Page và xem trước như Buyer](step3-option-set/images/option-set-page-04-workspace-with-pages.png) |
| Từ danh sách Campaign bấm thêm mới (`+ Add`) hoặc tạo Campaign đầu tiên (`Create your first campaign`), chọn 1 Artwork, chọn/tải Mockups và gắn từng Page vào Print Area; bấm hoàn tất (`Done`) tự lưu nháp và mở khóa Step 2. | Chọn 1 hoặc nhiều sản phẩm Shopify (loại trừ sản phẩm đang dùng `Used`), sau đó gắn Mockup thuộc Campaign cho từng biến thể hoặc nhóm màu; khi có ít nhất 1 biến thể gắn Mockup, bấm lưu (`Save`) tự lưu nháp và mở khóa Step 3. | Chọn kịch bản gợi ý (`ScenarioPicker`) hoặc tự tạo từ đầu, tinh chỉnh danh sách tùy chọn theo từng Page, thiết lập điều kiện ẩn/hiện (`Condition`), kiểm thử trên khung xem như Buyer (`Preview as buyer`), đóng tự động lưu rồi xuất bản (`Publish campaign`). |

### 4.2 Màn hình tổng quan Campaign (`Campaign Overview`) qua các chặng

| Chặng 1: Khởi tạo (Step 1 đang mở) | Chặng 2: Hoàn tất Step 1 → Mở Step 2 | Chặng 3: Hoàn tất Step 1 & 2 → Mở Step 3 |
|---|---|---|
| ![Campaign Overview khi chưa hoàn tất Step 1](step1/images/02-campaign-overview-before-step1.png) | ![Campaign Overview sau khi xong Step 1 mở khóa Step 2](step2/images/15-campaign-overview-step1-done.png) | ![Campaign Overview sau khi xong Step 1 và Step 2 mở khóa Step 3](step2/images/31-campaign-overview-step2-done.png) |
| Khi đóng sớm modal Step 1 trước khi hoàn tất, Campaign Overview hiển thị Step 1 đang mở (`Start`), còn Step 2 và Step 3 bị khóa. | Sau khi xong Step 1, thẻ Step 1 hiện dấu tích xanh, tên Artwork cùng nút chỉnh sửa (`Edit`), đồng thời mở khóa Step 2 (`Start`). | Sau khi xong Step 2, thẻ Step 2 hiển thị tên sản phẩm đầu tiên kèm số lượng bổ sung (`+N-1 more`) và nút chỉnh sửa (`Edit`), đồng thời mở khóa Step 3 (`Start`). |

## 5. Business Rules & Data

### 5.1 Vòng đời trạng thái và quy tắc quản lý Campaign
- **Vòng đời trạng thái Campaign:** `Draft` → `Published` ↔ `Unpublished` (và `Deleted`).
  - `Draft`: bản nháp đang thiết lập, chưa hiển thị Widget trên Storefront; tự động lưu khi hoàn tất `Done` (Step 1), `Save` (Step 2), đóng `×` từ Editor (Step 3) hoặc nhấn `Save as draft` trên thanh tiêu đề.
  - `Published`: đang mở bán trên Storefront của các sản phẩm Shopify đã liên kết.
  - `Unpublished`: tạm ngưng hiển thị cá nhân hóa trên Storefront nhưng giữ nguyên cấu hình để mở lại sau.
  - `Deleted`: xóa Campaign khỏi danh sách hoạt động.
- **Đổi tên Campaign trực tiếp (`Inline Rename`):**
  - Tên mặc định khi khởi tạo mới: `Untitled campaign`.
  - Di chuột vào tiêu đề hiện gạch chân nét đứt; nhấn chuột để chỉnh sửa trực tiếp; giới hạn tối đa `100` ký tự và cấm để trống (`"Campaign name cannot be empty"`).
  - Nhấn `Enter` để lưu (không hiện toast); nhấn `Escape` để hủy và khôi phục tên cũ; click ra ngoài giữ nguyên trạng thái đang nhập.
- **Cảnh báo rời modal chưa lưu (`Leave without saving?`):** nếu chưa có lựa chọn/thay đổi ở bước đầu thì đóng êm (`silent close`); nếu đã có thay đổi mà nhấn `Cancel` hoặc `×` thì mở hộp thoại xác nhận với `Stay` (ở lại) và `Leave` (thoát và hủy thay đổi chưa lưu). Riêng tại màn hình Editor của Step 3 áp dụng cơ chế tự động lưu khi nhấn `×`.

### 5.2 Quan hệ miền và điều kiện hợp lệ để Lưu nháp vs. Xuất bản (`Publish`)
- **Quan hệ cố định trong 1 Campaign:**
  - `1` Campaign gắn đúng **`1` Artwork** nguồn (không tạo hay sửa Page của Artwork trong Campaign).
  - `1` Campaign chứa `1..N` Mockups và `1..N` Shopify Products (có thể gộp từ **nhiều cửa hàng Shopify** đã kết nối trong cùng 1 Campaign).
  - Mỗi sản phẩm Shopify tại một thời điểm chỉ được gắn tối đa **`1` Campaign** (sản phẩm đã gắn cho Campaign khác mang trạng thái `Used` và bị khóa chọn).
  - Quan hệ `Page ↔ Mockup/Print Area`: mỗi `Print Area` gắn tối đa `1` Page (hoặc trống); `1` Mockup có nhiều Print Area gắn được nhiều Page đồng thời; cùng `1` Page dùng lặp được trên nhiều Mockup hoặc nhiều Print Area.
- **Điều kiện Lưu nháp (`Save as draft`):** cho phép lưu nháp ở mọi thời điểm kể cả khi vẫn còn Page của Artwork chưa được gắn vào Mockup nào.
- **Điều kiện Xuất bản (`Publish campaign`):**
  - Đã hoàn tất gắn Artwork nguồn và ít nhất 1 Mockup.
  - **Mọi `Page` của Artwork** đều phải được gắn vào ít nhất `1` Mockup / Print Area (nếu còn Page trống, hệ thống chặn xuất bản và chỉ rõ tên Page cần bổ sung).
  - Đã liên kết ít nhất `1` sản phẩm Shopify và có **tối thiểu `1` biến thể sản phẩm được gắn Mockup (`>= 1 variant linked`)**.
  - Đã thiết lập Option Set hợp lệ.

### 5.3 Ranh giới Artwork Editor ↔ Option Set và đồng bộ thay đổi
- **Phân tách trách nhiệm:** Artwork Editor quy định *mỗi phần tử được phép cá nhân hóa những gì* (`Personalize Settings`); Option Set quy định *cách Buyer nhìn thấy và tương tác trên Storefront* (kiểu hiển thị, thứ tự, bắt buộc, điều kiện ẩn/hiện).
- **Bảo toàn cấu hình khi Artwork thay đổi:** khi Seller quay lại Artwork Editor sửa lớp hoặc quyền cá nhân hóa, hệ thống **không tự động ghi đè** làm mất chỉnh sửa trên Option Set, mà thông báo rõ những phần bị ảnh hưởng để Seller chủ động xem và cập nhật.

## 6. Decisions

| Chủ đề | Quyết định |
|---|---|
| Thứ tự luồng End-to-End | Cố định thứ tự: `Start Campaign → Choose Artwork → Choose Mockups → Add artwork to print area (Step 1) → Select Shopify products → Link Mockups to variants (Step 2) → Setup Option Sets (Step 3) → Publish → View Storefront`. |
| Vòng đời trạng thái Campaign | Chuẩn hóa vòng đời `Draft → Published ↔ Unpublished (and Deleted)`. |
| Quan hệ `Page ↔ Print Area` & điều kiện Publish theo Page | Mỗi Print Area tối đa `1` Page; `1` Mockup nhiều Print Area gắn được nhiều Page; dùng lặp được Page giữa các Mockup; cho lưu `Draft` khi còn Page trống và chặn `Publish` kèm tên Page thiếu. |
| Điều kiện biến thể để Save Step 2 & Publish | Chỉ yêu cầu tối thiểu **`>= 1 variant linked`** trên toàn Campaign cho cả nút `Save` ở Step 2 lẫn `Publish campaign`. |
| Sản phẩm `Used` & đa cửa hàng trong 1 Campaign | Mỗi sản phẩm Shopify chỉ gắn tối đa `1` Campaign (khóa dòng `Used`, thêm lọc `Used` vào `Status`); hỗ trợ chọn gộp sản phẩm từ nhiều cửa hàng Shopify đã kết nối (`Store: All`). |
| Tự động lưu qua từng bước | Tự động lưu `Draft` khi nhấn `Done` (Step 1), `Save` (Step 2) và tự động lưu khi đóng `×` từ Option Set Editor (Step 3). |
| Các điểm mở cho Step 8–9 (Publish & View Storefront) | Cần chốt thêm trước Design Handoff: bố cục màn hình tổng hợp kiểm tra trước khi Publish, cơ chế nút `View storefront` (mở trang Shopify thật hay chế độ xem thử), cách phát hiện Theme App Embed chưa bật, giao diện cảnh báo đồng bộ khi Artwork hoặc Shopify Variants thay đổi sau khi tạo Campaign. |

## 7. References

### Danh mục đặc tả chi tiết phân hệ Campaign (`Module 5`)

| Mã | Tính năng | Trạng thái | Đặc tả chi tiết |
|---|---|---|---|
| 5.1 | Tổng quan, Quản lý & Xuất bản Campaign | `production` / `ready-for-dev` | [overview.md](overview.md) *(tài liệu này)* |
| 5.2 | Step 1: Add Artwork & Mockup | `production` / `ready-for-dev` | [step1/product-spec.md](step1/product-spec.md) |
| 5.3 | Step 2: Link Shopify Products & Variants | `production` / `ready-for-dev` | [step2/product-spec.md](step2/product-spec.md) |
| 5.4 | Step 3: Setup Option Sets, Multi-Page & Logic | `production` / `ready-for-dev` | [step3-option-set/product-spec.md](step3-option-set/product-spec.md) |
| 5.4.1 | Tự động sinh Scenario từ Artwork | `ready-for-dev` | [scenario/product-spec.md](scenario/product-spec.md) |

### Tài liệu liên thông và nền tảng

- **Phân hệ liên quan:** [Artwork Library & Editor](../artwork/overview.md) · [Mockup Library & Editor](../mockup/overview.md) · [Storefront Widget](../storefront/widget/product-page/product-spec.md)
- **Tài liệu nền tảng:** [FEATURE-MAP.md](../../FEATURE-MAP.md) · [CONTEXT.md](../../CONTEXT.md) · [DOMAIN-MODEL.md](../../DOMAIN-MODEL.md) · [USER-JOURNEYS.md](../../USER-JOURNEYS.md#12-campaign-creation-journey)
