# Đặc tả sản phẩm — Character Library trong Artwork Editor

- **Tính năng:** Character Library trong Editor (`3.7` trong [FEATURE-MAP.md](../../../FEATURE-MAP.md))
- **Đối tượng sử dụng:** Seller
- **Trạng thái:** `production`
- **Cập nhật:** 2026-12-05
- **Thiết kế Figma:** [Create Artwork — Create Character](https://www.figma.com/design/vcGwy2vzC6VpcVLoghRrOE/Create-Artwork)

## 1. Overview

Character là một **nhóm (Group) các Elements được lưu và tái sử dụng ở cấp Global** cho nhiều Artwork khác nhau trong cửa hàng. Seller chọn một hoặc nhiều Layer trên Canvas để lưu thành Character vào kho dùng chung (`Assets > Character`), sau đó chèn lại nhanh vào bất kỳ Artwork nào qua `Character Panel` trên Left Toolbar và vẫn có thể **chọn, chỉnh sửa từng Layer con bên trong** sau khi đặt lên Canvas.

**Phạm vi triển khai:**
- [x] Chọn 1 hoặc nhiều Layer trong cùng một Layout để tạo và lưu thành `Character` kèm đặt tên trực tiếp trên thanh công cụ nổi.
- [x] Lưu đồng bộ vào kho `Assets > Character` và hiển thị hướng dẫn 2 bước cho Seller mới.
- [x] Xem, tìm kiếm tức thì và chèn nhanh (`Click` hoặc kéo thả) `Character` từ `Character Panel` vào bất kỳ Layout nào của Artwork khác.
- [x] Chọn và chỉnh sửa trực tiếp từng Layer con bên trong `Character` sau khi chèn lên Canvas mà không làm thay đổi bản lưu gốc trong thư viện.
- [x] Quản lý tập trung kho Character ngay trong hộp thoại `Manage Character` (tìm kiếm, lọc theo loại, sắp xếp 4 tiêu chí, đổi tên, nhân bản, quản lý Folder 1 cấp, chọn nhiều thao tác hàng loạt và xóa an toàn).

## 2. Context & Usecases

Trong thiết kế POD cá nhân hóa nhân vật, một nhân vật hoàn chỉnh (ví dụ một bé trai `Character Boy`) thường phải lắp ghép tỉ mỉ từ rất nhiều Element Clipart rời như `skin` (body và đầu), `hair`, `face`, `top clothes`, `bottom clothes`, `shoes`, `accessories`. Nếu mỗi Artwork mới đều phải lắp lại từng bộ phận và gắn lại các Clipart Collection từ đầu, Seller tốn rất nhiều công sức.

Các tình huống sử dụng chính:
- **Lưu bộ nhân vật đã lắp chuẩn để tái sử dụng toàn cửa hàng:** Sau khi ghép hoàn chỉnh nhân vật bé trai gồm 7 lớp Clipart trên một Artwork, Seller chọn toàn bộ các lớp đó và bấm `Create character` để lưu thành `Boy Standard` vào kho `Assets > Character`.
- **Dựng nhanh Artwork mới từ kho nhân vật có sẵn:** Khi làm mẫu thiết kế Giáng sinh mới, Seller mở `Character Panel`, kéo thả `Boy Standard` và `Girl Standard` vào Layout rồi chỉ cần tinh chỉnh thêm phụ kiện hoặc chữ.
- **Mở ra tinh chỉnh từng bộ phận riêng cho Artwork hiện tại:** Sau khi chèn `Boy Standard` lên Canvas, Seller chọn riêng lớp `hair` hoặc `top clothes` bên trong Character để đổi bộ Clipart, chỉnh vị trí hoặc bật/tắt tùy chọn cá nhân hóa mà không ảnh hưởng tới các Artwork khác.

## 3. Expected Results

Sau khi sử dụng Character Library trong Artwork Editor, Seller có được:
- Kho nhân vật lắp sẵn dùng chung cấp cửa hàng (đồng bộ giữa `Character Panel` trong Editor và [Assets > Character](../../assets/character/product-spec.md)).
- Tốc độ dựng Artwork mới nhanh hơn nhiều nhờ tái sử dụng lại các bộ Clipart đã căn chỉnh sẵn mà vẫn giữ toàn quyền chọn và chỉnh sửa từng Layer con bên trong trên Canvas.
- Quản lý và dọn dẹp kho Character an toàn mà không làm mất hay hỏng các lớp thiết kế đã chèn vào các Artwork cũ.

## 4. Userflows

### 4.1 Tạo mới Character trên Canvas và hướng dẫn 2 bước lần đầu

| Bước 1: Chọn Layer & bấm `Create character` | Bước 2: Đặt tên trực tiếp trên thanh công cụ | Bước 3: Lưu vào `Character Panel` & Onboarding 1/2 |
|---|---|---|
| ![Chọn Layer trên Canvas hiện thanh công cụ tạo Character](images/02-create-object-floating-toolbar.png) | ![Chế độ nhập tên trực tiếp trên thanh công cụ nổi](images/03-create-object-naming-state.png) | ![Tạo thành công, mở Character Panel và hướng dẫn Bước 1/2](images/04-onboarding-step1-all-objects.png) |
| Chọn 1 hoặc nhiều Layer trong cùng một Layout (yêu cầu Artwork đã được lưu) rồi bấm `Create character`. | Thanh công cụ chuyển sang ô nhập tên (tối đa `100` ký tự; nút `Create` khóa khi rỗng). Nhấn `Enter` hoặc `Create` để lưu; nhấn `Escape` hoặc `×` để hủy. | Hệ thống chụp Thumbnail, lưu Character vào kho `Assets > Character` và mở `Character Panel` bên trái. Lần đầu tạo sẽ hiện hướng dẫn Bước `1/2` giới thiệu danh sách Character, bấm `Got It` chuyển sang Bước `2/2` trỏ vào nút `Manage Character`. |

### 4.2 Tìm kiếm và chèn Character từ `Character Panel` vào Layout

| Trường hợp 1: Danh sách lưới 2 cột trong `Character Panel` | Trường hợp 2: Chèn bằng nhấp chọn hoặc kéo thả | Trường hợp 3: Tìm kiếm không có kết quả |
|---|---|---|
| ![Character Panel hiển thị lưới 2 cột và nút mở hộp thoại quản lý](images/08-object-panel-multiple-objects.png) | ![Hover thẻ trong Character Panel và thao tác trên Canvas](images/07-object-panel-hover-and-more-menu.png) | ![Trạng thái tìm kiếm không có kết quả No result found](images/09-object-panel-search-no-result.png) |
| Khi kho trống, ẩn ô tìm kiếm và nút quản lý; khi có từ `1` mục trở lên, hiển thị lưới 2 cột (tải dần 30 mục mỗi lần). | Nhấp thẻ để chèn vào tâm Layout (tự thu nhỏ nếu lớn hơn Layout; bấm liên tiếp cùng 1 Character tự dịch lệch để không đè khít), hoặc kéo thả vào đúng tọa độ trong Layout (thả ngoài Layout tự hủy). | Tìm kiếm tức thì không phân biệt hoa thường theo tên Character và Folder; không khớp hiện `No result found`. |

### 4.3 Quản lý tập trung trong hộp thoại `Manage Character`

| Bước 1: Mở hộp thoại lưới 5 cột & lọc/sắp xếp | Bước 2: Thao tác trên từng thẻ & đổi tên trực tiếp | Bước 3: Chọn nhiều để di chuyển vào Folder mới |
|---|---|---|
| ![Hộp thoại quản lý Character kèm bộ lọc Type và sắp xếp Sort by](images/14-manage-object-hover-and-filter-sort.png) | ![Đổi tên trực tiếp ngay dưới thẻ Character](images/16-manage-object-inline-rename.png) | ![Chọn nhiều thẻ bật thanh công cụ nổi và tự chọn Folder vừa tạo](images/21-manage-object-multiselect-folder-selected.png) |
| Bấm nút quản lý ở chân `Character Panel` để mở lưới 5 cột hỗ trợ `Search`, `Sort by` (`Alphabetical A → Z` mặc định, `Z → A`, `Date created`, `Last viewed`) và lọc `Type` (`All`, `Character`, `Folder`; ẩn khi vào trong Folder). | Thẻ Character có menu `Rename`, `Duplicate`, `Move to folder`, `Delete` (trong Folder có thêm `Remove from folder`). Đổi tên trực tiếp không cho lưu chuỗi rỗng. | Tick chọn từ `1` thẻ Character trở lên bật thanh công cụ đáy (`Move to folder`, `Duplicate`, `Delete`). Trong `Move to Folder`, bấm `+ Add new folder` tạo nhanh `New Folder` và tự động chọn sẵn ngay. |

| Nhánh 1: Xác nhận xóa Character | Nhánh 2: Thao tác trên thẻ Folder |
|---|---|
| ![Hộp thoại xác nhận xóa Character](images/17-manage-object-delete-confirm-modal.png) | ![Menu 3 thao tác trên thẻ Folder gồm Rename, Duplicate, Delete](images/23-manage-object-folder-context-menu.png) |
| Xóa Character yêu cầu xác nhận và không làm mất các Layer đã đặt trên các Artwork cũ (tự giữ nguyên các lớp trên Canvas). | Thẻ Folder không có ô chọn hàng loạt và không cho di chuyển vào Folder khác (phẳng 1 cấp); xóa Folder sẽ xóa toàn bộ Character bên trong Folder đó. |

## 5. Business Rules & Data

### 5.1 Bản chất dữ liệu và quyền chỉnh sửa trên Canvas
- **Đồng bộ 1 kho duy nhất với `Assets > Character`:** mọi Character tạo từ Artwork Editor đều lưu trực tiếp vào kho [Assets > Character](../../assets/character/product-spec.md) để tái sử dụng trên toàn cửa hàng.
- **Nhóm Element mở, cho phép chỉnh sửa từng Layer con:** sau khi tạo hoặc chèn một Character lên Canvas, Character hoạt động như một nhóm Element dùng chung cấp Global. Seller vừa kéo/thu phóng được cả cụm, vừa **được chọn và chỉnh sửa từng Layer con bên trong** (đổi ảnh/Clipart, sửa chữ, đổi vị trí, bật/tắt Personalize) độc lập cho từng Artwork mà không ảnh hưởng tới bản gốc lưu trong kho `Assets > Character`.
- **Điều kiện tạo và đặt Character:** chỉ gom được các Layer nằm trong cùng một Layout; Artwork phải được lưu trước khi tạo hoặc đặt Character (nếu chưa lưu báo `Save your artwork first, then try again.`). Khi chèn sang Artwork khác, hệ thống tự động sao chép kèm tài nguyên liên quan và giữ nguyên cấu hình các Layer con.

### 5.2 Quản lý Folder 1 cấp, nhân bản và xóa an toàn
- **Cấu trúc Folder phẳng 1 cấp (`Trang danh sách Character → Folder`):** chỉ hỗ trợ di chuyển Character vào/ra Folder (`Move to folder` / `Remove from folder`), không hỗ trợ Folder lồng nhau. Khi vào bên trong Folder sẽ hiển thị Breadcrumb và ẩn bộ lọc `Type`.
- **Đặt tên và nhân bản:** tên Character và Folder tối đa `100` ký tự, không để trống, cho phép trùng tên. `Duplicate` tạo bản sao `<Tên gốc> (Copy)` (tăng số nếu trùng); nhân bản Folder sao chép toàn bộ Character bên trong.
- **Xóa an toàn trên Artwork cũ (`Graceful Delete`):** xóa Character khỏi kho không làm lỗi hay xóa các lớp đã đặt trên Artwork cũ; xóa hết toàn bộ thư viện khi đang mở hộp thoại quản lý sẽ chuyển hộp thoại sang trạng thái trống thay vì tự đóng.

### 5.3 Chuẩn hóa nhãn văn bản trên giao diện
Toàn bộ nhãn còn ghi `Object` trên các ảnh thiết kế cũ đều chuẩn hóa sang **`Character`**:
- Công cụ trên Left Toolbar và tên Panel: `Character` / `Character Panel`.
- Nút trên thanh công cụ nổi và ô nhập tên: `Create character` và `Your character name`.
- Nút mở hộp thoại quản lý và tiêu đề hộp thoại: `Manage Character`.
- Ô tìm kiếm, bộ lọc và xác nhận xóa: `Search characters...`, `Type: Character`, `<N> Characters`, `Delete this character?`.

## 6. Decisions

| Chủ đề | Quyết định |
|---|---|
| Thuật ngữ thống nhất | Dùng duy nhất **`Character`**; loại bỏ hoàn toàn khái niệm cũ `Object`. |
| Kho dữ liệu chung với Assets | Character tạo trong Artwork Editor lưu chung vào kho `Assets > Character` và truy cập lại được ở cả `Character Panel` lẫn `Assets > Character`. |
| Khả năng chỉnh sửa Layer con trên Canvas | Cho phép Seller chọn và chỉnh sửa từng Layer con bên trong Character trên Canvas sau khi chèn, không làm thay đổi bản lưu gốc trong kho. |
| Hệ quả khi xóa Character khỏi thư viện | Giữ nguyên toàn bộ các lớp đã chèn trên các Artwork cũ; xóa Folder sẽ xóa các Character nằm bên trong Folder đó. |

## 7. References

- **Tổng quan phân hệ Artwork:** [SPEC/artwork/overview.md](../overview.md)
- **Kho Character trong Assets:** [SPEC/assets/character/product-spec.md](../../assets/character/product-spec.md)
- **Layer Panel & Multiple Layer Behavior:** [SPEC/artwork/layer-panel-and-mask/product-spec.md](../layer-panel-and-mask/product-spec.md) · [SPEC/artwork/layer-panel-and-mask/multiple-layer-behavior/product-spec.md](../layer-panel-and-mask/multiple-layer-behavior/product-spec.md)
- **Tài liệu nền tảng:** [FEATURE-MAP.md](../../../FEATURE-MAP.md) · [CONTEXT.md](../../../CONTEXT.md) · [DOMAIN-MODEL.md](../../../DOMAIN-MODEL.md)
