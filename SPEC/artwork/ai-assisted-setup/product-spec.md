# Đặc tả sản phẩm — AI-Assisted Artwork & Layout Setup

- **Tính năng:** AI-Assisted Artwork & Layout Setup (`3.10` trong [FEATURE-MAP.md](../../../FEATURE-MAP.md))
- **Đối tượng sử dụng:** Seller (dựng nhanh bố cục, cấu hình cá nhân hóa và biến thể bố cục trong Artwork Editor)
- **Trạng thái:** `ready-for-dev`
- **Cập nhật:** 2026-12-05

## 1. Overview

AI-Assisted Artwork & Layout Setup là trợ lý AI tích hợp ngay trong ngữ cảnh Artwork Editor, giúp Seller chuyển nhanh thiết kế tham chiếu và kho tài nguyên có sẵn thành bố cục hoàn chỉnh, cấu hình sẵn quyền cá nhân hóa và mở rộng thêm các biến thể bố cục. Trợ lý AI hoạt động theo nguyên tắc **con người kiểm soát hoàn toàn**: mọi bước phân tích và kết quả tạo ra đều ở dạng bản nháp để Seller xem lại, chỉnh sửa và chỉ ghi vào Artwork khi Seller chủ động xác nhận áp dụng.

**Phạm vi triển khai:**
- [x] Khớp và đề xuất các bộ tài nguyên phù hợp từ thư viện của Seller theo ảnh thiết kế tham chiếu.
- [x] Phân tích thiết kế tham chiếu, trình bày kế hoạch để Seller xác nhận rồi tự động dựng bố cục hoàn chỉnh (sắp xếp phần tử, thứ tự lớp và gom nhóm theo nhân vật/đối tượng).
- [x] Đề xuất cấu hình cá nhân hóa cho từng phần tử trong bố cục và cho phép Seller xem lại, bỏ bớt hoặc chỉnh từng tùy chọn trước khi áp dụng.
- [x] Tạo hàng loạt biến thể bố cục theo số lượng nhân vật/đối tượng yêu cầu và gợi ý liên kết các phần tử dùng chung qua `Shared Layer`.
- [x] Thiết lập quy trình đánh giá chất lượng đầu ra nội bộ (bộ mẫu chuẩn, tiêu chí nghiệp vụ và thang điểm chất lượng) làm cơ sở kiểm chứng trước khi mở rộng phạm vi.

## 2. Context & Usecases

Seller POD thường đã chuẩn bị sẵn ảnh thiết kế hoàn chỉnh và bộ tài nguyên (Clipart, Vector, Font, Pattern, Color), nhưng để biến thành sản phẩm cá nhân hóa trên MakeIt họ phải làm thủ công nhiều thao tác lặp lại: hạ độ mờ ảnh tham chiếu, thêm từng phần tử, tìm đúng bộ tài nguyên, căn vị trí, bật cấu hình cá nhân hóa rồi lặp lại cho từng biến thể số lượng người hoặc thú cưng. Với một Artwork nhiều biến thể, công đoạn này có thể tốn nhiều giờ.

Các tình huống sử dụng chính:
- **Dựng nhanh bố cục đầu tiên từ ảnh tham chiếu và kho tài nguyên sẵn có:** Seller đưa ảnh mẫu vào Artwork, để AI tìm các bộ tài nguyên khớp trong thư viện, rà soát lại nhận định số nhân vật/dòng chữ rồi tạo bản nháp bố cục để tinh chỉnh thay vì đặt tay từng lớp.
- **Tự động gợi ý cấu hình cá nhân hóa cho cả bố cục:** Sau khi có đủ phần tử trên bố cục, Seller chạy bước đề xuất cá nhân hóa để AI gắn đúng nguồn bộ sưu tập và kiểu tương tác cho từng phần tử, rồi kiểm tra và bỏ bớt những gợi ý chưa cần thiết.
- **Mở rộng nhanh nhiều biến thể bố cục kèm `Shared Layer`:** Khi cần nhân rộng từ bố cục 1 thú cưng sang 2, 3, 4 thú cưng, Seller khai báo số lượng biến thể và ảnh tham chiếu (nếu có) để AI tạo nhanh các biến thể mới và gợi ý nối các phần tử dùng chung như tiêu đề hoặc phông nền qua `Shared Layer`.

## 3. Expected Results

Sau khi sử dụng AI-Assisted Artwork & Layout Setup, Seller có được:
- **Rút ngắn mạnh thời gian chuyển thiết kế sẵn có thành Artwork cá nhân hóa:**
  - **Tìm tài nguyên đúng ngữ cảnh:** nhận diện nhanh các bộ Clipart, Vector, Font, Pattern, Color phù hợp trong chính thư viện của Seller.
  - **Bố cục chuẩn ngay từ bước nháp:** đúng số đối tượng, thứ tự lớp, tỷ lệ gần sát thiết kế tham chiếu và gom nhóm gọn theo từng nhân vật để dễ chỉnh sửa.
  - **Cấu hình cá nhân hóa đồng bộ:** gắn đúng loại tùy chọn MakeIt hỗ trợ và đúng nguồn thư viện cho từng phần tử.
  - **Mở rộng biến thể không lặp lại thao tác:** tạo nhanh các Layout theo số đối tượng và đề xuất liên kết `Shared Layer` cho phần tử dùng chung.
- **An toàn tuyệt đối cho dữ liệu Artwork đang làm:** mọi kết quả AI đều ở trạng thái nháp cho tới khi Seller bấm áp dụng; có thể chỉnh từng phần hoặc hủy bỏ mà không làm hỏng thiết kế gốc.
- **Cơ sở đo lường chất lượng rõ ràng cho đội ngũ sản phẩm:** bộ tiêu chí đánh giá khách quan giúp xác định mức độ đạt chuẩn của từng luồng AI trước khi đưa vào vận hành rộng rãi.

## 4. Userflows

### 4.1 Vòng đời chuẩn của một tác vụ AI trong Artwork Editor

| Bước 1: Chọn tác vụ & cung cấp đầu vào | Bước 2: Xem và chỉnh kế hoạch (`Plan review`) | Bước 3: Kiểm tra bản nháp & áp dụng (`Result review`) |
|---|---|---|
| Seller chọn một trong 4 tác vụ ngay trong Artwork/Layout đang mở (tìm tài nguyên, dựng bố cục, gợi ý cá nhân hóa, tạo biến thể) và cung cấp ảnh tham chiếu, bộ tài nguyên hoặc chỉ dẫn cần thiết. | Hệ thống phân tích đầu vào và trình bày rõ những gì AI nhận diện (số nhân vật, dòng chữ, tài nguyên dự kiến và các điểm chưa chắc chắn). Seller sửa trực tiếp nhận định sai hoặc yêu cầu phân tích lại trước khi chạy. | AI tạo bản nháp trên Artwork mà chưa ghi đè bản gốc. Seller kiểm tra vị trí, thứ tự lớp, nhóm phần tử, cấu hình cá nhân hóa hoặc liên kết `Shared Layer`, tự chỉnh tay phần cần thiết rồi xác nhận áp dụng (hoặc hủy bỏ). |

### 4.2 Chi tiết 4 luồng hỗ trợ chính

| Luồng | Đầu vào Seller cung cấp | Đề xuất của AI & thao tác xác nhận |
|---|---|---|
| **1. Tìm và khớp tài nguyên (`Asset matching`)** | Artwork/Layout đang mở và ảnh thiết kế tham chiếu. | AI tìm các bộ tài nguyên liên quan trong thư viện của Seller kèm thông tin phân biệt loại và nguồn. Seller chọn bộ muốn ghim vào ngữ cảnh làm việc (AI không tự chèn lên Canvas hay tự gộp nhiều bộ thành bộ mới). |
| **2. Dựng bố cục (`Build layout`)** | Ảnh tham chiếu, bộ tài nguyên đã chọn và chỉ dẫn bổ sung (nếu có). | AI phân tích đối tượng, chữ và số nhân vật cho Seller xác nhận trước, sau đó sắp xếp các phần tử lên bản nháp bố cục và gom nhóm phần tử cùng nhân vật. Seller kiểm tra và xác nhận áp dụng. |
| **3. Gợi ý cá nhân hóa (`Personalization setup`)** | Một bố cục đã có sẵn các phần tử thiết kế. | AI đề xuất thiết lập cá nhân hóa cho từng phần tử (chỉ rõ phần tử nguồn, kiểu tương tác, bộ sưu tập phụ thuộc và ảnh hưởng tới Buyer). Seller bỏ hoặc chỉnh từng đề xuất rồi áp dụng vào Artwork/Option Set. |
| **4. Tạo biến thể bố cục (`Layout variants`)** | Bố cục gốc, số lượng biến thể cần thêm, số đối tượng mỗi biến thể và ảnh tham chiếu (nếu có). | AI xác nhận phần giữ nguyên và phần thay đổi trước khi tạo các biến thể mới, đồng thời gợi ý liên kết phần tử dùng chung qua `Shared Layer`. Seller kiểm tra từng biến thể và bật/tắt liên kết trước khi lưu. |

## 5. Business Rules & Data

### 5.1 Vòng đời trạng thái và nguyên tắc an toàn dữ liệu
- **Chuỗi trạng thái chuẩn của một lần chạy AI:**
  - `Not started` → `Input review` → `Analyzing` → `Plan review` → `Generating` → `Result review` → `Applied`.
  - Từ `Analyzing`, `Generating` hoặc `Result review` có thể chuyển sang `Failed` hoặc `Canceled` (khi gặp lỗi, quá thời gian hoặc Seller hủy); hệ thống giữ lại đầu vào để Seller sửa và thử lại.
- **Bảo toàn dữ liệu gốc:**
  - Mọi kết quả AI luôn tồn tại ở trạng thái nháp cho tới khi Seller xác nhận áp dụng; đóng, hủy hoặc lỗi không bao giờ ghi đè Artwork hiện có.
  - Chặn gửi trùng lặp yêu cầu khi hệ thống đang ở trạng thái `Analyzing` hoặc `Generating`.
- **Giới hạn hành vi của AI:**
  - Không tự lấy tài nguyên ngoài thư viện Seller đã chọn.
  - Không tự tạo loại tùy chọn mà MakeIt/Option Set chưa hỗ trợ.
  - Không tự xuất bản Campaign hay chỉnh sửa sản phẩm Shopify.
  - Không tự nhân bản hoặc liên kết `Shared Layer` khi không đủ độ chắc chắn về cặp phần tử tương ứng giữa các bố cục.
  - Khi số lượng tệp đầu vào vượt giới hạn xử lý của dịch vụ (ví dụ Seller đưa 20 ảnh nhưng giới hạn xử lý là 10), hệ thống phải thông báo rõ trước khi chạy để Seller chọn lại, tuyệt đối không âm thầm bỏ bớt dữ liệu.

### 5.2 Yêu cầu thông tin theo từng trạng thái màn hình
- **Chọn tác vụ và đầu vào:** hiển thị rõ trường bắt buộc, trường tùy chọn và tác động của tác vụ; chỉ bật nút chạy khi đủ đầu vào tối thiểu.
- **Xem kế hoạch phân tích (`Plan review`):** chỉ rõ các điểm còn mơ hồ (như số nhân vật bị che khuất hoặc chữ khó đọc) để Seller xác nhận thay vì tự suy đoán.
- **Xem bản nháp bố cục (`Result review`):** cho phép so sánh với ảnh tham chiếu, phân biệt rõ phần nháp với phần đã lưu, chỉ rõ phần tử nào AI chưa xử lý được và ưu tiên cho áp dụng/sửa từng phần hợp lệ.
- **Xem đề xuất cá nhân hóa và biến thể:** chặn tạo tùy chọn không hợp lệ vào Option Set; khi tạo nhiều biến thể mà một biến thể lỗi, giữ nguyên kết quả của các biến thể hợp lệ và chỉ rõ biến thể cần kiểm tra lại.

### 5.3 Khung đánh giá chất lượng AI nội bộ (`Evaluation`)
Quy trình đánh giá nội bộ phục vụ PO, Design, QA và đội ngũ AI/Engineering (không phải màn hình cho Seller):
- Khởi đầu bằng bộ khoảng `10` mẫu Artwork thực tế để quan sát lỗi và thống nhất bộ tiêu chí (`rubric`) trước khi chạy đánh giá hệ thống.
- Chấm đồng thời theo **tiêu chí nghiệp vụ khách quan** và **tiêu chí định tính (thang `1–5`)** cho từng tác vụ:
  - **Asset matching:** đúng loại/bộ tài nguyên trong phạm vi, mức độ khớp ảnh tham chiếu.
  - **Build layout:** đúng số đối tượng/chữ, đủ phần tử và nhóm lớp; vị trí, tỷ lệ và thẩm mỹ gần sát ảnh tham chiếu.
  - **Personalization setup:** gắn đúng phần tử và nguồn bộ sưu tập, không tạo tùy chọn ngoài phạm vi hỗ trợ; dễ hiểu với Buyer.
  - **Layout variants:** đủ số biến thể và đối tượng yêu cầu, liên kết `Shared Layer` chính xác; giữ nhất quán phong cách giữa các bố cục.
- Mọi kết quả đánh giá phải truy vết được về ảnh đầu vào, chỉ dẫn (`prompt`), phiên bản mô hình/giải pháp, bộ dữ liệu và bước lỗi; chạy lại mỗi khi thay đổi giải pháp hoặc bộ dữ liệu.

## 6. Decisions

| Chủ đề | Quyết định |
|---|---|
| Định vị sản phẩm | AI đóng vai trò trợ lý thiết lập trong ngữ cảnh Artwork/Layout đang mở (không thay Seller sáng tác từ trang trắng và không tự xuất bản Campaign). |
| Nguyên tắc con người kiểm soát (`Human-in-the-loop`) | Bắt buộc có bước Seller xác nhận kế hoạch trước khi tạo kết quả và bước xem lại bản nháp trước khi ghi vào Artwork. |
| Thuật ngữ liên kết nhiều bố cục | Thống nhất dùng **`Shared Layer`** theo đặc tả chuẩn tại [Shared Layer](../layer-panel-and-mask/shared-layer/product-spec.md) để đồng bộ cấu hình cá nhân hóa giữa các Layout trong cùng một Page. |
| Trình tự thử nghiệm đề xuất (`Pilot`) | Ưu tiên kiểm chứng từng bước: (0) chốt mục tiêu và bộ tiêu chí đánh giá → (1) thử nghiệm `Build layout` trên 1 Artwork với bộ tài nguyên sẵn có → (2) mở sang `Personalization setup` → (3) mở sang `Layout variants` và `Shared Layer`. |
| Các điểm cần PO chốt trước Design Handoff | Xác nhận thời điểm chuyển từ giai đoạn khám phá sang Design Discovery, luồng ưu tiên triển khai đầu tiên, ngưỡng điểm đạt của bộ tiêu chí đánh giá và bộ 10 mẫu Artwork khởi đầu. |

## 7. References

- **Tài liệu ghi chú & nguồn gốc:** [Working notes (biên bản họp 02/11/2026)](working-notes.md) · [Biên bản Granola](https://notes.granola.ai/d/80c2bdb9-643c-46c0-96ed-e6dc9579f222)
- **Tài liệu cùng phân hệ và liên quan:** [Tổng quan Artwork](../overview.md) · [Tổng quan Elements](../elements/overview.md) · [Shared Layer](../layer-panel-and-mask/shared-layer/product-spec.md) · [Option Set](../../campaign/step3-option-set/product-spec.md)
- **Tài liệu nền tảng:** [PRODUCT.md](../../../PRODUCT.md) · [FEATURE-MAP.md](../../../FEATURE-MAP.md) · [CONTEXT.md](../../../CONTEXT.md) · [DOMAIN-MODEL.md](../../../DOMAIN-MODEL.md)
