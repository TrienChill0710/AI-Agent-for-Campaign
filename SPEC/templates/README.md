# Feature Workspace Templates — Quy chuẩn tài liệu trong `SPEC/`

Mỗi tính năng hoặc phân hệ sản phẩm có một thư mục trong `SPEC/` và **ánh xạ 1:1 với một dòng tính năng trong [`FEATURE-MAP.md`](../../FEATURE-MAP.md)**. Toàn bộ đặc tả sản phẩm (cả tính năng đã chạy trên production lẫn tính năng đang chuẩn bị triển khai) đều nằm thống nhất trong `SPEC/` (thay thế cách tách đôi `PRODUCT/` và `DISCOVERY/` trước đây).

## 1. Hai trạng thái tài liệu chuẩn (`Status`)

Mọi tài liệu `product-spec.md` và `README.md` của tính năng trong `SPEC/` sử dụng 2 giá trị trạng thái chuẩn:

- **`ready-for-dev`**: Đặc tả cho tính năng hoặc hạng mục **chưa triển khai / đang trong giai đoạn hoàn thiện spec để bàn giao phát triển**.
- **`production`**: Đặc tả cho tính năng **đã được triển khai trên production (`FE-build` / `BE-build`)**. Nếu một tính năng có phần đã lên `production` và phần nâng cấp tiếp theo đang ở `ready-for-dev`, ghi rõ phạm vi của từng trạng thái ngay trên dòng `Status`.

## 2. Quy tắc đồng bộ 1:1 với `FEATURE-MAP.md` và Codebase

1. **Ánh xạ 1:1 bắt buộc:** Mỗi tính năng trong `SPEC/` phải tương ứng 1:1 với mục tính năng trong [`FEATURE-MAP.md`](../../FEATURE-MAP.md), bao gồm cả đường dẫn thư mục `SPEC/<domain>/` và đường dẫn module code thực tế trong `FE-build` & `BE-build`.
2. **Đồng bộ hai chiều:** Khi thêm mới, đổi tên, thay đổi phạmir/trạng thái (`ready-for-dev` ↔ `production`) hoặc cập nhật đường dẫn code của một tính năng trong `SPEC/`, **bắt buộc phải cập nhật đồng thời [`FEATURE-MAP.md`](../../FEATURE-MAP.md)** (và ngược lại).
3. **Quyết định nghiệp vụ ghi trực tiếp trong `product-spec.md`:** Mọi quyết định nghiệp vụ do PO/Owner chốt cho một tính năng được ghi trực tiếp tại mục `## Quyết định nghiệp vụ đã chốt (PO Decisions)` ngay bên trong `product-spec.md` của tính năng đó (không tách thành thư mục hay tệp ADR/decisions rời bên ngoài).

## 3. Bắt đầu hoặc cập nhật một tính năng trong `SPEC/`

1. Tra cứu tính năng trong [`FEATURE-MAP.md`](../../FEATURE-MAP.md); nếu đã có thư mục trong `SPEC/`, đọc các tài liệu hiện hữu trước khi bổ sung. Không tạo hai bản spec cạnh tranh cho cùng một tính năng.
2. Nếu là tính năng mới, tạo thư mục tên tiếng Anh, chữ thường, gạch nối trong `SPEC/` và bổ sung dòng tương ứng vào [`FEATURE-MAP.md`](../../FEATURE-MAP.md).
3. Sao chép các mẫu trong thư mục `SPEC/templates/` này vào thư mục tính năng khi cần:
   - [`feature-home.md`](feature-home.md) → `README.md`
   - [`product-spec.md`](product-spec.md) → `product-spec.md`
   - [`working-notes.md`](working-notes.md) → `working-notes.md`
   - [`prototype.md`](prototype.md) → `prototype.md`
4. Dùng `working-notes.md` cho ghi chú khảo sát, bằng chứng, câu hỏi và đề xuất. Ghi rõ nguồn, ngày và trạng thái; phân biệt điều đã chốt với điều còn mở.
5. Khi PO chốt quyết định nghiệp vụ, cập nhật ngay vào mục `## Quyết định nghiệp vụ đã chốt (PO Decisions)` trong `product-spec.md`.
6. Dùng `prototype.md` ghi đúng đường dẫn, phạm vi mô phỏng, phiên bản và kết quả review. Code prototype nằm trong `FE-build/` hoặc `BE-build/`; không di chuyển code vào thư mục `SPEC/`.

## 4. Tri thức từ Telegram và Granola

Khi tổng hợp thông tin từ các nguồn được cấp quyền (Telegram, Granola, buổi họp review), xác định đúng tính năng trong `SPEC/` và đối chiếu tài liệu hiện có; ghi ý liên quan vào `working-notes.md` kèm tên nguồn, ngày và link nếu có. Chỉ đưa quyết định đã được người có thẩm quyền (PO/Owner) chốt vào `product-spec.md`; đề xuất, điểm mâu thuẫn và thông tin chưa rõ để trong ghi chú hoặc bảng câu hỏi mở chờ xác nhận.

Thông tin định hướng sản phẩm và thuật ngữ toàn cục thuộc về [`PRODUCT.md`](../../PRODUCT.md) và [`CONTEXT.md`](../../CONTEXT.md).
