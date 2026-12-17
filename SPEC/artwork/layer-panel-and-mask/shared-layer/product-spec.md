# Đặc tả sản phẩm — Shared Layer

- **Tính năng:** Shared Layer (`3.6.1` trong [FEATURE-MAP.md](../../../../FEATURE-MAP.md))
- **Đối tượng sử dụng:** Seller
- **Trạng thái:** `production` (đồng bộ cấu hình cá nhân hóa giữa các Layout và gộp Customize Option) · `ready-for-dev` (mở rộng giao diện tạo/tách Shared Layer, nhận diện màu xanh lá, Left Drawer và Onboarding)
- **Cập nhật:** 2026-12-05
- **Thiết kế Figma:** [Create Artwork — Create Shared Layer](https://www.figma.com/design/vcGwy2vzC6VpcVLoghRrOE/Create-Artwork)

## 1. Overview

Shared Layer là trạng thái cấp **Global của Layer**, áp dụng cho **mọi loại Layer không phụ thuộc loại Element**, cho phép liên kết các Layer tương ứng giữa nhiều Layout trong cùng một Page. Các Layer trong cùng nhóm Shared Layer tự động đồng bộ toàn bộ thiết lập cá nhân hóa (`Personalize Settings`) và chỉ sinh `1` Customize Option dùng chung trên Storefront, trong khi vẫn giữ độc lập vị trí, kích thước và góc xoay trên từng Layout.

**Phạm vi triển khai:**
- [x] Đồng bộ thiết lập `Personalize Settings` giữa các biến thể cùng `Shared Layer` qua các Layout và gộp thành `1` Customize Option trong Campaign.
- [x] Tạo và tách `Shared Layer` từ 1 Layer đơn lẻ (`Create shared layer` ↔ `Detach shared layer`) trên thanh công cụ nổi.
- [x] Tạo và tách hàng loạt `Shared Layer` khi chọn nhiều Layer (`Create multiple shared layers` ↔ `Detach multiple shared layers`).
- [x] Tạo `Shared Layer` từ cấp Layout qua panel trái (`Create shared layer` Left Panel) kèm trạng thái trống `No layer yet`.
- [x] Nhận diện màu xanh lá (`Green`) kèm biểu tượng 4 hình thoi (`❖`) trên Canvas và Layer Panel cùng hướng dẫn lần đầu cho Seller mới.

## 2. Context & Usecases

Khi một Page có nhiều biến thể Layout (ví dụ `Layout 1`: 1 thú cưng, `Layout 2`: 2 thú cưng, `Layout 3`: 3 thú cưng), nhiều phần tử như tiêu đề gia đình, phông nền hay thú cưng số 1 xuất hiện ở cả 3 Layout và chỉ khác nhau về vị trí hoặc kích thước. Nếu không có Shared Layer, Seller phải cấu hình cá nhân hóa lặp lại từng Layout, còn Buyer sẽ thấy các lựa chọn trùng lặp hoặc bị mất dữ liệu đã nhập khi đổi Layout trên Storefront.

Các tình huống sử dụng chính:
- **Dùng chung tiêu đề và nhân vật chính qua các Layout:** Seller đánh dấu dòng chữ tiêu đề và chú mèo số 1 làm Shared Layer để chỉnh bộ Font/Clipart một lần là áp dụng đồng bộ cho cả 3 Layouts.
- **Đánh dấu nhanh nhiều Layer cùng lúc:** Seller chọn đồng thời nhiều Layer trên `Layout 1` và bấm `Create multiple shared layers` (hoặc mở danh sách từ thanh công cụ của Layout) để chuyển từng Layer thành Shared Layer độc lập chỉ trong một lượt.
- **Tách riêng một biến thể khi cần cấu hình khác biệt:** Khi riêng `Layout 3` cần bộ tùy chọn cá nhân hóa khác, Seller bấm `Detach shared layer` trên `Layout 3` để tách riêng Layer đó mà không phá vỡ liên kết giữa `Layout 1` và `Layout 2`.

## 3. Expected Results

Sau khi sử dụng Shared Layer, Seller có được:
- Thiết lập `Personalize Settings` đồng bộ tức thời giữa mọi Layout dùng chung Layer đó, trong khi vẫn tự do căn chỉnh vị trí, kích thước và góc xoay riêng cho từng Layout.
- Bộ Customize Options gọn gàng trên Storefront (chỉ `1` tùy chọn dùng chung cho mỗi Shared Layer) và giữ nguyên dữ liệu Buyer đã nhập/chọn khi chuyển đổi qua lại giữa các Layout.
- Phân biệt trực quan tức thì đâu là Layer cục bộ và đâu là Shared Layer nhờ nhận diện màu xanh lá trên Canvas và Layer Panel.

## 4. Userflows

### 4.1 Tạo và tách Shared Layer từ 1 Layer đơn lẻ

| Bước 1: Chọn 1 Layer & bấm `Create shared layer` | Bước 2: Chuyển trạng thái xanh lá & nút `Detach` | Bước 3: Hướng dẫn lần đầu (`Shared layer`) |
|---|---|---|
| ![Chọn 1 Layer và bấm Create shared layer trên thanh công cụ](images/03-flow1-step1-select-layer-create-button.png) | ![Layer chuyển sang viền và tên màu xanh lá kèm nút Detach shared layer](images/04-flow1-step2-shared-layer-active-detach.png) | ![Hướng dẫn lần đầu giới thiệu nhận diện màu xanh lá trên Layer Panel](images/05-flow1-step3-shared-layer-onboarding-tooltip.png) |
| Chọn bất kỳ Layer nào trên Canvas hoặc Layer Panel và bấm `Create shared layer` trên thanh công cụ nổi. | Khung chọn trên Canvas và tên Layer kèm biểu tượng `❖` trong Layer Panel chuyển sang màu xanh lá; nút trên thanh công cụ đổi thành `Detach shared layer` để tách liên kết bất cứ lúc nào. | Lần đầu tạo Shared Layer, hệ thống hiển thị chú giải trỏ vào dòng xanh lá trong Layer Panel; bấm `Got It` để đóng và không hiện lại ở các lần sau. |

### 4.2 Tạo và tách hàng loạt khi chọn nhiều Layer (`Multi-select`)

| Bước 1: Chọn nhiều Layer & bấm `Create multiple shared layers` | Bước 2: Từng Layer thành Shared Layer độc lập |
|---|---|
| ![Chọn đồng thời nhiều Layer hiện nút Create multiple shared layers](images/07-flow2-step1-multi-select-create-shared-layers.png) | ![Các Layer chuyển màu xanh lá và nút đổi thành Detach multiple shared layers](images/08-flow2-step2-multi-shared-layers-created.png) |
| Quét chọn hoặc giữ `Shift` chọn từ `2` Layer trở lên trong cùng một Layout rồi bấm `Create multiple shared layers`. | Hệ thống không gộp chung các Layer lại thành nhóm, mà chuyển **từng Layer được chọn thành một Shared Layer độc lập**; nút trên thanh công cụ đổi thành `Detach multiple shared layers`. |

### 4.3 Tạo Shared Layer từ cấp Layout qua Left Drawer

| Bước 1: Mở Left Drawer `Create shared layer` | Bước 2: Tick chọn Layer (hoặc trạng thái trống) | Bước 3: Bấm `Create` & chuyển về Layer Panel |
|---|---|---|
| ![Mở Left Drawer Create shared layer từ thanh công cụ của Layout](images/10-flow3-step1-open-create-shared-layer-drawer.png) | ![Tick chọn các Layer đồng bộ khung chọn trên Canvas và bật nút Create](images/11-flow3-step2-select-layers-in-drawer.png) | ![Sau khi bấm Create, ngăn trái tự chuyển về Layer Panel với các dòng xanh lá](images/13-flow3-step3-shared-layers-created-from-layout.png) |
| Chọn Layout và bấm `Create shared layer` trên Layout Toolbar để mở danh sách Layer trong Layout đó (khi Layout trống hiện `No layer yet` và ẩn nút `Create`). | Tick từng Layer hoặc chọn tất cả (`<N> selected`); các Layer được tick sáng khung chọn đồng bộ trên Canvas và bật nút `Create`. | Bấm `Create` chuyển đổi các Layer đã chọn thành các Shared Layer độc lập, đóng panel và tự mở sang Layer Panel hiển thị màu xanh lá. |

### 4.4 Giải thích khái niệm từ Layout Toolbar (`Onboarding`)

| Tooltip `What are share layers?` | Thẻ hướng dẫn trực quan `Share layers` |
|---|---|
| ![Di chuột vào nút Create share layers hiện tooltip giải thích](images/14-hover-create-share-layers-tooltip.png) | ![Thẻ hướng dẫn minh họa dùng chung 1 Layer giữa Layout 1 và Layout 2](images/15-share-layers-onboarding-modal.png) |
| Di chuột vào nút `Create shared layer` trên Layout Toolbar hiển thị gợi ý `What are share layers?`. | Thẻ hướng dẫn giải thích một Layer dùng chung qua nhiều Layout sẽ đồng bộ cùng cấu hình cá nhân hóa, kèm nút `View tutorial` và `Got it`. |

## 5. Business Rules & Data

### 5.1 Phạm vi áp dụng cấp Global của Layer
- **Áp dụng cho mọi loại Layer:** `Shared Layer` là thuộc tính cấp Global của Layer, hỗ trợ trên tất cả các loại Layer không phụ thuộc loại Element.
- **Độc lập từng Layer khi tạo hàng loạt:** chọn nhiều Layer để bấm `Create multiple shared layers` hoặc tick nhiều Layer trong Left Drawer luôn tạo **mỗi Layer là một Shared Layer riêng biệt** (không gộp các Layer khác nhau thành một khối chung).
- **Trạng thái hỗn hợp khi chọn nhiều Layer:** nếu vùng chọn chứa cả Layer thường lẫn Shared Layer, bấm `Create multiple shared layers` giữ nguyên liên kết cũ của các Shared Layer đã có và chỉ bật Shared Layer cho các Layer còn lại.

### 5.2 Quy tắc đồng bộ và tách liên kết (`Detach`)
- **Đồng bộ `Personalize Settings`, độc lập `Design` cục bộ:** cập nhật `Personalize Settings` trên bất kỳ biến thể nào của một Shared Layer sẽ đồng bộ sang tất cả các biến thể còn lại trên các Layout khác trong cùng Page. Các thuộc tính hình học cục bộ (`X`, `Y`, `W`, `H`, `Rotation`, thứ tự lớp) vẫn độc lập trên từng Layout.
- **Phạm vi `Detach shared layer`:**
  - Bấm `Detach` trên một Layout chỉ tách riêng Layer đang chọn ở Layout đó về thành Layer độc lập (giữ nguyên toàn bộ nội dung, vị trí và cấu hình hiện tại).
  - Nếu các Layout còn lại vẫn còn từ `2` biến thể trở lên, nhóm Shared Layer giữa các Layout đó vẫn giữ nguyên liên kết; chỉ khi toàn bộ chỉ còn `<= 1` biến thể thì nhóm Shared Layer tự giải tán.

### 5.3 Chuẩn hóa nhãn nút trên giao diện
- Chọn `1` Layer: `Create shared layer` ↔ `Detach shared layer`.
- Chọn `>= 2` Layers: `Create multiple shared layers` ↔ `Detach multiple shared layers`.
- Trên Layout Toolbar và tiêu đề Left Drawer: `Create shared layer` (hoặc `Create shared layers`).

## 6. Decisions

| Chủ đề | Quyết định |
|---|---|
| Loại Layer hỗ trợ `Shared Layer` | Tất cả các loại Layer đều hỗ trợ `Shared Layer` (cấp Global của Layer, không giới hạn theo loại Element). |
| Cơ chế tạo hàng loạt | Mỗi Layer được chọn trở thành một Shared Layer độc lập, không gộp thành Group. |
| Phạm vi khi bấm `Detach` | Chỉ tách Layer tại Layout hiện tại; các Layout còn lại vẫn giữ liên kết nếu còn từ `2` biến thể trở lên. |
| Nhận diện thị giác | Thống nhất màu xanh lá (`Green`) cho khung chọn Canvas và chữ tên + biểu tượng `❖` trong Layer Panel. |

## 7. References

- **Tổng quan phân hệ Artwork:** [SPEC/artwork/overview.md](../../overview.md)
- **Layer Panel & Multiple Layer Behavior:** [SPEC/artwork/layer-panel-and-mask/product-spec.md](../product-spec.md) · [SPEC/artwork/layer-panel-and-mask/multiple-layer-behavior/product-spec.md](../multiple-layer-behavior/product-spec.md)
- **Quản lý Layouts:** [SPEC/artwork/layout-and-page/layout/product-spec.md](../../layout-and-page/layout/product-spec.md)
- **Tài liệu nền tảng:** [FEATURE-MAP.md](../../../../FEATURE-MAP.md) · [CONTEXT.md](../../../../CONTEXT.md) · [DOMAIN-MODEL.md](../../../../DOMAIN-MODEL.md)
