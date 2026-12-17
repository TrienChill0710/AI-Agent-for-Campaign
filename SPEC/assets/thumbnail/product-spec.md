# Đặc tả sản phẩm — Quy tắc hiển thị Thumbnail dùng chung

- **Tính năng:** Quy tắc hiển thị Thumbnail dùng chung (`2.8` trong [FEATURE-MAP.md](../../../FEATURE-MAP.md))
- **Đối tượng sử dụng:** Seller (và hiển thị đại diện cho Buyer trên Storefront)
- **Trạng thái:** `production`
- **Cập nhật:** 2026-12-05
- **Thiết kế Figma:** [Assets — Shared Thumbnail Rules](https://www.figma.com/design/9f4oWRX4aKV7M1oQcDF4jv/Assets?node-id=3354-39835&m=dev)

## 1. Overview

Tài liệu này quy định thống nhất cách tạo mặc định, hiển thị và cập nhật ảnh đại diện (`Thumbnail`) trên cả 5 thư viện thuộc nhóm **ELEMENTS** (`Clipart`, `Vector`, `Font`, `Pattern`, `Color`).

Trên giao diện quản lý Assets, mỗi Collection và Item đồng bộ hiển thị ở 3 vị trí:
1. **Vùng xem trước chính trên thẻ (`Main Card Preview`):** hiển thị nội dung gốc của Folder/Item/Màu sắc để Seller nhận diện trực quan.
2. **Thumbnail trên thẻ:** hiển thị ảnh đại diện chính thức của Collection hoặc Item (dùng làm icon/swatch cho Buyer chọn trên Storefront hoặc trong Artwork Editor).
3. **Khung xem lớn trong Info Panel:** hiển thị bản phóng lớn của ảnh đại diện để Seller kiểm tra và đổi nhanh.

**Phạm vi triển khai:**
- [x] Quy tắc chọn ảnh mặc định và chống trùng lặp trên thẻ thư mục cho Collection của `Clipart`, `Vector`, `Font` và `Pattern`.
- [x] Quy tắc hiển thị ảnh gốc song song với Custom Thumbnail và xử lý khi `Replace` tệp cho Item của `Clipart`, `Vector`, `Font` và `Pattern`.
- [x] Quy tắc kết xuất mẫu chữ `Aa` mặc định cho `Font Collection` và `Font Item`.
- [x] Quy tắc hiển thị ảnh Pattern luôn fill trong khung hình cho `Pattern Item`.
- [x] Quy tắc chia 1 đến 5 dải màu dọc cho `Color Collection` và 3 biến thể hiển thị (màu đặc, trong suốt, nhãn/ảnh tùy chỉnh) cho `Color Swatch`.

## 2. Context & Usecases

Một ảnh thiết kế gốc đôi khi có chi tiết mảnh, trong suốt hoặc cùng tông nền nên rất khó phân biệt khi thu nhỏ thành nút chọn trên Storefront. Tách rõ giữa nội dung thật của tài nguyên và ảnh đại diện (`Thumbnail`) giúp Seller vừa kiểm tra chính xác tệp gốc vừa chủ động tối ưu hình ảnh hiển thị cho Buyer.

Các tình huống sử dụng chính:
- **Xem nhanh nội dung Collection không bị lặp ảnh:** Khi mở danh sách Collection, Seller nhìn thấy ngay cả ảnh đại diện của Collection lẫn các phần tử khác bên trong mà không bị hiển thị trùng cùng một ảnh ở nhiều vị trí.
- **Đặt ảnh đại diện dễ nhận diện hơn tệp gốc:** Với một phông chữ, một hình Clipart chi tiết nhỏ hoặc một màu da (`Tan`), Seller gán Custom Thumbnail riêng cho Storefront trong khi vẫn thấy đúng tệp gốc ở khung chính trên lưới quản lý.
- **Thay tệp gốc không mất công làm lại Custom Thumbnail:** Khi Seller dùng `Replace` để cập nhật phiên bản mới của một Clipart, Vector, Font hay Pattern đã có Custom Thumbnail, ảnh đại diện tùy chỉnh đó vẫn được bảo toàn.

## 3. Expected Results

Sau khi áp dụng bộ quy tắc này trên toàn bộ 5 thư viện nhóm ELEMENTS, Seller có được:
- Cách hiển thị ảnh đại diện đồng nhất giữa khung xem trước chính, Thumbnail trên thẻ và Info Panel trên mọi phân hệ.
- Trải nghiệm nhận diện đúng cả nội dung thật lẫn ảnh đại diện Storefront của từng tài nguyên.
- Không phải thiết lập lại Custom Thumbnail mỗi khi thay thế tệp gốc (`Replace`).

## 4. Userflows

### 4.1 Quy tắc Thumbnail cấp Collection (`Clipart`, `Vector`, `Font`, `Pattern`)

| Trường hợp 1: Collection có từ 2 Item trở lên | Trường hợp 2: Ngoại lệ Collection chỉ có 1 Item |
|---|---|
| ![Hiển thị Collection nhiều Item không trùng lặp ảnh](images/07-collection-grid-detail.png) | ![Hiển thị Collection chỉ có 1 Item](images/08-collection-single-item.png) |
| Mặc định Thumbnail trên thẻ và Info Panel lấy `item[0]`; các ảnh xem trước trong lòng thư mục lấy lần lượt `item[1]` và `item[2]`. Nếu đổi Thumbnail sang `item[k]` khác, lòng thư mục tự chọn từ trên xuống bỏ qua `item[k]` để không trùng lặp ảnh nào. | Ngoại lệ khi Collection chỉ có đúng 1 Item (`N = 1`): lòng thư mục vẫn hiển thị chính `item[0]` đó (cho phép trùng với Thumbnail trên thẻ) để thư mục không bị trống. |

### 4.2 Quy tắc cấp Item và phân biệt ảnh gốc với Custom Thumbnail

| Trường hợp 1: Tách biệt nội dung thật & Custom Thumbnail | Trường hợp 2: Ảnh mặc định vs Custom Thumbnail khi `Replace` |
|---|---|
| ![Lưới Item hiển thị ảnh gốc và Custom Thumbnail trên thẻ](images/09-item-clipart-custom-thumbnail.png) | ![Tổng quan quy tắc Thumbnail cấp Item](images/02-item-thumbnail-rules.png) |
| Khi Item có Custom Thumbnail, khung chính trên thẻ vẫn hiển thị tệp gốc của Item để Seller nhận diện đúng tài nguyên, còn Thumbnail trên thẻ và Info Panel hiển thị Custom Thumbnail dành cho Storefront. | Khi mới tải lên, Thumbnail mặc định lấy theo chính tệp gốc. Khi `Replace` tệp mới: tự động cập nhật Thumbnail mặc định theo tệp mới, nhưng giữ nguyên Custom Thumbnail nếu Seller đã gán riêng trước đó. |

### 4.3 Quy tắc hiển thị riêng theo từng phân hệ

| Phân hệ 1: Vector | Phân hệ 2: Font | Phân hệ 3: Pattern |
|---|---|---|
| ![Quy tắc Thumbnail cho Vector](images/03-vector-thumbnail-rules.png) | ![Quy tắc Thumbnail cho Font](images/04-font-thumbnail-rules.png) | ![Quy tắc Thumbnail cho Pattern](images/05-pattern-thumbnail-rules.png) |
| Vector Collection lấy Vector đầu tiên làm Thumbnail mặc định; Vector Item hiển thị giữ nguyên tỷ lệ vector gốc ở khung chính, Thumbnail trên thẻ và Info Panel. | Font Collection lấy mẫu `Aa` (hoặc Custom Thumbnail) của font đầu tiên; Font Item kết xuất trực tiếp `Aa` bằng chính phông chữ đó và thay bằng ảnh tải lên trên Thumbnail khi đổi Custom Thumbnail. | Pattern Collection áp dụng chung quy tắc thư mục; ảnh Pattern Item luôn fill trong khung hình ở cả 3 vị trí. |

| Phân hệ 4: Color Collection (1 đến 5 dải màu dọc) | Phân hệ 5: Color Swatch (3 biến thể) |
|---|---|
| ![Quy tắc chia dải màu dọc của Color Collection](images/16-color-collection-panel.png) | ![3 biến thể hiển thị của Color Swatch](images/17-color-item-panel.png) |
| Không dùng khung thư mục: Color Collection tự động chia đều thành 1, 2, 3, 4 hoặc tối đa 5 dải màu dọc tương ứng theo số lượng màu hiện có (tối đa 5 màu đầu tiên), đồng bộ trên cả thẻ chính, Thumbnail và Info Panel. | Hỗ trợ 3 trạng thái: (1) màu đặc tiêu chuẩn đồng bộ cả 3 vị trí; (2) màu có `Opacity < 100%` hiện nền caro trong suốt phía dưới; (3) màu có Custom Thumbnail (ảnh, chữ hoặc số) hiển thị ở vị trí Thumbnail trong khi hình tròn chính giữ màu thực tế. |

## 5. Business Rules & Data

### 5.1 Ma trận hiển thị thư mục Collection theo số lượng Item (`N`)

Áp dụng cho `Clipart`, `Vector`, `Font` và `Pattern`:

| Số lượng Item (`N`) | Thumbnail trên thẻ & Info Panel | Số ảnh xem trước trong lòng thư mục | Nguồn ảnh trong lòng thư mục |
|---|---|---|---|
| `N = 0` (Rỗng) | Trạng thái trống (hoặc Custom Thumbnail nếu đã gán) | `0` | Không có |
| `N = 1` | `item[0]` (hoặc Custom Thumbnail) | `1` | Hiển thị chính `item[0]` (ngoại lệ cho phép trùng) |
| `N = 2` | Mặc định `item[0]` | `1` | Phần tử còn lại khác với ảnh đại diện (mặc định `item[1]`) |
| `N >= 3` | Mặc định `item[0]` (hoặc `item[k]` được chọn) | `2` | 2 phần tử đầu tiên từ trên xuống bỏ qua phần tử đã làm đại diện (mặc định `item[1]`, `item[2]`) |

### 5.2 Tỷ lệ hiển thị khung ảnh (`Fit` và `Cover`)
- **Clipart tách nền hoặc khác tỷ lệ `1:1`, và Vector:** hiển thị giữ nguyên tỷ lệ (`Fit`), căn giữa để không cắt mất chi tiết đồ họa.
- **Ảnh vuông tràn viền `1:1` và toàn bộ Pattern Item:** ảnh luôn fill trong khung hình (`Cover`).

### 5.3 Quy tắc thay thế tệp gốc (`Replace`)
Áp dụng cho `Clipart`, `Vector`, `Font` và `Pattern`:
- Nếu Item đang dùng ảnh đại diện mặc định: tự động cập nhật ảnh đại diện theo tệp mới vừa thay.
- Nếu Item đã có Custom Thumbnail riêng: giữ nguyên Custom Thumbnail cũ, chỉ cập nhật nội dung tệp gốc trên khung chính.

### 5.4 Ma trận chia dải màu của Color Collection

| Số lượng màu trong Collection | Số dải màu dọc trên thẻ chính, Thumbnail và Info Panel |
|---|---|
| `1` màu | `1` khối màu nguyên vẹn (100% chiều rộng) |
| `2` màu | `2` dải dọc đều nhau |
| `3` màu | `3` dải dọc đều nhau |
| `4` màu | `4` dải dọc đều nhau |
| `>= 5` màu | Tối đa `5` dải dọc đều nhau theo 5 màu đầu tiên |

### 5.5 Đồng bộ nhãn và nút đóng Info Panel
- Phụ đề bộ đếm trên thẻ Collection luôn hiển thị đúng tên phân hệ (`[N] cliparts`, `[N] vectors`, `[N] fonts`, `[N] patterns`, `[N] colors`).
- Khung `Info Panel` trên toàn bộ 6 phân hệ Assets đều đồng bộ nút đóng ở góc trên bên phải.

## 6. Decisions

| Chủ đề | Quyết định |
|---|---|
| Nguyên tắc chống trùng ảnh trên Collection | Lòng thư mục luôn bỏ qua Item đang làm ảnh đại diện; chỉ ngoại lệ hiển thị trùng khi Collection có đúng `1` Item để tránh lòng thư mục bị trống. |
| Bảo toàn Custom Thumbnail khi `Replace` | Khi `Replace` tệp ở cấp Item, chỉ cập nhật ảnh đại diện mặc định; giữ nguyên Custom Thumbnail nếu Seller đã gán riêng trước đó. |
| Số dải màu trên Color Collection | Tự động chia từ `1` đến tối đa `5` dải màu dọc theo số lượng màu thực tế trong Collection. |
| Mặc định hiển thị của Font Item | Kết xuất ký tự `Aa` bằng chính tệp `.ttf`/`.otf` tải lên; ưu tiên hiển thị Custom Thumbnail ở vị trí Thumbnail nếu Seller tải ảnh riêng. |

## 7. References

- **Tổng quan phân hệ Assets:** [SPEC/assets/overview.md](../overview.md)
- **Các phân hệ áp dụng:** [Clipart](../clipart/product-spec.md) · [Vector](../vector/product-spec.md) · [Font](../font/product-spec.md) · [Pattern](../pattern/product-spec.md) · [Color](../color/product-spec.md)
- **Tài liệu nền tảng:** [FEATURE-MAP.md](../../../FEATURE-MAP.md) · [CONTEXT.md](../../../CONTEXT.md) · [DOMAIN-MODEL.md](../../../DOMAIN-MODEL.md)
