# Đặc tả sản phẩm — [Tên tính năng]

- **Tính năng:** [Tên theo FEATURE-MAP.md] (`[Mã]` trong [FEATURE-MAP.md](../../FEATURE-MAP.md))
- **Đối tượng sử dụng:** [Seller / Buyer]
- **Trạng thái:** `ready-for-dev` | `production`
- **Cập nhật:** [YYYY-MM-DD]
- **Thiết kế Figma:** [Tên file / trang Figma](https://...)

<!--
Quy ước tài liệu trong SPEC/:
- Tài liệu tổng quan cấp phân hệ: gộp chung vào 1 file duy nhất overview.md (không tạo thêm README.md).
- Tài liệu đặc tả tính năng chi tiết: product-spec.md.
- Không đưa đường dẫn code (FE-build/BE-build), route nội bộ, raw Figma Node ID, hay các thuật ngữ cũ (Root, Object, Huy hiệu đại diện, ngăn kéo — dùng `panel`) vào nội dung spec.
- Khi một đoạn hoặc một ý chứa nhiều mục liệt kê (phong cách, thành phần, nhóm thuộc tính, tình huống), tách thành danh sách gạch đầu dòng (có thể lồng cấp / nested bullet) kèm mô tả ngắn thay vì dồn thành câu dài ngăn cách bằng dấu phẩy.
- Đồng bộ 1:1 tên tính năng, trạng thái và đường dẫn với FEATURE-MAP.md và SPEC/README.md.

Quy tắc phân tầng ngôn ngữ theo mục (tránh liệt kê tràn lan tên UI):
1. Tầng Nghiệp vụ (Mục 1, 2, 3): Viết bằng ngôn ngữ nghiệp vụ tự nhiên giúp người đọc hiểu giải pháp trong 30 giây. Chỉ giữ thuật ngữ miền cốt lõi (Seller, Buyer, Artwork, Campaign, Storefront); không liệt kê chuỗi tên nút/tên trường UI hay lặp lại các nút chung đã có ở tài liệu tổng quan.
2. Tầng Tương tác (Mục 4): Ảnh chụp đã hiển thị sẵn giao diện; viết tên đối tượng bằng tiếng Việt dễ hiểu kèm tên gốc trên UI trong ngoặc đơn `(...)` (ví dụ: nền bầu trời (`Sky background`), khung xem trước (`Buyer preview`)) để người đọc làm quen dần khái niệm. Hàng mô tả không đọc lại toàn bộ nút trên ảnh mà tập trung giải thích hệ quả nghiệp vụ ẩn sau bước đó.
3. Tầng Quy tắc & Tra cứu (Mục 5, 6): Nơi duy nhất dùng đầy đủ tên trường UI chính xác, giá trị mặc định, giới hạn, bảng ánh xạ sang Option của Buyer và ghi chú chuẩn hóa UI.
-->

## 1. Overview

[Mô tả ở tầm tổng quan giải pháp: tính năng giúp Seller và Buyer giải quyết bài toán gì. Không liệt kê chi tiết tên từng trường hay nút UI.]

**Phạm vi triển khai:** *(đánh dấu `[x]` cho toàn bộ các hạng mục thuộc phạm vi cần triển khai để team nắm rõ cần xây đủ các năng lực đã chọn; trạng thái triển khai `production` / `ready-for-dev` thể hiện ở dòng `- **Trạng thái:**` đầu trang; mỗi dòng nêu 1 năng lực nghiệp vụ trọn vẹn cho đối tượng cụ thể, không nhồi danh sách tên trường UI vào ngoặc đơn)*
- [x] [Năng lực nghiệp vụ 1] cho [Đối tượng cụ thể].
- [x] [Năng lực nghiệp vụ 2] cho [Đối tượng cụ thể].

## 2. Context & Usecases

[Giải thích ngắn gọn bài toán thực tế của Seller/Buyer bằng ngôn ngữ sản phẩm, không đọc lại tên UI.]

Các tình huống sử dụng chính:
- **[Tên tình huống 1]:** [Bối cảnh thực tế, hành động chính và kết quả nhìn thấy trên sản phẩm.]
- **[Tên tình huống 2]:** [Bối cảnh thực tế, hành động chính và kết quả nhìn thấy trên sản phẩm.]

## 3. Expected Results

Sau khi sử dụng [Tên tính năng], [Seller / Buyer] có được:
- **[Kết quả gắn nhu cầu cụ thể 1 — ví dụ: đa dạng phong cách, ý tưởng cá nhân hóa]:**
  - **[Phong cách / ý tưởng A]:** [Mô tả ngắn đặc trưng hoặc ứng dụng thực tế.]
  - **[Phong cách / ý tưởng B]:** [Mô tả ngắn đặc trưng hoặc ứng dụng thực tế.]
- **[Kết quả gắn nhu cầu cụ thể 2 — ví dụ: bắt đầu nhanh từ kho mẫu/theme]:** [Giá trị tiết kiệm thời gian từ kho mẫu dựng sẵn.]
- **[Kết quả gắn nhu cầu cụ thể 3 — ví dụ: trải nghiệm Buyer trên Storefront]:** [Đầu ra sẵn sàng cho Campaign và đơn hàng.]

## 4. Userflows

Trình bày mỗi luồng kèm hình ảnh theo dạng bảng 3 hàng (2 đến 3 cột mỗi bảng để hình ảnh hiển thị rõ):
- Hàng 1: STT và tên bước.
- Hàng 2: Hình ảnh minh họa.
- Hàng 3: Mô tả hành vi và quy tắc nghiệp vụ của bước (chỉ ghi phần nhìn ảnh không tự suy ra được).

### 4.1 [Tên luồng chính]

| Bước 1: [Tên bước 1] | Bước 2: [Tên bước 2] | Bước 3: [Tên bước 3] |
|---|---|---|
| ![Chú thích ảnh bước 1](images/buoc-1.png) | ![Chú thích ảnh bước 2](images/buoc-2.png) | ![Chú thích ảnh bước 3](images/buoc-3.png) |
| [Mô tả ngắn hành động, điều kiện và phản hồi hệ thống ở bước 1.] | [Mô tả ngắn hành động, điều kiện và phản hồi hệ thống ở bước 2.] | [Mô tả ngắn kết quả và trạng thái hoàn tất ở bước 3.] |

### 4.2 [Tên luồng nhánh / ngoại lệ]

| Nhánh 1: [Tên nhánh / lỗi 1] | Nhánh 2: [Tên nhánh / lỗi 2] |
|---|---|
| ![Chú thích nhánh 1](images/nhanh-1.png) | ![Chú thích nhánh 2](images/nhanh-2.png) |
| [Cách xử lý khi quay lại, hủy, dữ liệu trống hoặc lỗi ở nhánh 1.] | [Cách xử lý trường hợp biên hoặc tác động liên module ở nhánh 2.] |

## 5. Business Rules & Data

Đây là nơi duy nhất ghi đầy đủ tên trường UI chính xác, giá trị mặc định, giới hạn, điều kiện hợp lệ, bảng ánh xạ sang tùy chọn cho Buyer và các quy tắc nhìn vào giao diện không tự suy ra được.

### 5.1 [Nhóm quy tắc 1 — ví dụ: Định dạng, giới hạn và đặt tên]
- [Quy tắc cụ thể 1]
- [Quy tắc cụ thể 2]

### 5.2 [Nhóm quy tắc 2 — ví dụ: Hành vi đồng bộ / Xóa / Tác động sang module khác]
- [Quy tắc cụ thể 1]
- [Quy tắc cụ thể 2]

## 6. Decisions

| Chủ đề | Quyết định |
|---|---|
| [Chủ đề quyết định 1] | [Nội dung quyết định đã chốt và tác động tới hành vi sản phẩm.] |
| [Chủ đề quyết định 2] | [Nội dung quyết định đã chốt và tác động tới hành vi sản phẩm.] |

## 7. References

- **Tài liệu cùng module:** [Tên tài liệu](../overview.md)
- **Tài liệu nền tảng:** [FEATURE-MAP.md](../../FEATURE-MAP.md) · [CONTEXT.md](../../CONTEXT.md) · [DOMAIN-MODEL.md](../../DOMAIN-MODEL.md) · [USER-JOURNEYS.md](../../USER-JOURNEYS.md)
