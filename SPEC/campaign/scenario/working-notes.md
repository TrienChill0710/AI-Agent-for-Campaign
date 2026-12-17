# Phụ thuộc nguồn khi tích hợp Scenario

Tài liệu tham chiếu cho [Scenario spec](product-spec.md) và [Engineering Handoff](engineering-handoff.md). Quy tắc bàn giao của engine đã nằm trong spec chính; bảng dưới xác định trách nhiệm của nguồn Artwork, capability và các luồng liên quan khi tích hợp.

## 1. Ranh giới của bộ bàn giao

Scenario tạo cấu trúc tối thiểu từ các capability đã được định nghĩa và hỗ trợ. Default, kiểu hiển thị, nguồn lựa chọn và cấu hình phụ chưa có thì giữ trống để Seller setup. Không cần chọn thêm mặc định theo quan điểm MakeIt để triển khai engine.

Thiếu cấu hình khác với chưa biết capability nhận dữ liệu gì, áp lên đâu hoặc chưa có tương tác/render adapter. Trường hợp sau có chẩn đoán riêng tại mục 4.2 spec, không được bỏ qua rồi báo sinh thành công. Tất cả element trong ma trận vẫn được kiểm kê; khi tích hợp từng capability phải xác nhận cấu trúc/tương tác của chính capability đó.

## 2. Nguồn và trách nhiệm tích hợp

| Nguồn | Trách nhiệm tại nguồn | Cách Scenario xử lý |
|---|---|---|
| [Star Map](../../artwork/elements/starmap/product-spec.md) | Khai báo cụm Date + Location, Style, dữ liệu địa điểm và validation/render tương ứng. | Kế thừa dữ liệu/ràng buộc nguồn. Thiếu Date/Location/default/giới hạn bổ sung thì để trống; không tự điền hôm nay/New York hoặc tự giới hạn ngày. |
| [QR](../../artwork/elements/qr-code/product-spec.md) | Cấu trúc link/text, icon/frame và xử lý ảnh hợp lệ. | Tạo đúng capability được bật; không ép URL hoặc tạo logo/URL mẫu. |
| [Word Search](../../artwork/elements/word-search/product-spec.md) | Cấu trúc tags, tập ký tự và khả năng xếp đủ từ theo Grid/Shape, giới hạn đã khai báo. | Giữ tags và ràng buộc nguồn; min/max chưa cấu hình để trống, không tự thêm mức giới hạn của Scenario. |
| [Crossword](../../artwork/elements/crossword/product-spec.md) | Khai báo capability nhập danh sách, validation dành cho Buyer và tương tác/render adapter. | Nhận danh sách theo định nghĩa nguồn đã hỗ trợ. Không tự chuyển cảnh báo Design thành giới hạn cứng hoặc suy validation mới; thiếu định nghĩa/adapter báo capability chưa hỗ trợ. |
| [Word Cloud](../../../BACKLOG/batch-03-artwork-creative-idea/word-cloud.md) | Định nghĩa dữ liệu đầu vào, đích, khả năng được bật và tương tác/render. | Khi nguồn đủ cấu trúc thì dùng contract chung. Không tự chọn đoạn văn/tags, trọng số, font/color/shape; chưa xác định cấu trúc thì báo phụ thuộc nguồn, không giả thành Text Area. |
| [Calendar](../../../BACKLOG/batch-03-artwork-creative-idea/calendar.md) | Định nghĩa kiểu lịch, dữ liệu ngày/label/marker và mapping vào element. | Không tự chọn lịch tháng/năm, ngày hiện tại hoặc kiểu đánh dấu. Dùng capability đã định nghĩa; thiếu cấu trúc/tương tác thì báo rõ phụ thuộc. |
| [Song Selector trong Buyer Widget](../../storefront/widget/product-page/product-spec.md) | Định nghĩa nguồn bài hát, cấu trúc lựa chọn, mapping tới element và tương tác đã tích hợp. | Không tự chọn Spotify, bài hát mặc định hoặc liên kết title/artist/cover/QR từ tên layer. Chỉ dùng các đích được nguồn khai báo; chưa đủ định nghĩa thì báo capability chưa hỗ trợ. |
| [Campaign](../overview.md) và [Option Set Editor](../step3-option-set/product-spec.md) | Quản lý lưu Draft, setup, kiểm tra hợp lệ và Publish theo luồng tương ứng. | Artwork tĩnh có thể vào Start from scratch. Engine không tự đặt số option tối thiểu hoặc điều kiện Publish mới; áp Scenario chỉ đưa bộ đề xuất vào Editor. |

Các phương án mở rộng element không phải default Scenario. Muốn bổ sung một capability, cập nhật spec nguồn và ma trận; các nguyên tắc shared, Collection, dữ liệu thiếu và giới hạn AI của engine được giữ nguyên.

## 3. Việc Engineering xác định trong triển khai

| Phần | Đầu ra Engineering cần xác định |
|---|---|
| Lưu bộ chưa setup xong | Hợp đồng và nơi lưu dữ liệu thiếu kiểu hiển thị/cấu hình; round-trip giữ khác biệt với false, 0 và chuỗi rỗng đã khai báo. DTO hiện tại bắt buộc type cần được xử lý theo Engineering Handoff, không gán type giả. |
| AI | Model, schema request/response và giới hạn tài nguyên phù hợp; một guideline cố định, không nhánh theo độ chắc chắn/fallback, không ép số Scenario. |
| Đồng thời | Nhận diện tác vụ/phiên bản nguồn, phát hiện nguồn đổi khi Apply, bỏ kết quả đến muộn và bảo đảm thay đồ thị nhất quán. |
| Upload/render | Tái dùng chính sách kỹ thuật chung; nếu thiếu thông số cần đo/xác định trước nghiệm thu capability tương ứng. Không lấy 5MB của Initial image làm giới hạn mọi upload. |
| Dữ liệu cũ | Mở lại giữ nguyên dữ liệu và chỉnh sửa; kế hoạch migration nếu thay mô hình lưu, không backfill default mới vào bộ cũ. |

Các lựa chọn kỹ thuật này thuộc Developer/Tech Lead và không thay đổi nghiệp vụ đã bàn giao. Design hiện có của Campaign/Option Set là nguồn giao diện; các trạng thái cần thể hiện và điều kiện chuyển trạng thái nằm trong spec.

## 4. Cách đánh giá hoàn thành

Engine hoàn thành khi xử lý đúng mọi loại đầu vào ở mục 4.2 spec, sinh từ Artwork thật, giữ đúng cấu trúc/giá trị thiếu, AI đúng phạm vi, lưu/mở lại được và vượt qua các phép kiểm chứng trong Engineering Handoff.

Một capability hoàn thành tích hợp khi nguồn, adapter, tương tác và Preview/dữ liệu Printfile của capability đó đã được kiểm chứng. Không đồng nhất hoàn thành engine chung với việc mọi element dự kiến đã có renderer, và không coi UI mẫu là engine đang hoạt động.
