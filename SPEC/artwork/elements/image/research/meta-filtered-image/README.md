# Meta Filtered Image — Đã dừng (`SPEC/artwork/elements/image/research/meta-filtered-image/`)

> **Trạng thái:** `Cancelled` (Đã hủy theo quyết định của PO ngày 15/09/2026 để chuyển hướng sang nền tảng [Personalization Plugins](../../../../personalization-plugins/product-spec.md) và hướng `Image Placeholder + AI Filter`).

## 1. Mục tiêu Khám phá Ban đầu (Original Discovery Goal)

Xác định cách hoạt động của **Meta Filtered Image** xuyên suốt Artwork Editor và Storefront Widget, giúp Seller cấu hình một phần tử ảnh có áp dụng bộ lọc AI và cho phép Buyer tải ảnh lên, áp dụng bộ lọc đã cấu hình, xem kết quả trực tiếp trên Live Preview và xuất đúng kết quả ra Printfile.

## 2. Bối cảnh & Câu hỏi Nghiên cứu Ban đầu (Background)

MakeIt cho phép Seller xây dựng **Artwork** (tệp thiết kế nguồn chứa Layouts và các công cụ cá nhân hóa) và tự động sinh bộ **Option Set** hiển thị cho Buyer. Các nghiên cứu ban đầu xác định **Meta Filtered Image** là một loại phần tử của Customily liên kết với tùy chọn **Image Upload** và áp dụng bộ lọc AI trước khi hiển thị. Những câu hỏi từng đặt ra trong giai đoạn khám phá gồm:

- Bộ lọc do Seller cố định sẵn, do Buyer tự chọn, hay kết hợp cả hai?
- Số lượng bộ lọc được cung cấp và có bộ lọc mặc định hay không?
- Cách ánh xạ phần tử sang `Customize Option` trong bộ `Option Set` tự động sinh?
- Trạng thái hiển thị cho Buyer trước khi tải ảnh, trong lúc xử lý AI, sau khi chọn bộ lọc và khi gặp lỗi?
- Kết quả nào được dùng cho Printfile so với Live Preview?
- Các định dạng ảnh, kích thước và ngưỡng chất lượng được hỗ trợ?

## 3. Lý do Dừng Hướng Tiếp cận (Cancellation Record)

Kết quả nghiên cứu đối thủ tại [`research/RESEARCH-meta-filtered-image-competitor.md`](research/RESEARCH-meta-filtered-image-competitor.md) cho thấy bản thân Customily đã thay thế phần tử **Meta Filtered Image** độc lập (chỉ hoạt động giới hạn với OpenAI) và khuyến nghị sử dụng **Image Placeholder kết hợp với AI Filters**.

Do đó, MakeIt quyết định **dừng phát triển phần tử Meta Filtered Image riêng lẻ**, chuyển hướng sang tích hợp khả năng lọc/biến đổi ảnh AI trực tiếp trên luồng `Image Placeholder` và kiến trúc [Personalization Plugins](../../../../personalization-plugins/product-spec.md). Toàn bộ hồ sơ nghiên cứu dưới đây được lưu trữ làm tư liệu đầu vào cho hướng đi mới.

## 4. Tài liệu Lưu trữ Tham khảo (Archived Research Artifacts)

- [Nghiên cứu đối thủ (`research/RESEARCH-meta-filtered-image-competitor.md`)](research/RESEARCH-meta-filtered-image-competitor.md)
- [Workbook phân tích (`research/WORKBOOK-meta-filtered-image-competitor-research.md`)](research/WORKBOOK-meta-filtered-image-competitor-research.md)
- Tham chiếu liên quan:
  - [`../../../../store-setup/general-settings/research/RESEARCH-customily-personalize-option-settings.md`](../../../../../store-setup/general-settings/research/RESEARCH-customily-personalize-option-settings.md)
  - [`../../../vector/research/RESEARCH-customily-auto-option-generation.md`](../../../vector/research/RESEARCH-customily-auto-option-generation.md)
  - [`../../../../../CONTEXT.md`](../../../../../../CONTEXT.md)
