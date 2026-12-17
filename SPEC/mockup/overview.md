# Đặc tả tổng quan — Mockup Library & Editor

- **Phân hệ:** Mockup Library & Editor (`Module 4` trong [FEATURE-MAP.md](../../FEATURE-MAP.md))
- **Đối tượng sử dụng:** Seller (tạo, quản lý kho Mockup sản phẩm và thiết lập vùng in, mặt nạ, phối cảnh để tái sử dụng cho nhiều Campaign)
- **Trạng thái:** `production`
- **Cập nhật:** 2026-12-06
- **Thiết kế Figma:** [Create Mockup](https://www.figma.com/design/7XDSh4JU2qckzxElXhd7Hv/Create-Mockup)

## 1. Overview

Mockup Library & Editor là nơi Seller xây dựng kho hình ảnh sản phẩm mẫu chân thực cho các sản phẩm Print-on-Demand (áo thun, hoodie, cốc, túi tote, tranh canvas, phụ kiện) trước khi đưa vào Campaign. Mỗi Mockup cho phép gắn một hoặc nhiều vùng in (Print Area) trên cùng một ảnh sản phẩm kèm một lớp nền duy nhất, giúp ảnh xem trước trên Storefront hiển thị thiết kế cá nhân hóa ôm sát bề mặt sản phẩm thực tế.

Phân hệ gồm 5 năng lực chính phối hợp xuyên suốt từ khâu chuẩn bị ảnh đến kiểm thử trước khi lưu:
- **Thư viện Mockup, tải ảnh & kho mẫu:** quản lý tập trung toàn bộ Mockup đã tạo, tải lên ảnh chụp sản phẩm bền vững theo tài khoản hoặc chọn nhanh từ 5 danh mục mẫu dựng sẵn.
- **Trình chỉnh sửa Canvas & Đa vùng in:** định nghĩa một hoặc nhiều vùng in trên cùng một Mockup, căn chỉnh bằng đường gióng thông minh, quản lý lớp, màu nền đơn sắc, 16 chế độ hòa trộn, điểm neo 9 vùng và chỉnh sửa nhiều Mockup trên cùng thanh trượt.
- **Mặt nạ cắt:** gắn mặt nạ che phần thiết kế bị khuất (tay cầm cốc, nếp gấp vải, viền khung) từ hình dạng sẵn có, ảnh hoặc tệp PSD.
- **Công cụ biến dạng 2D/3D:** uốn nghiêng, chỉnh phối cảnh 4 góc và uốn cong lưới Bezier để vùng in khớp tự nhiên với góc chụp và bề mặt cong của sản phẩm.
- **Kiểm thử trực tiếp cùng Artwork:** ghép thử ảnh Artwork thật ngay trong Editor hoặc trên khung xem trước đôi theo từng vùng in, kèm tự động cảnh báo độ phân giải ảnh thấp.

**Phạm vi triển khai:**
- [x] Quản lý thư viện Mockup, màn hình chào mừng, tải ảnh sản phẩm và chọn mẫu theo 5 danh mục ([library-and-upload](library-and-upload/product-spec.md)).
- [x] Trình chỉnh sửa Canvas hỗ trợ đa vùng in, thanh trượt nhiều Mockup, bảng Layer, phím tắt và nền màu đơn sắc ([canvas-and-print-area](canvas-and-print-area/product-spec.md)).
- [x] Gắn và giải phóng mặt nạ cắt theo Shape, Image hoặc tệp PSD ([masking](masking/product-spec.md)).
- [x] Công cụ biến dạng Skew, Perspective 4 góc trực tiếp và Warp lưới cong Bezier kèm cảnh báo xung đột ([transform-tools](transform-tools/product-spec.md)).
- [x] Kiểm thử trực tiếp với Artwork, khung xem trước đôi đa vùng in và kiểm tra độ phân giải tự động ([live-test-preview](live-test-preview/product-spec.md)).

## 2. Context & Usecases

Trên cửa hàng POD, Buyer quyết định mua dựa trên hình ảnh sản phẩm mẫu hiển thị thiết kế cá nhân hóa của họ. Nếu thiết kế chỉ dán phẳng cứng nhắc lên ảnh áo hoặc đè lên quai cốc mà không có mặt nạ, phối cảnh hay chế độ hòa trộn, ảnh xem trước sẽ kém chân thực và làm giảm độ tin cậy. Seller cần chuẩn bị một lần các Mockup chất lượng cao với đầy đủ tọa độ vùng in để tái sử dụng cho hàng chục Campaign khác nhau.

Các tình huống sử dụng chính:
- **Chuẩn bị nhanh bộ Mockup theo màu áo hoặc nhiều góc chụp:** Seller tải lên cùng lúc nhiều ảnh áo thun các màu, mở toàn bộ trên thanh trượt dưới đáy Canvas Editor để định nghĩa nhanh vùng in mặt trước và mặt sau cho từng ảnh rồi lưu một lượt vào thư viện.
- **Tạo ảnh sản phẩm chân thực cho bề mặt cong hoặc có vật che khuất:** Với sản phẩm cốc sứ hoặc túi vải gấp nếp, Seller bật công cụ uốn cong lưới để vùng in ôm sát thân cốc, thêm mặt nạ che phần quai cốc và chọn chế độ hòa trộn nhân tối để thấy rõ vân vải và đổ bóng thật.
- **Kiểm tra chất lượng hiển thị trước khi đưa vào Campaign:** Seller ghép thử một ảnh Artwork thực tế lên từng vùng in ngay trong tab xem trước đôi để kiểm tra độ khớp, tỷ lệ cắt và độ sắc nét trước khi lưu Mockup.

## 3. Expected Results

Sau khi sử dụng Mockup Library & Editor, Seller đạt được:
- **Hình ảnh sản phẩm mẫu chân thực như chụp thật, tăng tỷ lệ chuyển đổi trên Storefront:**
  - **Ôm sát mọi góc chụp và bề mặt cong:** kết hợp linh hoạt làm nghiêng, phối cảnh 4 góc, uốn cong lưới Bezier, mặt nạ cắt và 16 chế độ hòa trộn.
  - **Chính xác theo từng mặt in:** hỗ trợ nhiều vùng in trên cùng một Mockup để ánh xạ trực tiếp sang từng trang của Artwork trong Campaign.
- **Tối ưu thời gian chuẩn bị và bảo toàn dữ liệu khi vận hành lâu dài:**
  - **Tái sử dụng xuyên suốt:** tải ảnh sản phẩm một lần dùng cho nhiều Mockup, lưu Mockup một lần dùng cho nhiều Campaign và nhiều biến thể Shopify.
  - **Chống sai sót trước khi xuất bản:** kiểm thử ngay cùng Artwork kèm cảnh báo độ phân giải và chặn xóa các Mockup đang được dùng trong Campaign.

## 4. Userflows

### 4.1 Luồng tổng thể từ Thư viện Mockup đến Kiểm thử Artwork

| Chặng 1: Chọn/Tải ảnh sản phẩm (`4.1`) | Chặng 2: Định nghĩa vùng in, Mask & Transform (`4.2`–`4.4`) | Chặng 3: Kiểm thử cùng Artwork & Lưu (`4.5`) |
|---|---|---|
| ![Modal Select mockup với tải ảnh sản phẩm và 5 danh mục mẫu](library-and-upload/images/03-select-mockup-upload.png) | ![Canvas Editor với Print Area, thanh công cụ nổi, bảng Layers và bảng thuộc tính](canvas-and-print-area/images/02-print-area-and-panels.png) | ![Chế độ Preview 2 cột ghép thử Artwork thực tế lên Print Area](live-test-preview/images/02-preview-2panel-rendered.png) |
| Mở thư viện Mockup, tải ảnh chụp sản phẩm (`PNG`/`JPG`, tối đa `5 MB`/tệp) hoặc chọn từ 5 danh mục mẫu sẵn có, hỗ trợ chọn nhiều ảnh cùng lúc để đưa vào trình chỉnh sửa. | Tạo 1 hoặc nhiều `Print Area`, chỉnh kích thước, hòa trộn, điểm neo `9-grid`, gắn `Mask` (`Shape`/`Image`/`PSD`) và biến dạng (`Skew`/`Perspective`/`Warp`) cho khớp bề mặt sản phẩm. | Ghép thử ảnh Artwork trực tiếp trên Canvas hoặc chuyển sang tab `Preview` 2 cột để kiểm chứng từng vùng in, kiểm tra cảnh báo độ phân giải rồi bấm `Save` lưu vào thư viện. |

## 5. Business Rules & Data

### 5.1 Mô hình quan hệ miền của Mockup
- **Cấu trúc nội tại (`1 Mockup : N Print Areas : 1 Background`):** mỗi Mockup chứa ít nhất một lớp ảnh sản phẩm, một hoặc nhiều vùng in (`Print Area`) độc lập và đúng `1` lớp nền (`Background` màu đơn sắc `Solid`, mặc định trong suốt) luôn nằm cố định dưới cùng.
- **Ánh xạ sang Campaign và Artwork:** khi đưa Mockup vào [Campaign Step 1](../campaign/step1/product-spec.md), mỗi `Print Area` trên Mockup ánh xạ tối đa **`1:1`** với `1` `Page` của Artwork (một Mockup nhiều `Print Area` có thể gắn đồng thời nhiều `Page`); tại [Campaign Step 2](../campaign/step2/product-spec.md), từng Mockup được liên kết với các biến thể sản phẩm Shopify (`Shopify Variant`).
- **Quy ước đặt tên mặc định:** tên Mockup mới là `"Untitled"` (tối đa `100` ký tự, không được rỗng, cho phép trùng tên); tên vùng in mới tăng dần `"Print Area 1"`, `"Print Area 2"`, ...
- **Bảo vệ toàn vẹn dữ liệu Campaign:** hệ thống chặn xóa Mockup nếu Mockup đó đang được liên kết với bất kỳ Campaign nào, yêu cầu Seller gỡ liên kết trước khi xóa.

### 5.2 Quy tắc kỹ thuật dùng chung trên toàn phân hệ
- **Giới hạn tải tệp thống nhất:** ảnh sản phẩm, ảnh tải thêm trên Canvas, ảnh Mask và ảnh Artwork kiểm thử đều chấp nhận `PNG`/`JPG` tối đa **`5 MB`/tệp** (tối đa `200` tệp/lần tải trong modal `Select mockup`); tệp Mask `.psd` giới hạn tối đa **`50 MB`**.
- **Chế độ màu nền:** chỉ hỗ trợ màu đơn sắc **`Solid`** (không hỗ trợ `Gradient`) nhằm đồng bộ quy chuẩn màu trên toàn MakeIt.
- **Chính sách loại trừ công cụ biến dạng:** trên một `Print Area` tại một thời điểm chỉ áp dụng tối đa `1` trong `3` công cụ (`Skew`, `Perspective`, `Warp`) và tối đa `1` `Mask`.

## 6. Decisions

| Chủ đề | Quyết định |
|---|---|
| Quan hệ `1 Mockup : N Print Areas` (`08/11/2026`) | Một Mockup hỗ trợ `1..N` vùng in độc lập; khi vào Campaign, mỗi `Print Area` ánh xạ `1:1` với `1` `Page` của Artwork. |
| Chế độ màu nền `Background` (`06/12/2026`) | Chỉ hỗ trợ màu đơn sắc `Solid` (bỏ `Gradient`) đồng bộ quy chuẩn màu toàn MakeIt. |
| Cơ chế thao tác `Perspective` | Ưu tiên kéo trực tiếp `4` điểm góc (`4 corner handles`) trên Canvas kết hợp thanh `Reset` / `Done` thay vì dùng bộ thanh trượt X/Y/Z/FoV ở cột phải. |
| Đặt tên mặc định & bảo vệ xóa | Tên mặc định Mockup là `"Untitled"` và Print Area là `"Print Area 1"`, `"Print Area 2"`, ...; chặn xóa Mockup đang gắn Campaign. |

## 7. References

### Danh mục đặc tả chi tiết phân hệ Mockup (`Module 4`)

| Mã | Tính năng | Trạng thái | Đặc tả chi tiết |
|---|---|---|---|
| 4.1 | Mockup Library, Upload & Templates | `production` | [library-and-upload/product-spec.md](library-and-upload/product-spec.md) |
| 4.2 | Multi-Print Area & Canvas Editor | `production` | [canvas-and-print-area/product-spec.md](canvas-and-print-area/product-spec.md) |
| 4.3 | Masking (Shape, Image, PSD) | `production` | [masking/product-spec.md](masking/product-spec.md) |
| 4.4 | Biến đổi phối cảnh (Skew, Perspective, Warp) | `production` | [transform-tools/product-spec.md](transform-tools/product-spec.md) |
| 4.5 | Kiểm tra trực tiếp cùng Artwork (Live Test) | `production` | [live-test-preview/product-spec.md](live-test-preview/product-spec.md) |

### Tài liệu kỹ thuật bổ trợ và nền tảng
- **Tài liệu phân tích luồng & trường hợp biên:** [`flows-and-analysis/`](flows-and-analysis/) · [`edge-cases/`](edge-cases/) · [`demo-transform-tools/`](demo-transform-tools/)
- **Tài liệu liên quan:** [Campaign Step 1: Add Artwork & Mockup](../campaign/step1/product-spec.md) · [Campaign Step 2: Variant Linking](../campaign/step2/product-spec.md) · [Tổng quan Artwork](../artwork/overview.md)
- **Tài liệu nền tảng:** [FEATURE-MAP.md](../../FEATURE-MAP.md) · [CONTEXT.md](../../CONTEXT.md) · [DOMAIN-MODEL.md](../../DOMAIN-MODEL.md)
