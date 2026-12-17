# Engineering Handoff — Storefront Widget

> **Status:** `ready-for-dev`
>
> **Tình trạng:** bàn giao kết quả nghiệp vụ cần triển khai; phụ thuộc các quyết định còn mở trong [Design Handoff](design-handoff.md).

## Kết quả đầu cuối

Storefront Widget được gắn vào trang sản phẩm Shopify. Buyer thực hiện Customization qua Customize Options và kiểm tra kết quả trên ảnh Live Preview có personalization.

Widget chỉ tác động đến hai phần này. Các ảnh sản phẩm không có personalization giữ nguyên. Chọn Product Base/Shopify Variant, thông tin thương mại và luồng mua hàng thuộc Shopify.

## Quy tắc cần bảo toàn

- Customize Options thuộc Option Set của Campaign; chọn Layout, nếu có, là một Customize Option.
- Live Preview phản ánh dữ liệu Customization có liên kết thiết kế, chỉ trên ảnh có personalization.
- Giữ và khôi phục dữ liệu theo Page/Layout/Collection/Shared Layer đúng [product spec](product-spec.md#6-quy-tắc-dữ-liệu-đã-chốt).
- Custom option là điều kiện trong Conditional Logic, không đưa vào Order/Printfile.
- Dữ liệu của Layout Buyer chọn mua là dữ liệu cung cấp cho các luồng Order/Printfile riêng. Tài liệu này không đặc tả các luồng đó.

## Hợp đồng nghiệp vụ cần hoàn thiện

| Nhóm | Nội dung cần xác nhận trước triển khai phần phụ thuộc |
|---|---|
| **Nguồn Customization** | Campaign, Artwork, Mockup và Option Set tương ứng với widget |
| **Ảnh Preview** | Phân biệt ảnh có personalization với ảnh sản phẩm giữ nguyên; dữ liệu Customization áp dụng cho từng ảnh |
| **Customize Options** | Thông tin bắt buộc, giới hạn và Conditional Logic |
| **Ảnh cá nhân** | Ảnh hợp lệ, xác nhận chỉnh sửa, xử lý chất lượng/AI, hủy/thử lại và khôi phục |
| **Ngày và bài hát** | Dữ liệu hợp lệ, nguồn lựa chọn và kết quả được giữ |
| **Dữ liệu Customization** | Giá trị có hiệu lực, dữ liệu ảnh đã xác nhận và trạng thái đang xử lý/chưa hợp lệ |
| **Tiếp tục Customization** | Dữ liệu được giữ khi gặp lỗi, quay lại lựa chọn hoặc tải lại trang |

## Bằng chứng nghiệm thu

| Tình huống | Kết quả cần chứng minh |
|---|---|
| **Customization** | Giá trị Customize Option, dữ liệu Customization và ảnh Live Preview có personalization nhất quán |
| **Ảnh không có personalization** | Giữ nguyên khi Buyer thay đổi Customize Options |
| **Đổi lựa chọn** | Khôi phục theo Layout/Collection và dùng chung giá trị theo Shared Layer đúng quy tắc |
| **Kiểm tra và chỉnh ảnh** | Phân biệt xem chi tiết với thay đổi ảnh; xác nhận/rời chỉnh sửa theo quyết định đã duyệt |
| **Xử lý ảnh** | Buyer biết kết quả và cách tiếp tục Customization khi xử lý thành công hoặc thất bại |
| **Nội dung chưa hợp lệ** | Widget phản hồi đúng điều kiện của Customize Option và giữ dữ liệu theo quy tắc đã chốt |
| **Gián đoạn** | Lỗi cung cấp nội dung hoặc tìm kiếm có kết quả và cách khôi phục theo quy tắc đã chốt |
| **Thiết bị** | Hoàn tất cùng nghiệp vụ widget trên Mobile/Desktop với dữ liệu Campaign thực |

Chưa có kết quả kiểm thử ứng dụng trong lần cập nhật tài liệu này. Các câu hỏi chưa chốt không được coi là nghiệp vụ đã hoàn tất triển khai.
