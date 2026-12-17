# Đặc tả sản phẩm — Mockup Masking (Shape, Image, PSD)

- **Tính năng:** Masking (Shape, Image, PSD) (`4.3` trong [FEATURE-MAP.md](../../../FEATURE-MAP.md))
- **Đối tượng sử dụng:** Seller (gắn và giải phóng mặt nạ cắt cho vùng in trên Mockup Canvas)
- **Trạng thái:** `production`
- **Cập nhật:** 2026-12-06
- **Thiết kế Figma:** [Create Mockup](https://www.figma.com/design/7XDSh4JU2qckzxElXhd7Hv/Create-Mockup)

## 1. Overview

Mockup Masking cho phép Seller gắn mặt nạ cắt lên một vùng in (Print Area) để giới hạn phần hiển thị của thiết kế hoặc che khéo các chi tiết tiền cảnh của sản phẩm (như quai cốc, dây đeo túi, cổ áo, khung viền hay hình dáng đặc thù). Nhờ đó, thiết kế cá nhân hóa khi ghép lên ảnh sản phẩm sẽ tự nhiên như ảnh chụp thật thay vì bị đè lộ liễu lên các chi tiết vật lý.

Hệ thống hỗ trợ 3 nguồn tạo mặt nạ linh hoạt ngay trong cùng một panel chọn:
- **Mặt nạ theo hình dạng có sẵn (Shape):** chọn nhanh từ thư viện hình dạng cắt sẵn của MakeIt và xem trước trực tiếp trên vùng in khi di chuột trước khi áp dụng.
- **Mặt nạ từ ảnh (Image):** tải ảnh mặt nạ do Seller chuẩn bị sẵn để cắt theo đúng đường viền sản phẩm.
- **Mặt nạ từ tệp Photoshop (PSD):** tải trực tiếp tệp PSD để hệ thống tự trích xuất vùng mặt nạ chính xác cho các sản phẩm phức tạp.

**Phạm vi triển khai:**
- [x] Gắn mặt nạ cho Print Area từ 3 nguồn (Shape có sẵn, ảnh PNG/JPG và tệp PSD) kèm xem trước trực tiếp khi di chuột với nguồn Shape.
- [x] Tự động tổ chức nhóm mặt nạ (Mask group) trong bảng Layer, thay thế tự động khi áp dụng mặt nạ mới lên vùng in đã có mặt nạ.
- [x] Giải phóng mặt nạ nhanh trong một thao tác không cần hộp thoại xác nhận, khôi phục vùng in độc lập và hỗ trợ hoàn tác.

## 2. Context & Usecases

Nhiều sản phẩm POD không có bề mặt in hình chữ nhật phẳng hoàn toàn: ốp lưng điện thoại có cụm camera, cốc sứ có quai cầm, áo có cổ khoét sâu, hoặc khung trang trí hình tròn/trái tim/cọ vẽ nghệ thuật. Nếu không có công cụ gắn mặt nạ ngay trong Mockup Editor, Seller không thể che phần thiết kế tràn ra ngoài ranh giới in thực tế.

Các tình huống sử dụng chính:
- **Cắt vùng in theo khung nghệ thuật hoặc hình cơ bản:** Seller chọn một vùng in trên áo hoặc gối, mở tab hình dạng sẵn có, di chuột thử qua các khung tròn hoặc nét cọ nghệ thuật để xem trước ngay trên Canvas rồi bấm áp dụng.
- **Che cụm camera hoặc quai cầm bằng ảnh mặt nạ riêng:** Seller tải ảnh mặt nạ đã tách sẵn từ máy lên vùng in của ốp lưng hoặc túi tote để phần thiết kế tự động ẩn dưới cụm camera và dây quai.
- **Tái sử dụng bộ Mockup chuyên nghiệp định dạng PSD:** Seller đã mua sẵn bộ Mockup chuyên nghiệp dạng tệp PSD có sẵn lớp mặt nạ, chỉ cần tải tệp PSD lên để MakeIt tự tách mặt nạ và gắn vào vùng in, đồng thời có thể giải phóng mặt nạ bất cứ lúc nào nếu muốn đổi kiểu.

## 3. Expected Results

Sau khi sử dụng Mockup Masking, Seller đạt được:
- **Ảnh sản phẩm chân thực, che khuất chính xác từng chi tiết tiền cảnh:**
  - **Linh hoạt cho cả người mới lẫn Seller chuyên nghiệp:** chọn nhanh hình dạng có sẵn chỉ bằng một cú bấm hoặc tận dụng trực tiếp ảnh mặt nạ và tệp PSD sẵn có.
  - **Không xung đột với công cụ biến dạng:** mặt nạ vận hành độc lập và kết hợp mượt cùng các công cụ Skew, Perspective, Warp và Test with artwork.
- **Quản lý gọn gàng và chỉnh sửa không rủi ro:**
  - **Cấu trúc lớp rõ ràng:** tự động gom nhóm mặt nạ trong bảng Layer và tự giải tán nhóm nếu kéo toàn bộ lớp con ra ngoài.
  - **Thử nghiệm nhanh không sợ hỏng:** áp mặt nạ mới tự động thay thế mặt nạ cũ; giải phóng mặt nạ tức thì và hoàn tác dễ dàng.

## 4. Userflows

### 4.1 Ba nguồn tạo Mặt nạ (`Shape`, `Image`, `PSD`) & Giải phóng Mặt nạ

| Tab `Shape` (Xem trước khi di chuột & `Apply`) | Tab `Image` (Tải ảnh mặt nạ `PNG`/`JPG`) | Tab `PSD` (Trích xuất mặt nạ từ tệp `.psd`) |
|---|---|---|
| ![Panel chọn mặt nạ mở tab Shape với lưới 2 cột và nút Apply khi di chuột](images/01-mask-shape-tab.png) | ![Panel chọn mặt nạ mở tab Image với nút Upload ảnh làm mặt nạ](images/02-mask-image-tab.png) | ![Panel chọn mặt nạ mở tab PSD với nút Upload tệp Photoshop](images/03-mask-psd-tab.png) |
| Chọn `Print Area` và bấm `Add mask` trên thanh công cụ nổi để mở panel 3 tab (mặc định `Shape`). Di chuột vào từng hình trong lưới `2` cột sẽ hiển thị bản xem trước trực tiếp trên vùng in; bấm `Apply` để gắn mặt nạ. | Chuyển sang tab `Image` để tải ảnh mặt nạ định dạng `PNG` hoặc `JPG` (tối đa `5 MB`); hệ thống tự động tạo `Mask group` trong bảng `Layers`. | Chuyển sang tab `PSD` để tải tệp `.psd` (tối đa `50 MB`) trích xuất mặt nạ. Khi vùng in đã có mặt nạ, nút trên thanh công cụ đổi thành `Release mask` để gỡ bỏ ngay lập tức. |

## 5. Business Rules & Data

### 5.1 Ba nguồn tạo mặt nạ & giới hạn tệp
| Tab nguồn | Định dạng & giới hạn | Hành vi chi tiết |
|---|---|---|
| `Shape` (mặc định) | Hình dạng hệ thống (lưới `2` cột, cuộn vô tận `infinite scroll`) | Di chuột (`hover`) lên hình hiển thị preview trực tiếp trên vùng in của Canvas; nhấn `Apply` để áp dụng chính thức. |
| `Image` | `.png`, `.jpg` (`<= 5 MB`) | Tải ảnh mặt nạ lên và gắn trực tiếp làm lớp `Mask Image` cắt vùng in đang chọn. |
| `PSD` | `.psd` (`<= 50 MB`) | Tải tệp Photoshop lên để hệ thống tự động trích xuất lớp mặt nạ (`Mask PSD`) áp cho vùng in. |

### 5.2 Quy tắc `Mask group`, thay thế & giải phóng (`Release mask`)
- **Giới hạn tối đa `1` Mask trên mỗi `Print Area`:** nếu vùng in đã có Mask mà Seller chọn `Add mask` và áp dụng một Mask mới, **Mask cũ tự động được thay thế** bằng Mask mới.
- **Cấu trúc `Mask group` trong bảng `Layers`:**
  - Khi áp dụng Mask, hệ thống tự động gom `Print Area` và lớp Mask (`Shape` / `Mask Image` / `Mask PSD`) vào một `Mask group` trong bảng `Layers`.
  - Khi chọn từ `2` lớp trở lên và nhấn `Add mask`, hệ thống cũng tự gom thành `Mask group`.
  - Nếu Seller kéo toàn bộ lớp con ra khỏi `Mask group`, nhóm tự động giải tán.
- **Giải phóng mặt nạ (`Release mask`):** khi vùng in đang có Mask, nút `Add mask` trên thanh công cụ nổi đổi thành `Release mask`. Nhấn `Release mask` gỡ mặt nạ ngay lập tức (không hỏi xác nhận), trả `Print Area` về lớp độc lập, hiện toast `"Mask released"` và hỗ trợ hoàn tác bằng `Undo` (`⌘Z` / `Ctrl+Z`).
- **Độc lập với công cụ biến dạng:** `Add mask` không gây xung đột với `Skew`, `Perspective`, `Warp` hay `Test with artwork`.

## 6. Decisions

| Chủ đề | Quyết định |
|---|---|
| Số lượng Mask tối đa & thay thế | Mỗi `Print Area` mang tối đa `1` Mask; áp dụng Mask mới tự động thay thế Mask cũ. |
| Hành vi `Release mask` | Gỡ ngay lập tức không mở hộp thoại xác nhận, kèm toast `"Mask released"` và hỗ trợ `Undo`. |
| Giới hạn tải tệp Mask | Ảnh Mask (`PNG`/`JPG`) tối đa `5 MB`; tệp `.psd` tối đa `50 MB`. |
| Ghi chú chuẩn hóa nhãn UI Figma | Tiêu đề panel Mask trên Figma đang để placeholder `String value` → bản production hiển thị nhãn `Mask` / `Add mask`. |

## 7. References

- **Tài liệu cùng phân hệ:** [Tổng quan Mockup](../overview.md) · [4.1 Mockup Library & Upload](../library-and-upload/product-spec.md) · [4.2 Multi-Print Area & Canvas Editor](../canvas-and-print-area/product-spec.md) · [4.4 Transform Tools](../transform-tools/product-spec.md) · [4.5 Live Test & Preview](../live-test-preview/product-spec.md)
- **Tài liệu phân tích & biên chi tiết:** [FLOW-add-mask](../flows-and-analysis/FLOW-add-mask.md) · [ANALYSIS-add-mask](../flows-and-analysis/ANALYSIS-add-mask.md) · [EDGE-CASES-add-mask](../edge-cases/EDGE-CASES-add-mask.md)
- **Tài liệu nền tảng:** [FEATURE-MAP.md](../../../FEATURE-MAP.md)
