# Đặc tả sản phẩm — Vector Placeholder

- **Tính năng:** Vector Placeholder (`3.8.3.1` trong [FEATURE-MAP.md](../../../../../FEATURE-MAP.md))
- **Đối tượng sử dụng:** Seller (thiết kế và cấu hình) · Buyer (tải tệp vector cá nhân và tùy chọn đổi màu đơn sắc trên Storefront)
- **Trạng thái:** `production` (Vector Placeholder, tải tệp `.svg`, `Full Color` / `Single Color`, `Choose color`, `Tab: Personalize` & `Buyer preview`) · `ready-for-dev` (chuyển đổi `.eps` sang `.svg` phía máy chủ)
- **Cập nhật:** 2026-12-05
- **Thiết kế Figma:** [Create Artwork — Vector](https://www.figma.com/design/vcGwy2vzC6VpcVLoghRrOE/Create-Artwork?node-id=5124-158818&m=dev)

## 1. Overview

Vector Placeholder là công cụ đặt một khung chờ đồ họa vector lên Canvas cho phép Buyer tự tải tệp vector cá nhân (logo doanh nghiệp, biểu tượng, chữ ký vector) đúng vào vị trí và phạm vi khung đã thiết lập trên Storefront. Seller có thể nạp tệp kiểm thử để căn chỉnh bố cục, chuyển đổi giữa giữ màu gốc và ép về một màu đơn sắc, đồng thời mở quyền đổi màu từ thư viện màu cho Buyer.

**Phạm vi triển khai:**
- [x] Khởi tạo khung chờ đồ họa vector tại tâm bố cục kèm hướng dẫn làm quen lần đầu cho Seller.
- [x] Tải tệp vector kiểm thử định dạng `.svg` từ máy tính, đổi tệp hoặc gỡ tệp mà vẫn giữ nguyên kích thước khung và cấu hình.
- [x] Chuyển chế độ màu giữa giữ màu gốc và ép màu đơn sắc cho mọi tệp vector, hỗ trợ chọn màu tự do hoặc lấy từ thư viện màu.
- [x] Mở cấu hình cá nhân hóa cho Buyer tải tệp vector và đổi màu đơn sắc kèm khung xem trước trực tiếp trên Canvas.
- [x] Chuyển đổi tự động tệp `.eps` sang `.svg` phía máy chủ cho khung chờ vector.

## 2. Context & Usecases

Nhiều dòng sản phẩm POD cho doanh nghiệp và quà tặng cao cấp (khắc laser lên gỗ hoặc kim loại, cắt decal, in lụa một màu, in logo lên bình giữ nhiệt và túi vải) đòi hỏi Buyer tải tệp vector sắc nét ở mọi kích thước in và có thể ép về đúng một màu in theo bảng màu của Seller.

Các tình huống sử dụng chính:
- **Cho khách doanh nghiệp tải logo khắc laser hoặc in một màu:** Seller đặt khung chờ vector, nạp thử một logo nhiều màu, chuyển sang chế độ màu đơn sắc rồi liên kết thư viện màu để Buyer vừa tải logo vừa chọn màu in trên Storefront.
- **Cho Buyer tải biểu tượng vector giữ nguyên màu gốc:** Seller giữ mặc định chế độ đủ màu và bật quyền tải tệp để logo hoặc hình vẽ của Buyer giữ nguyên bảng màu gốc.
- **Đổi nhanh tệp kiểm thử khi căn bố cục:** Seller bấm đổi tệp trực tiếp trên thanh công cụ nổi để thử nhiều tỷ lệ logo (ngang, vuông) vào cùng một khung mà không phải tạo lại.

## 3. Expected Results

Sau khi sử dụng Vector Placeholder, Seller có được:
- **Đáp ứng đa dạng nhu cầu in và khắc tệp vector từ Buyer:**
  - **Logo doanh nghiệp giữ màu gốc:** in sắc nét ở mọi kích thước lên túi vải, bình giữ nhiệt hoặc áo đồng phục.
  - **Biểu tượng và chữ ký ép một màu:** tự động quy mọi tệp vector (kể cả nhiều màu gốc) về màu đơn sắc cho khắc laser, cắt decal hoặc in lụa.
  - **Vector tự tải kèm chọn bảng màu:** mở thêm dải màu đơn sắc từ thư viện màu để Buyer tự phối màu hợp nền sản phẩm.
- **Kiểm chứng bố cục và màu sắc trực tiếp trong Editor:** nạp, đổi hoặc gỡ tệp kiểm thử ngay trên Canvas mà không làm ảnh hưởng cấu hình hay để sót tệp thử lên Storefront.
- **Mở trải nghiệm tải tệp vector an toàn cho Buyer trên Storefront:** cấu hình đã kiểm thử trên Canvas, hỗ trợ `Shared Layer` và sẵn sàng sinh tùy chọn tải tệp vector (kèm tùy chọn chọn màu nếu bật) trong Campaign.

## 4. Userflows

### 4.1 Khởi tạo khung chờ vector (`Vector Placeholder`), nạp tệp thử & chuyển màu đơn sắc

| Bước 1: Tạo khung chờ & tải tệp thử | Bước 2: Hiển thị ở chế độ đủ màu (`Full color`) | Bước 3: Chuyển màu đơn sắc (`Single color`) |
|---|---|---|
| ![Khởi tạo Vector Placeholder rỗng trên Canvas kèm tab Design](../images/03-vector-placeholder-empty-canvas-and-design-tab.png) | ![Vector Placeholder sau khi nạp tệp hiển thị ở Full Color](../images/06-vector-placeholder-filled-full-color.png) | ![Chuyển sang Single Color ép về màu đơn sắc và hiện nút Color](../images/07-vector-placeholder-single-color-mode.png) |
| Từ mục vector (`Vector`) trên thanh công cụ bên trái bấm thêm khung chờ (`Add Vector Placeholder`) tạo khung (`SHOPPER'S VECTOR HERE`) kèm nút tải tệp (`Upload vector`, mặc định đủ màu `Full color`). | Sau khi tải tệp kiểm thử, đồ họa vector hiển thị vừa khung ở chế độ đủ màu (`Full color`); thanh công cụ nổi hiển thị cả đổi tệp (`Change vector`) và gỡ tệp (`Remove vector`). | Đổi chế độ màu (`Color mode`) sang đơn sắc (`Single color`) sẽ ép toàn bộ nét và mảng vector về 1 màu (mặc định Đen) và bật nút chọn màu (`Color`) trên thanh công cụ nổi. |

### 4.2 Chọn màu đơn sắc (`Choose color`: `Custom` & `Libraries`)

| Nhánh 1: Chọn màu tự do (`Custom`) | Nhánh 2: Chọn màu từ thư viện (`Libraries`) |
|---|---|
| ![Bảng Choose color tab Custom chọn màu tự do và Solid colors](../images/08-choose-color-panel-custom-picker.png) | ![Chọn màu từ Color Library trong tab Libraries áp trực tiếp lên Canvas](../images/11-choose-color-panel-inside-library.png) |
| Chọn màu đơn sắc (`Solid`) tùy chỉnh kèm độ mờ và bảng màu có sẵn; kết quả cập nhật trực tiếp lên Canvas. | Chuyển sang tab thư viện (`Libraries`) để chọn màu từ bộ sưu tập màu (`Color Collection`), làm nguồn mở quyền đổi màu cho Buyer. |

### 4.3 Cấu hình cá nhân hóa (`Personalize`) và khung xem trước (`Buyer preview`)

| Nhánh 1: Chế độ đủ màu (`Full color`) | Nhánh 2: Chế độ đơn sắc (`Single color`) | Nhánh 3: Trạng thái & lời nhắc chọn thư viện màu |
|---|---|---|
| ![Tab Personalize của Vector Placeholder ở chế độ Full Color](../images/24-personalize-vector-placeholder-full-color.png) | ![Tab Personalize của Vector Placeholder ở chế độ Single Color kèm Color sources](../images/25-personalize-vector-placeholder-single-color.png) | ![3 trạng thái Allow adjust color trên Vector Placeholder và tooltip hướng dẫn](../images/26-vector-placeholder-personalize-panel-states.png) |
| Bật quyền tải tệp (`Personalize upload`) cho Buyer. Khi đang ở chế độ đủ màu (`Full color`), công tắc đổi màu (`Allow adjust color`) bị khóa kèm gợi ý chuyển sang đơn sắc (`Single color`). | Khi ở đơn sắc (`Single color`), bật đổi màu (`Allow adjust color`) để chọn nguồn màu (`Color sources`) và thử tải logo, đổi màu ngay trên khung xem trước (`Buyer preview`). | Nếu đang dùng màu tự chọn (`Custom`, chưa liên kết thư viện màu), panel hiển thị nút chọn màu (`Choose color`) để Seller liên kết nhanh thư viện màu. |

## 5. Business Rules & Data

### 5.1 Định dạng tệp, bảo mật và tệp kiểm thử
- **Định dạng và dung lượng (đồng bộ theo `Assets > Vector`):** chỉ hỗ trợ `.svg` và `.eps`, tối đa **`20 MB`** mỗi tệp (không hỗ trợ `.ai`, `.pdf`). Tệp `.svg` xử lý trực tiếp (`production`); tệp `.eps` cần dịch vụ chuyển đổi sang `.svg` phía máy chủ (`ready-for-dev`).
- **Kiểm tra và làm sạch `.svg`:** từ chối tệp hỏng cấu trúc XML (`Could not read SVG file.`), tự loại bỏ mã kịch bản không an toàn trước khi lưu và hiển thị. Nếu dịch vụ tải lên tạm gián đoạn nhưng SVG hợp lệ, giữ hiển thị tạm trong phiên để không ngắt quãng thiết kế.
- **Vai trò tệp kiểm thử & `Change vector` / `Remove vector`:** tệp Seller tải lên `Vector Placeholder` chỉ phục vụ kiểm thử bố cục và màu sắc trong phiên. Floating Toolbar hiện đủ cả `Change vector` và `Remove vector`; bấm `Remove vector` đưa khung về trạng thái trống `SHOPPER'S VECTOR HERE` nhưng **giữ nguyên** kích thước, vị trí, góc xoay, `Color mode` và cấu hình `Tab: Personalize`.

### 5.2 Quy tắc `Color Mode` và độ trong suốt
- **Chuyển `Single Color` cho mọi Vector:** mọi tệp Vector (kể cả `.svg` nhiều màu gốc) đều chuyển được sang `Single color` (mặc định Đen); nếu tệp `.svg` có chứa ảnh bitmap nhúng, chỉ tô lại phần nét/hình vector và giữ nguyên ảnh bitmap.
- **Bảo toàn cấu hình khi đổi chế độ màu:** khi chuyển từ `Single color` sang `Full color`, Vector hiện lại màu gốc và tạm khóa `Allow adjust color`; khi chuyển lại về `Single color`, hệ thống khôi phục đúng màu đơn sắc và liên kết `Color Library` trước đó.
- **Cộng dồn độ trong suốt:** độ đậm hiển thị cuối cùng trên Canvas bằng `Layer Opacity (Appearances) × Color Fill Opacity`.
- **Chỉ hỗ trợ màu `Solid`:** bảng `Choose color` chỉ hỗ trợ màu đơn sắc `Solid` (chưa hỗ trợ `Gradient`).

### 5.3 Quy tắc `Tab: Personalize` và ánh xạ sang Option cho Buyer
- Khi tắt `Personalize upload`: ẩn `Allow adjust color` và `Buyer preview`; phần tử không sinh tùy chọn tải tệp cho Buyer trên Storefront.
- Điều kiện bật `Allow adjust color`: mở khóa ngay khi phần tử ở `Single color` và `Personalize upload` đang bật; nếu chưa chọn màu từ `Color Library`, hiển thị lời nhắc kèm nút `Choose color` để chọn thư viện màu.

| Cài đặt trong `Tab: Personalize` | Tùy chọn tương ứng sinh ra cho Buyer trên Storefront |
|---|---|
| **`Personalize upload`** (ON) | Tạo `1` tùy chọn tải tệp vector (`File Upload`) để Buyer tải tệp `.svg`/`.eps` vào đúng vị trí và phạm vi khung đã thiết lập. |
| **`Allow adjust color`** (ON, ở `Single color`) | Tạo thêm `1` tùy chọn chọn màu (`Color Swatch`) với bộ màu `Solid` lấy từ các `Color Collection` trong `Color sources` để Buyer đổi màu đơn sắc cho tệp vector vừa tải. |

- **Hỗ trợ `Shared Layer`:** đồng bộ cấu hình cá nhân hóa giữa các Layout trong cùng một Page.

## 6. Decisions

| Chủ đề | Quyết định |
|---|---|
| Tách riêng khỏi `Dynamic Vector` | `Vector Placeholder` quản lý luồng Buyer tự tải tệp vector cá nhân; tách riêng với `Dynamic Vector` (luồng Buyer chọn mẫu có sẵn từ `Vector Library`). |
| Định dạng & dung lượng tệp Vector | Đồng bộ theo `Assets > Vector`: chỉ nhận `.svg` và `.eps`, tối đa `20 MB`/tệp (bỏ `.ai`, `.pdf`); `.svg` là `production`, chuyển đổi `.eps` là `ready-for-dev`. |
| Chế độ `Single Color` cho mọi Vector | Cho phép chuyển mọi tệp Vector (kể cả nhiều màu) sang `Single color` (mặc định Đen); giữ mặc định `Full color` khi vừa thêm mới. |
| Floating Toolbar khi đã có tệp thử | Hiển thị đầy đủ cả 2 nút `Change vector` và `Remove vector`. |
| Điều kiện mở khóa `Allow adjust color` | Mở khóa ngay khi ở chế độ `Single color`; hiển thị nút `Choose color` nếu chưa liên kết `Color Library`. Chỉ hỗ trợ màu `Solid`, chưa hỗ trợ `Gradient`. |

## 7. References

- **Tổng quan phân hệ:** [Tổng quan Elements](../../overview.md) · [Tổng quan Artwork](../../../overview.md)
- **Công cụ Vector động liên quan:** [Dynamic Vector](../dynamic-vector/product-spec.md)
- **Thư viện tài nguyên liên kết:** [Vector Library](../../../../assets/vector/product-spec.md) · [Color Library](../../../../assets/color/product-spec.md)
- **Tài liệu nền tảng:** [FEATURE-MAP.md](../../../../../FEATURE-MAP.md) · [CONTEXT.md](../../../../../CONTEXT.md) · [DOMAIN-MODEL.md](../../../../../DOMAIN-MODEL.md)
