# Working notes — MakeIt AI-assisted Campaign Setup

> Ghi chú nguồn và câu hỏi cho discovery. Nội dung ở đây không tự biến thành quyết định sản phẩm.

## Bối cảnh và nguồn

| Ngày | Nội dung | Loại | Nguồn |
|---|---|---|---|
| 02/11/2026 | Quy trình hiện tại của seller gồm dựng project/artboard, đưa artwork gốc làm ảnh tham chiếu, thêm và căn từng element, rồi nhân bản/điều chỉnh layout. Việc sắp xếp thủ công có thể kéo dài nhiều giờ; một artwork có thể cần nhiều layout. | Bằng chứng trong buổi trao đổi | [Granola — MakeIt AI tool - Layout arrangement, personalization, và AI automation workflow](https://notes.granola.ai/d/80c2bdb9-643c-46c0-96ed-e6dc9579f222) |
| 02/11/2026 | Ba luồng AI được mô tả: phân tích và dựng layout; gợi ý cấu hình personalization; tạo layout variants theo số layout/đối tượng và reference nếu có. | Hướng sản phẩm được thảo luận; cần xác nhận scope | Cùng biên bản Granola ở trên |
| 02/11/2026 | Human review xuất hiện trong các luồng: xác nhận phân tích trước khi build; xác nhận trước khi chạy personalization; review và sửa output sau khi chạy. | Hướng trải nghiệm được thảo luận; cần xác nhận scope | Cùng biên bản Granola ở trên |
| 02/11/2026 | Hướng eval: bắt đầu bằng khoảng 10 mẫu ngẫu nhiên để rút lỗi và tiêu chí; sau đó chấm tiêu chí nghiệp vụ cùng thang định tính 1–5, có ngưỡng chấp nhận; chạy lại khi đổi giải pháp hoặc dataset, không theo lịch tuần cố định. | Quy trình được đồng thuận trong buổi trao đổi; ngưỡng cụ thể còn mở | Cùng biên bản Granola ở trên |
| 02/11/2026 | `PRODUCT.md` trong repo ghi các AI workflow là input khám phá chưa được duyệt thành scope hoặc build authorization. Granola tóm tắt một số hướng là đã đồng thuận ở mức định hướng. | Mâu thuẫn về trạng thái phê duyệt; giữ Draft cho tới khi PO xác nhận | [PRODUCT.md](../../../PRODUCT.md) và biên bản Granola ở trên |
| 02/11/2026 | Tài sản trong buổi demo được dùng theo nghĩa rộng (clip art, vector/SVG, font, pattern, màu); hệ thống phân cấp và quy tắc Collection cho mọi loại asset chưa thống nhất với glossary hiện tại. | Câu hỏi mô hình miền | [CONTEXT.md](../../../CONTEXT.md) và biên bản Granola ở trên |
| 04/11/2026 (ngày đọc; chưa xác minh ngày gửi) | Trong MakeIt AI, Thanh Nga chia sẻ bảng eval minh họa remove background và đề nghị góp ý; Viết Anh phản hồi sẽ xem. Tin gọi phạm vi là “F”, chưa xác định có áp dụng cho các node MakeIt trong discovery này hay không. Chỉ là nguồn tham khảo cần đối chiếu, không phải rubric/ngưỡng đạt đã duyệt. | Đầu vào chưa rõ phạm vi | Telegram MakeIt AI (`-5324268233`), tin 1489468–1489474, 1489560; [bảng eval](https://docs.google.com/spreadsheets/d/120FfydDY9BGEPlP1HNNVVHb1xhzoJeUCPy8zcm8sKk0/edit?gid=0#gid=0). Chỉ đọc tin hiển thị; chưa mở bảng hoặc xác minh lịch sử liên tục. |

## Ý tưởng và đề xuất

| Ngày | Nội dung | Loại | Nguồn |
|---|---|---|---|
| 03/11/2026 | Gom các luồng AI liên quan đến thiết lập campaign thành một discovery để định nghĩa trước business goal, human review và cách đánh giá; chưa gán roadmap hoặc deadline. | Đề xuất | Ann, từ biên bản Granola và Product context |
| 03/11/2026 | Thứ tự khám phá đề xuất: làm rõ input/output và eval trước; sau đó thử Build layout; tiếp theo Personalization setup; cuối cùng Layout variants/Shared Layer vì phụ thuộc vào các layout và quan hệ element đã có. Đây không phải thứ tự đã được duyệt. | Đề xuất | Ann |

## Câu hỏi và mâu thuẫn cần chốt

| Câu hỏi | Bối cảnh / nguồn | Người cần chốt |
|---|---|---|
| Các luồng trong spec mới dừng ở mức định hướng hay được duyệt để bắt đầu Design Discovery? | `PRODUCT.md` nói chưa duyệt scope; biên bản nói đã đồng thuận về hướng tổng thể. | Hoàng Anh / PO |
| Luồng nào là ưu tiên đầu tiên: Build layout, Personalization setup hay Layout variants? | Chưa có thứ tự hoặc scope v1 được xác nhận. | Hoàng Anh / PO |
| Tên chính thức là Shared Layer hay Shell Layer, và dữ liệu nào phải đồng bộ giữa layout trong khi vị trí thiết kế vẫn khác được? | Tên gọi và quy tắc liên kết cần thống nhất với Artwork/Option Set domain model. | Hoàng Anh / PO cùng BA/Design |
| Bộ eval sẽ dùng sample nào, ai duyệt rubric và ngưỡng đạt tối thiểu là bao nhiêu? | Biên bản thống nhất cách hình thành tiêu chí, chưa chốt ngưỡng/owner. | PO, Design, QA và AI/Engineering |

## Quyết định đã xác nhận

Chưa ghi nhận quyết định phê duyệt scope hoặc build cho discovery này. Human review và eval framework được ghi là hướng đã thảo luận trong cuộc họp, chờ PO xác nhận trạng thái sản phẩm.
