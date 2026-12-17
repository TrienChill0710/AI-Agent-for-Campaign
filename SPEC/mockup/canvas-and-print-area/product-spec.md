# Đặc tả sản phẩm — Multi-Print Area & Canvas Editor

- **Tính năng:** Multi-Print Area & Canvas Editor (`4.2` trong [FEATURE-MAP.md](../../../FEATURE-MAP.md))
- **Đối tượng sử dụng:** Seller (định nghĩa một hoặc nhiều vùng in, quản lý lớp, màu nền, hòa trộn và chỉnh nhiều Mockup trên Canvas)
- **Trạng thái:** `production`
- **Cập nhật:** 2026-12-06
- **Thiết kế Figma:** [Create Mockup](https://www.figma.com/design/7XDSh4JU2qckzxElXhd7Hv/Create-Mockup)

## 1. Overview

Canvas Editor là không gian làm việc trung tâm giúp Seller định nghĩa một hoặc nhiều vùng in (Print Area) trên cùng một Mockup, điều chỉnh kích thước, căn chỉnh, chế độ hòa trộn, cách lấp đầy thiết kế và lớp nền sản phẩm. Mọi thông số được đồng bộ hai chiều tức thời giữa vùng vẽ giữa màn hình, bảng quản lý lớp bên trái và bảng thuộc tính bên phải.

Trình chỉnh sửa được thiết kế tối ưu cho quy trình dựng hàng loạt Mockup POD:
- **Đa vùng in trên một Mockup:** thêm một hoặc nhiều vùng in độc lập trên cùng một sản phẩm (ví dụ mặt trước, mặt sau, tay áo hoặc hai mặt cốc) kèm đường gióng thông minh tự bắt dính.
- **Chỉnh sửa đa Mockup trên cùng phiên:** thanh trượt dưới đáy liệt kê toàn bộ Mockup đang mở trong phiên, mỗi Mockup giữ vùng in, lớp, ảnh thử và lịch sử hoàn tác hoàn toàn độc lập.
- **Quản lý lớp, phím tắt và nền màu đơn sắc:** kéo thả đổi thứ tự lớp, khóa/ẩn/đổi tên lớp, chọn nhiều lớp cùng lúc, menu ngữ cảnh với bộ phím tắt chuẩn và tùy chỉnh màu nền đơn sắc cho khung Mockup.

**Phạm vi triển khai:**
- [x] Khởi tạo một hoặc nhiều Print Area trên cùng một Mockup với 8 điểm kéo, xoay và 4 nhóm đường gióng thông minh tự bắt dính.
- [x] Bảng thuộc tính đồng bộ hai chiều gồm căn chỉnh 6 hướng, kích thước/khóa tỷ lệ/xoay/lật, độ mờ, 16 chế độ hòa trộn, điểm neo 9 vùng và chế độ Fill/Fit.
- [x] Thanh trượt đa Mockup ở đáy màn hình với trạng thái và lịch sử Undo/Redo độc lập cho từng Mockup, đổi tên trực tiếp, nút lưu có điều kiện hợp lệ và cảnh báo rời trang chưa lưu.
- [x] Thanh công cụ trái, bảng quản lý Layer (kéo thả, khóa, ẩn, đổi tên, chọn nhiều lớp), menu ngữ cảnh kèm phím tắt toàn cục và bộ chọn màu nền đơn sắc (Solid).

## 2. Context & Usecases

Sản phẩm POD ngày càng đa dạng về số lượng vị trí in (áo in ngực trái + lưng, bộ 2 cốc đặt cạnh nhau, khung ảnh nhiều ô) và chất liệu bề mặt (vải tối màu, gỗ, gốm sáng bóng). Seller cần định vị chính xác từng vùng in mà không bị lệch tâm, chọn đúng chế độ hòa trộn để thiết kế ăn vào chất liệu ảnh nền và xử lý nhanh hàng chục màu sản phẩm trong cùng một phiên làm việc.

Các tình huống sử dụng chính:
- **Dựng Mockup nhiều vùng in chính xác nhờ đường gióng thông minh:** Seller thêm 2 vùng in cho mặt trước và tay áo trên cùng một ảnh Mockup, kéo căn giữa tự động bắt dính vào trục tâm sản phẩm và chọn điểm neo 9 vùng kèm chế độ Fit để Artwork luôn nằm trọn trong khung in.
- **Tạo độ chân thực với chế độ hòa trộn và nền đơn sắc:** Với ảnh áo trắng có nếp gấp vải, Seller chọn chế độ hòa trộn nhân tối (Multiply) cho vùng in để các nếp nhăn tự nhiên của áo hiện xuyên qua thiết kế; với ảnh sản phẩm tách nền PNG, Seller chọn màu nền đơn sắc từ bộ chấm màu trên Canvas.
- **Chỉnh sửa liên tiếp 10 màu áo trên thanh Carousel mà không mất dữ liệu:** Seller mở cùng lúc 10 ảnh màu áo vào Editor, chuyển nhanh từng ảnh ở thanh dưới đáy để đặt vùng in riêng, hoàn tác độc lập trên từng ảnh rồi bấm lưu một lượt vào thư viện.

## 3. Expected Results

Sau khi thiết lập trên Canvas Editor, Seller đạt được:
- **Tọa độ và cách hiển thị vùng in chuẩn xác tuyệt đối:**
  - **Căn chỉnh nhanh không lệch:** đường gióng thông minh tự bắt dính theo tâm, mép và khoảng cách đều giữa nhiều vùng in.
  - **Hòa hợp tự nhiên với bề mặt sản phẩm:** 16 chế độ hòa trộn và tùy chỉnh độ mờ kết hợp điểm neo 9 vùng cùng hai chế độ lấp đầy Fill/Fit.
- **Tốc độ dựng Mockup cao trên quy mô lớn:**
  - **Xử lý nhiều Mockup trong một phiên:** mỗi Mockup có trạng thái và lịch sử Undo/Redo riêng, thêm nhanh Mockup mới ngay từ thanh Carousel.
  - **Thao tác chuyên nghiệp như công cụ thiết kế:** quản lý lớp trực quan, chọn nhiều lớp, bộ phím tắt đầy đủ và chống mất dữ liệu khi rời trang chưa lưu.

## 4. Userflows

### 4.1 Khởi tạo Print Area, Bảng thuộc tính & 16 Chế độ hòa trộn

| Khởi tạo vùng in (`Add print area`) | Bố cục 3 vùng & Thanh công cụ nổi (`Print Area`) | 16 Chế độ hòa trộn (`Blending mode`) |
|---|---|---|
| ![Trạng thái Canvas mới mở hiển thị CTA Add a print area to get started và thanh Carousel đáy](images/01-canvas-empty-cta.png) | ![Canvas Editor đầy đủ gồm Left Sidebar, Layers, Print Area với thanh công cụ nổi và Right Properties Panel](images/02-print-area-and-panels.png) | ![Dropdown Blending mode gồm 16 chế độ hòa trộn chia 6 nhóm](images/03-blending-modes-and-properties.png) |
| Khi Mockup chưa có vùng in, giữa Canvas hiện lớp phủ hướng dẫn và nút `Add print area`; thanh đáy hiển thị danh sách Mockup trong phiên kèm nút `+` thêm Mockup mới và thanh công cụ nổi (`Select`, `Hand`, `Undo`/`Redo`, `Zoom`, `Help`). | Khi chọn một `Print Area`, khung hiện 8 điểm kéo + nút xoay, thanh công cụ nổi phía trên (`Test with artwork`, `Skew`, `Perspective`, `Warp`, `Add mask`, nhân bản, menu `⋮`), bảng `Layers` bên trái và bảng thuộc tính bên phải. | Khối `Appearances` cung cấp thanh trượt `Opacity` (`0–100%`) và `16` chế độ hòa trộn (`Blending mode`) chia 6 nhóm, cập nhật trực tiếp lên vùng in theo thời gian thực. |

### 4.2 Điểm neo `9-grid` & Chế độ hiển thị `Fill` / `Fit`

| Cấu hình `Artwork placement` & `Artwork fill` | Minh họa quy tắc hiển thị `Fill` vs. `Fit` |
|---|---|
| ![Bảng phải mở rộng dropdown Artwork fill với Fill và Fit ngay dưới lưới 9-grid](images/04-artwork-placement-fill-fit.png) | ![Sơ đồ so sánh chế độ Fill cắt theo điểm neo với chế độ Fit nằm trọn khung](images/05-mockup-image-fill-fit-diagram.png) |
| Với mỗi `Print Area`, chọn điểm neo trên lưới `9-grid` (`3×3`, mặc định tâm giữa) và chế độ `Artwork fill` (`Fill` hoặc `Fit`). | `Fill` (mặc định) phóng hình phủ kín toàn bộ khung và cắt phần thừa theo điểm neo; `Fit` co giãn hình nằm trọn bên trong khung và giữ nguyên tỷ lệ gốc. |

## 5. Business Rules & Data

### 5.1 Khởi tạo Print Area, Đường gióng thông minh & Thanh điều khiển Canvas
- **Khởi tạo `Print Area`:** nhấn `Add print area` (ở lớp phủ ban đầu hoặc trên thanh công cụ trái) tạo vùng in hình vuông giữa Canvas với tên tăng dần `"Print Area 1"`, `"Print Area 2"`, ... Khung có `8` điểm kéo (`4` góc chỉnh cả `W`/`H`, `4` cạnh giữa chỉnh 1 chiều) và biểu tượng xoay.
- **4 loại Đường gióng thông minh (`Smart Guides`):** tự bật và bắt dính (`snap`) khi kéo/đổi kích thước ở mọi mức zoom, ẩn ngay khi thả chuột:
  1. `Center guides`: căn giữa dọc/ngang với tâm Canvas hoặc tâm ảnh Mockup.
  2. `Edge guides`: căn thẳng mép trên/dưới/trái/phải với Canvas, ảnh Mockup hoặc Print Area khác.
  3. `Inter-element guides`: căn thẳng tâm hoặc cạnh giữa các Print Area (khi `>= 2` vùng in).
  4. `Spacing guides`: báo khoảng cách đều nhau giữa các Print Area (khi `>= 3` vùng in).
- **Thanh điều khiển nổi dưới đáy (`Bottom Float Bar`):** chuyển đổi `Select` (mặc định) ↔ `Hand tool` (kéo trượt canvas), `Undo` (`⌘Z` / `Ctrl+Z`), `Redo` (`⌘⇧Z` / `Ctrl+Y`), `Zoom` (mặc định `100%`, gồm `Zoom to fit`, `50%`, `100%`, `200%`, `Zoom in +`, `Zoom out –` kèm phím tắt `⌘=`, `⌘-`, `⌘0`, `⌘⇧0`) và `Help`. Khi nội dung lệch khỏi khung nhìn, hiện toast `"Your content is out of view"` kèm nút `"Show"` đưa về `Zoom to fit`.

### 5.2 Bảng thuộc tính bên phải (`Right Properties Panel`)
| Nhóm thuộc tính | Áp dụng cho | Chi tiết & quy tắc |
|---|---|---|
| `Alignment` | `Print Area`, `Mockup Image`, `Multi-select` | 6 nút căn theo khung `Canvas bounds`: `Align left`, `Align horizontal center`, `Align right`, `Align top`, `Align vertical center`, `Align bottom`. |
| `Transform` | `Print Area`, `Mockup Image` | `W`, `H`, khóa tỷ lệ `Constrain proportions`, `Rotation` (`0°–359°`, mặc định `0°`, tự chuẩn hóa góc âm và `360° → 0°`), 3 nút nhanh `Rotate 90° right`, `Flip horizontal (↔)`, `Flip vertical (↕)`. |
| `Appearances` | `Print Area`, `Mockup Image`, `Multi-select` | `Opacity` (`0%–100%`, mặc định `100%`); `Blending mode` gồm **16 chế độ chia 6 nhóm**: `Normal` (mặc định) · Tối hóa (`Darken`, `Multiply`, `Color burn`) · Sáng hóa (`Lighten`, `Screen`, `Color dodge`) · Tương phản (`Overlay`, `Soft light`, `Hard light`) · Màu sắc (`Hue`, `Saturation`, `Luminosity`, `Color`) · Đặc biệt (`Hollow` chỉ hiện viền vùng in, không tô ruột). |
| `Artwork placement` & `Artwork fill` | Chỉ `Print Area` | Lưới neo `9-grid` `3×3` (mặc định `middle-center`); `Artwork fill` gồm `Fill` (mặc định: phủ kín và cắt thừa theo điểm neo) và `Fit` (vừa khít giữ nguyên tỷ lệ). |
| `Image fill` | Chỉ `Mockup Image` | `Fill` (mặc định: phủ kín khung, cắt đều từ tâm) và `Fit` (nằm trọn trong khung, không cắt ảnh). |

### 5.3 Thanh trái, Bảng `Layers`, Menu ngữ cảnh, Phím tắt & Nền `Background`
- **Thanh công cụ trái (`Left Sidebar`):** `Print area` (thêm 1 vùng in), `Image` (tải thêm lớp ảnh `PNG`/`JPG` `<= 5 MB`/tệp, báo toast `"Image uploaded successfully."`), và `Layers` (đóng/mở bảng lớp).
- **Quản lý lớp (`Layers`):**
  - Thứ tự từ trên xuống dưới khớp thứ tự xếp chồng từ trước ra sau trên Canvas; lớp `Background` luôn cố định dưới cùng (khóa các lệnh `Delete`, `Show/Hide`, `Lock/Unlock` và đổi thứ tự).
  - Di chuột lên thẻ lớp hiện `🔒 Lock` (khóa di chuyển/resize/transform trên Canvas nhưng vẫn chỉnh được `Opacity` và `Blending mode`), `👁 Visibility`, và nút `⋮` (nhấn đơn mở `Context Menu`; nhấn giữ và kéo để đổi thứ tự lớp).
  - Nhấp đúp tên lớp để đổi tên (tối đa `255` ký tự; xóa rỗng sẽ tự khôi phục tên cũ).
  - Chọn nhiều lớp (`⌘/Ctrl + Click`, `Shift + Click`, `⌘/Ctrl + A` trừ Background, `Esc` bỏ chọn): bảng phải hiển thị các thuộc tính chung (`Opacity`, `Blending mode`, `Alignment`) và ghi `"Mixed"` nếu giá trị khác nhau.
- **Menu ngữ cảnh (`Context Menu`) & Phím tắt:** mở từ chuột phải trên Canvas/Layer card, nút `⋮` trên Layer card hoặc nút `More ⋮` trên thanh công cụ nổi:
  - `Copy` (`⌘C`/`Ctrl+C`), `Paste` (`⌘V`/`Ctrl+V`, khóa khi clipboard rỗng), `Duplicate` (`⌘D`/`Ctrl+D`, dịch nhẹ vị trí), `Delete` (xóa ngay, hoàn tác bằng `⌘Z`).
  - Thứ tự lớp: `Bring to Front` (`⌘⌥]`), `Bring Forward` (`⌘]`), `Send Backward` (`⌘[`), `Send to Back` (`⌘⌥[`), tự khóa khi đã chạm giới hạn trên cùng hoặc ngay trên `Background`.
  - Hiển thị & Khóa: `Show/Hide` (`⌘⌥H` / `Ctrl+Alt+H`), `Lock/Unlock` (`⌘⌥L` / `Ctrl+Alt+L`).
  - Vùng nhìn: `Fit to screen`, `Zoom 50%, 100%, 150%, 200%`.
- **Bộ chọn màu nền (`Background`, chỉ `Solid`):** mặc định trong suốt (`0%`); mở `Color Picker` chế độ `Solid` gồm ô mã `HEX`, `Opacity` (`0–100%`), phổ màu 2D, thanh `Hue`, thanh `Opacity`, công cụ chấm màu `Eyedropper` trên Canvas và bảng **`16` màu dùng gần nhất (`Recently Used Colors`, 2×8 FIFO)**. Không hỗ trợ `Gradient`.

### 5.4 Multi-Mockup Carousel, Đổi tên, Lưu & Rời trang
- **Multi-Mockup Carousel:** dải thumbnail ở đáy màn hình cho tất cả Mockup trong phiên (viền hồng ở Mockup đang chọn), nút `+` thêm Mockup mới và mũi tên cuộn `<` / `>` khi tràn; mỗi Mockup giữ trạng thái Canvas và lịch sử `Undo`/`Redo` độc lập.
- **Đổi tên trên thanh tiêu đề (`Edit Mockup Title`):** mặc định `"Untitled"`, tối đa `100` ký tự, cấm rỗng (`"Mockup name cannot be empty"`), cho phép trùng tên, sửa được ở cả chế độ `Editor` và `Preview`.
- **Lưu (`Save`) & Cảnh báo rời trang (`Leave without saving?`):**
  - Nếu phiên chỉ có `1` Mockup và Mockup đó không còn `Print Area` nào (hoặc chỉ còn lớp `Background`) → khóa nút `Save`. Nếu phiên có nhiều Mockup và ít nhất `1` Mockup có `Print Area` → bật nút `Save`.
  - Lưu thành công điều hướng về danh sách Mockup kèm toast `"Mockup created"`; lỗi mạng giữ nguyên dữ liệu trên Editor và báo `"Save failed. Please try again."`.
  - Rời trang (`Back`, đóng tab, chuyển trang) khi có thay đổi chưa lưu sẽ mở hộp thoại xác nhận `"Leave without saving?"`.

## 6. Decisions

| Chủ đề | Quyết định |
|---|---|
| Chế độ màu nền `Background` (`06/12/2026`) | Chỉ hỗ trợ màu đơn sắc `Solid` kèm `Opacity`, `Eyedropper` và `16` màu dùng gần nhất (không hỗ trợ `Gradient`). |
| Trạng thái độc lập trên Carousel | Mỗi Mockup trên thanh Carousel duy trì Print Area, Layer, ảnh thử và lịch sử `Undo`/`Redo` độc lập. |
| Điều kiện khóa nút `Save` | Khóa khi phiên đơn Mockup không có `Print Area` (hoặc trống mọi lớp trừ `Background`). |
| Ghi chú chuẩn hóa nhãn UI Figma | Trên thanh công cụ nổi ở Figma có lỗi chính tả `Persepective` → chuẩn hóa thành `Perspective`; `Opacity` mặc định trên production là `100%` (ảnh Figma minh họa đang đặt mẫu `0%`). |

## 7. References

- **Tài liệu cùng phân hệ:** [Tổng quan Mockup](../overview.md) · [4.1 Mockup Library & Upload](../library-and-upload/product-spec.md) · [4.3 Masking](../masking/product-spec.md) · [4.4 Transform Tools](../transform-tools/product-spec.md) · [4.5 Live Test & Preview](../live-test-preview/product-spec.md)
- **Tài liệu phân tích & biên chi tiết:** [FLOW-left-side-bar](../flows-and-analysis/FLOW-left-side-bar.md) · [ANALYSIS-leave-page-popup](../flows-and-analysis/ANALYSIS-leave-page-popup.md) · [EDGE-CASES-canvas-editor](../edge-cases/EDGE-CASES-canvas-editor.md) · [EDGE-CASES-left-sidebar](../edge-cases/EDGE-CASES-left-sidebar.md)
- **Tài liệu nền tảng:** [FEATURE-MAP.md](../../../FEATURE-MAP.md)
