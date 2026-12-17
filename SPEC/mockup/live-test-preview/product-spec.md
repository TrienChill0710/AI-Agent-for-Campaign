# Đặc tả sản phẩm — Kiểm tra trực tiếp cùng Artwork (Live Test & Preview)

- **Tính năng:** Kiểm tra trực tiếp cùng Artwork (Live Test) (`4.5` trong [FEATURE-MAP.md](../../../FEATURE-MAP.md))
- **Đối tượng sử dụng:** Seller (ghép thử ảnh Artwork thực tế lên từng vùng in của Mockup để kiểm chứng độ khớp, hiệu ứng và độ phân giải trước khi lưu)
- **Trạng thái:** `production`
- **Cập nhật:** 2026-12-06
- **Thiết kế Figma:** [Create Mockup](https://www.figma.com/design/7XDSh4JU2qckzxElXhd7Hv/Create-Mockup)

## 1. Overview

Live Test & Preview cho phép Seller ghép thử ảnh Artwork thực tế trực tiếp vào các vùng in (Print Area) ngay trong quá trình dựng Mockup, giúp kiểm chứng độ khớp của điểm neo, chế độ Fill/Fit, mặt nạ cắt, chế độ hòa trộn và biến dạng 2D/3D trước khi lưu Mockup vào thư viện để dùng cho Campaign.

Seller có thể kiểm thử linh hoạt theo hai cách bổ trợ nhau:
- **Ghép thử nhanh ngay trong tab Editor:** tải trực tiếp ảnh thử lên vùng in đang chọn trên Canvas để vừa nhìn thiết kế thật vừa tiếp tục kéo chỉnh vị trí, mặt nạ hay độ cong.
- **Đối chiếu chuyên sâu trong tab Preview:** xem thẻ đối chiếu 2 cột (kết quả trên Mockup bên trái và ảnh Artwork gốc bên phải), chuyển nhanh giữa nhiều vùng in cùng nhiều Mockup và nhận cảnh báo tự động nếu ảnh thử có độ phân giải thấp hơn kích thước vùng in.

**Phạm vi triển khai:**
- [x] Tải ảnh thử nhanh ngay trên thanh công cụ nổi của Print Area trong tab Editor và tự động đồng bộ ảnh thu nhỏ dưới thanh Carousel.
- [x] Chế độ Preview 2 cột đối chiếu trực tiếp kết quả ghép trên Mockup với ảnh Artwork gốc, hỗ trợ thay ảnh thử và nhảy thẳng về chỉnh vị trí vùng in trên Editor.
- [x] Hỗ trợ xem trước Mockup có nhiều vùng in với màn hình tổng quan và mũi tên chuyển đổi từng vùng in độc lập.
- [x] Tự động đo tỷ lệ phóng đại của ảnh Artwork trên từng vùng in và hiển thị cảnh báo chất lượng 2 mức (vàng và đỏ) mà không chặn thao tác.

## 2. Context & Usecases

Một vùng in trông vừa vặn khi chỉ là ô lưới xanh trên Canvas nhưng khi ghép ảnh thiết kế thật vào có thể bị cắt mất viền chữ do chế độ Fill, bị đè lên nếp áo do chọn nhầm chế độ hòa trộn, hoặc bị méo chữ vì góc uốn Warp quá gắt. Kiểm thử cùng Artwork ngay trước lúc lưu giúp Seller phát hiện và sửa ngay mọi lỗi hiển thị trong vài giây.

Các tình huống sử dụng chính:
- **Vừa ghép Artwork vừa tinh chỉnh Canvas:** Seller bấm nút thử với Artwork ngay trên vùng in ngực áo, thấy chữ hơi chạm đường may vai nên kéo dịch vùng in sang trái 10px và đổi chế độ hòa trộn sang Multiply cho tới khi ưng mắt.
- **Kiểm tra sản phẩm nhiều vùng in trên khung đối chiếu đôi:** Với Mockup áo có cả vùng in mặt trước và mặt sau, Seller chuyển sang tab Preview, tải riêng 2 ảnh thiết kế mẫu cho từng vùng in rồi bấm mũi tên chuyển qua lại giữa các vùng in và giữa các màu áo dưới thanh Carousel.
- **Phát hiện sớm ảnh thử độ phân giải quá thấp:** Khi Seller tải ảnh mẫu kích thước nhỏ hơn nhiều so với vùng in, hệ thống vẫn hiển thị ảnh nhưng bật cảnh báo màu đỏ kèm kích thước pixel khuyến nghị tối thiểu để Seller nắm rõ chuẩn kích thước cho thiết kế thật.

## 3. Expected Results

Sau khi sử dụng Live Test & Preview, Seller đạt được:
- **An tâm tuyệt đối về chất lượng thẩm mỹ của Mockup trước khi đưa vào Campaign:**
  - **Kiểm chứng đủ mọi hiệu ứng cùng lúc:** nhìn thấy kết quả thực tế kết hợp đầy đủ Fill/Fit, điểm neo 9 vùng, Mask, Blending mode và Skew/Perspective/Warp.
  - **Chỉnh sửa khép kín không gián đoạn:** từ khung Preview có thể bấm nhảy thẳng về đúng vùng in trên Editor để tinh chỉnh ngay.
- **Kiểm soát rõ chuẩn độ phân giải thiết kế cho từng vùng in:**
  - **Nhận diện ngay rủi ro vỡ hình:** hệ thống tự động tính tỷ lệ phóng đại riêng theo từng vùng in và đề xuất kích thước tối thiểu rõ ràng.

## 4. Userflows

### 4.1 Chế độ `Preview` 2 cột, Chuyển đa vùng in & Thao tác trên ảnh thử

| Khung `Preview` 2 cột khi chưa có ảnh thử | Sau khi tải ảnh thử (`Mockup Preview` ↔ `Test artwork`) | Di chuột trên ảnh thử (`Replace` & `Edit placement`) |
|---|---|---|
| ![Chế độ Preview 2 cột hiển thị Mockup bên trái và vùng trống Test artwork kèm nút Add image bên phải](images/01-preview-empty-test-artwork.png) | ![Chế độ Preview 2 cột hiển thị kết quả ghép Artwork lên áo bên trái và ảnh gốc bên phải kèm mũi tên chuyển vùng in](images/02-preview-2panel-rendered.png) | ![Lớp phủ hover trên Test artwork gồm nút Replace image và nút Edit artwork placement](images/03-preview-hover-replace-edit.png) |
| Chuyển từ `Editor` sang tab `Preview` trên thanh đầu trang: cột trái hiện nhãn `Mockup Name \| Print Area Name` cùng ảnh sản phẩm; cột phải (`Test artwork`) có nút `Add image` để tải ảnh mẫu; hai bên thẻ có mũi tên `<` / `>` chuyển giữa các `Print Area` và thanh Carousel đáy chuyển giữa các Mockup. | Tải ảnh hợp lệ (`PNG`/`JPG` `<= 5 MB`) sẽ render ngay Artwork vào đúng vùng in (áp dụng đủ `Fill`/`Fit`, `9-grid`, `Mask`, `Blending mode` và `Transform`) kèm kiểm tra độ phân giải tự động. | Di chuột lên ảnh `Test artwork` hiện 2 nút: `Replace image` (tải ảnh thử khác thay thế) và `Edit artwork placement` (nhảy thẳng về tab `Editor` và tự chọn sẵn đúng `Print Area` đó để chỉnh vị trí/kích thước). |

## 5. Business Rules & Data

### 5.1 Hai điểm kích hoạt kiểm thử (`Editor` & `Preview`)
- **Nút `Test with artwork` trên thanh công cụ nổi (Tab `Editor`):**
  - Nằm ở vị trí đầu tiên trên thanh công cụ nổi khi chọn `1` `Print Area`.
  - Mở hộp thoại chọn tệp (`PNG`, `JPG`, tối đa `5 MB`); tải thành công sẽ render trực tiếp vào `Print Area` đang chọn trên Canvas và cập nhật thumbnail trên thanh Carousel đáy.
  - Nếu vùng in đã có ảnh thử, nhấn lại sẽ thay thế bằng ảnh mới.
- **Tab `Preview` & xem trước đa vùng in (`Multi-Print Area Preview`):**
  - **Mockup có `1` Print Area (hoặc đang xem chi tiết `1` Print Area):** hiển thị thẻ `2-panel` (`Mockup Preview` bên trái ↔ `Test artwork` bên phải). Khi chưa có ảnh hiện nút `Add image`; khi đã có ảnh, di chuột lên khung phải hiện `Replace image` và `Edit artwork placement` (chuyển về tab `Editor` và tự chọn sẵn đúng vùng in đó).
  - **Mockup có `>= 2` Print Areas:** màn hình tổng quan tab `Preview` hiển thị toàn bộ các vùng in trên cùng một ảnh Mockup; nhấn vào 1 vùng in hoặc nhấn `Test artwork` mở khung `2-panel` kèm mũi tên trái/phải (`<` / `>`) để chuyển qua lại giữa các vùng in (mỗi `Print Area` lưu ảnh thử độc lập); nhấn `Done` góc phải thẻ để quay lại màn hình tổng quan.
  - Đổi tên Mockup vẫn hoạt động bình thường trên thanh tiêu đề của tab `Preview`.

### 5.2 Quy tắc kiểm tra độ phân giải ảnh (`Artwork Resolution Quality Check`)
Mỗi khi Seller tải ảnh thử (từ `Test with artwork`, `Add image` hoặc `Replace image`), hệ thống tự động tính tỷ lệ phóng đại `scale_ratio` riêng cho từng `Print Area` (chỉ cảnh báo, vẫn render bình thường và không chặn thao tác):
- **Công thức:** `scale_ratio = max(print_area_width / artwork_width, print_area_height / artwork_height)`
- **3 mức phản hồi:**
  1. `scale_ratio <= 1.0×`: chất lượng ảnh tốt, hiển thị bình thường, không cảnh báo.
  2. `1.0× < scale_ratio <= 2.0×`: hiển thị **toast cảnh báo vàng** `"Image may lose quality when scaled to fit print area"`.
  3. `scale_ratio > 2.0×`: hiển thị **toast cảnh báo đỏ** `"Image resolution too low for this print area. Recommended: at least {W}×{H}"` (với `{W}×{H}` tính theo kích thước tối thiểu khuyến nghị của `Print Area` hiện tại).

## 6. Decisions

| Chủ đề | Quyết định |
|---|---|
| Lưu độc lập ảnh thử theo từng Print Area | Khi một Mockup có nhiều vùng in, mỗi vùng in lưu ảnh Artwork kiểm thử riêng và chuyển đổi qua mũi tên `<` / `>` trên thẻ `2-panel`. |
| Phản hồi độ phân giải ảnh thử | Dùng 2 ngưỡng cảnh báo không chặn thao tác (`> 1.0×` vàng, `> 2.0×` đỏ kèm khuyến nghị `{W}×{H}`). |
| Chuyển nhanh từ Preview về Editor | Nút `Edit artwork placement` chuyển sang tab `Editor` và tự chọn sẵn (`auto-focus`) đúng `Print Area` đang xem để chỉnh sửa tức thì. |

## 7. References

- **Tài liệu cùng phân hệ:** [Tổng quan Mockup](../overview.md) · [4.1 Mockup Library & Upload](../library-and-upload/product-spec.md) · [4.2 Multi-Print Area & Canvas Editor](../canvas-and-print-area/product-spec.md) · [4.3 Masking](../masking/product-spec.md) · [4.4 Transform Tools](../transform-tools/product-spec.md)
- **Tài liệu phân tích & biên chi tiết:** [FLOW-test-with-artwork](../flows-and-analysis/FLOW-test-with-artwork.md) · [ANALYSIS-test-with-artwork](../flows-and-analysis/ANALYSIS-test-with-artwork.md) · [ANALYSIS-multi-print-area-preview](../flows-and-analysis/ANALYSIS-multi-print-area-preview.md) · [EDGE-CASES-test-artwork](../edge-cases/EDGE-CASES-test-artwork.md)
- **Tài liệu nền tảng:** [FEATURE-MAP.md](../../../FEATURE-MAP.md)
