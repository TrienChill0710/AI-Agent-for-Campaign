# Đặc tả sản phẩm — Biến đổi phối cảnh (Skew, Perspective, Warp)

- **Tính năng:** Biến đổi phối cảnh (Skew, Perspective, Warp) (`4.4` trong [FEATURE-MAP.md](../../../FEATURE-MAP.md))
- **Đối tượng sử dụng:** Seller (biến dạng vùng in theo góc nghiêng, mặt phẳng 3D và bề mặt cong của sản phẩm)
- **Trạng thái:** `production`
- **Cập nhật:** 2026-12-06
- **Thiết kế Figma:** [Create Mockup](https://www.figma.com/design/7XDSh4JU2qckzxElXhd7Hv/Create-Mockup)

## 1. Overview

Nhóm công cụ Biến đổi phối cảnh giúp Seller uốn nắn hình học của vùng in (Print Area) sao cho thiết kế cá nhân hóa ôm sát góc chụp nghiêng, mặt phẳng xa gần hoặc bề mặt cong của sản phẩm thật. Mỗi công cụ mở một không gian chỉnh sửa tập trung (ẩn thanh bên trái để mở rộng tầm nhìn Canvas) kèm hướng dẫn trực quan ngay lần đầu sử dụng.

Hệ thống cung cấp 3 công cụ biến dạng chuyên biệt theo đúng từng dạng bề mặt sản phẩm POD:
- **Làm nghiêng 2D (Skew):** điều chỉnh độ nghiêng theo trục ngang và trục dọc bằng thanh trượt, nút tăng giảm từng độ, kéo trực tiếp trên Canvas hoặc chọn nhanh từ 6 mẫu góc phổ biến.
- **Phối cảnh 3D (Perspective):** kéo trực tiếp 4 điểm góc của vùng in ngay trên Canvas để khớp chính xác với mặt phẳng nghiêng sâu của hộp quà, khung tranh đặt xéo hoặc bìa sách.
- **Uốn cong lưới (Warp):** kết hợp kéo lưới 16 điểm điều khiển, 3 thanh trượt độ cong tổng thể và nhấp đúp tạo điểm neo cục bộ kèm 4 tay nắm Bezier để ôm sát thân cốc, chai nước hay nếp gấp vải.

**Phạm vi triển khai:**
- [x] Công cụ Skew với thanh trượt ngang/dọc, kéo trực tiếp, 6 mẫu góc nhanh và cảnh báo 2 mức khi tổng độ nghiêng lớn.
- [x] Công cụ Perspective thao tác kéo trực tiếp 4 điểm góc trên Canvas kèm thanh đặt lại và hoàn tất.
- [x] Công cụ Warp kết hợp lưới 3×3 (16 điểm), 3 thanh trượt độ cong tổng thể và nhấp đúp tạo điểm neo Bezier cục bộ kèm cảnh báo số lượng điểm neo.
- [x] Chính sách loại trừ lẫn nhau giữa 3 công cụ biến dạng, hộp thoại cảnh báo xác nhận thay thế khi chuyển công cụ và nút đặt lại về mặc định.

## 2. Context & Usecases

Ảnh chụp sản phẩm thực tế hiếm khi nằm vuông góc phẳng hoàn toàn với ống kính: khung tranh đặt nghiêng trên bàn, cốc trụ tròn uốn cong hai bên mép, áo đặt phẳng trên sàn hoặc người mẫu xoay vai góc 3/4. Nếu vùng in chỉ là hình chữ nhật phẳng, ảnh xem trước sẽ trông như dán ghép thủ công.

Các tình huống sử dụng chính:
- **Chỉnh nhanh góc chụp áo hoặc tranh đặt xéo bằng Skew:** Seller chọn vùng in trên áo mẫu đứng nghiêng nhẹ, bấm một mẫu góc sẵn có (như nghiêng trái nhẹ) rồi tinh chỉnh thêm vài độ bằng thanh trượt trong khi hệ thống tự cảnh báo nếu độ nghiêng quá lớn dễ gây méo hình.
- **Khớp mặt phẳng phối cảnh 3D bằng Perspective:** Với tranh canvas treo tường chụp góc chéo, Seller mở chế độ phối cảnh và kéo trực tiếp 4 góc vùng in trùng khít 4 góc khung tranh trên ảnh.
- **Ôm sát thân cốc trụ tròn hoặc nếp vải bằng Warp:** Seller kéo các điểm trên lưới 16 điểm kết hợp thanh trượt độ cong ngang/dọc để thiết kế cong tự nhiên theo thân cốc, sau đó nhấp đúp thêm điểm neo Bezier cục bộ để nhấn nhẹ một nếp gấp riêng mà không làm lệch phần còn lại.

## 3. Expected Results

Sau khi sử dụng các công cụ Skew, Perspective và Warp, Seller đạt được:
- **Bản xem trước chân thực cho mọi góc chụp và chất liệu sản phẩm:**
  - **Đúng công cụ cho từng bề mặt:** làm nghiêng nhanh cho góc chụp nhẹ, kéo 4 góc chuẩn xác cho mặt phẳng 3D và uốn lưới Bezier mềm mại cho bề mặt cong/nếp gấp.
  - **Kiểm soát chất lượng biến dạng:** tự động cảnh báo khi góc nghiêng quá gắt hoặc đặt quá nhiều điểm neo cục bộ dễ gây vỡ/nhăn hình.
- **Thao tác trực quan, không lo mất công sức do xung đột:**
  - **Không gian tập trung và dễ hoàn tác:** ẩn bớt bảng phụ để quan sát rõ bề mặt sản phẩm, có nút đặt lại nhanh và hoàn tác từng bước.
  - **Chuyển đổi an toàn:** cảnh báo rõ ràng trước khi ghi đè biến dạng cũ bằng công cụ biến dạng khác.

## 4. Userflows

### 4.1 Ba công cụ Biến dạng (`Skew`, `Perspective`, `Warp`)

| Công cụ `Skew` (2D + `6 Presets`) | Công cụ `Perspective` (Kéo 4 góc trực tiếp) | Công cụ `Warp` (Lưới `3×3` + `3` thanh trượt) |
|---|---|---|
| ![Màn hình Skew với thanh trượt Horizontal/Vertical, 6 mẫu Preset, nút Reset và tooltip hướng dẫn](images/01-skew-tool.png) | ![Màn hình Perspective với 4 điểm kéo góc trực tiếp trên vùng in và nút Done](images/02-perspective-tool.png) | ![Màn hình Warp với lưới điều khiển và 3 thanh trượt Strength, Horizontal, Vertical](images/03-warp-tool.png) |
| Mở màn hình `Skew` để kéo trực tiếp trên Canvas, kéo 2 thanh trượt `Horizontal` / `Vertical` (`-45°` đến `+45°`, nút `±1°`) hoặc chọn 1 trong `6` mẫu góc nhanh; lần đầu vào hiện hộp hướng dẫn (`Onboarding tooltip`). | Trên production, `Perspective` cho phép kéo tự do từng điểm trong `4` góc (`4 corner handles`) trực tiếp trên Canvas kết hợp `Reset` và `Done` (thay thế bảng thanh trượt X/Y/Z/FoV ở bản thiết kế đầu). | Mở màn hình `Warp` để kết hợp kéo lưới `3×3` (`16` điểm nút), chỉnh `3` thanh trượt (`Strength`, `Horizontal`, `Vertical`) và nhấp đúp tạo điểm neo Bezier cục bộ. |

### 4.2 Cảnh báo xung đột công cụ & Lưới Bezier cục bộ (`Warp`)

| Hộp thoại cảnh báo xung đột (`Replace current adjustments?`) | Minh họa lưới `16` điểm & tay nắm Bezier cục bộ (`Warp`) |
|---|---|
| ![Popup Replace current adjustments cảnh báo khi chuyển sang công cụ biến dạng khác](images/04-transform-conflict-warning.png) | ![Minh họa lưới cong 16 điểm và điểm neo cục bộ có 4 tay nắm Bezier hình chữ thập](images/05-warp-bezier-mesh-demo.png) |
| Khi vùng in đã có biến dạng khác mặc định từ một công cụ mà Seller chuyển sang công cụ biến dạng khác, hiện hộp thoại xác nhận `Replace current adjustments?` (`Cancel` giữ cũ / `Apply` xóa cũ để mở công cụ mới). | Nhấp đúp vào bên trong lưới vùng in ở chế độ `Warp` tạo điểm neo cục bộ kèm `4` tay nắm Bezier hình chữ thập (`↑↓←→`) để nắn độ cong cục bộ mà không đổi thanh trượt tổng. |

## 5. Business Rules & Data

### 5.1 Quy tắc chung: Loại trừ lẫn nhau (`REPLACE Policy`), `Reset` & Tự động dọn mặc định
- **Chính sách loại trừ lẫn nhau:** một `Print Area` tại một thời điểm chỉ áp dụng **`1` trong `3`** công cụ biến dạng (`Skew`, `Perspective`, `Warp`); các công cụ `Add mask` và `Test with artwork` hoàn toàn độc lập, không gây xung đột.
- **Cảnh báo xung đột (`Replace current adjustments?`):**
  - Chỉ hiển thị khi vùng in đang lưu biến dạng **khác mặc định** từ công cụ A và Seller bấm mở công cụ B.
  - Nội dung hiển thị động tên công cụ đang áp dụng: `"Applying this will reset your existing [Skew/Perspective/Warp] settings."` với 2 nút `Cancel` (giữ nguyên) và `Apply` (xóa biến dạng cũ và mở công cụ mới).
  - Nếu khi bấm `Done` toàn bộ thông số đều ở giá trị mặc định, hệ thống tự dọn bản ghi biến dạng để không báo xung đột giả về sau.
- **Nút `Reset`:** trạng thái `disabled` khi mọi thông số đang ở mặc định, chuyển `active` khi có thay đổi; bấm `Reset` đưa toàn bộ thông số và lưới về mặc định theo thời gian thực (hoàn tác được bằng `⌘Z` / `Ctrl+Z`).
- **Bố cục màn hình chuyên biệt:** ẩn thanh trái để mở rộng Canvas, thanh đáy rút gọn gồm `Undo`, `Redo`, `Zoom`, `Help`, góc phải trên có nút `Done` xác nhận quay lại Canvas Editor; lần đầu mở công cụ hiển thị hộp hướng dẫn (`Onboarding tooltip` kèm `View tutorial` / `Got It`).

### 5.2 Thông số chi tiết từng công cụ
- **`Skew` (Làm nghiêng 2D):**
  - `Horizontal (X)` và `Vertical (Y)`: phạm vi **`-45°` đến `+45°`** (mặc định `0°`, bước `±1°`), kết hợp kéo trực tiếp trên Canvas.
  - **6 mẫu nhanh (`Presets`, lưới `3×2`):** `Flat front` (`0°, 0°`), `Slight left` (`-15°, 0°`), `Slight right` (`+15°, 0°`), `Strong left` (`-24°, 0°`), `Flat lay`, `Back view`.
  - **Cảnh báo góc nghiêng lớn (chỉ cảnh báo, không chặn thao tác, tính theo `|H| + |V|`):**
    - `50° <= |H| + |V| < 60°`: thanh trượt chuyển trạng thái cảnh báo vàng kèm dòng `"Approaching max skew angle"`.
    - `|H| + |V| >= 60°`: thanh trượt chuyển trạng thái cảnh báo đỏ kèm toast `"Skew angle is very high — print area may appear distorted."`.
- **`Perspective` (Phối cảnh 3D):**
  - Hiển thị `4` điểm kéo ở `4` góc (`4 corner handles`, ẩn `4` điểm giữa cạnh) kết hợp thanh `Reset` / `Done`.
  - Kéo tự do từng góc trên Canvas (3 góc còn lại giữ nguyên vị trí khi kéo 1 góc), cập nhật phối cảnh theo thời gian thực.
- **`Warp` (Uốn cong lưới):**
  - **Lưới điều khiển `3×3` (`16` điểm nút):** `4` góc + `8` điểm biên + `4` điểm bên trong; kéo điểm nút làm biến dạng lưới xung quanh theo thời gian thực và đồng bộ xấp xỉ với thanh trượt.
  - **3 thanh trượt tổng thể (`-45°` đến `+45°`, mặc định `0°`, bước `1°`):** `Strength` (biên độ cong tổng thể), `Horizontal` (uốn cong 2 cạnh dọc) và `Vertical` (uốn cong 2 cạnh ngang).
  - **Điểm neo Bezier cục bộ (`Double-click`):** nhấp đúp bên trong lưới tạo điểm neo kèm `4` tay nắm Bezier (`↑↓←→`), không làm thay đổi 3 thanh trượt tổng. Khuyến nghị tối đa **`5` điểm neo**; từ điểm thứ `6` trở đi hiện toast `"Too many anchor points may reduce visual quality."` (xóa điểm neo bằng `Undo ⌘Z`).

## 6. Decisions

| Chủ đề | Quyết định |
|---|---|
| Thao tác `Perspective` trên production | Dùng cơ chế kéo trực tiếp `4` góc (`4 corner handles`) trên Canvas kết hợp `Reset` / `Done` thay cho bảng thanh trượt `X/Y/Z/FoV` bên phải. |
| Chính sách xung đột 3 công cụ | Loại trừ lẫn nhau theo chính sách thay thế (`REPLACE Policy`) có hộp thoại xác nhận `Replace current adjustments?` và tự dọn bản ghi nếu thông số đang ở mặc định. |
| Ngưỡng cảnh báo `Skew` & điểm neo `Warp` | `Skew` cảnh báo vàng tại `50° <= |H| + |V| < 60°` và cảnh báo đỏ từ `>= 60°`; `Warp` khuyến nghị `<= 5` điểm neo cục bộ (cảnh báo từ điểm thứ `6`, không chặn thao tác). |
| Ghi chú chuẩn hóa nhãn UI Figma | Trên ảnh `Warp` Figma nút góc phải trên đang ghi `Warp` → bản production thống nhất nhãn nút hoàn tất là `Done` giống `Skew` và `Perspective`. |

## 7. References

- **Tài liệu cùng phân hệ:** [Tổng quan Mockup](../overview.md) · [4.1 Mockup Library & Upload](../library-and-upload/product-spec.md) · [4.2 Multi-Print Area & Canvas Editor](../canvas-and-print-area/product-spec.md) · [4.3 Masking](../masking/product-spec.md) · [4.5 Live Test & Preview](../live-test-preview/product-spec.md)
- **Tài liệu phân tích, demo & biên chi tiết:** [FLOW-skew](../flows-and-analysis/FLOW-skew.md) · [FLOW-perspective](../flows-and-analysis/FLOW-perspective.md) · [FLOW-warp](../flows-and-analysis/FLOW-warp.md) · [ANALYSIS-transform-conflict-warning](../flows-and-analysis/ANALYSIS-transform-conflict-warning.md) · [EDGE-CASES-transform-tools](../edge-cases/EDGE-CASES-transform-tools.md) · [`demo-transform-tools/`](../demo-transform-tools/)
- **Tài liệu nền tảng:** [FEATURE-MAP.md](../../../FEATURE-MAP.md)
