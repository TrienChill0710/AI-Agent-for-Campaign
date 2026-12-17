# Quy tắc nghiệp vụ — Customization trên Storefront

> **Status:** `ready-for-dev`
>
> **Đặc tả chính:** [Hành trình Customization](product-spec.md).

Tài liệu mô tả nghiệp vụ trong Storefront Widget: Customize Options và ảnh Live Preview có personalization. Ảnh sản phẩm không có personalization giữ nguyên.

## 1. Nhận biết Customization

Buyer cần nhận biết phần nội dung mình có thể thay đổi trên sản phẩm và bắt đầu cung cấp thông tin. Các cách gọi trong thiết kế đều phục vụ cùng mục đích: **Customization**.

Tên gọi hoặc hình thức thể hiện không làm phát sinh Customize Option mới, không thay đổi điều kiện nhập và không thay đổi dữ liệu đặt hàng.

## 2. Nội dung hợp lệ

**Bắt buộc:** điều kiện phải cung cấp nội dung thuộc từng Customize Option. Phản hồi của widget khi Buyer chưa đáp ứng cần được chốt theo [product spec](product-spec.md#6-decisions).

**Giới hạn nhập:** áp dụng giới hạn của chính Customize Option. Số ký tự mẫu trong thiết kế không phải giới hạn chung.

**Hướng dẫn:** giải thích cách cung cấp nội dung phù hợp với Customize Option. Hướng dẫn không tự bổ sung hoặc thay thế điều kiện hợp lệ.

**Dữ liệu mẫu:** tên, giá, phụ phí và lựa chọn minh họa không phải danh mục hay chính sách giá của cửa hàng.

## 3. Lựa chọn có hiệu lực

Buyer chọn nội dung từ các phương án như hình ảnh, kiểu chữ hoặc số lượng chủ thể. Lựa chọn hiện tại cần được nhận biết và phản ánh đúng trên ảnh Live Preview có personalization khi có liên kết thiết kế.

**Swatch Tooltip:** nội dung bổ sung, nếu có, thuộc từng lựa chọn cụ thể. Không dùng một nội dung chung để thay thế ý nghĩa riêng của các swatch.

**Lựa chọn tạm:** xem một phương án chưa đủ để kết luận Buyer đã chọn phương án đó. Thiết kế chưa xác lập các quy tắc chọn tự động từ thao tác xem.

## 4. Conditional Logic

Customize Options thuộc Option Set của Campaign. Conditional Logic xác định Customize Option nào được hiển thị hoặc ẩn theo lựa chọn của Buyer.

**Custom option** là điều kiện trong Conditional Logic; không trở thành nội dung in. Quy tắc xử lý dữ liệu của Customize Option khi điều kiện không còn thỏa cần đối chiếu nguồn Option Set, không tự suy ra từ cách trình bày.

Danh sách Customize Options phía Buyer là danh sách phẳng theo quyết định PO đã có. Cách nhóm nội dung để Seller quản lý không tự tạo thêm cấp lựa chọn cho Buyer.

## 5. Khôi phục lựa chọn

Trong cùng lần Customization:

- **Theo Layout:** quay lại Layout trước thì khôi phục nội dung riêng của Layout đó.
- **Theo Collection:** quay lại Collection trước thì khôi phục lựa chọn riêng của Collection đó.
- **Theo Shared Layer:** giữ cùng giá trị giữa các Layout có liên kết.

Các quy tắc này không mặc định bao phủ tải lại trang hoặc phiên mua hàng khác. **Bắt đầu lại** là nghiệp vụ riêng, chưa chốt phạm vi dữ liệu bị đặt lại.

## 6. Xác nhận chỉnh ảnh

**Chỉnh ảnh** thay đổi cách ảnh cá nhân xuất hiện trên sản phẩm. **Xác nhận chỉnh sửa** cần được phân biệt với việc nội dung nhập/chọn cập nhật trực tiếp trong quá trình Customization.

**Thay ảnh**, **loại bỏ ảnh** và **rời chỉnh sửa chưa xác nhận** có thể ảnh hưởng đến nội dung Buyer đang hoàn thiện; cần chốt cách giữ/khôi phục trước khi nghiệm thu. Không mặc định mọi thao tác đều xác nhận hoặc đều hủy thay đổi.

**Kiểm tra chi tiết** chỉ phục vụ Live Preview; cần phân biệt với thay đổi bố cục ảnh dùng cho Customization.

## 7. Dữ liệu Customization và Live Preview

Widget duy trì giá trị Customize Option có hiệu lực và ảnh Live Preview tương ứng. Chỉ ảnh có personalization được cập nhật; các ảnh sản phẩm còn lại giữ nguyên.

Theo quy tắc dữ liệu đã chốt, chỉ dữ liệu của Layout Buyer chọn mua tham gia Order/Printfile. Nội dung Layout khác được giữ tạm để Buyer khôi phục trong cùng lần Customization. Đây là ranh giới dữ liệu với các luồng riêng, không mở rộng widget sang nghiệp vụ mua hàng.

Phản hồi khi nội dung chưa hợp lệ hoặc ảnh còn xử lý là các câu hỏi mở tại [product spec](product-spec.md#6-decisions).

## Nguồn nghiệp vụ

- [Glossary](../../../../CONTEXT.md), [Domain Model](../../../../DOMAIN-MODEL.md).
- [Campaign Option Set](../../../campaign/step3-option-set/product-spec.md).
- [Quyết định PO về Storefront](../../../../BACKLOG/batch-01-full-luong-chinh/storefront-tuong-tac-va-cai-dat.md).
- [Nguồn thiết kế và giới hạn kiểm chứng](source-review.md).
