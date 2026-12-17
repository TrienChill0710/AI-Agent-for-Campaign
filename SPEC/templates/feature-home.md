# [Tên tính năng] (`SPEC/<feature-path>/`)

> Trang dẫn đường của tính năng trong `SPEC/`. Mỗi tính năng ánh xạ 1:1 với [`FEATURE-MAP.md`](../../FEATURE-MAP.md) — khi cập nhật trạng thái hoặc phạm vi tại đây, bắt buộc đồng bộ với `FEATURE-MAP.md`.

- **Status:** `ready-for-dev` | `production` *(chọn 1 hoặc ghi rõ phần nào đã `production`, phần nào `ready-for-dev`)*
- **Codebase:**
  - Frontend: `FE-build/src/...` *(hoặc `Chưa triển khai` nếu đang `ready-for-dev`)*
  - Backend: `BE-build/src/modules/...` *(hoặc `Chưa triển khai` nếu đang `ready-for-dev`)*
- **Figma:** [Link thiết kế Figma]

## Mình đang giải quyết gì?

[Điền ngắn gọn JTBD, vấn đề cốt lõi và người dùng chính (`Seller` / `Buyer`).]

## Tài liệu trong thư mục này

- **[`product-spec.md`](product-spec.md):** Đặc tả sản phẩm chính thức (JTBD, Main userflow, Screen steps, **Quyết định nghiệp vụ đã chốt (PO Decisions)** và Câu hỏi mở).
- **[`working-notes.md`](working-notes.md):** Ghi chú làm việc, bằng chứng khảo sát, câu hỏi và các điểm cần chốt.
- **[`prototype.md`](prototype.md):** Đường dẫn, phạm vi mô phỏng, nhánh code trong `FE-build` / `BE-build` và kết quả review.
- **[`FEATURE-MAP.md`](../../FEATURE-MAP.md):** Bản đồ tính năng toàn sản phẩm (luôn giữ đồng bộ 1:1 với thư mục này).
