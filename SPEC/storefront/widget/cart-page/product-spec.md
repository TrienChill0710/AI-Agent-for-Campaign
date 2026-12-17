# Đặc tả sản phẩm — Storefront Widget: Cart Page Personalization Editing

- **Tính năng:** Chỉnh sửa Personalization trong giỏ hàng (`6.2.2` trong [FEATURE-MAP.md](../../../../FEATURE-MAP.md))
- **Đối tượng sử dụng:** Buyer (xem lại và chỉnh sửa cá nhân hóa trực tiếp trên trang giỏ hàng Shopify, hỗ trợ cả khách chưa đăng nhập)
- **Trạng thái:** `ready-for-dev`
- **Cập nhật:** 2026-12-05
- **Thiết kế Figma:** [Storefront Settings — Cart page](https://www.figma.com/design/3XuvY9tydmlYj0jpKh8x1n/Storefront-Settings)

## 1. Overview

Cart Page Personalization Editing là trải nghiệm phía Buyer trên trang giỏ hàng Shopify thực tế, được kích hoạt và điều khiển trực tiếp từ [6.1.2 Thiết lập Cart Page](../../settings/cart-page/product-spec.md). Khi tính năng được bật và điểm gắn nút hợp lệ trên theme cửa hàng, mỗi dòng sản phẩm cá nhân hóa hợp lệ của MakeIt trên trang giỏ hàng sẽ hiển thị nút chỉnh sửa để Buyer mở lại đầy đủ lựa chọn đã nhập, sửa kèm Live Preview và lưu cập nhật ngay tại chỗ.

Trải nghiệm chỉnh sửa tại giỏ hàng bảo đảm 3 nguyên tắc cốt lõi:
- **Khôi phục nguyên vẹn và đối chiếu Campaign mới nhất:** mở lại đầy đủ bố cục, chữ, hình chọn, ảnh tải lên kèm trạng thái căn chỉnh, đồng thời kiểm tra với cấu hình Campaign hiện hành mà không tự ghi đè dữ liệu của Buyer bằng mặc định mới.
- **Thống nhất 100% quy tắc với trang sản phẩm:** dùng chung bộ quy tắc kiểm tra hợp lệ, điều kiện ẩn/hiện (giữ tạm giá trị trong phiên) và Live Preview như trên Product Page Widget.
- **Cập nhật tại chỗ an toàn có khôi phục:** lưu đè trực tiếp vào dòng giỏ hàng hiện có mà vẫn giữ nguyên số lượng, mã giảm giá và vị trí dòng hàng, đồng bộ phiên bản dữ liệu mới sang đơn hàng và Printfile.

**Phạm vi triển khai:**
- [x] Nhận diện đúng dòng sản phẩm MakeIt đủ điều kiện trên trang giỏ hàng Shopify (không gắn lên sản phẩm Shopify thường, không áp dụng Cart Drawer hay Checkout), hỗ trợ khách chưa đăng nhập với xác thực phiên giỏ hàng an toàn.
- [x] Mở khung chỉnh sửa đúng định dạng thiết bị đã cấu hình (Modal trên máy tính; Modal mặc định hoặc Bottom sheet trên điện thoại) với trạng thái cá nhân hóa và căn chỉnh ảnh được khôi phục đầy đủ.
- [x] Đối chiếu cấu hình Campaign mới nhất lúc mở và trước khi lưu, chạy cùng bộ Validation và Conditional Logic với trang sản phẩm, có ảnh Product Media dự phòng nếu Preview tạm lỗi.
- [x] Lưu cập nhật dòng hàng tại chỗ theo cơ chế tuần tự có kiểm chứng lại trạng thái giỏ hàng (ordered commit with recovery), xử lý xung đột chỉnh sửa đồng thời ở nhiều tab và lỗi mạng an toàn.

## 2. Context & Usecases

Buyer rất hay nhận ra lỗi gõ sai chính tả tên, chọn nhầm ngày kỷ niệm hoặc muốn đổi một chi tiết hình ảnh ngay tại màn hình kiểm tra giỏ hàng trước khi thanh toán. Đặc biệt với phần lớn Buyer mua sắm trên điện thoại, việc phải quay lại trang sản phẩm để nhập lại toàn bộ các trường từ đầu rồi xóa dòng hàng cũ gây trải nghiệm nặng nề và trực tiếp làm tăng tỷ lệ bỏ giỏ hàng.

Các tình huống sử dụng chính:
- **Sửa nhanh nội dung cá nhân hóa ngay tại dòng hàng trong giỏ:** Buyer bấm nút chỉnh sửa cạnh sản phẩm MakeIt trong giỏ, mở cửa sổ chỉnh sửa có sẵn toàn bộ chữ, mẫu chọn và ảnh đã tải trước đó, sửa lỗi chính tả, kiểm tra lại trên Live Preview rồi bấm lưu để cập nhật trực tiếp dòng hàng.
- **Xử lý minh bạch khi Campaign vừa thay đổi sau lúc thêm vào giỏ:** Nếu Seller vừa bổ sung thêm một trường bắt buộc mới hoặc loại bỏ một lựa chọn cũ trên Campaign, hệ thống vẫn giữ nguyên mọi giá trị hợp lệ Buyer đã nhập và đánh dấu rõ trường cần bổ sung trước khi cho phép lưu.
- **Xử lý an toàn khi ảnh cũ mất quyền truy cập hoặc giỏ hàng bị sửa ở tab khác:** Nếu tệp ảnh cũ không còn truy cập được, trình chỉnh sửa vẫn mở và yêu cầu tải lại ảnh mới (giữ nguyên dòng hàng cũ tới khi lưu thành công); nếu dòng hàng đã bị sửa sang phiên bản mới ở tab khác, hệ thống báo xung đột để tải lại bản mới thay vì ghi đè mù.

## 3. Expected Results

Sau khi triển khai Cart Page Personalization Editing, Buyer và Seller đạt được:
- **Giảm bỏ giỏ hàng nhờ sửa sai sót chỉ trong vài giây:**
  - **Không phải nhập lại từ đầu:** khôi phục đầy đủ toàn bộ lựa chọn và thao tác căn chỉnh ảnh đã thực hiện trên trang sản phẩm.
  - **Giữ nguyên ngữ cảnh giỏ hàng:** cập nhật trực tiếp dòng hàng hiện có, giữ nguyên số lượng, mã giảm giá, thuộc tính từ ứng dụng khác và vị trí dòng hàng mà không tạo dòng trùng lặp.
- **Bảo toàn tính toàn vẹn dữ liệu tới khâu thanh toán và sản xuất:**
  - **Đồng bộ tuyệt đối với Printfile:** ảnh thu nhỏ, tóm tắt tùy chọn và tham chiếu dữ liệu cá nhân hóa đều trỏ về phiên bản mới nhất sau khi lưu.
  - **Không làm hỏng trải nghiệm khi sự cố xảy ra:** lỗi dựng hình Preview tự fallback sang ảnh sản phẩm mà không chặn lưu; lỗi mạng giữ nguyên bản nháp để Buyer thử lại an toàn.

## 4. Userflows

### 4.1 Luồng Buyer chỉnh sửa cá nhân hóa trực tiếp tại trang giỏ hàng

| Mở trình chỉnh sửa & cập nhật trực tiếp dòng sản phẩm tại trang giỏ hàng |
|---|
| ![Tham chiếu Buyer bấm Edit personalization mở trình chỉnh sửa kèm Live Preview tại trang giỏ hàng](images/01-cart-buyer-edit-reference.png) |
| Từ dòng sản phẩm MakeIt hợp lệ trên trang giỏ hàng Shopify, Buyer bấm nút `Edit personalization` (nhãn và vị trí lấy từ [6.1.2 Thiết lập Cart Page](../../settings/cart-page/product-spec.md)) → mở `Modal` (Desktop/Mobile) hoặc `Bottom sheet` (Mobile) với đầy đủ lựa chọn và ảnh đã khôi phục → chỉnh sửa kèm Live Preview → bấm `Save changes` cập nhật dòng hàng tại chỗ, đóng cửa sổ và trả tiêu điểm (`focus`) về đúng nút chỉnh sửa vừa bấm. |

## 5. Business Rules & Data

### 5.1 Điều kiện hiển thị nút (`Eligibility`), bảo mật khách vãng lai và khôi phục trạng thái
- **Điều kiện hiển thị nút `Edit personalization`:** chỉ gắn nút khi thỏa đồng thời: dòng hàng có mã tham chiếu MakeIt hợp lệ, tính năng trên tab `Cart page` đang bật với điểm gắn hợp lệ, Campaign đang ở trạng thái mở bán và dữ liệu lõi khôi phục an toàn. Sản phẩm Shopify thông thường hoặc Campaign đã ngừng bán/xóa không hiển thị nút.
- **Phạm vi dữ liệu chỉnh sửa:** chỉ chỉnh `Customize Options` của MakeIt (không chỉnh `Shopify Variant`, `Product Base` hay giá bán); chỉ hỗ trợ trang giỏ hàng chính thức của Shopify (không áp dụng Cart Drawer, Checkout hay sửa sau thanh toán).
- **Bảo mật cho khách chưa đăng nhập (`Guest buyer`):** không yêu cầu đăng nhập tài khoản khách hàng; mọi thao tác đọc/ghi bắt buộc xác thực theo cửa hàng, phiên giỏ hàng hiện tại và mã tham chiếu không thể đoán trước (`opaque reference`). Dữ liệu cá nhân hóa gốc và tệp tải lên lưu phía MakeIt (không lưu toàn bộ JSON hay đường dẫn nội bộ dài hạn trong `line item properties` của Shopify).
- **Khôi phục trạng thái (`Restored state`):** khôi phục đầy đủ `Layout`, văn bản, lựa chọn danh sách/mẫu, ảnh tải lên kèm trạng thái `zoom`, `rotate`, `move`, `crop` và bản xem trước. Nếu ảnh cũ bị mất quyền truy cập nhưng dữ liệu lõi an toàn, trình chỉnh sửa vẫn mở và đánh dấu vùng tải ảnh cần tải lại trước khi lưu (ảnh cũ và dòng giỏ hàng giữ nguyên cho tới khi lưu thành công).

### 5.2 Đối chiếu Campaign mới nhất, kiểm tra hợp lệ và điều kiện ẩn/hiện
- **Đối chiếu Campaign (`Reconciliation`):** kiểm tra theo cấu hình Campaign hiện hành lúc mở và ngay trước khi lưu:
  - Tùy chọn/giá trị cũ còn hợp lệ: **giữ nguyên dữ liệu Buyer đã nhập**, tuyệt đối không tự thay bằng giá trị mặc định mới.
  - Giá trị cũ không còn hợp lệ hoặc Campaign thêm trường bắt buộc mới: giữ bản nháp mở, đánh dấu rõ trường cần xử lý và khóa `Save changes` cho tới khi hợp lệ.
  - Campaign bị tạm ngưng/xóa khi trình chỉnh sửa đang mở: chặn lưu, giữ dòng hàng cũ và giải thích rõ cho Buyer.
- **Đồng bộ quy tắc `Validation` và `Option Conditional` với [6.2.1 Product Page Widget](../product-page/product-spec.md):**
  - Khi một lựa chọn làm ẩn tùy chọn phụ thuộc đang có dữ liệu: ẩn tùy chọn đó, bỏ qua kiểm tra `Required`, trả thuộc tính Artwork về mặc định nếu không còn tùy chọn hiệu lực và **giữ tạm giá trị trong cùng phiên chỉnh sửa** để tự khôi phục nếu tùy chọn hiện lại (không bật popup cảnh báo xóa); các giá trị thuộc tùy chọn đang ẩn sẽ không được ghi nhận khi Buyer bấm `Save changes`.
- **Khung Preview & phương án dự phòng:** hiển thị `Personalization Preview` đầu tiên, tiếp theo là `Shopify Product Media`; hiển thị `"Loading preview"` khi đang dựng hình. Nếu dựng hình Preview thất bại, tự động hiển thị ảnh `Product Media` đầu tiên kèm nút `Retry preview` và **không chặn nút `Save changes`** khi dữ liệu tùy chọn hợp lệ.

### 5.3 Trạng thái nút lưu, cập nhật tại chỗ và xử lý xung đột
- **Trạng thái `Save changes` & rời chưa lưu:**
  - Khóa `Save changes` khi chưa có thay đổi, dữ liệu không hợp lệ, đang kiểm tra/đang lưu hoặc mất kết nối mạng; chỉ bật khi có thay đổi hợp lệ.
  - Khi có thay đổi chưa lưu mà Buyer bấm đóng, hủy hoặc quay lại, bật hộp thoại xác nhận hủy thay đổi (không tự lưu nháp).
- **Cập nhật tại chỗ có khôi phục (`Ordered Commit with Recovery`):**
  - Khi lưu thành công: tạo phiên bản cá nhân hóa mới, cập nhật trực tiếp dòng hàng hiện có trên giỏ hàng Shopify (giữ nguyên `quantity` và áp dụng cho toàn bộ `quantity` của dòng đó, bảo toàn các `line item properties` thuộc theme/ứng dụng khác, giữ mã giảm giá và vị trí dòng hàng; không xóa đi thêm lại tạo dòng trùng), đồng bộ ảnh thu nhỏ, tóm tắt tùy chọn, dữ liệu đơn hàng và Printfile rồi đóng khung và trả tiêu điểm (`focus`) về nút chỉnh sửa của dòng vừa sửa.
  - Chỉ dùng tải lại toàn trang (`full-page reload`) làm phương án dự phòng khi theme không hỗ trợ cập nhật vùng giao diện động.
- **Xung đột đa tab & lỗi mạng:**
  - Trước khi lưu luôn đọc lại giỏ hàng mới nhất: nếu dòng hàng đã có phiên bản mới hơn từ tab khác thì báo xung đột và yêu cầu tải bản mới (không ghi đè mù); nếu dòng hàng đã bị xóa khỏi giỏ thì đóng khung về trang giỏ hàng và thông báo rõ (không tự tạo lại dòng hàng).
  - Nếu lưu lỗi hoặc quá thời gian chờ: giữ nguyên cửa sổ và toàn bộ bản nháp kèm nút `Retry` (kiểm tra lại giỏ hàng trước khi gửi lại để tránh gửi trùng).

## 6. Decisions

| Chủ đề | Quyết định |
|---|---|
| Bề mặt & phạm vi chỉnh sửa | Chỉ áp dụng cho trang giỏ hàng chính thức của Shopify và chỉ chỉnh `Customize Options` (không gồm Cart Drawer, Checkout, post-checkout hay đổi Shopify Variant). |
| Hành vi `Condition` khi ẩn tùy chọn phụ thuộc (`05/12/2026`) | Đồng bộ nhất quán với Option Set và Product Page Widget: giữ tạm giá trị trong cùng phiên chỉnh sửa để tự khôi phục khi tùy chọn hiện lại (không hiện popup cảnh báo xóa), chỉ loại bỏ giá trị bị ẩn khi bấm `Save changes`. |
| Cập nhật dòng hàng tại chỗ | Dùng cơ chế cập nhật tuần tự có kiểm chứng lại giỏ hàng (`ordered commit with recovery`), giữ nguyên số lượng và mã giảm giá; chỉ tải lại toàn trang khi theme không hỗ trợ cập nhật vùng động. |
| Fallback khi Preview lỗi | Hiển thị ảnh `Product Media` đầu tiên kèm nút `Retry preview` và không chặn `Save changes` khi dữ liệu tùy chọn hợp lệ. |

## 7. References

- **Tài liệu bổ trợ trong thư mục:** [Quy tắc nghiệp vụ & ma trận xử lý lỗi](business-rules-and-buyer-flow.md) · [Design Handoff](design-handoff.md) · [Prototype Notes](prototype.md) · [Nghiên cứu khả thi Shopify Cart](research/shopify-cart-feasibility.md)
- **Tài liệu cùng mảng Widget:** [6.2 Tổng quan Storefront Widget](../overview.md) · [6.2.1 Product Page Widget & Live Preview](../product-page/product-spec.md)
- **Mảng cấu hình đối ứng trên Admin:** [6.1.2 Thiết lập Cart Page](../../settings/cart-page/product-spec.md)
- **Tài liệu liên quan:** [Step 3: Setup Option Sets](../../../campaign/step3-option-set/product-spec.md) · [Quản lý đơn hàng & Printfile](../../../orders/product-spec.md) · [FEATURE-MAP.md](../../../../FEATURE-MAP.md)
