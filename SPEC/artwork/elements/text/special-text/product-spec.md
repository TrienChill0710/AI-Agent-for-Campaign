# Đặc tả sản phẩm — Special Text

- **Tính năng:** Special Text (`3.8.1.2` trong [FEATURE-MAP.md](../../../../../FEATURE-MAP.md))
- **Đối tượng sử dụng:** Seller (thiết kế và cấu hình) · Buyer (nhập chữ mong muốn, đổi phông, màu hoặc họa tiết trên Storefront)
- **Trạng thái:** `production`
- **Cập nhật:** 2026-12-05
- **Thiết kế Figma:** [Create Artwork — Special Text](https://www.figma.com/design/vcGwy2vzC6VpcVLoghRrOE/Create-Artwork?node-id=2053-70210&m=dev)

## 1. Overview

Special Text là bộ công cụ tạo văn bản nghệ thuật biến dạng hình học cho sản phẩm POD, đồng thời vẫn cho phép Buyer nhập nội dung cá nhân hóa trực tiếp vào đúng hình dáng đã thiết lập trên Storefront.

Hiện tại Special Text gồm **7 công cụ** chia thành **3 nhóm** (hiện chưa có kiểu quấn khung tự động `Wrap`; khi cần tùy biến hình dáng tự do, Seller dùng công cụ biến dạng lưới):
- **Chữ uốn tròn (Circle):** chữ chạy dọc quanh chu vi đường tròn, chọn được nửa trên hoặc nửa dưới.
- **Nhóm chữ theo đường cơ sở (Arch, Angle, Rise, Wave, Flag):** 5 mẫu đường cong và đường nghiêng dựng sẵn điểm neo và tay nắm để chỉnh nhanh độ cong hoặc kéo tinh chỉnh.
- **Chữ biến dạng tự do (Distort):** khung lưới trên/dưới kèm điểm neo và tay nắm tiếp tuyến giúp uốn thân chữ thành bất kỳ hình dáng nào khớp bố cục.

Toàn bộ thuộc tính màu đơn sắc, viền, đổ bóng, họa tiết phủ chữ, cài đặt chữ nâng cao và cấu hình cá nhân hóa kế thừa thống nhất từ [Textbox](../textbox/product-spec.md) cho cả 7 loại.

**Phạm vi triển khai:**
- [x] Hiển thị trực tiếp 7 thẻ tạo nhanh chữ nghệ thuật trong panel chữ bên trái.
- [x] Khởi tạo và chỉnh sửa chữ uốn tròn với tỷ lệ vuông cố định, trượt vị trí chữ dọc chu vi, chọn hướng uốn và vị trí chân chữ.
- [x] Khởi tạo và chỉnh sửa 5 mẫu chữ theo đường cơ sở bằng thanh trượt độ cong nổi trực tiếp trên Canvas hoặc chế độ kéo điểm neo và tay nắm.
- [x] Khởi tạo và chỉnh sửa chữ biến dạng tự do bằng khung lưới trên/dưới, cho phép thêm hoặc xóa điểm neo phụ để tạo đa dạng hình dáng.
- [x] Sửa chữ trực tiếp ngay trên hình đang biến dạng, chỉnh độ mờ và dùng chung bảng cài đặt nâng cao với Textbox.
- [x] Mở cấu hình cá nhân hóa (nhập chữ, chọn phông, màu hoặc họa tiết từ thư viện) kèm kiểm thử trực tiếp trên khung xem trước cho cả 7 loại.

## 2. Context & Usecases

Nhiều thiết kế áo thun, cốc, ornament và nhãn dán POD cần dòng chữ chạy vòng quanh biểu tượng, uốn vòm kiểu retro hoặc bẻ dáng lấp vừa khoảng trống giữa các họa tiết. Nếu Seller xuất chữ uốn thành ảnh tĩnh từ phần mềm đồ họa ngoài thì Buyer không thể tự nhập tên hay lời chúc của họ trên Storefront.

Các tình huống sử dụng chính:
- **Tạo chữ chạy vòng quanh hình minh họa:** Seller chọn chữ uốn tròn, gõ trực tiếp tên gia đình trên đường tròn, trượt điểm neo chỉnh vị trí trên chu vi và bật quyền nhập chữ để tên Buyer tự uốn tròn đúng vị trí.
- **Uốn chữ phong cách retro trên áo thun:** Seller chọn nhanh một trong 5 mẫu đường cơ sở (vòm, nghiêng, dốc lên, sóng, cờ bay), kéo thanh trượt độ cong trực tiếp trên Canvas hoặc mở chỉnh điểm neo để tinh chỉnh đường cong.
- **Tùy biến hình dáng chữ khớp bố cục thiết kế:** Seller dùng chữ biến dạng tự do, kéo các điểm neo, tay nắm và thêm điểm neo phụ để uốn chữ thành hình vòm phồng, cánh cung hay đồng hồ cát trong khi Buyer vẫn nhập được nội dung riêng.

## 3. Expected Results

Sau khi sử dụng Special Text, Seller có được:
- **Tạo được văn bản nghệ thuật cá nhân hóa với đa dạng hình dáng:**
  - **Chữ vòng tròn chuẩn tâm:** chạy dọc nửa trên hoặc nửa dưới quanh biểu tượng, dấu mộc hoặc ảnh chân dung.
  - **Chữ vòm và chữ nghiêng cổ điển:** kiểu vòm cung đối xứng, đường thẳng nghiêng chéo hoặc dốc tăng dần phong cách vintage.
  - **Chữ gợn sóng và cờ bay:** chữ lượn một nhịp hoặc chữ S hai nhịp sinh động cho áo thun và túi tote.
  - **Chữ biến dạng tự do theo bố cục:** uốn khối chữ theo hình phồng, đồng hồ cát hoặc đường viền bất kỳ bằng khung lưới.
- **Tinh chỉnh trực quan ngay trên Canvas:** kéo thanh trượt độ cong nổi, kéo trực tiếp điểm neo/tay nắm, gõ chữ ngay trên hình đang biến dạng và đặt lại hình dáng mặc định mà không mất nội dung hay kiểu chữ.
- **Mở trải nghiệm cá nhân hóa đầy đủ cho Buyer trên Storefront:** nội dung Buyer nhập tự động uốn theo hình dáng Seller đã khóa, kết hợp chọn phông, màu hoặc họa tiết và hỗ trợ `Shared Layer`.

## 4. Userflows

### 4.1 Chữ uốn tròn (`Circle` / `Curve Text`)

| Bước 1: Tạo chữ uốn tròn & gõ trực tiếp | Bước 2: Kéo điểm neo dọc chu vi | Bước 3: Chỉnh hiệu ứng (`Effect`) ở cột phải |
|---|---|---|
| ![Khởi tạo Circle Text ở chế độ gõ chữ trực tiếp](images/12-circle-text-typing-mode.png) | ![Trạng thái chọn Circle Text với 4 điểm góc và điểm neo tròn](images/13-circle-text-selected-state.png) | ![Right Panel của Curved Text với hướng uốn và Baseline](images/02-curved-text-property-panel.png) |
| Bấm thẻ `Circle` tạo đường tròn nét đứt khóa tỷ lệ `1:1` ở chế độ gõ chữ ngay (`Typing Mode`) tại đỉnh 12 giờ; chữ tự căn giữa quanh điểm neo khi gõ. | Kéo điểm neo tròn trên chu vi để xoay vị trí chữ (`0°–360°`); kéo 1 trong 4 điểm góc để đổi đường kính vòng tròn. | Trong mục hiệu ứng (`Effect`), chọn hướng uốn (`Upper Arc` đọc xuôi nửa trên, `Lower Arc` đọc xuôi nửa dưới) và chân chữ (`Baseline`). Màu, viền, họa tiết (`Pattern`) và bóng đổ dùng chung panel chữ (`Text`). |

### 4.2 Nhóm chữ theo đường cơ sở (`Arch`, `Angle`, `Rise`, `Wave`, `Flag`)

| Mẫu vòm cung (`Arch`) | Mẫu nghiêng chéo (`Angle`) | Mẫu dốc tăng dần (`Rise`) |
|---|---|---|
| ![Mẫu Arch với đường cơ sở vòm cung 3 điểm neo và thanh trượt độ cong](images/28-arch-text-add-handles-and-slider.png) | ![Mẫu Angle với đường thẳng nghiêng 2 điểm neo và thanh trượt độ cong](images/29-angle-text-add-handles-and-slider.png) | ![Mẫu Rise với đường cong dốc nhẹ 3 điểm neo và thanh trượt độ cong](images/31-rise-text-add-handles-and-slider.png) |
| Đường cơ sở vòm cung đối xứng (3 điểm neo và tay nắm bo đều 2 bên); kéo thanh trượt độ cong (`Curve`) để tăng giảm độ vòm hoặc đảo ngược thành võng xuống. | Đường cơ sở thẳng gồm 2 điểm neo ở hai đầu trái và phải; kéo thanh trượt độ cong (`Curve`) hoặc kéo hai đầu mút để chỉnh độ dốc nghiêng. | Đường cơ sở chữ S nhẹ đi lên từ trái sang phải (3 điểm neo và tay nắm tạo độ dốc mượt); chỉnh độ chênh cao bằng thanh trượt độ cong (`Curve`) hoặc kéo điểm neo. |

| Mẫu sóng một nhịp (`Wave`) | Mẫu cờ bay 2 nhịp (`Flag`) | Đổi mẫu & chỉnh độ cong (`Effect`) ở cột phải |
|---|---|---|
| ![Mẫu Wave với đường cơ sở sóng lượn và thanh trượt độ cong](images/25-wave-text-add-handles-and-slider.png) | ![Mẫu Flag với đường cơ sở chữ S hai nhịp và thanh trượt độ cong](images/30-flag-text-add-handles-and-slider.png) | ![Right Panel của Wavy Text chọn preset và thanh trượt Curve](images/04-wavy-text-property-panel.png) |
| Đường cơ sở uốn sóng mượt đi lên rồi chúc nhẹ ở cuối; kéo thanh trượt nổi (`-100%` đến `100%`) hoặc bấm chỉnh biến dạng (`Edit transform`) để sửa từng điểm neo. | Đường cơ sở chữ S rõ rệt gồm một nhịp lõm và một nhịp vồng như lá cờ bay; kéo thanh trượt độ cong (`Curve`) sang âm để đảo chiều sóng. | Đổi nhanh giữa các mẫu ngay trong mục hiệu ứng (`Effect`) ở cột phải, đưa độ cong về `0%` để duỗi thẳng hoặc bấm đặt lại (`Reset`) về mặc định. |

### 4.3 Chữ biến dạng tự do (`Distort` / `Distorted Text`)

| Bước 1: Khởi tạo khung lưới 6 điểm neo | Bước 2: Kéo điểm neo, tay nắm & thêm điểm phụ | Bước 3: Cột thuộc tính của chữ biến dạng |
|---|---|---|
| ![Khởi tạo Distort Text với khung lưới 6 điểm neo cơ bản trên và dưới](images/18-distort-text-add-envelope-handles.png) | ![Kéo điểm neo và tay nắm tiếp tuyến Bezier trên Distort Text](images/19-distort-text-dragging-bezier-handles.png) | ![Right Panel của Distorted Text hỗ trợ Reset và Pattern](images/03-distorted-text-property-panel.png) |
| Bấm thẻ `Distort` tạo khung lưới chữ nhật (`Envelope Mesh`) gồm 6 điểm neo cơ bản (3 điểm cạnh trên, 3 điểm cạnh dưới) sẵn sàng uốn hình. | Kéo điểm neo và tay nắm trên cạnh trên/dưới để tạo hình bất kỳ; nháy đúp lên đường viền để thêm điểm neo phụ hoặc nháy đúp vào điểm phụ để xóa. Khi thoát ra, bấm chỉnh biến dạng (`Edit transform`) trên thanh công cụ nổi để sửa lại. | Nút đặt lại (`Reset`) đưa khung lưới về phẳng mặc định (chỉ bật khi đã chỉnh), hỗ trợ đầy đủ màu đơn sắc, viền, đổ bóng và họa tiết (`Pattern`). |

### 4.4 Sửa chữ trực tiếp tại chỗ & cài đặt nâng cao (`Advance settings`)

| Sửa chữ trực tiếp trên hình biến dạng (`Inline Editing`) | Hộp thoại cài đặt nâng cao (`Advance settings`) |
|---|---|
| ![Nháy đúp gõ chữ trực tiếp giữ nguyên hình biến dạng](images/23-distort-text-double-click-typing-mode.png) | ![Hộp thoại Advance settings của Special Text](images/32-special-text-advance-settings-popover.png) |
| Nháy đúp vào thân chữ của bất kỳ kiểu chữ nghệ thuật nào để sửa nội dung ngay trên hình đang biến dạng mà không bị trả tạm về chữ thẳng. | Mở từ nút cài đặt nâng cao (`Advance setting`) để chỉnh giãn ký tự, căn dọc, tiền tố/hậu tố cố định, cỡ chữ nhỏ nhất/lớn nhất và khoảng cách giữa ký tự/từ. |

### 4.5 Cấu hình cá nhân hóa (`Personalize`) và khung xem trước (`Buyer preview`)

Toàn bộ 7 loại Special Text dùng chung panel `Text` với 2 tab `Design | Personalize` và luồng cá nhân hóa thống nhất như [Textbox](../textbox/product-spec.md):

| Trạng thái 1: Chưa chọn tài nguyên từ thư viện | Trạng thái 2: Bật đầy đủ quyền cá nhân hóa | Trạng thái 3: Khung xem trước (`Buyer preview`) |
|---|---|---|
| ![Tab Personalize khi chưa liên kết Libraries, các mục Font, Text color, Text pattern bị khóa kèm biểu tượng thông tin](images/35-special-text-personalize-panel-disabled.png) | ![Tab Personalize bật Personalize text, Font, Text color và Text pattern kèm danh sách Collection](images/33-special-text-personalize-panel.png) | ![Không gian Buyer preview gồm thanh chuyển Layer, thẻ xem trước tương tác và nút Back to design](images/34-special-text-personalize-buyer-preview.png) |
| Quyền nhập chữ (`Personalize text`) luôn khả dụng (mặc định bật). Các công tắc phông (`Font`), màu chữ (`Text color`) và họa tiết (`Text pattern`) bị khóa kèm biểu tượng `(i)` cho tới khi Seller chọn nguồn từ thư viện (`Libraries`) ở tab thiết kế. | Khi bật từng mục, cột phải mở danh sách bộ sưu tập tương ứng để tích chọn nhiều bộ và bấm biểu tượng con mắt xem trước toàn bộ mục bên trong. | Ẩn thanh công cụ bên trái, hiện thanh chuyển lớp (`Layer`) và thẻ xem trước (`Buyer preview`) để gõ thử chữ, đổi màu/họa tiết trực tiếp rồi bấm quay lại thiết kế (`Back to design`). |

## 5. Business Rules & Data

### 5.1 Concept (Hình dáng, thiết lập Node/Handler) và cách sử dụng 7 loại Special Text

| Loại Special Text | Hình dáng & Template Node / Handler mặc định | Cách Seller sử dụng & tinh chỉnh |
|---|---|---|
| **`Circle`** (`Curve Text`) | Đường tròn nét đứt khóa tỷ lệ `1:1` với **`1` điểm neo** đặt trên chu vi tại đỉnh 12 giờ (không có tay nắm Bezier). | Bấm thẻ `Circle` để vào ngay chế độ gõ chữ; kéo điểm neo dọc chu vi (`0°–360°`) để xoay vị trí chữ; kéo 4 điểm góc để đổi đường kính; chọn `Upper Arc` / `Lower Arc` và `Baseline` ở Right Panel; bật `Personalize text` cho Buyer nhập chữ. |
| **`Arch`** | Đường cơ sở uốn vòm cung đối xứng gồm **`3` điểm neo** (trái, đỉnh giữa, phải) và **`4` tay nắm Bezier** bo cong đều 2 bên. | Bấm thẻ `Arch` rồi kéo thanh trượt `Curve` nổi (`-100%` đến `100%`) để tăng/giảm độ cong hoặc đảo ngược thành võng; bấm `Edit transform` để kéo trực tiếp điểm neo và tay nắm Bezier. |
| **`Angle`** | Đường cơ sở thẳng dốc nghiêng gồm **`2` điểm neo** ở hai đầu trái và phải (không có tay nắm cong). | Bấm thẻ `Angle` rồi kéo thanh trượt `Curve` để đổi góc dốc nghiêng lên/xuống mà vẫn giữ thân chữ thẳng đứng, hoặc bấm `Edit transform` kéo trực tiếp 2 điểm đầu mút. |
| **`Rise`** | Đường cơ sở chữ S nhẹ đi lên đều từ trái sang phải gồm **`3` điểm neo** (đầu trái thấp, điểm uốn giữa, đầu phải cao) và **`4` tay nắm Bezier** tạo độ nghiêng tăng dần. | Bấm thẻ `Rise`, kéo thanh trượt `Curve` để điều chỉnh độ chênh cao giữa 2 đầu chữ, hoặc bấm `Edit transform` để uốn lại độ dốc theo bố cục thiết kế. |
| **`Wave`** | Đường cơ sở uốn sóng mượt một nhịp gồm **`3` điểm neo** (trái, giữa, phải) và **`4` tay nắm Bezier** tạo nhịp vồng nhẹ hướng lên rồi chúc nhẹ ở cuối. | Bấm thẻ `Wave`, chỉnh biên độ sóng nhanh bằng thanh trượt `Curve`, hoặc bấm `Edit transform` kéo từng điểm neo và tay nắm Bezier để tạo độ gợn sóng riêng. |
| **`Flag`** | Đường cơ sở lượn sóng chữ S hai nhịp (lõm xuống rồi vồng lên như lá cờ bay) gồm **`3` điểm neo** (trái, điểm chuyển giữa, phải) và **`4` tay nắm Bezier** đối chiều tạo 1 đáy lõm và 1 đỉnh vồng. | Bấm thẻ `Flag`, kéo thanh trượt `Curve` sang giá trị dương/âm để đổi độ sâu và đảo chiều sóng lá cờ, hoặc bấm `Edit transform` để chỉnh cân đối hai nhịp sóng. |
| **`Distort`** (`Distorted Text`) | Khung lưới bao 2 cạnh trên/dưới (`Envelope Mesh`) phẳng ban đầu gồm **`6` điểm neo cơ bản** (`3` điểm cạnh trên, `3` điểm cạnh dưới) kèm các **tay nắm tiếp tuyến Bezier** cho phép bẻ cong độc lập cả cạnh trên lẫn cạnh dưới. | Công cụ tạo đa dạng hình dáng tùy biến theo ý muốn (vòm phồng, đồng hồ cát, cánh cung, hình tam giác bo cong). Kéo điểm neo và tay nắm Bezier khi mở khung lưới (hoặc bấm `Edit transform`); nháy đúp vào đường viền để thêm điểm neo phụ, nháy đúp vào điểm neo phụ để xóa; bấm `Reset` khi muốn làm phẳng lại. |

### 5.2 Ma trận thuộc tính theo 3 nhóm Special Text

| Nhóm thuộc tính | `Circle` (`Curve Text`) | Nhóm đường cơ sở (`Arch`, `Angle`, `Rise`, `Wave`, `Flag`) | `Distort` (`Distorted Text`) |
|---|---|---|---|
| **Khung chọn & Resize** | Khóa tỷ lệ `1:1` (`W = H`), chỉ có 4 điểm kéo góc | 4 điểm góc + 4 điểm cạnh | 4 điểm góc (đồng tỷ lệ) + 4 điểm cạnh (kéo giãn) |
| **Chế độ chỉnh hình dáng trên Canvas** | Kéo điểm neo xoay dọc chu vi | Thanh trượt `Curve` (`-100%` đến `100%`) + `Reset` + `Edit transform` | `Edit transform` (kéo điểm neo, tay nắm Bezier, nháy đúp thêm/xóa điểm neo phụ) + `Reset` |
| **Thuộc tính riêng trong `Effect`** | `Upper Arc` / `Lower Arc`, `Baseline` (`Top`/`Middle`/`Bottom`), `Reset` | Chọn đổi preset, thanh trượt `Curve`, `Reset` | `Reset` |
| **`Appearances` (`Opacity`)** | Có | Có | Có |
| **`Color Fill` (`Solid`), `Stroke`, `Shadow`** | Có | Có | Có |
| **`Pattern` (và `Text pattern` ở Personalize)** | Có | Có | Có |
| **`Tab: Personalize`** | Có | Có | Có |

### 5.3 Cấu hình `Tab: Personalize` và ánh xạ sang Option cho Buyer
- **Luồng cá nhân hóa thống nhất với `Textbox`:** toàn bộ 7 loại Special Text không tạo công tắc cá nhân hóa riêng cho tham số hình học (`Effect`, `Curve`, hướng uốn `Circle`, điểm neo `Distort`), `Stroke` hay `Shadow`. Các thuộc tính này giữ cố định theo thiết kế của Seller ở tab `Design`; nội dung Buyer nhập trên Storefront tự động uốn theo đúng hình dáng đã thiết lập.
- **Điều kiện bật các công tắc con (`Libraries` prerequisite):** `Font`, `Text color` và `Text pattern` chỉ mở khóa khi phần tử đã chọn phông chữ, màu sắc hoặc họa tiết tương ứng từ `Libraries` ở tab `Design`. Khi chưa liên kết `Libraries`, công tắc bị khóa kèm biểu tượng `(i)` hiển thị hướng dẫn chọn từ `Libraries`.
- **Ánh xạ từng cài đặt `Tab: Personalize` sang danh sách Option của Buyer:**

| Cài đặt trong `Tab: Personalize` | Danh sách nguồn chọn (khi bật) | Tùy chọn tương ứng sinh ra cho Buyer trên Storefront |
|---|---|---|
| **`Personalize text`** (mặc định bật) | Không cần chọn nguồn (luôn khả dụng) | Tạo `1` tùy chọn nhập văn bản (`Input Text`) để Buyer tự gõ nội dung mong muốn vào đúng hình dáng Special Text đã thiết lập. Khi tắt, lớp chữ trở thành chữ nghệ thuật tĩnh trên Storefront. |
| **`Font`** | `Buyer's font choices` (tích chọn `1` hoặc nhiều `Font Collection`, có nút con mắt xem trước) | Tạo `1` tùy chọn chọn phông chữ với bộ phông từ các `Font Collection` đã chọn. |
| **`Text color`** | `Buyer's color choices` (tích chọn `1` hoặc nhiều `Color Collection`, có nút con mắt xem trước) | Tạo `1` tùy chọn chọn màu chữ (`Color Swatch`) với bộ màu `Solid` từ các `Color Collection` đã chọn. |
| **`Text pattern`** | `Buyer's pattern choices` (tích chọn `1` hoặc nhiều `Pattern Collection`, có nút con mắt xem trước) | Tạo `1` tùy chọn chọn họa tiết chữ (`Pattern Swatch`) với bộ họa tiết từ các `Pattern Collection` đã chọn. |

- **Ràng buộc loại trừ `Text color` và `Text pattern`:** không cho bật đồng thời `Text color` và `Text pattern` trên cùng một Special Text (tắt mục đang bật trước khi bật mục còn lại).
- **Chuẩn hóa UI khi triển khai:** sửa chuỗi tooltip `(i)` ở trạng thái khóa cho `Text color` và `Text pattern` theo đúng ngữ cảnh màu/họa tiết (Figma hiện dùng chung câu mẫu của `Font`), và bổ sung điều khiển chọn `Font` vào thẻ `Buyer preview` khi Seller bật công tắc `Font`.

### 5.4 Quy tắc thao tác và trường hợp biên
- **Sửa chữ tại chỗ & tự xóa khi rỗng:** nháy đúp vào bất kỳ Special Text nào đều sửa chữ trực tiếp ngay trên hình biến dạng. Nếu xóa hết ký tự rồi thoát ra ngoài, lớp Special Text tự bị xóa khỏi Canvas và Layer Panel.
- **Văn bản dài hoặc nhiều dòng trên `Circle`:** văn bản dài quá chu vi `360°` sẽ bắt đầu chồng lên nhau ở điểm đối diện (không tự thu nhỏ cỡ chữ hay phình vòng tròn); nhấn `Enter` tạo các vòng tròn đồng tâm cách nhau theo `Line Height`.
- **Nút `Reset`:** chỉ đặt lại hình dáng biến dạng và xóa các điểm neo phụ về trạng thái mặc định của mẫu đang chọn; **giữ nguyên** nội dung văn bản, phông chữ, màu `Solid`, viền, bóng đổ và họa tiết.
- **Hỗ trợ `Shared Layer`:** đồng bộ toàn bộ thiết lập `Personalize` giữa các Layout trong cùng một Page.

## 6. Decisions

| Chủ đề | Quyết định |
|---|---|
| Danh mục 7 mẫu `Special Text` (không có `Wrap`) | Tách phẳng 7 thẻ preset (`Arch`, `Circle`, `Angle`, `Rise`, `Wave`, `Flag`, `Distort`) ở Left Panel; hiện chưa có `Wrap`, khi cần tùy biến đa dạng hình dáng theo ý muốn Seller sử dụng `Distort`. |
| Khởi tạo `Circle` & thanh trượt độ cong nổi | Khởi tạo `Circle` ở trạng thái đường tròn nét đứt sẵn sàng gõ chữ (`Typing Mode`); đưa thanh trượt độ cong (`Curve Slider`) + `Reset` lên thanh nổi trên Canvas cho nhóm chữ theo đường cơ sở. |
| Mục `Appearances` (`Opacity`) | Tách riêng mục `Appearances` (`Opacity`) trên Right Panel, đồng bộ với `Textbox`, `Image` và `Vector`. |
| `Pattern` và `Tab: Personalize` trên cả 7 loại Special Text | Toàn bộ 7 loại Special Text (bao gồm cả `Circle`) dùng chung panel `Text` với đầy đủ `Pattern` và `Tab: Personalize` (`Personalize text`, `Font`, `Text color`, `Text pattern`). |

## 7. References

- **Tổng quan phân hệ:** [Tổng quan Elements](../../overview.md) · [Tổng quan Artwork](../../../overview.md)
- **Công cụ Text chuẩn:** [Textbox](../textbox/product-spec.md)
- **Tài liệu nền tảng:** [FEATURE-MAP.md](../../../../../FEATURE-MAP.md) · [CONTEXT.md](../../../../../CONTEXT.md)
