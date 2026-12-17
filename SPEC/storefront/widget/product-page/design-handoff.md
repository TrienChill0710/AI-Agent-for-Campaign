# Design Handoff — Customization trên Storefront

> **Status:** `ready-for-dev`
>
> **Tình trạng:** cần PO/Designer chốt các điểm mở trước khi nghiệm thu nghiệp vụ phụ thuộc.

## Kết quả cần đạt

Buyer thực hiện Customization qua Customize Options và kiểm tra kết quả trên ảnh Live Preview có personalization trên Mobile/Desktop. Những ảnh sản phẩm không có personalization giữ nguyên.

Phạm vi bàn giao chỉ gồm Storefront Widget; chọn Product Base/Shopify Variant và nghiệp vụ mua hàng thuộc Shopify.

## Tài liệu đầu vào

- [Product spec](product-spec.md): hành trình, khả năng, quy tắc dữ liệu và tiêu chí nghiệm thu.
- [Quy tắc Customization](component-behavior.md): nội dung hợp lệ, lựa chọn, khôi phục và xác nhận chỉnh ảnh.
- [Nguồn và phạm vi kiểm chứng](source-review.md).

## Quyết định cần chốt

| Nghiệp vụ | Kết luận cần có |
|---|---|
| **Live Preview** | Cách kiểm tra chi tiết, tạm ngừng xem, quay lại và tiếp tục Customization trên ảnh có personalization |
| **Bắt đầu lại** | Nội dung nào bị đặt lại và phạm vi khôi phục |
| **Chỉnh ảnh** | Thời điểm xác nhận; hệ quả của thay/xóa ảnh và rời khi chưa xác nhận |
| **Chất lượng ảnh** | Điều kiện cảnh báo, khả năng tiếp tục và cách xử lý khi không thể tăng chất lượng |
| **Xử lý AI** | Phân biệt AI style/enhance/upscale; điều kiện áp dụng, hủy/thử lại và kết quả |
| **Ngày** | Ý nghĩa ngày, định dạng và phạm vi hợp lệ |
| **Bài hát** | Nguồn lựa chọn, phân biệt bài, dữ liệu được giữ, không tìm thấy và tìm kiếm thất bại |
| **Nội dung chưa hợp lệ** | Widget phản hồi thế nào khi thiếu giá trị bắt buộc, nội dung vượt giới hạn hoặc ảnh còn xử lý |
| **Tiếp tục phiên** | Phạm vi khôi phục sau tải lại trang hoặc sang phiên khác |

## Điều kiện bàn giao

- Mỗi nghiệp vụ có điều kiện bắt đầu, kết quả và cách tiếp tục khi chưa thành công.
- Phân biệt ảnh có personalization với ảnh sản phẩm giữ nguyên; thay đổi Live Preview chỉ áp dụng cho nội dung personalization có liên kết thiết kế.
- Khả năng hoàn tất được chứng minh trên cả Mobile và Desktop, đặc biệt khi Buyer đang nhập hoặc chỉnh ảnh.
- Các quyết định Layout, Shared Layer, Collection và dữ liệu Customization được bảo toàn.
- Quyết định đã chốt được ghi inline trong product spec; câu hỏi còn mở có ranh giới rõ.
- Dùng [Engineering Handoff](engineering-handoff.md) riêng để đối chiếu kết quả triển khai.
