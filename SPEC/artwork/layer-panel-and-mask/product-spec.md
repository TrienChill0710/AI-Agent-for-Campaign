# Đặc tả sản phẩm — Layer Panel

- **Tính năng:** Layer Panel (`3.6` trong [FEATURE-MAP.md](../../../FEATURE-MAP.md))
- **Đối tượng sử dụng:** Seller
- **Trạng thái:** `production`
- **Cập nhật:** 2026-12-05
- **Thiết kế Figma:** [Create Artwork — Layer Panel](https://www.figma.com/design/vcGwy2vzC6VpcVLoghRrOE/Create-Artwork?node-id=3790-55197&m=dev)

## 1. Overview

Layer Panel là cây quản lý cấu trúc phân cấp và thứ tự xếp chồng (`Z-order`) của toàn bộ Layout, Group, Layout Mask và Element trong Page đang mở. Mọi thao tác chọn, di chuột, ẩn/hiện, khóa/mở khóa, đổi tên, kéo thả sắp xếp hay tìm kiếm trên Layer Panel đều đồng bộ hai chiều tức thời với Canvas.

**Phạm vi triển khai:**
- [x] Hiển thị cây phân cấp theo từng Layout (`Layout → Layout Mask / Group / Character / Element`) kèm bộ 16 biểu tượng/Thumbnail nhận diện loại Layer.
- [x] Đồng bộ di chuột (`Hover`), chọn đơn (`Select`), chọn nhiều (`Multi-select`) và mở rộng nhóm (`Expand/Collapse`) hai chiều với Canvas cho Layout, Group và Element.
- [x] Ẩn/hiện (`Hide/Show`) và khóa/mở khóa (`Lock/Unlock`) kèm cơ chế kế thừa từ Group cha xuống các Layer con.
- [x] Đổi tên trực tiếp (`Inline Rename`) và kéo thả sắp xếp thứ tự (`Reorder`) trong cùng Layout hoặc xuyên qua các Layout khác nhau.
- [x] Tìm kiếm tức thì theo tên Layer/Layout kèm tự động mở nhánh và dịch chuyển khung nhìn Canvas tới đối tượng được chọn.
- [x] Hiển thị vị trí cố định của `Layout Mask`, trạng thái nhận diện `Shared Layer` và cảnh báo `(?)` khi tài nguyên gốc trong Assets đã bị xóa.

## 2. Context & Usecases

Khi một Artwork có nhiều Layout, nhiều lớp đồ họa xếp chồng lên nhau (như lớp nền, thân nhân vật, quần áo, phụ kiện, chữ nghệ thuật) hoặc nằm bên dưới `Layout Mask`, việc nhấp chọn trực tiếp trên Canvas rất dễ bấm nhầm lớp. Layer Panel giúp Seller kiểm soát chính xác từng lớp, sắp xếp thứ tự trên/dưới và tìm nhanh đối tượng trong các thiết kế phức tạp.

Các tình huống sử dụng chính:
- **Chọn và chỉnh lớp bị che khuất:** Seller mở Layer Panel để chọn đúng lớp ảnh nền hoặc lớp tóc nằm dưới lớp mũ mà không phải kéo lệch các lớp phía trên.
- **Khóa lớp nền và ẩn tạm nhóm thử nghiệm:** Seller khóa lớp khung nền để tránh kéo nhầm khi chỉnh chữ, hoặc ẩn tạm một Group để so sánh hai phương án thiết kế.
- **Sắp xếp lại thứ tự lớp và gom vào Group:** Seller kéo một Layer vào giữa hai hàng khác để đổi thứ tự hiển thị, hoặc kéo thả trực tiếp vào tiêu đề Group để đưa vào nhóm.
- **Tìm nhanh đối tượng trong thiết kế hàng chục lớp:** Seller gõ từ khóa vào ô `Search` và nhấp vào kết quả để Canvas tự di chuyển tới đúng vị trí Layer cần sửa.

## 3. Expected Results

Sau khi sử dụng Layer Panel, Seller có được:
- Cái nhìn tổng thể, rõ ràng về toàn bộ cấu trúc phân cấp và thứ tự hiển thị (`Z-order`) của từng Layout trên Page.
- Khả năng thao tác chính xác trên từng Layer hoặc nhóm Layer bị che khuất mà không làm xô lệch các thành phần khác trên Canvas.
- Nhận diện tức thì các trạng thái quan trọng: Layer đang bị khóa/ẩn, `Layout Mask` trên cùng, `Shared Layer` và cảnh báo tài nguyên Assets đã bị xóa (`(?)`).

## 4. Userflows

### 4.1 Nhận diện 16 loại Layer và tương tác chọn đồng bộ với Canvas

| Bảng 16 loại Icon/Thumbnail & tên mặc định | Bước 1: Di chuột lên hàng trong Layer Panel | Bước 2: Chọn Layer & rời chuột sang Canvas |
|---|---|---|
| ![Bộ 16 loại Icon, Thumbnail và tên mặc định của Layer](images/03-layer-icons-and-default-names.png) | ![Rê chuột vào hàng làm sáng viền đối tượng trên Canvas](images/06-single-layer-hover-screen.png) | ![Trạng thái đã chọn Layer khi rời chuột sang Canvas](images/08-single-layer-selected-no-hover.png) |
| Chuẩn hóa 6 nhóm biểu tượng cấu trúc (`Group`, `Text`, `Mask`, `Layout`, `Placeholder`, `Shared layer`) và 10 nhóm Thumbnail xem trước (`Character`, `Vector`, `Image`, `Crossword`, `Star Map`, `Spotify`, `Calendar`, `Word Cloud`, `Word Search`, `QR Code`). | Di chuột vào hàng Layer lập tức tô sáng đường viền đối tượng tương ứng trên Canvas. Riêng hàng cấp `Layout` không hiện nút `Lock`/`Hide` khi di chuột; các Layer và Group con hiện đủ cả 2 nút. | Nhấp chọn hàng sẽ chọn đối tượng trên Canvas và mở thanh công cụ nổi. Khi rời chuột khỏi hàng đang chọn, các nút `Lock`/`Hide` ở trạng thái bình thường tự ẩn để danh sách gọn sạch. |

### 4.2 Đóng mở Group, Ẩn/Hiện và Khóa/Mở khóa có kế thừa

| Nhánh 1: Mở rộng Group & chọn nhiều lớp con | Nhánh 2: Ẩn/Hiện (`Hide/Show`) & chấm kế thừa | Nhánh 3: Khóa/Mở khóa (`Lock/Unlock`) |
|---|---|---|
| ![Đóng mở Group và phân biệt chọn cả Group với chọn nhiều lớp con](images/09-group-layer-flow.png) | ![Luồng ẩn hiện Layer và chấm kế thừa từ Group cha](images/11-hide-show-layer-flow.png) | ![Luồng khóa cả Group và khóa từng Layer đơn lẻ](images/12-lock-unlock-layer-flow.png) |
| Chọn cả Group sẽ tô khung nền liên kết ôm trọn cả hàng cha lẫn các hàng con. Khi chọn nhiều Layer con rời rạc trong Group, hàng tiêu đề Group giữ nguyên nền mặc định để phân biệt rõ. | Bấm ẩn một Layer/Group sẽ ẩn ngay trên Canvas và không đưa vào Printfile; biểu tượng mắt gạch chéo giữ cố định kể cả khi rời chuột. Các lớp con của Group bị ẩn hiện 1 dấu chấm kế thừa (`•`); nếu Group vừa ẩn vừa khóa hiện 2 dấu chấm (`• •`). | Khóa Layer hoặc Group ngăn chọn/kéo trực tiếp trên Canvas, chặn đổi tên và chặn kéo thả trong cây Layer, nhưng vẫn cho bấm mở khóa lại trên Layer Panel. |

### 4.3 Đổi tên trực tiếp và kéo thả sắp xếp thứ tự (`Reorder`)

| Bước 1: Đổi tên trực tiếp (`Double-click`) | Bước 2: Chèn vào giữa 2 Layer (`Drop Line`) | Bước 3: Thả lọt vào Group (`Drop Border`) |
|---|---|---|
| ![Đổi tên Layer trực tiếp khi nháy đúp chuột](images/13-inline-rename-flow.png) | ![Đường kẻ ngang Drop Line khi chèn giữa hai hàng](images/15-reorder-drop-line-between-layers.png) | ![Khung viền Drop Border khi thả Layer vào trong Group](images/17-reorder-drop-border-into-group.png) |
| Nháy đúp vào tên Layout, Group hoặc Layer (khi không bị khóa) để sửa ngay tại chỗ; nhấn `Enter` hoặc nhấp ra ngoài để lưu, nhấn `Escape` hoặc để trống sẽ giữ nguyên tên cũ. | Kéo vào khe giữa 2 hàng (hoặc kéo lớp con lên tiêu đề Group cha để tách ra ngoài) hiện đường kẻ ngang thụt lề đúng cấp sẽ chèn và cập nhật `Z-order` ngay trên Canvas. | Kéo Layer đè vào nửa dưới hàng tiêu đề `Group` hoặc `Layout` hiện khung viền bao quanh; giữ chuột ngắn trên Group đang đóng sẽ tự mở để thả vào bên trong. |

### 4.4 Tìm kiếm tức thì, hiển thị `Layout Mask` và `Shared Layer`

| Nhánh 1: Tìm kiếm tức thì & tự cuộn Canvas | Nhánh 2: Không có kết quả (`No result found`) | Nhánh 3: Nhận diện `Layout Mask` & `Shared Layer` |
|---|---|---|
| ![Nhấp kết quả tìm kiếm tự chọn và dịch chuyển Canvas tới đối tượng](images/20-search-click-result-navigate.png) | ![Trạng thái không tìm thấy kết quả No result found](images/21-search-no-result-found.png) | ![Hiển thị Shared Layer màu xanh lá và biểu tượng 4 hình thoi trong Layer Panel](images/23-shared-layer-in-panel.png) |
| Lọc kết quả ngay khi gõ (không cần nhấn `Enter`) theo tên mọi Layout, Group và Layer trong Page. Nhấp kết quả sẽ chọn đối tượng, mở nhánh cha và tự dịch chuyển Canvas tới đúng vị trí đó. | Khi không có hàng nào khớp từ khóa, hiển thị trạng thái `No result found`. Đóng tìm kiếm giữ nguyên đối tượng vừa chọn (nếu đã bấm chọn) hoặc khôi phục lựa chọn cũ. | Mọi `Shared Layer` hiển thị biểu tượng 4 hình thoi (`❖`) và tên chữ màu xanh lá để phân biệt với Layer cục bộ. `Layout Mask` (nếu có) luôn ghim ở hàng trên cùng bên trong nhánh `# Layout`. |

## 5. Business Rules & Data

### 5.1 Thứ tự xếp chồng (`Z-order`) và đồng bộ 2 chiều
- **Thứ tự hiển thị = Thứ tự `Z-order`:** hàng ở trên cùng danh sách luôn là lớp đè trên cùng (`Front`) trên Canvas; hàng ở dưới cùng (phía trên nền Layout) là lớp nằm dưới đáy (`Back`). Hỗ trợ đổi nhanh qua menu chuột phải hoặc phím tắt (`Bring to Front ⌘⌥]`, `Bring Forward ⌘]`, `Send Backward ⌘[`, `Send to Back ⌘⌥[`).
- **Đồng bộ chọn 2 chiều:** chọn trên Canvas tự động mở rộng nhánh cha tương ứng trong Layer Panel; thu gọn (`Collapse`) một Group hoặc Layout đang chứa Layer được chọn sẽ tự bỏ chọn để tránh thao tác nhầm lên lớp đang ẩn trong nhánh đóng.
- **Xóa tự động vỏ Group rỗng:** khi xóa hoặc kéo hết lớp con cuối cùng ra khỏi một Group thường, hệ thống tự động gỡ bỏ vỏ Group rỗng đó khỏi cây Layer.

### 5.2 Quy tắc hiển thị nút hành động và trạng thái kế thừa
- **Hàng cấp `Layout`:** ẩn 2 nút `Lock` và `Hide` khi di chuột trên Layer Panel (chỉ hiển thị cho các Group và Layer con bên trong).
- **Hàng `Group` và `Layer` con:** ẩn nút ở trạng thái bình thường (`Unlock` và `Visible`) khi không di chuột; chỉ giữ hiển thị cố định biểu tượng khi đang bị khóa (`🔒`), bị ẩn (`eye-off`) hoặc dấu chấm kế thừa (`•` cho 1 trạng thái từ cha, `• •` cho cả khóa lẫn ẩn). Khi lớp cha đang khóa/ẩn, không cho bấm đổi trạng thái lẻ trên lớp con.
- **Cảnh báo tài nguyên Assets đã xóa (`(?)`):** nếu tài nguyên gốc (Clipart, Vector, Font, Pattern) đã bị xóa khỏi Asset Library, hàng Layer vẫn giữ nguyên trên cây nhưng hiển thị thêm hậu tố `(?)` cạnh tên để Seller nhận biết.

### 5.3 Kéo thả xuyên Layout và các ràng buộc chặn
- **Kéo thả xuyên Layout:** hỗ trợ kéo một Layer từ Layout này sang Layout khác trên cùng Page; nhấn `Escape` trong lúc kéo sẽ hủy và trả về vị trí ban đầu.
- **Các ràng buộc chặn:** không cho kéo một Group thả vào chính nó hoặc vào nhánh con của nó; không cho kéo `Layout Mask` xuống dưới các Layer khác hoặc sang Layout khác; không cho đổi tên hoặc kéo thả khi Layer đang bị khóa.

## 6. Decisions

| Chủ đề | Quyết định |
|---|---|
| Thứ tự cây Layer | Hàng trên cùng là lớp trên cùng trên Canvas (`Front → Back`). |
| Nút `Lock` / `Hide` trên hàng `Layout` | Ẩn 2 nút này khi di chuột lên hàng cấp `Layout`; chỉ hiện trên các Group và Layer con. |
| Chỉ báo kéo thả `Reorder` | Phân biệt rõ đường kẻ ngang (`Drop Line`) khi chèn cùng cấp/tách khỏi Group và khung viền (`Drop Border`) khi thả lọt vào Group/Layout. |
| Phạm vi Mask trong Layer Panel | Chỉ hiển thị `Layout Mask` ở vị trí cố định trên cùng trong nhánh `# Layout` (không có Mask Group ở cấp Layer). |
| Tìm kiếm Layer | Lọc tức thì ngay khi gõ; không khớp hiện `No result found`; bấm kết quả tự dịch chuyển Canvas tới đối tượng. |

## 7. References

- **Tổng quan phân hệ Artwork:** [SPEC/artwork/overview.md](../overview.md)
- **Tài liệu con liên quan:** [Shared Layer](shared-layer/product-spec.md) · [Multiple Layer Behavior](multiple-layer-behavior/product-spec.md)
- **Quản lý Layouts & Layout Mask:** [SPEC/artwork/layout-and-page/layout/product-spec.md](../layout-and-page/layout/product-spec.md)
- **Tài liệu nền tảng:** [FEATURE-MAP.md](../../../FEATURE-MAP.md) · [CONTEXT.md](../../../CONTEXT.md) · [DOMAIN-MODEL.md](../../../DOMAIN-MODEL.md)
