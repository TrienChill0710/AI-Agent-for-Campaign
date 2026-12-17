# Đặc tả sản phẩm — Step 2: Link Shopify Products & Variants

- **Tính năng:** Step 2: Shopify Products & Variant Linking (`5.3` trong [FEATURE-MAP.md](../../../FEATURE-MAP.md))
- **Đối tượng sử dụng:** Seller (chọn sản phẩm Shopify từ một hoặc nhiều cửa hàng và gắn Mockup cho từng biến thể)
- **Trạng thái:** `production` (nền tảng giao diện và dữ liệu Step 2) · `ready-for-dev` (nối dữ liệu Shopify thật, chọn gộp đa cửa hàng, khóa sản phẩm `Used` và đồng bộ chuẩn hóa UI)
- **Cập nhật:** 2026-12-05
- **Thiết kế Figma:** [Create Kampaign — 2. Link Shopify product](https://www.figma.com/design/4AvNnaaNPtHSowvSxdGsLg/Create-Kampaign?node-id=2711-63794&m=dev)

## 1. Overview

Step 2 giúp Seller chọn một hoặc nhiều sản phẩm gốc từ các cửa hàng Shopify đã kết nối và ánh xạ từng biến thể sản phẩm (theo màu sắc, kích cỡ, mã SKU) với đúng Mockup đã chuẩn bị ở Step 1. Hệ thống tự động khóa các sản phẩm đã gắn cho Campaign khác để tránh xung đột hiển thị trên Storefront, cho phép gộp sản phẩm từ nhiều cửa hàng trong cùng 1 Campaign và chỉ yêu cầu tối thiểu 1 biến thể được gắn Mockup để lưu và tiếp tục sang Step 3.

**Phạm vi triển khai:**
- [x] Chọn nhiều sản phẩm từ bảng danh sách sản phẩm Shopify (tìm kiếm, lọc trạng thái, sắp xếp và chọn nhanh hàng loạt).
- [x] Xem cây biến thể 2 cấp theo nhóm thuộc tính (màu sắc hoặc kích cỡ), lọc và tìm kiếm theo biến thể hoặc mã SKU, đồng thời chuyển nhanh giữa nhiều sản phẩm bằng thanh tab phía dưới.
- [x] Gắn, thay thế và gỡ Mockup thuộc phạm vi Campaign ở cả 3 mức: từng biến thể lẻ, cả nhóm thuộc tính cha và gắn/gỡ hàng loạt theo danh sách chọn.
- [x] Nối dữ liệu sản phẩm và biến thể thật từ Shopify, hiển thị và khóa chọn sản phẩm đang dùng ở Campaign khác kèm tùy chọn lọc trạng thái đã dùng.
- [x] Hỗ trợ chọn gộp sản phẩm từ nhiều cửa hàng Shopify đã kết nối trong cùng 1 Campaign, tự động lưu bản nháp khi nhấn lưu và cập nhật thẻ tóm tắt Step 2 trên Campaign Overview.

## 2. Context & Usecases

Một sản phẩm POD trên Shopify (như áo thun Gildan 5000) thường có hàng chục biến thể kết hợp giữa nhiều màu áo và nhiều kích cỡ (S, M, L, XL, 2XL). Seller cần nhanh chóng gắn đúng ảnh Mockup áo trắng cho toàn bộ nhóm size màu trắng, áo đen cho nhóm màu đen, áp dụng cho cùng lúc nhiều sản phẩm ở nhiều cửa hàng Shopify mà không sợ gắn nhầm sản phẩm đã mở bán ở Campaign khác.

Các tình huống sử dụng chính:
- **Chọn cùng lúc nhiều sản phẩm trên nhiều cửa hàng Shopify:** Seller lọc theo cửa hàng hoặc giữ chế độ xem toàn bộ cửa hàng, tích chọn các sản phẩm đang hoạt động hoặc bản nháp phù hợp (trong khi các sản phẩm đã gắn ở Campaign khác bị khóa an toàn) rồi chuyển sang màn liên kết biến thể.
- **Gắn nhanh Mockup theo nhóm màu thay vì gắn từng size lẻ:** Ở chế độ gom nhóm mặc định theo màu, Seller bấm gắn Mockup ngay trên hàng nhóm cha (ví dụ nhóm màu xanh) để áp đồng loạt cho toàn bộ các kích cỡ bên trong, hoặc tích nhiều nhóm để gắn hàng loạt trong một lượt.
- **Gỡ và đổi nhanh Mockup hoặc quay lại thêm sản phẩm mới:** Seller di chuột vào dòng đã gắn để đổi hoặc gỡ Mockup, dùng nút gỡ hàng loạt cho nhiều biến thể cùng lúc, hoặc bấm quay lại để bổ sung thêm sản phẩm mà không làm mất các liên kết đã gắn ở những sản phẩm trước.

## 3. Expected Results

Sau khi hoàn tất Step 2, Seller có được:
- **Liên kết sản phẩm Shopify an toàn và linh hoạt:**
  - **Không trùng lặp Campaign trên cùng 1 sản phẩm:** sản phẩm đang gắn cho Campaign khác được đánh dấu và khóa chọn tự động.
  - **Mở rộng đa cửa hàng trong 1 chiến dịch:** gom sản phẩm từ nhiều cửa hàng Shopify đã kết nối vào chung 1 Campaign duy nhất.
  - **Không bị ép gắn đủ 100% biến thể:** chỉ cần tối thiểu 1 biến thể gắn Mockup là có thể lưu Step 2 và tiếp tục cấu hình Option Set.
- **Tốc độ ánh xạ biến thể cao nhờ thao tác 3 cấp:** gắn lẻ theo SKU, gắn theo nhóm màu/size cha hoặc gắn/gỡ hàng loạt qua ô tích chọn, chuyển đổi tức thời giữa các sản phẩm trên dải tab phía dưới.
- **Tự động lưu bản nháp và mở khóa Step 3:** đóng modal tự lưu bản nháp, cập nhật thẻ tóm tắt sản phẩm trên Campaign Overview và sẵn sàng mở bước cấu hình Option Set.

## 4. Userflows

### 4.1 Step 2.1: Chọn sản phẩm Shopify (`Select product`)

| Bước 1: Danh sách sản phẩm & khóa dòng `Used` | Bước 2: Lọc trạng thái, cửa hàng & sắp xếp | Bước 3: Tích chọn nhiều sản phẩm & tiếp tục |
|---|---|---|
| ![Bảng Select product hiển thị sản phẩm Active, Draft và Used bị khóa](images/18-select-product-table.png) | ![Menu lọc Status, Sort by và bộ lọc đa cửa hàng Store: All](images/19-select-product-filters-and-sort.png) | ![Tích chọn sản phẩm hiện bộ đếm N selected và bật nút Continue](images/21-select-product-selected-rows.png) |
| Mở từ nút bắt đầu (`Start`) của Step 2 trên Campaign Overview. Bảng hiển thị 4 cột gồm sản phẩm (`Product`), cửa hàng (`Store`), cập nhật gần nhất (`Last modified`) và trạng thái (`Status`: chọn được `Active` và `Draft`; khóa chọn `Used`). | Lọc theo trạng thái (`Status`), chọn một hoặc nhiều cửa hàng (`Store: All`), sắp xếp (`Sort by`) và tìm kiếm (`Search products...`). Mọi sản phẩm đã chọn trước đó vẫn được bảo toàn ngay cả khi tạm ẩn do đổi bộ lọc. | Khi tích chọn ít nhất `1` sản phẩm, tiêu đề cột đổi thành số lượng đã chọn (`N selected ▾` kèm `Select all` / `Deselect all`, bỏ qua dòng `Used`) và bật sáng nút tiếp tục (`Continue`). |

### 4.2 Step 2.2: Gắn Mockup vào biến thể (`Link mockup`)

| Bước 1: Bảng biến thể 2 cấp & lọc / gom nhóm | Bước 2: Mở rộng nhóm cha xem size & SKU | Bước 3: Mở bộ chọn Mockup (`Mockup Picker`) |
|---|---|---|
| ![Bộ lọc Filter theo Size/Color và menu Group by Color/Size](images/24-link-mockup-filter-and-group-by.png) | ![Mở rộng nhóm Blue hiển thị các biến thể con S, M kèm mã SKU](images/26-link-mockup-expanded-variants.png) | ![Nhấn Link mockup mở danh sách các Mockup thuộc Campaign](images/27-link-mockup-picker-dropdown.png) |
| Biến thể mặc định gom theo màu (`Group by: Color`, đổi sang `Size` vẫn giữ nguyên liên kết), kèm bộ lọc thuộc tính (`Filter`) và dải tab sản phẩm ở đáy để chuyển giữa các sản phẩm đã chọn. | Mở rộng hàng nhóm cha để xem từng biến thể con cùng mã `SKU` riêng và gắn Mockup độc lập khi cần. | Bấm gắn Mockup (`+ Link mockup`) trên biến thể con hoặc nhóm cha để mở danh sách chọn (`Mockup Picker`) chỉ chứa các Mockup đã chọn ở Step 1 của Campaign. |

### 4.3 Thao tác đổi/gỡ, gắn hàng loạt và hoàn tất lưu Step 2

| Bước 1: Hover dòng đã gắn (`Replace` / `Remove`) | Bước 2: Gắn & gỡ hàng loạt (`Unlink all mockup`) | Bước 3: Lưu (`Save`) & mở khóa Step 3 trên Overview |
|---|---|---|
| ![Hover dòng đã gắn Mockup hiện nút Replace và Remove](images/28-link-mockup-linked-hover-actions.png) | ![Thanh thao tác hàng loạt gồm Unlink all mockup và Link mockup](images/30-link-mockup-batch-unlink-all.png) | ![Campaign Overview sau khi xong Step 1 và Step 2 mở khóa Step 3](images/31-campaign-overview-step2-done.png) |
| Di chuột vào dòng đã gắn Mockup sẽ hiện nút đổi Mockup (`Replace`) và gỡ nhanh không cần xác nhận (`Remove`). | Tích chọn nhiều biến thể hoặc nhóm cha để gắn hàng loạt; khi trong danh sách chọn có ít nhất `1` biến thể đã gắn Mockup, xuất hiện thêm nút gỡ tất cả (`Unlink all mockup`). | Ngay khi toàn Campaign có ít nhất `1` biến thể được gắn Mockup, nút góc phải đổi từ `Continue` (khóa) sang lưu (`Save`); bấm lưu sẽ tự động lưu bản nháp, hiển thị thẻ tóm tắt Step 2 (`+N-1 more`) và mở khóa Step 3. |

## 5. Business Rules & Data

### 5.1 Quy tắc `Select product` (Step 2.1)
- **Trạng thái sản phẩm và khóa `Used`:**
  - `Active` (xanh lá) và `Draft` (xám): đều cho phép chọn bình thường.
  - `Used` (vàng nhạt): sản phẩm đã gắn cho Campaign khác (`1` sản phẩm Shopify chỉ gắn tối đa `1` Campaign tại một thời điểm); dòng `Used` bị vô hiệu hóa checkbox, làm mờ chữ và không bị chọn khi bấm `Select all`.
- **Bộ lọc, sắp xếp và bảo toàn lựa chọn:**
  - `Status` (chọn đơn): gồm `Active`, `Draft` và `Used`; nhấn lại mục đang chọn để bỏ lọc.
  - `Store` (chọn nhiều theo logic `OR` giữa các cửa hàng Shopify đã kết nối): mặc định `Store: All`; chọn `1` cửa hàng hiện tên cửa hàng đó; chọn `>= 2` cửa hàng hiện `X stores`.
  - `Sort by`: 4 lựa chọn chia 2 nhóm (`Alphabetical A → Z`, `Alphabetical Z → A` và `Oldest first`, `Newest first`); áp dụng 1 tiêu chí đang chọn trong mỗi lượt.
  - Thao tác `Header Checkbox`, `Select all` và `Deselect all` chỉ áp dụng cho các dòng đang hiển thị và có thể chọn (bỏ qua dòng `Used` và dòng đang ẩn bởi bộ lọc); sản phẩm đã chọn trước đó vẫn được bảo toàn khi đổi bộ lọc hoặc từ khóa tìm kiếm.
- **Trạng thái trống & lỗi:**
  - Cửa hàng chưa có sản phẩm nào: ẩn thanh công cụ và hiện `"No products found"` kèm hướng dẫn vào Shopify Admin thêm sản phẩm (không có nút CTA).
  - Tìm kiếm không khớp: hiện `"No result found"` và giữ nguyên thanh công cụ kèm nút `⊗` xóa nhanh từ khóa.
  - Đang tải hiện skeleton rows; lỗi API hiện toast kèm nút `Retry`.

### 5.2 Quy tắc `Link mockup` (Step 2.2) và hoàn tất Step 2
- **3 mức gắn/gỡ Mockup (`Campaign-scoped Mockup Picker`):**
  - **Biến thể con:** chỉ cập nhật đúng biến thể đó.
  - **Nhóm cha:** ghi đè đồng loạt toàn bộ biến thể con trong nhóm.
  - **Hàng loạt (`Batch`):** bộ đếm `K selected` luôn đếm tổng số biến thể con; gắn hàng loạt xong vẫn giữ trạng thái tích chọn; nút `Unlink all mockup` chỉ hiện khi trong các dòng đang chọn có `>= 1` biến thể đã gắn Mockup và hiện toast `"All mockup links removed."` sau khi gỡ.
- **Điều kiện nút `Continue` ↔ `Save`:**
  - Khi tổng số biến thể đã gắn Mockup trên mọi sản phẩm bằng `0`: hiển thị `Continue` (`disabled`).
  - Ngay khi đạt `>= 1` biến thể được gắn Mockup ở bất kỳ tab sản phẩm nào: tự động chuyển thành `Save` (`active`). Đây đồng thời là điều kiện biến thể để xuất bản Campaign.
- **Điều hướng `Back` và `Edit Step 2`:**
  - Nhấn `Save`: tự động lưu `Draft`, đóng modal, cập nhật thẻ tóm tắt Step 2 trên Overview (`<Tên SP>` nếu `1` sản phẩm, `<Tên SP đầu tiên> (+N-1 more)` nếu `>= 2` sản phẩm) và mở khóa Step 3.
  - Nhấn `Edit` trên thẻ Step 2: mở thẳng modal `Link mockup` với đầy đủ liên kết đã lưu.
  - Nhấn `Back` từ `Link mockup` về `Select product` sửa danh sách sản phẩm rồi `Continue`: sản phẩm giữ liên tục được **bảo toàn toàn bộ liên kết cũ**; sản phẩm mới thêm hoặc bỏ chọn rồi chọn lại trong cùng phiên mở bảng biến thể trống.

### 5.3 Chuẩn hóa UI từ Figma khi triển khai
- Luôn chuyển nút góc phải từ `Continue` (`disabled`) sang `Save` (`active`) ngay khi có `>= 1` biến thể gắn Mockup (sửa frame hover trên Figma vẫn để `Continue` khóa).
- Bổ sung tùy chọn lọc `Used` vào dropdown `Status` ở Step 2.1 và bỏ nút `×` vẽ thừa ngoài khung modal ở màn chọn hàng loạt.
- Đổi placeholder ô tìm kiếm trong `Link mockup` thành tìm theo biến thể/SKU (`"Search variants or SKU..."`), giữ dải `Product Tabs` ở đáy ngay cả khi tab hiện tại báo `"No result found"`, và hiển thị đúng `<Tên SP đầu tiên> (+N-1 more)` trên thẻ tóm tắt Step 2 ở Overview.

## 6. Decisions

| Chủ đề | Quyết định |
|---|---|
| Điều kiện gắn Mockup cho Save & Publish | Chỉ yêu cầu **`>= 1 variant linked`** trên toàn Campaign để bật nút `Save` ở Step 2 và đáp ứng điều kiện biến thể của `Publish campaign` (không ép gắn 100% biến thể). |
| Khóa sản phẩm `Used` & chọn gộp đa cửa hàng | Mỗi sản phẩm Shopify chỉ gắn tối đa `1` Campaign (khóa dòng `Used`, bỏ qua khi `Select all`, thêm lọc `Used` trong `Status`); cho phép chọn gộp sản phẩm từ nhiều cửa hàng Shopify đã kết nối trong cùng 1 Campaign (`Store: All`). |
| Tự động lưu `Draft` & thẻ tóm tắt Step 2 | Nhấn `Save` tự động lưu bản nháp `Draft`; thẻ tóm tắt trên Overview hiển thị `<Tên SP đầu tiên> (+N-1 more)` khi có từ `2` sản phẩm trở lên; nút `Edit` mở thẳng `Link mockup`. |
| Bảo toàn liên kết khi nhấn `Back` | Sản phẩm giữ liên tục khi quay lại `Select product` được giữ nguyên liên kết cũ; sản phẩm mới chọn hoặc bỏ chọn rồi chọn lại mở bảng trống. |

## 7. References

- **Tài liệu cùng phân hệ:** [Tổng quan Campaign](../overview.md) · [Step 1: Add Artwork & Mockup](../step1/product-spec.md) · [Step 3: Setup Option Sets](../step3-option-set/product-spec.md)
- **Tài liệu nền tảng:** [FEATURE-MAP.md](../../../FEATURE-MAP.md) · [CONTEXT.md](../../../CONTEXT.md) · [DOMAIN-MODEL.md](../../../DOMAIN-MODEL.md)
