# Đặc tả sản phẩm — Multiple Layer Behavior

- **Tính năng:** Multiple Layer Behavior (`3.6.2` trong [FEATURE-MAP.md](../../../../FEATURE-MAP.md))
- **Đối tượng sử dụng:** Seller
- **Trạng thái:** `production` (chọn nhiều Layer, khung bao tổng hợp, Group/Ungroup, Create character, chỉnh Transform hàng loạt & giá trị `Mixed`) · `ready-for-dev` (tạo/tách Shared Layer hàng loạt, section `Appearances` khi chọn nhiều)
- **Cập nhật:** 2026-12-05
- **Thiết kế Figma:** [Create Artwork — Multiple Layer Behavior](https://www.figma.com/design/vcGwy2vzC6VpcVLoghRrOE/Create-Artwork?node-id=11427-307438&m=dev)

## 1. Overview

Tài liệu này quy định cách hiển thị và hành vi chỉnh sửa khi Seller chọn đồng thời từ `2` Layer trở lên (`Multi-select`) trong Artwork Editor, áp dụng cho cả 2 trường hợp chọn nhiều Layer khác loại và chọn nhiều Layer cùng loại. Hệ thống dùng **quy tắc giao thuộc tính (`Intersection Rule`)** trên Right Property Panel và ẩn hoàn toàn tab `Personalize`.

**Phạm vi triển khai:**
- [x] Chọn nhiều Layer bằng `Shift + Click`, `Cmd/Ctrl + Click`, quét chuột (`Marquee`) hoặc `Cmd/Ctrl + A`, đồng bộ 2 chiều giữa Layer Panel và Canvas.
- [x] Hiển thị khung bao tổng hợp trên Canvas (4 điểm kéo ở 4 góc + nút xoay ở đáy) và thanh công cụ thao tác nhóm chung (`Create character`, `Group`/`Ungroup`, `Duplicate`, `Delete`, `More`).
- [x] Áp dụng quy tắc giao thuộc tính (`Intersection Rule`) trên Right Property Panel: ẩn tab `Personalize`, hiển thị giá trị `Mixed` khi các Layer khác giá trị và chỉ ghi đè khi Seller chủ động nhập mới.
- [x] Căn lề 6 hướng (`Align`) theo biên Layout, xoay theo tâm chung, lật ngang/dọc và ghi nhận toàn bộ thao tác hàng loạt trong 1 bước `Undo`/`Redo`.
- [x] Bật nút `Create multiple shared layers` / `Detach multiple shared layers` và bổ sung mục `Appearances` (`Opacity`, `Blending mode`) khi chọn nhiều Layer.

## 2. Context & Usecases

Khi thiết kế một bố cục phức tạp có nhiều dòng chữ, phụ kiện và hình ảnh, Seller thường xuyên cần căn thẳng hàng nhiều phần tử, đổi cùng một cỡ chữ hoặc màu sắc cho nhiều Textbox, gom nhóm tạm để di chuyển chung hoặc đóng gói cụm nhân vật thành `Character` dùng cho các Artwork khác.

Các tình huống sử dụng chính:
- **Căn chỉnh và xoay đồng loạt nhiều phần tử khác loại:** Seller quét chọn cả ảnh nhân vật và dòng chữ tên bên dưới, căn giữa theo biên Layout rồi di chuyển hoặc xoay cùng lúc quanh tâm chung.
- **Đổi nhanh kiểu chữ cho nhiều Textbox cùng loại:** Seller chọn 3 dòng Textbox khác cỡ chữ nhau (ô cỡ chữ hiển thị `Mixed`), nhập `48` để đồng bộ cả 3 dòng về cùng cỡ chữ trong một thao tác.
- **Tổ chức cấu trúc nhanh:** Seller gom nhiều Layer cấp gốc trong cùng Layout thành `Group` cục bộ (`Cmd/Ctrl + G`), đóng gói thành `Character` tái sử dụng (`Create character`) hoặc bật `Create multiple shared layers` để dùng chung qua các Layout.

## 3. Expected Results

Sau khi sử dụng các thao tác chọn nhiều Layer, Seller có được:
- Khả năng căn chỉnh, biến đổi kích thước, xoay, lật và chỉnh thuộc tính chung cho hàng loạt Layer cùng lúc chỉ trong một bước `Undo`.
- Giao diện thanh công cụ và bảng thuộc tính gọn gàng, tự lọc đúng những thuộc tính chung hợp lệ mà không làm mất giá trị riêng của từng Layer khi chưa sửa.

## 4. Userflows

### 4.1 Chọn nhiều Layer khác loại (`Intersection Rule`)

| Bước 1: Chọn đồng thời 2 Layer khác loại | Bước 2: Thanh công cụ thao tác nhóm chung | Bước 3: Right Panel chỉ hiện thuộc tính chung |
|---|---|---|
| ![Chọn đồng thời Image Placeholder và Textbox trên Canvas](images/03-multi-select-different-layer-types-screen.png) | ![Thanh công cụ nổi khi chọn nhiều Layer khác loại](images/06-floating-toolbar-different-layer-types.png) | ![Right Property Panel ẩn tab Personalize và hiện phần giao thuộc tính](images/08-right-property-panel-multi-select-intersection.png) |
| Các dòng chọn liền kề nối khối trong Layer Panel; trên Canvas hiện khung bao tổng hợp có 4 điểm kéo góc và nút xoay ở đáy. | Hiển thị các thao tác chung (`Create multiple shared layers`, `Create character`, `Group`, `Delete`, `Duplicate`, `More`); ẩn toàn bộ nút đặc thù của từng loại Layer (như `Choose image`). | Tiêu đề hiện `Layers`, ẩn hoàn toàn thanh tab `Design \| Personalize` và chỉ hiện phần giao thuộc tính (`Transform` và `Appearances`). Thuộc tính có giá trị khác nhau hiện placeholder `Mixed`. |

### 4.2 Chọn nhiều Layer cùng loại

| Trường hợp 1: Chọn nhiều Layer cùng loại trên Canvas | Trường hợp 2: Chỉnh thuộc tính thiết kế chung |
|---|---|
| ![Chọn đồng thời 2 Image Placeholder trong cùng Layout](images/05-multi-select-same-layer-type-screen.png) | ![Khung bao chọn nhiều Layer cùng loại trên Canvas](images/10-canvas-bounding-box-same-layer-type.png) |
| Thanh công cụ nổi vẫn ẩn `Choose image` và giữ bộ thao tác nhóm chung. | Right Property Panel hiển thị tiêu đề theo tên loại Layer (ví dụ `Image`, `Text`, `Vector`), vẫn ẩn tab `Personalize`, và mở thêm các nhóm thuộc tính `Design` chung của loại đó (như `Style`, `Color Fill` với nhiều `Text`). |

### 4.3 Tạo/tách Shared Layer hàng loạt, Group và Character

| Bước 1: Chọn nhiều Layer cần chia sẻ | Bước 2: Chuyển thành các Shared Layer độc lập |
|---|---|
| ![Chọn đồng thời Text và Image trước khi bấm Create multiple shared layers](images/13-create-multiple-shared-layers-before.png) | ![Cả hai Layer chuyển màu xanh lá và nút đổi thành Detach multiple shared layers](images/14-create-multiple-shared-layers-after.png) |
| Chọn nhiều Layer trong cùng Layout để bấm `Create multiple shared layers`, `Group` (`Cmd/Ctrl + G`) hoặc `Create character`. | Mỗi Layer được chọn chuyển thành một Shared Layer độc lập (hiển thị màu xanh lá); bấm `Detach multiple shared layers` để tách hàng loạt. Với `Group`, bấm `Ungroup` (`Cmd/Ctrl + Shift + G`) để phân rã về các Layer con. |

## 5. Business Rules & Data

### 5.1 Ma trận hành vi theo tổ hợp Layer đang chọn

| Tiêu chí | Cùng loại (cùng Layout) | Khác loại (cùng Layout) | Khác Layout (`Cross-Layout`) |
|---|---|---|---|
| **Tiêu đề Right Property Panel** | Tên loại Layer (`Image`, `Text`, `Vector`, `Starmap`, `Crossword`...) | `Layers` | Theo việc cùng loại hay khác loại |
| **Thanh tab `Design \| Personalize`** | Ẩn hoàn toàn | Ẩn hoàn toàn | Ẩn hoàn toàn |
| **Thuộc tính trên Right Panel** | `Transform`, `Appearances` + các nhóm `Design` chung của loại Layer đó | Chỉ phần giao chung (`Transform`, `Appearances`) | Theo việc cùng loại hay khác loại |
| **Nút `Choose image` trên Floating Toolbar** | Ẩn | Ẩn | Ẩn |
| **`Group` & `Create character`** | Khả dụng (khi đều là Layer cấp gốc trong cùng Layout) | Khả dụng (khi đều là Layer cấp gốc trong cùng Layout) | Vô hiệu hóa / Ẩn |
| **`Create multiple shared layers`** | Khả dụng cho mọi loại Layer | Khả dụng cho mọi loại Layer | Không áp dụng đồng thời trên nhiều Layout |

### 5.2 Quy tắc giá trị `Mixed`, biến đổi hàng loạt và phím tắt
- **Hiển thị `Mixed` & ghi đè chủ động:** nếu tất cả Layer đang chọn cùng giá trị thì hiển thị giá trị đó; nếu khác nhau thì hiển thị placeholder `Mixed`. Chỉ nhấp vào rồi rời ô nhập (không gõ giá trị mới) sẽ giữ nguyên giá trị riêng của từng Layer; chỉ khi Seller chủ động nhập hoặc chọn giá trị mới thì hệ thống mới ghi đè hàng loạt trong 1 bước `Undo`.
- **Biến thể thuộc tính `Style` khi chọn nhiều `Text`:** nếu tập chọn có chứa chữ uốn `Distort` thì chỉ hiện font, độ đậm và màu sắc; nếu có `Circle` hoặc nhóm đường cơ sở (`Arch`/`Angle`/`Rise`/`Wave`/`Flag`) thì hiện nhóm chữ cơ bản; nếu toàn bộ là chữ phẳng thì hiện đầy đủ thuộc tính chữ.
- **Căn lề, xoay và lật:** 6 nút `Align` căn từng Layer theo **biên của Layout**; xoay (`Rotation` / `Rotate 90°` / kéo nút xoay đáy khung bao) xoay toàn bộ tập chọn quanh tâm chung; nút `Flip` chỉ sáng trạng thái bật khi tất cả Layer đang chọn đều đang lật theo chiều đó.
- **Thu gọn nhánh đang chứa Layer chọn:** bấm thu gọn (`Collapse`) một `Group` hoặc `Layout` đang chứa Layer được chọn sẽ tự động xóa vùng chọn để tránh xóa hoặc sửa nhầm lớp đang bị ẩn.
- **Phím tắt chính:** `Shift + Click` / `Cmd/Ctrl + Click` (chọn nhiều), `Cmd/Ctrl + A` (chọn tất cả), `Esc` (bỏ chọn), `Cmd/Ctrl + G` (`Group`), `Cmd/Ctrl + Shift + G` (`Ungroup`), `Cmd/Ctrl + D` (`Duplicate`), `Delete`/`Backspace` (xóa), phím mũi tên / `Shift + Mũi tên` (dịch chuyển tinh chỉnh), `Cmd/Ctrl + Alt + L` (khóa/mở khóa), `Cmd/Ctrl + Z` / `Shift + Z` (`Undo`/`Redo`).

## 6. Decisions

| Chủ đề | Quyết định |
|---|---|
| Ẩn tab `Personalize` & dùng `Intersection Rule` | Khi chọn từ `2` Layer trở lên luôn ẩn thanh tab `Design \| Personalize` và chỉ hiện phần thuộc tính giao nhau (kèm giá trị `Mixed` khi khác nhau). |
| Hệ quy chiếu của 6 nút `Align` | Căn chỉnh từng Layer đang chọn theo biên của `Layout`. |
| Tiêu đề Right Property Panel | Hiện `Layers` khi khác loại, hoặc tên loại Layer khi cùng loại. |
| Thanh công cụ nổi khi chọn nhiều | Ẩn `Choose image`; chỉ dùng thao tác nhóm chung gồm `Create character`, `Group`, `Create/Detach multiple shared layers`, `Duplicate`, `Delete`, `More` (loại bỏ nút cũ `Create object`). |
| Phạm vi `Group` và `Create character` | Chỉ áp dụng cho các Layer nằm trong cùng một Layout (không cho gom nhóm xuyên Layout). |

## 7. References

- **Tổng quan phân hệ Artwork:** [SPEC/artwork/overview.md](../../overview.md)
- **Layer Panel & Shared Layer:** [SPEC/artwork/layer-panel-and-mask/product-spec.md](../product-spec.md) · [SPEC/artwork/layer-panel-and-mask/shared-layer/product-spec.md](../shared-layer/product-spec.md)
- **Character Library trong Editor:** [SPEC/artwork/character/product-spec.md](../../character/product-spec.md)
- **Tài liệu nền tảng:** [FEATURE-MAP.md](../../../../FEATURE-MAP.md) · [CONTEXT.md](../../../../CONTEXT.md)
