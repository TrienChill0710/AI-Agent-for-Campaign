# Khung thiết kế trải nghiệm AI Agent Native Workspace cho MakeIt

**Phiên bản:** 4.0 · 16/12/2026  
**Phụ trách:** Product Owner  
**Người sử dụng:** UI/UX Designer (chính), Product Owner, BA và Developer cùng xây dựng MakeIt App

> **Tư tưởng thiết kế:** Chat (`Agent Panel`) là không gian để Seller diễn đạt mong muốn, duyệt kế hoạch và nhận thẻ kết quả. Workspace (`MakeIt Studio` cùng `Tool Dock`) là nơi hiện thực hóa công việc trên các đối tượng thật, cho phép xem trực quan, khoanh vùng góp ý và chỉnh trực tiếp. `Local Agent Harness` đóng vai trò lớp điều phối chạy trên gói AI sẵn có của Seller, còn `Artifact` là sản phẩm công việc chung mà cả Seller lẫn Agent cùng hoàn thiện.

---

## Tóm tắt nội dung chính

MakeIt giúp chủ cửa hàng bán sản phẩm in theo yêu cầu trên Shopify (`Seller`) dựng các mẫu áo, cốc, tranh có thể cá nhân hóa. Để đưa một sản phẩm lên bán (`Campaign`), Seller trước đây phải thao tác thủ công từng bước: tải lên hàng chục bộ hình ảnh, tạo ảnh sản phẩm mẫu (`Mockup`), ghép từng lớp thiết kế cho nhiều bố cục (`Artwork`), thiết lập danh sách lựa chọn (`Option Set`) và chỉnh cài đặt cửa hàng. Công việc lặp lại này tốn nhiều giờ và khiến nhân sự mới mất cả tháng để làm quen công cụ.

**MakeIt AI Agent Harness** tạo ra một không gian làm việc mà Seller và AI cùng thao tác trực tiếp trên các đối tượng có tên, cấu trúc, phiên bản và trạng thái rõ ràng. Seller kết nối gói thuê bao AI sẵn có trên máy tính của mình (**Codex**, **Claude** hoặc **Antigravity**) ngay trong MakeIt App mà không tốn thêm phí AI cho MakeIt. *(Với khách hàng chưa muốn cài ứng dụng trên máy, MakeIt dự kiến mở thêm phương thức kết nối từ xa qua giao thức `MCP`. Khung thiết kế này tập trung vào trải nghiệm **Agent In-App** dành cho Seller trên MakeIt App và làm nền tảng chung cho mọi tình huống mở rộng sau này.)*

### Hai bài toán thiết kế lớn nhất của đội ngũ Designer

Xây dựng trải nghiệm AI trong MakeIt là thiết kế một môi trường thuận tiện nhất để **Seller** phối hợp với **Model AI** hoàn thành công việc. Mọi tính năng mới đều phải trả lời hai câu hỏi thực tế:

1. **Làm sao để Seller dễ dàng cho Agent biết họ muốn gì?**
   - Cung cấp công cụ trực quan (tải ảnh mẫu, tải thư mục tệp từ máy, dùng `Inspect`, `Annotate / Vẽ`, `Comment` chỉ thẳng vào đối tượng trên màn hình) để Seller diễn đạt ý tưởng chính xác thay vì gõ giải thích dài dòng.
   - Khi Seller chưa hình dung rõ nên bắt đầu từ đâu, dùng thẻ gợi ý (`Agent Guiding`) và thẻ hỏi làm rõ (`Questions Card`) để dẫn dắt từng bước.
2. **Làm sao để Seller dễ dàng xem kết quả, gỡ vướng và góp ý cho tới khi xong việc?**
   - Cho Seller thấy rõ Agent đang làm bước nào, vừa gọi thao tác gì và đã quyết định điều gì.
   - Khi Agent bị kẹt hoặc có nhiều hướng làm, hiện thẻ hỏi rõ phương án để Seller chốt.
   - Sau khi làm xong từng phần, trả ngay thẻ kết quả (`Output Link Card`) mở thẳng trang sản phẩm thật để Seller kiểm tra và khoanh vùng góp ý tiếp.

### Hai chuẩn nền tảng đi kèm

- **Hệ thống thị giác [DESIGN.md](DESIGN.md) ("The Precision Studio"):** MakeIt dùng nền trắng và xám nhạt yên tĩnh, đường viền mảnh, chỉ dùng một màu nhấn duy nhất là hồng cánh sen **Studio Magenta (`#eb2f96`)** cho nút hành động chính và vùng đang chọn (tối đa 10% diện tích màn hình). Mọi giao diện Agent dùng đúng phông chữ (Inter và DM Mono), bảng màu ngữ nghĩa và quy tắc giữ nguyên vị trí vùng thiết kế khi đóng/mở bảng Chat.
- **Tham chiếu tương tác trưởng thành:** với nhóm người dùng không chuyên kỹ thuật (`non-tech`), học hỏi cách tổ chức hội thoại và luồng việc dễ hiểu của **Codex / ChatGPT**, kết hợp trải nghiệm thao tác thiết kế trực tiếp của **Figma, Kittl, Canva** và nghiệp vụ cá nhân hóa của **Customily** ([PRODUCT.md](PRODUCT.md)).

---

# 1. Chat & Workspace Anatomy

## 1.0. Mô hình tổng thể và hợp đồng đồng bộ Chat ↔ Workspace

Hãy hình dung một Seller chuẩn bị ra mắt dòng sản phẩm mới. Trên máy tính của họ có sẵn 50 bộ hình minh họa (`Clipart`), 10 bộ phông chữ (`Font`), 10 bảng màu (`Color`), 10 bộ đồ họa (`Vector`) cùng một ảnh thiết kế mẫu. Nếu làm việc trong một khung chat AI thông thường, mỗi lần yêu cầu sửa lại sẽ sinh ra một đoạn trả lời mới trôi dần lên trên. Seller phải cuộn tìm bản mới nhất, tự sao chép kết quả rồi tự ghép tay vào từng màn hình của ứng dụng.

Mô hình **Chat & Workspace** giải quyết triệt để tình trạng đó bằng cách tách hai vai trò trong cùng một phiên làm việc:

- **Chat (`Agent Panel`):** nơi Seller nói mục tiêu, tải tệp từ máy, theo dõi tiến độ và duyệt kế hoạch.
- **Workspace (`MakeIt Studio` cùng `Tool Dock`):** nơi lưu giữ và hiển thị các sản phẩm công việc thật để Seller xem trực quan, sửa tay hoặc khoanh vùng góp ý.
- **Artifact (Đối tượng công việc thật):** sản phẩm cụ thể có tên, cấu trúc, trạng thái và phiên bản nằm trong Workspace như bộ `Asset Collection`, `Mockup`, `Artwork`, `Campaign` hay mục `Settings`.
- **Local Agent Harness (Bộ điều phối trên máy Seller):** lớp kết nối giúp MakeIt App dùng trực tiếp gói AI có sẵn của Seller (`Codex`, `Claude`, `Antigravity`), nhận ngữ cảnh từ cả Chat lẫn Workspace để điều phối các bước.
- **AI Tool (Thao tác thực thi):** từng hành động cụ thể mà Agent được phép gọi trong MakeIt, ví dụ tải và đổi tên một bộ Clipart, dựng 10 Layout trong Artwork hoặc tạo Campaign nháp.

![Kiến trúc MakeIt App tích hợp AI Harness cho Seller](RESOURCES/diagrams/ai-ux/01-chat-and-studio-anatomy.png)

Chat và Workspace là hai mặt của cùng một phiên làm việc. Khi Seller bấm chọn một đối tượng hay khoanh vùng trên Studio, Chat lập tức biết ngữ cảnh đó. Khi Agent tạo xong một kết quả, Chat hiển thị thẻ `Output Link Card` dẫn thẳng về đúng trang trong Workspace để Seller kiểm tra.

| Khía cạnh | Chat (`Agent Panel`) | Workspace (`MakeIt Studio` + `Tool Dock`) |
|---|---|---|
| Đơn vị chính | `Thread` (luồng việc), tin nhắn, `To-do`, `Background job`, `Tool Card` | `Asset Collection`, `Mockup`, `Artwork` (`Page`/`Layout`/`Element`), `Campaign`, `Settings` |
| Cách tổ chức | Theo dòng thời gian trao đổi | Theo cấu trúc cây, không gian hình ảnh và thuộc tính đối tượng |
| Cách Seller đưa đầu vào | Gõ lời tự nhiên, tải ảnh mẫu, tải thư mục/tệp từ máy, bấm duyệt phương án | Kéo thả chỉnh trực tiếp, bấm `Inspect`, khoanh vẽ `Annotate`, ghim `Comment` |
| Đầu ra hiển thị | Giải thích, `Plan Card`, `Questions Card`, tiến độ, `Output Link Card` | Sản phẩm thật, bản xem trước trực quan, thuộc tính, lịch sử chỉnh sửa |
| Vai trò chính | Diễn đạt ý định, thương lượng kế hoạch, điều phối nhiều bước | Hiện thực hóa sản phẩm, kiểm tra bằng mắt, chỉnh tay chính xác |
| Câu hỏi Seller đặt ra | "Tôi muốn Agent làm gì tiếp theo? Agent đang làm tới đâu?" | "Sản phẩm tạo ra đã đẹp và đúng ý chưa? Cần sửa ở vị trí nào?" |

### Hợp đồng đồng bộ Chat ↔ Workspace

Để Seller có thể vừa giao việc cho AI vừa tự chỉnh tay mà không bao giờ bị mất công sức, hai bề mặt phải tuân thủ quy tắc đồng bộ trạng thái hai chiều theo từng sự kiện:

| Sự kiện xảy ra | Hành vi trên Chat (`Agent Panel`) | Hành vi trên Workspace (`MakeIt Studio`) |
|---|---|---|
| Seller chọn đối tượng hoặc khoanh vùng bằng `Tool Dock` | `Composer` tự nhận thẻ ngữ cảnh (`Context chip`) ghi rõ đối tượng/vùng đang chọn (ví dụ `Layout 3 · Clipart Pet 2`) và cho phép Seller gỡ bỏ trước khi gửi. | Đánh dấu nổi bật đối tượng đang chọn, khung khoanh vùng hoặc ghim `Comment`. |
| Seller gửi yêu cầu chỉnh sửa | Hiện rõ mục tiêu, phạm vi tác động, danh sách `To-do` và trạng thái `Tool use`. | Hiện trạng thái đang xử lý ngay tại đối tượng liên quan để Seller biết vùng nào đang được Agent cập nhật. |
| Agent cần chốt kế hoạch hoặc gặp điểm mơ hồ | Dừng bước chạy và hiện `Plan Card` (Revise / Approve) hoặc `Questions Card`. | Giữ nguyên trạng thái hiện hành của sản phẩm, chưa ghi đè dữ liệu khi Seller chưa duyệt. |
| Seller tự chỉnh tay trực tiếp trên Studio | Ghi nhận phiên bản mới nhất (`revision`) làm ngữ cảnh đầu vào cho lần gọi Agent kế tiếp. | Lưu ngay thay đổi của Seller và ghi nhận vào lịch sử hoàn tác (`Undo`). |
| Xảy ra xung đột (Seller vừa sửa tay đúng vùng Agent đang chạy) | Báo rõ sự khác biệt và hỏi Seller giữ bản chỉnh tay hay áp dụng đề xuất của Agent. | Bảo vệ bản chỉnh tay của Seller, không tự ý ghi đè âm thầm. |
| Agent hoàn thành một đầu việc | Tóm tắt ngắn gọn kết quả thật và trả `Output Link Card`. | Khi Seller bấm thẻ, mở thẳng trang kết quả ở đúng phiên bản mới nhất để review. |

---

## 1.1. Chat (`Agent Panel`: Không gian diễn đạt ý định và điều phối)

Chat đảm nhận những yêu cầu mà Seller khó hoặc tốn quá nhiều công để bấm từng nút trên giao diện. Ví dụ, câu lệnh *"Từ 50 thư mục trên máy, phân loại và đổi tên gọn gàng rồi dựng giúp tôi một Artwork 10 Layout theo ảnh mẫu này"* cần hàng trăm thao tác nhỏ liên tiếp. Thay vì tự bấm tay, Seller mô tả mục tiêu, đính kèm ảnh và tệp ngay trong Chat, còn Agent lập kế hoạch, hỏi lại những điểm ảnh hưởng lớn tới kết quả và báo cáo tiến độ từng bước.

### Cấu tạo chi tiết của Chat (`Agent Panel Anatomy`)

Bảng dưới đây liệt kê đủ các thành phần chuẩn của Chat trong MakeIt App. Khi thiết kế cho bất kỳ tình huống AI mới nào, Designer dùng lại đúng bộ thành phần này thay vì sáng tạo lại từ đầu.

| Thành phần | Trách nhiệm cốt lõi | Hành vi thiết kế bắt buộc |
|---|---|---|
| **Điều khiển khung (`Panel Toggle`) & Tiêu đề (`Header`)** | Bật/tắt bảng Chat, định danh phiên làm việc và trạng thái kết nối Provider | Đóng/mở mượt theo quy tắc **Canvas Dominance** và **No-Shift** (không làm xô lệch khung thiết kế). Hiện rõ tên `Thread`, nhà cung cấp đang nối (`Codex` / `Claude` / `Antigravity`) và nút mở Cài đặt. |
| **Thiết lập & Kết nối (`Onboard & Provider Settings`)** | Kết nối gói AI trên máy của Seller vào MakeIt App hoặc gỡ kết nối | **Connect:** chọn Provider → hệ thống tự quét kết nối → báo thành công → vào thẳng khung chat. **Disconnect:** vào Cài đặt trên Panel → tab `Provider` → chọn Provider muốn gỡ → bấm xóa → hiện `Popup Confirm` → quay về danh sách. |
| **Quản lý phiên (`Thread Management`)** | Giúp Seller làm song song nhiều sản phẩm và nhiều đầu việc mà không rối | Hỗ trợ đủ 6 thao tác: **Thread history** (xem lại luồng cũ), **Thread status** (đang chạy ngầm, chờ trả lời, hoàn tất, gặp lỗi/hết quota), **New thread**, **Continue thread**, **Archive thread**, và **Continue from other thread** (mở luồng mới kế thừa kết quả từ luồng trước, ví dụ lấy kho 50 bộ Clipart vừa tải để dựng Artwork). |
| **Gợi ý dẫn dắt (`Agent Guiding / Suggested Actions`)** | Giúp Seller mới hoặc người chưa rõ cách nói bắt đầu được ngay | Hiện các thẻ gợi ý sát việc thật (khám phá 3 tính năng mạnh nhất kèm showcase, hướng dẫn setup Campaign, đẩy Assets từ máy, dựng Artwork từ ảnh mẫu). Tự nhường chỗ gọn gàng khi hội thoại bắt đầu. |
| **Luồng hội thoại (`Message Stream`)** | Lưu toàn bộ lịch sử yêu cầu, thời gian chat, giải thích và kết quả | Phân biệt trực quan theo `Role & Message` (lời Seller, phản hồi Agent, sự kiện hệ thống) kèm mốc thời gian chat rõ ràng. |
| **Hoạt động & Tác vụ (`Agent Activities & Tasks`)** | Phản ánh trung thực quá trình chạy việc và danh sách đầu việc | Hiển thị đầy đủ các trạng thái **In-progress** (`Thinking`, `Tool use`, `Progress` bằng ngôn ngữ đời thường như *"Đang tải bộ Clipart 12/50"*), **Success**, **Error**; tách rõ danh sách **To-do** đang thực hiện và **Background jobs** (tác vụ chạy ngầm) để Seller yên tâm làm việc khác. |
| **Điều khiển thực thi (`Stop & Continue`)** | Cho Seller toàn quyền dừng giữa chừng và chạy tiếp khi sẵn sàng | Luôn có nút **`Stop`** dễ thấy khi Agent đang chạy. Sau khi dừng, hết quota hoặc nối lại kết nối, luôn có nút **`Continue`** để chạy tiếp đúng điểm đang dở. |
| **Ô nhập liệu & Ngữ cảnh (`Composer & Context Chips`)** | Nhận yêu cầu đa phương thức và kiểm soát phạm vi dữ liệu gửi cho AI | Gồm ô nhập tự nhiên, nút **`Upload image`** (ảnh mẫu/ảnh phôi), nút **`Upload files`** (nhiều tệp/thư mục từ máy), **`Model & Thinking picker`** (chọn Model và mức suy luận phù hợp hoặc đổi gói khi hết quota), và **`Context chips`** (thẻ nhỏ hiển thị đối tượng/vùng khoanh đang gửi kèm, cho phép bấm gỡ). |
| **Thẻ tương tác (`Tool Cards`)** | Chuẩn hóa các điểm dừng duyệt, hỏi làm rõ và mở sản phẩm kết quả | Gồm 3 loại bắt buộc: **`Plan Card`** (liệt kê các bước dự kiến để Seller sửa `Revise` hoặc duyệt `Approve`), **`Questions Card`** (hỏi chốt lựa chọn khi thiếu thông tin hoặc có nhiều hướng), và **`Output Link Card`** (thẻ kết quả bấm vào là mở thẳng trang sản phẩm trong Workspace). |

### Năm nguyên tắc thiết kế cho bề mặt Chat

1. **Dùng Chat cho mục tiêu phức tạp và điều phối nhiều bước:** ưu tiên Chat khi yêu cầu cần đọc ảnh mẫu, xử lý hàng loạt hoặc cần giải thích lý do.
2. **Không bắt Seller mô tả lại thứ đã chọn trên màn hình:** khi Seller đã bấm `Inspect` hoặc khoanh vùng bằng `Annotate`, Chat tự nhận `Context chip` và hiển thị minh bạch cho Seller kiểm tra.
3. **Không biến tin nhắn thành bãi rác văn bản dài:** sau khi tải 50 bộ Clipart hay dựng 10 Layout, Chat chỉ tóm tắt ngắn gọn số lượng đã xong và đưa `Output Link Card` mở thẳng Workspace.
4. **Phân biệt rạch ròi đề xuất, đang chạy và đã xong:** một `Plan Card` là kế hoạch chờ duyệt, khác hoàn toàn với `Output Link Card` xác nhận thao tác đã chạy thành công.
5. **Báo tiến độ có ý nghĩa thay vì đóng băng màn hình:** tác vụ dài phải cho thấy số mục đã hoàn thành (`12/50`) và luôn bấm `Stop` được ngay.

---

## 1.2. Workspace (`MakeIt Studio` & `Tool Dock`: Không gian đối tượng và thực thi)

Workspace là toàn bộ các màn hình làm việc quen thuộc của MakeIt App nơi sản phẩm thật của Seller tồn tại và có thể chạm tay vào chỉnh sửa: Thư viện tài nguyên (`Asset Libraries`), trình tạo ảnh sản phẩm (`Mockup Editor`), trình thiết kế cá nhân hóa (`Artwork Editor`), quy trình dựng sản phẩm bán (`Campaign`) và cài đặt cửa hàng (`Settings`). Mỗi loại đối tượng có cấu trúc và cách chỉnh khác nhau nên cần trình chỉnh sửa (`Editor`) riêng, nhưng tất cả đều dùng chung khung điều hướng và bộ công cụ cộng tác với AI (`Tool Dock`).

### Cấu tạo chi tiết của Workspace (`Workspace Anatomy`)

Bảng dưới đây phân định rõ thành phần nào dùng chung xuyên suốt toàn app (`Shared`) và thành phần nào thiết kế riêng cho từng màn hình nghiệp vụ (`Specialized`):

| Thành phần | Trách nhiệm cốt lõi | Dùng chung / Chuyên biệt | Biểu hiện cụ thể trong MakeIt |
|---|---|---|---|
| **Khung ứng dụng (`Workspace Shell`)** | Bố cục tổng thể, thanh điều hướng giữa các phân hệ, vị trí gắn `Agent Panel` | Dùng chung (`Shared`) | Thanh điều hướng trái chuyển nhanh giữa Assets, Mockup, Artwork, Campaign, Settings; nút bật/tắt `Agent Panel`. |
| **Thanh đầu đối tượng (`Artifact Header`)** | Hiển thị tên, loại đối tượng, trạng thái lưu và nút hành động chính | Dùng chung (`Shared`) | Tên Artwork/Mockup/Campaign, nhãn `Draft` / `Published`, trạng thái đã lưu. |
| **Cây điều hướng đối tượng (`Object Navigator`)** | Cho Seller thấy toàn bộ cấu trúc bên trong đối tượng | Mẫu chung, nội dung riêng | Danh sách `Collection` (Assets); cây 4 tầng `Artwork → Page → Layout → Element` (Artwork); danh sách Step 1–3 (Campaign). |
| **Bề mặt làm việc (`Work Surface`)** | Vùng hiển thị và thao tác trực tiếp trên sản phẩm | Chuyên biệt (`Specialized`) | Lưới hình ảnh Assets; khung ảnh phôi & `Print Area` (Mockup); Canvas thiết kế (Artwork); biểu mẫu ghép `Option Set` (Campaign). |
| **Thanh công cụ ngữ cảnh (`Contextual Toolbar`)** | Hiện đúng công cụ thủ công theo loại màn hình và đối tượng đang chọn | Chuyên biệt (`Specialized`) | Thanh `Customize Tool` bên trái Artwork Editor (thêm Text, Image, Vector, Character); công cụ căn lề, vẽ `Mask` ở Mockup. |
| **Bộ công cụ cộng tác AI (`Tool Dock`)** | Cầu nối ngay trên Workspace để Seller chỉ điểm chính xác cho Agent | Mẫu chung (`Shared`) | Nằm gọn trên bề mặt Studio gồm **`Inspect`** (chọn đúng đối tượng), **`Annotate / Draw`** (khoanh vùng hoặc vẽ chú thích), **`Comment Tool`** (ghim lời góp ý ngay tại điểm cần sửa). |
| **Mô hình vùng chọn (`Selection Model`)** | Xác định chính xác phần tử nào đang được chọn để gửi phạm vi cho AI | Hợp đồng chung (`Shared contract`) | Một bộ Clipart, một `Layout` cụ thể, một `Element` chữ, hay một nhóm `Option` trong Campaign. |
| **Bảng thuộc tính (`Inspector`)** | Hiển thị và cho sửa chi tiết thông số, nguồn tài nguyên của đối tượng đang chọn | Chuyên biệt (`Specialized`) | Font, cỡ chữ, bảng màu, `Collection` nguồn, liên kết `Shared Layer`, điều kiện ẩn/hiện (`Conditional Logic`). |
| **Xem trước & So sánh (`Preview / Diff`)** | Giúp Seller kiểm tra thay đổi trước hoặc ngay sau khi Agent thực thi | Hợp đồng chung, trình hiển thị riêng | Xem lại từng `Layout` sau khi Agent dựng, kiểm tra `Print Area` và `Mask` trên Mockup, xem trước bảng `Option Set` của Campaign. |
| **Lịch sử & Phục hồi (`History / Recovery`)** | Cho phép quay lại phiên bản trước hoặc giữ phần việc đã xong khi lỗi | Dùng chung (`Shared`) | Nút `Undo` thao tác nội bộ, lưu trạng thái từng bước hoàn thành của `To-do`. |
| **Cổng xuất bản & Đồng bộ (`Publish / Sync Boundary`)** | Ranh giới an toàn trước khi dữ liệu chạm tới cửa hàng Shopify đang bán | Chính sách chung, thao tác riêng | Nút `Publish` Campaign lên Shopify, nút `Sync` Assets sang Campaign đang bán (luôn do Seller tự xác nhận). |

### Quy tắc bố cục logic giữa Chat và Workspace

```text
┌───────────────────────────┬──────────────────────────────────────────────────────┐
│ AGENT PANEL (Chat)        │ MAKEIT STUDIO (Workspace) · Artifact Header          │
│ Thread · Provider · Guide ├──────────────────────────────────────────────────────┤
│ Message stream            │ Navigator │ Contextual Toolbar      │ Inspector      │
│ Activities / Tool use     │ (Tree /   │                         │ (Thuộc tính,   │
│ To-do · Background jobs   │  Steps)   │ Work Surface (Canvas /  │  Nguồn Asset,  │
│ Plan / Questions Card     │           │ Mockup / Assets / Form) │  Shared Layer) │
│ Output Link Card ─────────┼──────────►│ Selection & Review      │                │
│ Stop / Continue           │◄──────────┼─ Tool Dock: Inspect / Annotate / Comment │
│ Composer + Files + Model  ├───────────┴─────────────────────────┴────────────────┤
│                           │ Save state · Undo · Publish / Sync (Seller xác nhận) │
└───────────────────────────┴──────────────────────────────────────────────────────┘
```

Sơ đồ trên là cấu trúc logic, cho phép co giãn linh hoạt theo kích thước màn hình. Khi Seller thu gọn `Agent Panel` để có toàn bộ không gian Canvas, mọi vùng đang chọn, bản nháp đang gõ và các `Background jobs` đang chạy vẫn tiếp tục ổn định ở nền.

---

# 2. Các nguyên lý UX cốt lõi và vai trò của Chat và Workspace

Mọi màn hình, thẻ công cụ và luồng tương tác AI trong MakeIt đều dựa trên **9 nguyên lý UX cốt lõi**. Nguyên lý giúp Designer trả lời dứt khoát hai câu hỏi mỗi khi gặp bài toán mới: *phần nào nên đặt ở Chat, và phần nào nên đặt ở Workspace?*

## 2.1. Ma trận 9 nguyên lý UX cốt lõi

| Nguyên lý UX | Vai trò của Chat (`Agent Panel`) | Vai trò của Workspace (`MakeIt Studio` + `Tool Dock`) | Tiêu chí nghiệm thu trong MakeIt |
|---|---|---|---|
| **1. Lấy đối tượng làm trung tâm (`Object-centric`)** | Tham chiếu đúng đối tượng bằng `Output Link Card` và `Context chip` | Lưu và hiển thị đối tượng thật ở phiên bản hiện hành | Seller bấm thẻ mở lại đúng `Artwork`/`Mockup`/`Collection`/`Campaign` mà không cần lục tin nhắn cũ. |
| **2. Tương tác kết hợp (`Hybrid interaction`)** | Nhận mục tiêu ngữ nghĩa, việc nặng, việc lặp nhiều bước | Xử lý chỉnh tay nhanh, chính xác tới từng pixel hoặc từng chữ | Chỉnh tay và gọi AI dùng chung trạng thái, không ghi đè mất công sức của nhau. |
| **3. Hiểu đúng ngữ cảnh (`Context-aware`)** | Hiển thị rõ `Context chip` đang gửi kèm; hỏi lại nếu phạm vi mơ hồ | Cung cấp đối tượng đang `Inspect`, vùng khoanh `Annotate`, ghim `Comment` | Agent sửa đúng `Layout` hoặc `Element` đã chọn, giữ nguyên các phần ngoài phạm vi. |
| **4. Hé lộ đúng lúc (`Progressive disclosure`)** | Hiện thẻ `Agent Guiding` cho người mới; thu gọn các bước phụ trong `Activities` | Chỉ hiện thanh công cụ phù hợp màn hình và vùng chọn; giữ `Tool Dock` gọn | Seller mới không bị ngợp công cụ, nhưng nút `Stop` và xác nhận rủi ro luôn dễ tìm. |
| **5. Lặp nhanh để hoàn thiện (`Continuous iteration`)** | Ghi nhận lịch sử yêu cầu, lý do đổi hướng và vòng lặp `Revise Plan` | Hiển thị ngay kết quả trực quan để review, ghim `Comment` và `Undo` | Mỗi vòng góp ý sửa đúng chỗ chưa ưng cho tới khi xong việc mà không phải tạo lại từ đầu. |
| **6. Đứng vững độc lập (`Independent utility`)** | Giải thích quá trình thực hiện cho người giao việc | Lưu sản phẩm đầy đủ tên, nguồn tài nguyên, cấu hình rõ ràng | Nhân sự khác mở `Artwork` hay `Campaign` lên dùng được ngay mà không cần đọc lại khung Chat. |
| **7. Seller nắm quyền chốt (`Human agency`)** | Trình bày `Plan Card`, `Questions Card` và cảnh báo trước bước rủi ro | Cung cấp nút `Approve/Revise`, `Stop`, `Popup Confirm`, tự bấm `Publish`/`Sync` | Agent không tự đăng Campaign, không tự đồng bộ ảnh đang bán và không tự xóa dữ liệu. |
| **8. Minh bạch & có căn cứ (`Transparency & trust`)** | Báo trung thực `Thinking`, `Tool use`, `Progress`, giới hạn và thiếu sót dữ liệu | Chỉ rõ nguồn `Collection`, trạng thái dữ liệu mới hay cũ | Thiếu tệp hoặc thiếu thông số thì báo rõ để hỏi lại, không tự bịa số liệu hay chèn ảnh sai kho. |
| **9. Phục hồi an toàn (`Graceful recovery`)** | Giải thích rõ lỗi (hết quota, rớt kết nối, lỗi tool) và gợi ý bước tiếp (`Continue`) | Bảo toàn toàn bộ phần việc đã làm xong và tiến độ `To-do` | Hết quota ở bộ Clipart 32/50 hay mất kết nối giữa chừng không làm mất 32 bộ đã xong. |

---

## 2.2. Diễn giải chi tiết từng nguyên lý trong bối cảnh MakeIt

### 1. Lấy đối tượng làm trung tâm (`Object-centric UX`)

Trong MakeIt, tin nhắn chỉ là nhật ký trao đổi, còn sản phẩm thật là các đối tượng nằm trong Workspace (`Asset Collection`, `Mockup`, `Artwork`, `Campaign`). Khi Seller yêu cầu *"Sửa lại bố cục của Layout 3 cho cân đối hơn"*, Chat định danh đúng `Artwork` đang làm, còn Workspace cập nhật chính `Artwork` đó thay vì đẻ ra một bản sao mới vô danh.

- **Lỗi cần tránh:** mỗi lần Seller gửi prompt chỉnh sửa lại sinh ra một `Artwork` mới khiến danh sách tràn ngập các bản *"Copy 1, Copy 2"* và Seller không biết bản nào là bản cuối.
- **Chuẩn đạt yêu cầu:** mỗi đối tượng có định danh ổn định và số phiên bản rõ ràng; chỉ tạo bản sao mới khi Seller chủ động yêu cầu thử một phương án độc lập.

### 2. Tương tác kết hợp (`Hybrid interaction`)

Giao việc bằng ngôn ngữ tự nhiên và thao tác kéo thả bằng chuột bổ trợ cho nhau theo chi phí thao tác. Dịch một khung chữ sang trái 5 pixel hoặc đổi một màu nền bằng bảng `Inspector` mất chưa tới 3 giây, nhanh hơn nhiều so với gõ câu lệnh. Ngược lại, tải và đổi tên 50 bộ Clipart hay dựng 40 phần tử trên 10 Layout là công việc lý tưởng để giao cho Agent.

- **Lỗi cần tránh:** ép Seller phải chat để sửa một lỗi chính tả nhỏ, hoặc ngược lại, khi Agent chạy xong lại xóa mất phần Seller vừa tự căn chỉnh bằng tay trước đó.
- **Chuẩn đạt yêu cầu:** thao tác thường xuyên luôn có lối chỉnh tay trực tiếp ngay trên Studio; chỉnh tay và chỉnh bằng AI cập nhật cùng một trạng thái dữ liệu.

### 3. Hiểu đúng ngữ cảnh và phạm vi (`Context-aware interaction`)

Mọi hành động của Agent vận hành theo công thức: **Vùng chọn / Khoanh vùng (`Selection / Annotation`) + Ngữ cảnh (`Context`) + Ý định (`Intent`) → Hành động đúng phạm vi (`Scoped action`)**. Câu nói *"Thu nhỏ 15% và đổi sang font mềm hơn"* sẽ mơ hồ nếu đứng một mình. Khi Seller dùng `Tool Dock` bấm `Inspect` vào tên thú cưng trên `Layout 3` hoặc khoanh tròn trực tiếp bằng `Annotate` và ghim `Comment`, Agent nhận chính xác đối tượng, tọa độ và bộ `Font Collection` đang có trong kho.

- **Lỗi cần tránh:** Seller khoanh đúng một chi tiết ở `Layout 3`, nhưng Agent tự ý đổi kích thước và phông chữ của cả 10 Layout.
- **Chuẩn đạt yêu cầu:** `Composer` hiện `Context chip` rõ ràng trước khi gửi; kiểm thử xác nhận các vùng ngoài phạm vi được giữ nguyên hoàn toàn.

### 4. Hé lộ đúng lúc (`Progressive disclosure`)

Không gian làm việc MakeIt chứa nhiều tính năng chuyên sâu, nên giao diện cần hiển thị công cụ theo 3 tầng:
- **Tầng chung:** bật/tắt `Agent Panel`, quản lý `Thread`, lưu và hoàn tác.
- **Tầng theo loại màn hình:** quản lý `Collection` ở Assets, căn `Print Area` và `Mask` ở Mockup, dựng cây 4 tầng ở Artwork, ghép `Option Set` ở Campaign.
- **Tầng theo đối tượng đang chọn:** chỉ hiện bảng thuộc tính và gợi ý AI phù hợp với phần tử Seller vừa chọn.

Ở Chat, Seller mới thấy thẻ `Agent Guiding` giới thiệu 3 tính năng mạnh nhất và cách dựng Campaign; khi đã quen, các thẻ này thu gọn để nhường chỗ cho luồng việc thật. Ngược lại, những nút bảo vệ an toàn như **`Stop`**, trạng thái kết nối Agent và hộp thoại xác nhận rủi ro luôn phải hiển thị rõ ràng ở mọi cấp độ.

### 5. Lặp nhanh để hoàn thiện (`Continuous iteration`)

Bản kết quả đầu tiên mà Agent dựng ra thường là bản nháp chất lượng 80–90% để Seller đánh giá. Quy trình làm việc tự nhiên diễn ra theo vòng lặp: **Giao yêu cầu → Agent dựng nháp → Seller bấm `Output Link Card` mở xem → Dùng `Comment / Annotate` góp ý hoặc chỉnh tay → Tinh chỉnh tiếp tới khi ưng ý**.

- **Lỗi cần tránh:** hỏi duyệt rườm rà ở cả những chỉnh sửa nhỏ dễ `Undo`, hoặc ngược lại, không cho Seller xem lại xem Agent vừa sửa khác bản trước ở điểm nào.
- **Chuẩn đạt yêu cầu:** mức độ xác nhận đi theo mức rủi ro; mỗi vòng góp ý giữ nguyên lịch sử trao đổi ở Chat và cho xem ngay thay đổi ở Workspace.

### 6. Sản phẩm đứng vững độc lập (`Independent utility`)

Khi một `Collection`, `Mockup`, `Artwork` hay `Campaign` được tạo xong, bản thân nó phải rõ ràng, đầy đủ tên gọi, liên kết nguồn tài nguyên và cấu hình sạch sẽ để chủ cửa hàng hoặc nhân viên vận hành khác mở lên kiểm tra và bán hàng ngay mà không cần đọc lại cuộc hội thoại giữa Seller với Agent.

- **Lỗi cần tránh:** thông tin quan trọng (như ghi chú kích thước vùng in hay giải thích cách nhóm lựa chọn) chỉ nằm trong tin nhắn chat mà không được ghi vào cấu hình của đối tượng trong Studio.
- **Chuẩn đạt yêu cầu:** sản phẩm trong Workspace tự đủ nghĩa để sử dụng, bàn giao và xuất bản độc lập với khung Chat.

### 7. Seller nắm quyền kiểm soát (`Human agency`)

Vì MakeIt AI Agent thực thi thao tác thật lên dữ liệu cửa hàng, Seller luôn là người ra quyết định cuối cùng. Chat trình bày kế hoạch qua `Plan Card` và hỏi chốt phương án qua `Questions Card`. Với những bước có tác động lớn bên ngoài hoặc khó đảo ngược như **đăng (`Publish`) Campaign lên Shopify**, **đồng bộ (`Sync`) tài nguyên sang Campaign đang bán**, hay **xóa Provider / thư mục dữ liệu**, Agent dừng ở mức chuẩn bị xong bản nháp và để Seller tự xác nhận qua hộp thoại (`Popup Confirm`).

### 8. Minh bạch và niềm tin có căn cứ (`Transparency & trust`)

Seller chỉ tin tưởng giao việc lớn cho Agent khi họ nhìn thấy hệ thống đang chạy thật và trung thực. Chat phải hiển thị rõ `Thinking`, `Tool use` và tiến độ bằng ngôn ngữ dễ hiểu, không tạo hộp đen im lặng. Khi gặp dữ liệu thiếu (ví dụ ảnh mẫu có 5 nhân vật nhưng kho Clipart chỉ có 3 nhóm, hoặc chưa có kích thước `Print Area`), Agent dừng lại báo rõ phần thiếu qua `Questions Card` thay vì tự điền bừa thông số hay lấy nhầm ảnh từ thư viện khác.

### 9. Phục hồi an toàn khi gặp sự cố (`Graceful recovery`)

Vì Local Agent chạy ngay trên gói thuê bao cá nhân tại máy tính của Seller, sự cố vận hành trong thực tế chắc chắn sẽ xảy ra. Thiết kế bắt buộc phải có lưới an toàn bảo toàn công sức của Seller cho cả vòng lặp cộng tác lẫn hai rủi ro vận hành phổ biến nhất.

![Vòng lặp cộng tác giữa Seller và Agent cùng cơ chế phục hồi sự cố](RESOURCES/diagrams/ai-ux/02-ai-task-safety-loop.png)

| Sự cố thực tế | Điều Seller cần thấy trên giao diện | Cơ chế phục hồi an toàn |
|---|---|---|
| **Hết hạn mức (`Quota`) giữa chừng** | Hiện thông báo rõ bằng ngôn ngữ đời thường (ví dụ *"Gói Claude hiện tại vừa chạm giới hạn sử dụng"*), đánh dấu rõ số mục đã xong trên danh sách `To-do` (ví dụ `32/50` bộ Clipart). | Giữ nguyên trọn vẹn 32 bộ đã tải xong. Cho Seller mở **`Model & Thinking picker`** đổi sang Provider/Model khác còn hạn mức (hoặc chờ hồi quota), rồi bấm **`Continue`** để chạy tiếp từ mục `33/50`. |
| **Mất kết nối với Local Agent** | Hiện thẻ trạng thái kết nối ngay trên Agent Panel (ví dụ *"Mất kết nối với Codex trên máy tính"*), phân biệt rõ lỗi kết nối máy tính với lỗi dữ liệu MakeIt. | Bảo toàn lịch sử chat, các tệp đã chọn và trạng thái `To-do`. Hiện nút **`Kết nối lại (Reconnect)`** hoặc lối mở nhanh cài đặt `Provider`; nối lại thành công là bấm **`Continue`** chạy tiếp ngay. |
| **Seller bấm `Stop` giữa chừng** | Dừng gọn bước kế tiếp, tóm tắt rõ phần việc nào đã hoàn thành và phần nào chưa chạy. | Không xóa các đối tượng đã tạo hợp lệ trước thời điểm dừng; giữ sẵn nút **`Continue`** hoặc cho Seller gửi chỉ dẫn điều chỉnh mới. |

---

# 3. Mental Model của Seller từ khi bắt đầu tới khi thành thạo AI Agent

**Mental Model** (mô hình nhận thức) là cách Seller hình dung về AI Agent trong đầu: *AI đóng vai gì, làm được những việc nào, và bản thân Seller cần tham gia ở bước nào.* Một người mới mở MakeIt lần đầu sẽ chỉ xem AI như ô hỏi đáp; một người dùng thành thạo lại xem AI như một đội vận hành chạy song song nhiều việc ngầm.

Sáu cấp độ dưới đây mô tả các trạng thái hành vi đó, giúp Designer thiết kế giao diện đón đúng tâm lý người dùng ở từng chặng. Đây là các chế độ làm việc linh hoạt theo từng tình huống: ngay cả Seller thành thạo nhất vẫn có thể tắt `Agent Panel` và tự chỉnh tay hoàn toàn khi cần kiểm soát tuyệt đối một mẫu thiết kế quan trọng.

![Lộ trình 6 mức độ Seller làm chủ AI Harness trong MakeIt](RESOURCES/diagrams/ai-ux/03-seller-journey-6-stages.png)

## 3.1. Bảng 6 cấp độ Mental Model của Seller trên MakeIt

| Cấp độ | Mental Model của Seller | Hành vi tiêu biểu trên MakeIt App | Tính năng UX cần hỗ trợ | Dấu hiệu trưởng thành |
|---|---|---|---|---|
| **1. Kết nối & Hỏi (`Onboard & Ask`)** | "AI là người hướng dẫn mình dùng công cụ" | Kết nối gói AI trên máy (`Codex`/`Claude`/`Antigravity`), hỏi 3 tính năng mạnh nhất kèm showcase và cách dựng Campaign đầu tiên | Tự quét kết nối dễ hiểu, thẻ `Agent Guiding`, câu trả lời kèm đường dẫn mở đúng màn hình | Seller hiểu MakeIt làm được gì và biết việc nào nên giao cho Agent |
| **2. Tạo nhanh (`Create`)** | "AI là trợ lý dựng bản nháp giúp đỡ tốn công tay" | Kéo thư mục Assets từ máy để đẩy hàng loạt; gửi ảnh phôi + kích thước `Print Area` để tạo nhanh Mockup | Upload nhiều tệp trên `Composer`, `Progress` rõ ràng, `Output Link Card` mở thẳng kết quả | Seller tạo thành công đối tượng thật đầu tiên mà không phải thao tác thủ công từng mục |
| **3. Cộng tác sửa (`Co-edit`)** | "AI là cộng sự ngồi cạnh cùng tinh chỉnh sản phẩm" | Bấm `Output Link Card` mở Artwork/Mockup, tự chỉnh tay chỗ nhỏ và dùng `Inspect`, `Annotate`, `Comment` khoanh vùng cho Agent sửa tiếp | `Tool Dock` ngay trên Studio, `Context chip` rõ phạm vi, chỉnh tay và AI không ghi đè nhau | Seller phối hợp nhịp nhàng giữa chỉnh tay và góp ý cục bộ cho Agent |
| **4. Giao trọn việc (`Delegate`)** | "AI là người nhận trọn một đầu việc nhiều bước" | Gửi ảnh mẫu để Agent dựng trọn Artwork 40 Clipart & 10 Layout, hoặc dựng trọn bộ một Campaign Draft kèm `Option Set` | `Plan Card` (Revise / Approve), `Questions Card` (chốt lựa chọn), danh sách `To-do` nhiều bước | Seller biết mô tả tiêu chí hoàn thành, duyệt kế hoạch và kiểm tra đầu ra cuối |
| **5. Chạy song song (`Orchestrate & Parallel`)** | "AI là đội chạy nhiều việc song song và nối kết quả cho nhau" | Vừa để một `Thread` chạy ngầm đẩy 50 bộ Clipart, vừa mở `Thread` khác dựng Mockup rồi dùng `Continue from other thread` nối sang dựng Artwork và Campaign | `Background jobs`, quản lý đa `Thread` kèm nhãn trạng thái, `Continue from other thread` | Seller điều phối nhiều luồng việc liên kết nhau mà không phải ngồi chờ từng bước |
| **6. Tự động & Lên lịch (`Automate & Schedule`)** | "AI là quy trình vận hành lặp lại có giám sát" | Lưu các quy trình hay lặp lại (chuẩn hóa kho Assets hàng tuần, dựng lô sản phẩm theo mùa) để chạy tự động với tối thiểu can thiệp | Lưu mẫu quy trình lặp lại, hẹn lịch chạy tự động, lịch sử chạy, thông báo chỉ khi xong hoặc cần Seller duyệt | Seller vận hành ổn định quy mô lớn và biết chính xác khi nào cần can thiệp |

## 3.2. Thiết kế các điểm chuyển tiếp giữa các cấp độ

Một thiết kế tốt không ném người mới thẳng vào tính năng hẹn lịch tự động, nhưng cũng không giữ chân họ mãi ở mức hỏi đáp. Designer tạo sẵn các cầu nối tự nhiên ngay trong công việc thật:

- **Từ `Onboard & Ask` sang `Create`:** ngay trong câu trả lời hướng dẫn setup Campaign hoặc giới thiệu 3 tính năng mạnh nhất, đính kèm nút hành động gợi ý mở việc thật (ví dụ *"Thử tải ngay bộ Clipart đầu tiên của bạn"*) mà vẫn giữ nguyên khung Chat để Seller không mất định hướng.
- **Từ `Create` sang `Co-edit`:** ngay khi Seller bấm `Output Link Card` mở trang Mockup hoặc Artwork vừa tạo, giới thiệu nhẹ thanh `Tool Dock` (`Inspect`, `Annotate`, `Comment`) để họ thử khoanh một chi tiết và sửa ngay tại chỗ.
- **Từ `Co-edit` sang `Delegate`:** khi Seller đã quen duyệt thay đổi cục bộ, gợi ý giao trọn một mục tiêu nhiều bước qua `Plan Card` (dựng đủ 10 Layout thay vì sửa từng Layout một).
- **Từ `Delegate` sang `Orchestrate & Parallel`:** khi tác vụ tải 50 bộ Clipart mất vài phút, cho phép đẩy sang `Background job` và hiện nút mở `Thread` mới hoặc `Continue from other thread` để làm tiếp Mockup trong lúc chờ.
- **Từ `Orchestrate & Parallel` sang `Automate & Schedule`:** khi Seller lặp lại cùng một chuỗi bước nhiều lần, cho phép lưu chuỗi đó thành quy trình có tham số, giới hạn quyền an toàn (vẫn chặn tự `Publish`) và theo dõi nhật ký chạy.

## 3.3. Ví dụ xuyên suốt 6 cấp độ trên bài toán của Seller

| Cấp độ | Hành vi cụ thể của Seller khi chuẩn bị ra mắt dòng cốc cá nhân hóa |
|---|---|
| **1. Onboard & Ask** | Kết nối gói `Claude` có sẵn trên máy, hỏi *"MakeIt có 3 tính năng nào mạnh nhất và các bước tạo 1 Campaign cốc cá nhân hóa?"* |
| **2. Create** | Thả thư mục 50 bộ Clipart, 10 Font, 10 Color, 10 Vector lên Composer để Agent tải và đặt tên; gửi ảnh cốc trơn kèm kích thước `Print Area` để tạo Mockup. |
| **3. Co-edit** | Bấm `Output Link Card` mở Mockup vừa tạo, tự kéo nhẹ khung in cho vừa quai cốc rồi dùng `Annotate` khoanh mép phải nhờ Agent chỉnh lại lớp `Mask`. |
| **4. Delegate** | Gửi ảnh mẫu cốc gia đình thú cưng, duyệt `Plan Card` để Agent dựng trọn Artwork 40 Element Clipart & 10 Layout, rồi dựng Campaign Draft kèm `Option Set`. |
| **5. Orchestrate & Parallel** | Mở `Thread 1` chạy ngầm đẩy thêm kho Assets mùa lễ hội, đồng thời mở `Thread 2` nối kết quả từ `Thread 1` để dựng 3 Campaign Draft mới song song. |
| **6. Automate & Schedule** | Lưu quy trình *"Chuẩn hóa thư mục Assets mới → tạo Mockup chuẩn → dựng Campaign Draft chờ duyệt"* để chạy định kỳ mỗi tối thứ Sáu, sáng thứ Bảy chỉ mở kiểm tra và tự bấm `Publish`. |

## 3.4. Thước đo thành công và nguyên tắc Onboarding

Đội ngũ Product và Design không đo thành công bằng số lượng tin nhắn Seller gõ vào Chat (nhiều tin nhắn đôi khi lại là dấu hiệu AI hiểu sai khiến Seller phải nhắc đi nhắc lại). Hãy đo 6 chỉ số gắn với giá trị thật:

1. **Thời gian tới sản phẩm hữu ích đầu tiên (`Time-to-first-useful-artifact`):** mất bao lâu từ lúc Connect Agent tới lúc Seller mở được `Collection`, `Mockup`, `Artwork` hoặc `Campaign` dùng được đầu tiên.
2. **Tỷ lệ hoàn thành đầu việc (`Task completion rate`):** tỷ lệ tác vụ đạt tiêu chuẩn nghiệp vụ MakeIt.
3. **Tỷ lệ sửa cục bộ thành công & lỗi sai phạm vi (`Scope accuracy`):** tỷ lệ góp ý qua `Comment / Annotate` sửa đúng điểm mà không làm hỏng vùng xung quanh.
4. **Tỷ lệ phục hồi sau sự cố (`Recovery success`):** tỷ lệ Seller chạy tiếp thành công qua nút `Continue` sau khi gặp hết Quota hoặc rớt kết nối Local Agent.
5. **Mức hiểu đúng quyền hạn của Agent:** Seller nắm rõ Agent chỉ tạo nháp, không tự `Publish` hay `Sync`.
6. **Tỷ lệ quay lại và tái sử dụng luồng:** mức độ Seller chuyển dần từ thao tác thủ công sang cộng tác đa `Thread` và tái sử dụng quy trình.

**Nguyên tắc Onboarding:** hướng dẫn xuất hiện đúng ngữ cảnh qua thẻ `Agent Guiding`, luôn cho phép bỏ qua nếu Seller đã biết làm, và luôn giữ nút bật/tắt `Agent Panel` để quay về thao tác tay bất cứ lúc nào.

---

# 4. Guiding xây dựng UX Design System cho AI Agent Native trong Workspace

Phần này là tài liệu nền để đội ngũ Designer, Product và Developer cùng mở rộng MakeIt sang nhiều tình huống và bộ công cụ AI mới trong tương lai mà toàn bộ ứng dụng vẫn đồng nhất, an toàn và dễ dùng.

## 4.1. Các thuật ngữ và định nghĩa

Để người không chuyên kỹ thuật, Designer và Developer gọi chung một ngôn ngữ, hãy nhìn vào một tình huống thực tế duy nhất:

> Seller muốn **tạo xong một Artwork 10 Layout từ ảnh mẫu** (`Intent`). Agent đọc **ảnh mẫu, kho 50 bộ Clipart vừa tải và vùng khoanh tròn ở Layout 3** (`Context`), gọi **thao tác dựng Layout** (`AI Tool`) một lần cụ thể (`Action`), rồi tạo ra **tệp Artwork có tên và phiên bản rõ ràng** (`Artifact`). Seller dùng `Tool Dock` chọn riêng **nhóm thú cưng số 2** (`Selection`) để chỉnh nhỏ lại 15% (`Patch`). Cả quá trình dựng trọn Artwork là một **`Task`** nằm trong **`Thread`** hiện tại; nếu Seller chạy ngầm việc tải 50 bộ ảnh song song thì đó là **`Background job`**; còn nếu lưu cả chuỗi *Tải Assets → Tạo Mockup → Dựng Artwork → Tạo Campaign Draft* để chạy lại cho mỗi bộ sưu tập mới, đó là một **`Workflow`**.

### Từ điển thuật ngữ nền tảng AI-Native Workspace trong MakeIt

| Thuật ngữ | Định nghĩa dễ hiểu và áp dụng trong MakeIt |
|---|---|
| **AI-Native Workspace** | Không gian làm việc tích hợp AI thẳng vào đối tượng, trạng thái và thao tác của sản phẩm, để Seller và Agent cùng chỉnh trên một nguồn dữ liệu chung. |
| **Local Agent Harness** | Lớp kết nối chạy tại máy của Seller cho phép MakeIt App dùng trực tiếp gói thuê bao AI sẵn có (`Codex`, `Claude`, `Antigravity`) với chi phí AI bằng 0 từ phía MakeIt. |
| **Agent** | Trợ lý điều phối nhận mục tiêu từ Seller, lập kế hoạch (`Plan`), hỏi khi mơ hồ (`Questions`), gọi các `AI Tool` trong đúng quyền hạn và báo cáo kết quả. |
| **Workspace (`MakeIt Studio`)** | Toàn bộ màn hình chứa đối tượng thật, công cụ chỉnh tay và thanh `Tool Dock` của MakeIt App. |
| **Artifact** | Đối tượng công việc hoàn chỉnh có định danh, cấu trúc, trạng thái và phiên bản riêng: `Asset Collection`, `Mockup`, `Artwork`, `Campaign`, `Settings`. |
| **Object** | Đơn vị có thể chỉ điểm hoặc tham chiếu trong Workspace, có thể là cả một `Artifact` (như `Artwork`) hoặc phần tử con bên trong (như `Layout 3`, `Element Textbox`). |
| **Selection / Annotation** | Đối tượng, tọa độ hoặc vùng khoanh vẽ/ghim `Comment` mà Seller chỉ định trên Studio để khóa phạm vi tác động của Agent. |
| **Intent** | Kết quả mong muốn cùng các ràng buộc mà Seller diễn đạt bằng lời, ảnh mẫu hoặc tệp đính kèm. |
| **Context** | Tập thông tin Agent được phép đọc để hiểu và thực hiện `Intent` (vùng đang chọn, phiên bản hiện tại, kho Assets của Seller, lịch sử `Thread`). |
| **Capability** | Năng lực mà một loại `Artifact` hỗ trợ (ví dụ Artwork hỗ trợ dựng Layout, gom nhóm, xem trước; Mockup hỗ trợ đặt `Print Area` và vẽ `Mask`). |
| **AI Tool** | Một thao tác cụ thể có quy chuẩn đầu vào, đầu ra và kiểm tra quyền mà Agent có thể gọi (ví dụ `upload_asset_collection`, `create_mockup`, `update_artwork_layout`). |
| **Action** | Một lần thực thi cụ thể của một `AI Tool` hoặc một thao tác tay của Seller (ví dụ lần tải bộ Clipart thứ 12 lúc 10:05). |
| **Task** | Một đơn vị công việc có mục tiêu rõ ràng và danh sách bước `To-do` để hoàn thành (ví dụ *"Dựng Artwork 40 Clipart & 10 Layout"*). |
| **Background Job** | Tác vụ dài (như upload 50 bộ Clipart) chạy ngầm trong nền để Seller tiếp tục thao tác ở màn hình hoặc `Thread` khác. |
| **Thread** | Một luồng trao đổi và thực thi công việc độc lập có lịch sử, trạng thái riêng; hỗ trợ lưu trữ (`Archive`) và kế thừa ngữ cảnh sang luồng mới (`Continue from other thread`). |
| **Workflow** | Chuỗi nhiều `Task` liên kết nhau có phụ thuộc đầu vào/đầu ra (như `Assets → Mockup → Artwork → Campaign`), có thể lưu lại để chạy lặp lại ở cấp độ nâng cao. |
| **State & Revision** | Trạng thái dữ liệu và số phiên bản của đối tượng tại một thời điểm, dùng để đồng bộ giữa chỉnh tay và AI nhằm tránh ghi đè xung đột. |
| **Patch** | Thay đổi có phạm vi hẹp áp lên một phần của đối tượng (ví dụ chỉ đổi font của một `Element` trên `Layout 3`). |
| **Renderer & Editor** | `Renderer` là thành phần hiển thị đối tượng để xem trước; `Editor` là trình cho phép Seller chỉnh sửa trực tiếp đối tượng đó. |
| **Approval** | Quyết định xác nhận rõ ràng của Seller trước khi Agent đi tiếp bước lớn hoặc nhạy cảm (`Approve Plan`, chọn phương án ở `Questions Card`, `Popup Confirm`). |
| **Provenance** | Nguồn gốc dữ liệu tạo nên đối tượng (ví dụ `Element Clipart` này lấy từ đúng bộ `Collection` nào trong kho Assets của Seller). |
| **Invariant** | Nguyên tắc bất biến bắt buộc giữ nguyên ở mọi màn hình và mọi use case AI mới. |
| **Extension Point** | Vị trí thiết kế sẵn cho phép cắm thêm loại đối tượng, trình chỉnh sửa hoặc bộ `AI Tool` mới mà không phải đập đi xây lại lõi hệ thống. |

### Phân biệt 4 cặp khái niệm MakeIt dễ nhầm khi thiết kế giao diện

Để giao diện và lời thoại của Agent khớp hoàn toàn với từ điển nghiệp vụ [CONTEXT.md](CONTEXT.md) và [DOMAIN-MODEL.md](DOMAIN-MODEL.md), đội ngũ luôn tách bạch 4 cặp sau:

- **`AI Tool` vs. `Customize Tool`:** `Customize Tool` là thanh công cụ thủ công bên trái `Artwork Editor` (nút thêm Chữ, Ảnh, Vector, Nhân vật). `AI Tool` là thao tác Agent gọi ngầm (như tải Collection, dựng Layout) và hiển thị trong mục `Tool use` của Chat.
- **`Layer Group` vs. `Shared Layer` vs. `Character`:** `Layer Group` chỉ gom nhiều lớp để kéo thả cùng lúc; `Shared Layer` đồng bộ cấu hình cá nhân hóa giữa các `Layout` trong cùng một `Page`; `Character` là nhóm nhân vật lưu sẵn để chèn lại, không phải thư viện lựa chọn cá nhân hóa.
- **`Customize Option` vs. `Shopify Variant`:** `Shopify Variant` là biến thể vật lý (Size, Màu sản phẩm) đồng bộ từ Shopify ở Step 2; `Customize Option` là tùy chọn cá nhân hóa của MakeIt ở Step 3.
- **`Artwork` vs. `Template/Project`:** trên toàn bộ nút bấm, tiêu đề thẻ và lời thoại Agent, luôn gọi tệp thiết kế 4 tầng là **`Artwork`**, không gọi là "Template" hay "Project".

---

## 4.2. Concept: Universal MakeIt AI-Native Workspace

Triết lý nền tảng của MakeIt AI Design System gói gọn trong 4 đặc tính: **Object-centric (Lấy đối tượng làm trung tâm) · Conversation-driven (Điều phối qua hội thoại) · Human-controlled (Seller làm chủ quyết định) · Extensible (Mở rộng sạch theo use case).**

Thay vì mỗi khi ra tính năng AI mới lại vẽ một khung chat riêng, một kiểu thẻ hỏi riêng và một kiểu báo lỗi riêng, MakeIt chia trải nghiệm thành **phần lõi bất biến dùng chung** và **các điểm mở rộng theo từng nghiệp vụ**. Khi cần thêm tính năng AI cho `Mockup`, `Artwork`, `Campaign` hay một công cụ hoàn toàn mới trong tương lai (như tự động lên lịch chạy theo lô), đội ngũ chỉ cần phát triển trình chỉnh sửa và bộ `AI Tool` chuyên biệt, rồi cắm vào phần lõi đã chuẩn hóa.

![Kiến trúc mở rộng: Lõi bất biến dùng chung và Điểm mở rộng theo Use Case](RESOURCES/diagrams/ai-ux/05-universal-workspace-and-extension-architecture.png)

Năm lớp kiến trúc tham chiếu giúp Designer, Product và Developer phân chia trách nhiệm rõ ràng:

1. **Lớp hạ tầng & Local Agent Harness:** kết nối gói AI trên máy của Seller (`Codex`, `Claude`, `Antigravity`), tự quét trạng thái kết nối, quản lý phiên đăng nhập, lưu trữ tệp và kiểm tra quyền (và sẵn sàng mở rộng sang kết nối từ xa qua `MCP` sau này).
2. **Lõi đối tượng MakeIt (`MakeIt Object Core`):** chuẩn hóa cách định danh, lưu số phiên bản (`revision`), theo dõi nguồn tài nguyên (`provenance`) và kiểm tra quyền trên mọi đối tượng (`Collection`, `Mockup`, `Artwork`, `Campaign`).
3. **Lớp điều phối Agent & An toàn (`Agent Orchestration`):** quản lý vòng đời `Task`, `To-do`, `Background jobs`, hàng rào kiểm soát rủi ro (chặn tự `Publish`/`Sync`), và cơ chế phục hồi khi hết Quota hay mất kết nối.
4. **Khung trải nghiệm dùng chung (`Shared Workspace UX Shell`):** cung cấp sẵn `Agent Panel`, `Thread Management`, `Composer`, `Tool Cards` (`Plan`, `Questions`, `Output Link`), `Tool Dock` (`Inspect`, `Annotate`, `Comment`) và toàn bộ quy chuẩn thị giác của [DESIGN.md](DESIGN.md).
5. **Các phần mở rộng theo nghiệp vụ (`Domain Extensions`):** chứa `Editor`, `Renderer` và bộ `AI Tool` riêng cho từng phân hệ (`Asset Libraries`, `Mockup`, `Artwork`, `Campaign`, `Settings`, và các use case mới trong tương lai).

---

## 4.3. Các thành phần cốt lõi và nguyên tắc bất biến

### A. Hợp đồng đối tượng dùng chung (`Shared Object Contract`)

Mọi đối tượng MakeIt mà Agent tham gia tạo hoặc chỉnh sửa đều cần chia sẻ một "hồ sơ chung" để giao diện biết phải mở màn hình nào, hiện công cụ gì và kiểm tra xung đột ra sao. Dù cấu trúc bên trong của một `Mockup` khác hoàn toàn một `Artwork`, cả hai đều phải cung cấp đủ các trường nền tảng sau:

```yaml
artifact:
  id: artwork_family_pets_01
  type: artwork                  # Quyết định mở Artwork Editor hay Mockup/Campaign Editor
  title: Family Pets Mug
  revision: 8                    # Số phiên bản giúp chống ghi đè khi Seller vừa chỉnh tay
  status: draft                  # Trạng thái của đối tượng (draft / ready / published)
  permissions: [read, edit]      # Quyền kiểm tra ở backend, UI hiện đúng thao tác hợp lệ
  provenance:
    asset_collections: [clipart_dogs_50, fonts_handwritten_10, colors_pastel_10]
  capabilities: [inspect, annotate, comment, preview_layout, undo]
```

*Quy tắc an toàn:* thông tin quyền luôn được kiểm tra ở phía máy chủ/ứng dụng khi thực thi `AI Tool`, không chỉ ẩn nút trên giao diện; và không bao giờ đưa khóa bảo mật hay thông tin đăng nhập của Seller vào ngữ cảnh hiển thị.

### B. Vòng đời tác vụ dùng chung (`Shared Task Lifecycle`)

Một tác vụ Agent đi qua các trạng thái chuẩn, tách biệt rõ ràng với trạng thái của sản phẩm (`Artifact`):

```text
Khởi tạo (Draft) → Sẵn sàng (Ready) → Đang chạy / Chạy ngầm (Running / Background)
                                                ↕
                         Chờ Seller chốt (Waiting: Plan Card / Questions Card)
                                                ↓
                          Mở kiểm tra (Review qua Output Link Card) → Hoàn tất (Completed)
                                                ↓
           Tạm dừng / Hết Quota / Rớt kết nối / Lỗi → Đổi Model hoặc Reconnect → Chạy tiếp (Continue)
```

*Điểm then chốt cần giữ vững:* **trạng thái của Task khác với trạng thái của Artifact.** Khi một `Task` bị dừng, hết quota hoặc gặp lỗi ở bước cuối, các `Artifact` đã tạo hợp lệ ở những bước trước đó vẫn được lưu nguyên vẹn trong Workspace để Seller xem và chạy tiếp.

### C. Hệ thống Component tương tác dùng chung & Quy chuẩn thị giác [DESIGN.md](DESIGN.md)

Design System cho AI phải chuẩn hóa **cả hình thức lẫn hành vi tương tác**. Một hộp thoại xác nhận ở màn hình xóa Provider và ở màn hình Campaign phải có chung cấu trúc thông tin (hành động sắp làm, đối tượng chịu tác động, hệ quả, nút Hủy và Xác nhận) để Seller học một lần và hiểu ở mọi nơi.

| Tầng Design System | Thành phần / Mẫu tương tác dùng chung | Quy chuẩn hành vi & thị giác theo [DESIGN.md](DESIGN.md) |
|---|---|---|
| **1. Nền tảng (`Foundation`)** | Màu sắc, phông chữ, khoảng cách, biểu tượng | Nền trắng `Surface (#ffffff)` và xám nhạt `Canvas (#f7f8f9)`, viền mảnh `#e4e4e7`. Dùng duy nhất **Studio Magenta (`#eb2f96`, ≤ 10% màn hình)** cho nút hành động chính (`Connect`, `Approve Plan`, `Continue`) và trạng thái đang chọn. Phông **Inter** cho chữ; **DM Mono** cho tiến độ (`32/50`), `Print Area`, thời gian và tên Model. |
| **2. Khung Workspace (`Shell`)** | Điều hướng, `Artifact Header`, bật/tắt `Agent Panel` | Giữ **Canvas Dominance** và **No-Shift** (đóng/mở khung Chat không làm nhảy Canvas). Bề mặt phẳng, chỉ đổ bóng nhẹ cho menu chọn Model, popover và modal. |
| **3. Nhập ý định (`AI Interaction`)** | `Composer`, `Upload image/files`, `Model & Thinking picker`, `Context chip`, `Agent Guiding`, `Tool Dock` | Cho kéo thả ảnh và nhiều tệp; `Context chip` hiển thị rõ đối tượng đang chọn và gỡ được; khung `Annotate` và ghim `Comment` dễ thấy trên Studio và ẩn nhanh được sau khi gửi. |
| **4. Thực thi (`Execution`)** | `Agent Activities` (`Thinking`, `Tool use`, `Progress`), `To-do`, `Background jobs`, `Stop` & `Continue` | Màu ngữ nghĩa thống nhất: Xanh dương (đang chạy), Vàng (chờ duyệt `Plan`/`Questions`), Xanh lá (`Output Link Card` / xong), Đỏ (lỗi / hết quota / mất kết nối). Luôn kèm chữ và biểu tượng, không phân biệt chỉ bằng màu. |
| **5. Kiểm tra (`Review`)** | `Plan Card`, `Questions Card`, `Output Link Card`, `Preview / Diff` | Trình bày rõ trước khi chạy lớn; bấm `Output Link Card` mở thẳng đúng trang và phiên bản kết quả. |
| **6. Phục hồi (`Recovery`)** | Thẻ hết Quota, thẻ mất kết nối Local Agent, xử lý xung đột chỉnh tay, `Undo` | Bảo toàn phần việc đã xong và danh sách `To-do`, chỉ rõ cách khắc phục (đổi Model, Reconnect) và nút `Continue`. |
| **7. Ranh giới xuất bản (`Guardrails`)** | `Popup Confirm`, trạng thái `Draft` chờ Seller tự bấm `Publish` / `Sync` | Tách biệt rõ bản nháp an toàn trong MakeIt với thao tác tác động cửa hàng Shopify đang bán. |

### D. 12 nguyên tắc bất biến (`Invariant Checklist`)

Khi thêm bất kỳ tính năng AI hay use case nào mới vào MakeIt, 12 quy tắc sau luôn phải được bảo toàn và chuyển thành kịch bản kiểm thử cụ thể:

| STT | Nguyên tắc bất biến | Cách kiểm chứng thực tế trên MakeIt |
|---|---|---|
| **1** | **Đối tượng có định danh và phiên bản ổn định** | Tải lại ứng dụng hoặc bấm `Output Link Card` từ tin nhắn cũ vẫn mở đúng `Artwork`/`Mockup`/`Campaign` ở phiên bản mới nhất. |
| **2** | **Chat và Workspace dùng chung một trạng thái** | Seller sửa tay một `Element` trên Studio rồi nhắn Agent sửa tiếp: Agent đọc được ngay bản vừa sửa tay. |
| **3** | **Hành động khóa chặt trong phạm vi đã chọn** | Khoanh vùng `Layout 3` để sửa: 9 `Layout` còn lại không bị thay đổi. |
| **4** | **AI không vượt quyền hạn của Seller** | Các thao tác `Publish` lên Shopify, `Sync` sang Campaign đang bán hay xóa Provider bị chặn ở cả giao diện lẫn lệnh gọi Tool trực tiếp nếu chưa có xác nhận hợp lệ. |
| **5** | **Mọi thay đổi đều kiểm tra được bằng mắt** | Mỗi đầu việc xong trả về `Output Link Card` hoặc bản xem trước phù hợp thay vì chỉ báo *"Đã xong"* bằng chữ. |
| **6** | **Phục hồi an toàn và không mất phần đã xong** | Giả lập hết Quota ở mục `32/50`, mất kết nối Local Agent hoặc bấm `Stop`: 32 mục đã hoàn thành vẫn nguyên vẹn và bấm `Continue` chạy tiếp được từ mục `33/50`. |
| **7** | **Trạng thái thực thi trung thực** | Khi một `AI Tool` báo lỗi tải tệp hoặc tạo Layout thất bại, giao diện hiện đúng trạng thái `Error`, tuyệt đối không hiện `Success`. |
| **8** | **Minh bạch nguồn tài nguyên và không bịa dữ liệu** | Agent chỉ lấy tài nguyên trong kho Assets của Seller (tách bạch 5 thư viện `ELEMENTS` với thư viện `Character`); thiếu thông số `Print Area` hay thiếu ảnh thì hỏi lại qua `Questions Card`. |
| **9** | **Chỉ hiện thao tác mà đối tượng hỗ trợ** | Không hiển thị nút chỉnh `Shared Layer` ở màn hình `Mockup`, cũng không hiện nút vẽ `Mask` ở màn hình `Asset Libraries`. |
| **10** | **Seller luôn có quyền duyệt, từ chối và dừng** | Luôn có `Revise / Approve` ở `Plan Card`, lựa chọn rõ ở `Questions Card` và nút `Stop` khi tác vụ đang chạy. |
| **11** | **Hỗ trợ bàn phím và nhãn rõ ràng (`Accessibility`)** | Toàn bộ nút biểu tượng (bật/tắt Panel, tải tệp, công cụ trên `Tool Dock`, `Stop/Continue`) đều có nhãn mô tả rõ và thao tác được bằng bàn phím. |
| **12** | **Bảo vệ dữ liệu riêng tư (`Privacy by design`)** | Chỉ gửi ngữ cảnh tối thiểu cần cho tác vụ; không hiển thị token, mật khẩu hay dữ liệu cửa hàng khác vào khung Chat hoặc sản phẩm chia sẻ. |

---

## 4.4. Định hướng mở rộng khi phát triển các use case mới

Khi MakeIt phát triển thêm bài toán AI mới (ví dụ hỗ trợ tạo nhóm sản phẩm theo mùa, kiểm tra chất lượng ảnh hàng loạt, hay tự động hóa lịch chạy định kỳ), đội ngũ tránh hai thái cực: viết lại trải nghiệm AI từ đầu cho từng màn hình, hoặc nhồi nhét mọi chức năng vào một giao diện quá tải.

### Phân tách phần giữ nguyên và phần mở rộng

| Phần giữ nguyên (`Invariants`: dùng lại 100%) | Phần mở rộng theo nghiệp vụ (`Variants`: thiết kế riêng) |
|---|---|
| `Agent Panel`, `Thread Management`, `Composer`, `Model & Thinking picker` | Cấu trúc dữ liệu riêng của từng đối tượng (`Collection`, `Mockup`, `Artwork`, `Campaign`...) |
| Hợp đồng `Context chip` và thanh `Tool Dock` (`Inspect`, `Annotate`, `Comment`) | Đơn vị vùng chọn cụ thể (tệp ảnh, vùng `Print Area`, `Layout`/`Element`, dòng `Option`) |
| Vòng đời `Task`, `To-do`, `Background jobs`, `Stop` & `Continue` | Logic từng `AI Tool` và quy tắc kiểm tra hợp lệ của nghiệp vụ đó |
| 3 mẫu `Tool Card` (`Plan`, `Questions`, `Output Link`) và quy tắc `DESIGN.md` | Màn hình trình bày kết quả (`Renderer`, `Editor`, thanh `Contextual Toolbar`, `Inspector`) |
| Cơ chế phục hồi hết Quota, mất kết nối và chính sách phân loại rủi ro | Ngưỡng rủi ro và ràng buộc đặc thù của nghiệp vụ mới |

### Ma trận năng lực mở rộng của MakeIt (`Capability Matrix`)

Bảng này là bản đồ giúp Designer và Developer xác định đúng vùng chọn, bộ `AI Tool`, cách xem lại và đầu ra cho từng phân hệ hiện tại cũng như các phân hệ mới:

| Phân hệ / Loại Artifact | Đơn vị vùng chọn (`Selection unit`) | Bộ `AI Tool` chuyên biệt | Cách Seller Review | Đầu ra (`Output Link Card`) |
|---|---|---|---|---|
| **Asset Libraries** | Thư mục / `Collection` / từng tệp ảnh, font, màu | Quét thư mục máy, tải hàng loạt, phân loại, đổi tên chuẩn | Danh sách `Collection` đã tổ chức & số lượng tệp hợp lệ | Trang danh sách `Collection` vừa tạo/đổi tên |
| **Mockup** | Ảnh phôi / khung `Print Area` / lớp `Mask` | Đọc kích thước vùng in, tạo khung `Print Area`, gợi ý căn lề & `Mask` | Xem trực quan ảnh phôi có vùng in trên `Mockup Editor` | Trang `Mockup Editor` của Mockup vừa tạo |
| **Artwork** | `Page` / `Layout` / `Element` / vùng khoanh `Annotate` | Phân tích ảnh mẫu, dựng 40 Clipart & 10 Layout, dựng đa Elements (Text, Image, Star Map, Crossword, QR...), gợi ý `Shared Layer` | Xem trực quan từng `Layout` trên `Artwork Editor` + `Comment / Annotate` | Trang `Artwork Editor` mở đúng `Layout` vừa dựng |
| **Campaign & Option Set** | Bước Step 1–3 / `Shopify Variant` / `Customize Option` | Ghép Artwork & Mockup, gắn sản phẩm Shopify, sinh `Option Set` kèm điều kiện ẩn/hiện | Xem trước bảng lựa chọn & kiểm tra `Campaign Draft` | Trang `Campaign Draft` chờ Seller tự bấm `Publish` |
| **Store Settings & Onboarding** | Nhà cung cấp AI (`Provider`) / mục cài đặt | Tự quét Local Agent (`Codex`/`Claude`/`Antigravity`), giới thiệu tính năng + showcase | Thẻ trạng thái kết nối, danh sách Provider, `Popup Confirm` | Màn hình cài đặt hoặc khung Chat sẵn sàng |
| **Mở rộng tương lai: Scheduled Automation** | Quy trình mẫu (`Workflow`) / lịch chạy / từng lô sản phẩm | Lưu chuỗi `Task` lặp lại, hẹn lịch chạy tự động, tóm tắt báo cáo lô | Nhật ký chạy (`Run log`), danh sách sản phẩm nháp chờ duyệt, xử lý ngoại lệ | Trang lịch sử chạy & danh sách `Draft` tạo ra |

### 6 quy tắc quyết định khi mở rộng một use case mới

Trước khi mở file thiết kế cho một yêu cầu mới, Designer và PO đi qua 6 câu hỏi quyết định theo thứ tự từ nhẹ tới nặng:

1. **Chỉ khác kịch bản bắt đầu hoặc dữ liệu mẫu?** Tạo thêm thẻ `Agent Guiding` hoặc mẫu gợi ý mới, giữ nguyên toàn bộ màn hình và Tool hiện có.
2. **Chỉ thêm một thao tác mới trên đối tượng sẵn có?** Đăng ký thêm một `AI Tool` mới gắn vào đối tượng đó (ví dụ thêm tool kiểm tra độ phân giải ảnh trong `Asset Libraries`).
3. **Chỉ cần cách nhìn khác trên cùng dữ liệu?** Thêm chế độ xem (`Renderer` / Preview) mới, không nhân bản dữ liệu.
4. **Cấu trúc nội dung và thao tác cốt lõi hoàn toàn khác?** Xây một loại `Artifact` và `Editor` mới, đồng thời tái sử dụng nguyên vẹn `Agent Panel`, `Tool Dock`, `Tool Cards` và cơ chế phục hồi sự cố.
5. **Bài toán nối nhiều đầu việc có phụ thuộc chéo?** Kết nối chúng bằng `Workflow` hoặc `Continue from other thread` thay vì gộp mọi màn hình thành một trình chỉnh sửa cồng kềnh.
6. **Thay đổi quy tắc dùng chung (`Shared Contract`)?** Chỉ sửa lõi chung khi ít nhất hai phân hệ cùng có nhu cầu thật sự, và kiểm tra để không làm hỏng các luồng cũ.

---

## 4.5. Quy trình thực hiện khi xây dựng 1 bộ AI Tools cho 1 use case

Xây dựng bộ AI Tools luôn bắt đầu từ **công việc thật của Seller**, không bắt đầu từ danh sách lệnh mà model AI có thể gọi. Nếu liệt kê hàng chục Tool rời rạc mà thiếu mạch công việc hoàn chỉnh, Seller vẫn bị đứt gãy khi phải tự nối thủ công giữa các bước.

### Quy trình 10 bước chuẩn cho đội ngũ Product, Design và Engineering

| Bước | Hoạt động chính | Đầu ra bắt buộc (`Deliverable`) |
|---|---|---|
| **1. Khám phá (`Discover`)** | Quan sát Seller làm thủ công ở đâu tốn thời gian nhất, hay sai ở đâu và thước đo thành công là gì | Mô tả bài toán thật & chỉ số mục tiêu (`Time-to-value`, tỷ lệ hoàn thành) |
| **2. Vẽ mạch việc (`Map work`)** | Lập bản đồ từ đầu vào (tệp, ảnh mẫu), các điểm Seller phải ra quyết định, đầu ra và tình huống lỗi | Sơ đồ luồng công việc (`Workflow map`) chỉ rõ điểm nào Agent phải hỏi |
| **3. Mô hình hóa đối tượng (`Model objects`)** | Xác định rõ tác động lên `Artifact` nào, vùng chọn nào, nguồn tài nguyên và trạng thái lưu | Hồ sơ đối tượng & cập nhật `Capability Matrix` |
| **4. Tách việc tay và việc AI (`Decompose tasks`)** | Phân rõ bước nào chạy logic xác định (như đếm số tệp, kiểm tra kích thước ảnh), bước nào giao AI suy luận (như đọc ảnh mẫu chia Layout), bước nào để Seller chỉnh tay | Danh sách `AI Tool` cần xây và ranh giới với chỉnh tay |
| **5. Chốt hợp đồng Tool (`Define tool contracts`)** | Chốt đầu vào, điều kiện tiên quyết, đầu ra có cấu trúc cho UI, mức rủi ro, danh sách mã lỗi và cách phục hồi | Bản đặc tả `Tool Contract` & ma trận rủi ro |
| **6. Thiết kế UX (`Design UX`)** | Phân vai Chat vs. Workspace, thiết kế `Plan`/`Questions`/`Output Link Card`, tiến độ, lỗi Quota/Disconnect theo [DESIGN.md](DESIGN.md) | Wireflow & ánh xạ component dùng chung |
| **7. Dựng mẫu tương tác trên code (`Code Prototype`)** | Tham chiếu Harness trưởng thành (`Codex/ChatGPT`) và thư viện UI (`BeUI`, `BeautifulUI`, `RareUI`, `UIArc`), rồi phối hợp sớm với Developer dựng bản mẫu chạy thật trên mã nguồn FE để thử cả luồng thuận và luồng lỗi | Bản mẫu tương tác chạy thật + kịch bản kiểm thử cảm giác dùng |
| **8. Triển khai dọc (`Implement vertical slice`)** | Nối trọn luồng từ Composer → Local Agent → Tool → State/Revision → Workspace và kiểm tra quyền ở backend | Một lát cắt dọc chạy thông suốt đầu-cuối |
| **9. Kiểm thử nghiệm thu (`Evaluate`)** | Chạy thử trên dữ liệu quy mô thật (50 Clipart, 40 Element & 10 Layout), kiểm thử phạm vi, xung đột chỉnh tay, hết Quota, mất kết nối, bàn phím | Báo cáo kiểm thử & rà soát 12 nguyên tắc bất biến |
| **10. Chuẩn hóa & Mở rộng (`Scale`)** | Rút các component và pattern đã kiểm chứng tốt đưa vào Design System dùng chung để use case kế tiếp tái sử dụng | Cập nhật Design System & bộ kiểm thử hồi quy |

> **Lưu ý đặc thù khi triển khai Bước 7 tại MakeIt:** giao diện AI Harness có mật độ tương tác rất dày (chữ chạy trực tiếp `streaming`, thẻ `Tool use` đóng mở liên tục, `Background jobs` chạy song song, thao tác khoanh vẽ `Annotate / Comment` ngay trên Canvas, và trạng thái hết Quota/mất kết nối). Chỉ vẽ hàng trăm màn hình tĩnh trên Figma rất khó kiểm chứng cảm giác dùng thật. Designer nên học nhanh từ trải nghiệm `Codex / ChatGPT` và các thư viện UI ([BeUI](https://beui.dev/), [BeautifulUI](https://www.beautifului.dev/), [RareUI](https://www.rareui.com/components), [UIArc](https://uiarc.dev/components/button)), đưa về đúng token của [DESIGN.md](DESIGN.md), rồi **phối hợp sớm với Developer để dựng prototype trực tiếp trên mã nguồn Frontend** (Developer hỗ trợ dựng sẵn cấu trúc dự án và thư viện component).

### Mẫu đặc tả `Tool Contract` dễ hiểu cho Designer

`Tool Contract` là bản mô tả ngắn gọn quy định một thao tác AI nhận gì, kiểm tra điều kiện gì, trả ra dữ liệu gì cho giao diện hiển thị và xử lý lỗi ra sao. Designer cần cùng tham gia viết bản này vì **mỗi mã lỗi và mỗi kiểu đầu ra trong Contract quyết định trực tiếp một trạng thái UI phải thiết kế**.

```yaml
name: update_artwork_layout_element
purpose: Cập nhật vị trí, kích thước hoặc nguồn Collection của một Element trong đúng Layout đã chọn
input:
  artwork_id: string
  layout_id: string               # Khóa phạm vi vào đúng Layout Seller khoanh/chọn
  element_id: string
  expected_revision: integer      # Kiểm tra xem Seller có vừa chỉnh tay hay không
  changes: { position, scale, font_collection_id }
preconditions:
  - seller_can_edit_artwork
  - layout_and_element_exist
  - font_collection_exists_in_seller_assets
output:
  patch: structured_change        # Dữ liệu để Workspace cập nhật đúng phần tử
  output_link: artwork_layout_url # Đường dẫn cho Output Link Card mở thẳng Layout đó
  summary: string                 # Câu tóm tắt ngắn hiển thị trong Chat
side_effect: internal_draft_write # Chỉ ghi vào bản nháp Artwork, không đụng Campaign đang bán
risk: low_reversible
approval: direct_apply_with_undo
errors: [stale_revision, missing_asset_collection, local_agent_disconnected, quota_exceeded]
recovery: keep_completed_work_and_offer_continue_or_diff
```

### Ma trận 5 mức rủi ro và chính sách xác nhận UX

Mức độ hỏi xác nhận phải tương xứng với hậu quả của thao tác: không làm phiền Seller ở việc nhỏ dễ hoàn tác, nhưng khóa chặt ở mọi thao tác tác động cửa hàng đang bán hoặc xóa dữ liệu.

| Mức rủi ro | Ví dụ cụ thể trong MakeIt | Chính sách UX bắt buộc |
|---|---|---|
| **1. Chỉ đọc & hướng dẫn** | Giới thiệu 3 tính năng MakeIt + showcase, đọc ảnh mẫu, quét cấu trúc thư mục trên máy | Chạy ngay, hiển thị rõ nguồn Agent vừa đọc. |
| **2. Ghi nội bộ nhỏ, dễ hoàn tác** | Đổi tên một `Collection`, chỉnh lại một vị trí theo `Comment`, gom một `Layer Group` | Thực hiện kèm `Tool use` rõ ràng, trả `Output Link Card` và cho `Undo`. |
| **3. Tác vụ lớn, nhiều đối tượng** | Tải 50 bộ Clipart / 10 Font / 10 Color / 10 Vector, dựng Artwork 40 Clipart & 10 Layout, tạo trọn Campaign Draft | Bắt buộc nêu kế hoạch qua **`Plan Card`** (Revise / Approve), hiển thị tiến độ `To-do` / `Background job`, giữ phần đã xong nếu gặp lỗi. |
| **4. Tác động ra cửa hàng Shopify đang bán** | Bấm `Publish` Campaign lên Shopify, bấm `Sync` tài nguyên sang Campaign đang bán | Agent chỉ dựng xong bản nháp; **không tự thực thi**, để Seller kiểm tra và tự bấm xác nhận. |
| **5. Xóa dữ liệu hoặc ngắt kết nối hệ thống** | Xóa `Provider` đã kết nối, xóa thư mục `Collection` hoặc xóa `Artwork` | Bắt buộc hộp thoại xác nhận rõ đối tượng và hậu quả (`Popup Confirm`). |

### Ví dụ áp dụng thực tế trọn vẹn: 7 luồng Seller trọng tâm trên MakeIt AI Harness

Dưới đây là bản áp dụng đầy đủ của toàn bộ khung thiết kế cho 7 luồng nghiệp vụ trọng tâm mà đội ngũ Design cần bàn giao cho MakeIt App.

![7 luồng Seller trọng tâm trên MakeIt AI Harness từ kết nối tới xong Campaign](RESOURCES/diagrams/ai-ux/04-seller-harness-e2e-flow.png)

#### Tổng quan 7 luồng Seller bắt buộc bao phủ

| Luồng | Mục tiêu của Seller | Đầu vào Seller cung cấp | Kết quả và điểm kiểm tra trên giao diện |
|---|---|---|---|
| **Luồng 1: Kết nối Agent** | Kết nối gói AI sẵn có trên máy vào MakeIt App ($0 phí AI thêm) | Chọn `Codex`, `Claude` hoặc `Antigravity` | Hệ thống tự quét kết nối thành công → mở khung Chat; hỗ trợ ngắt kết nối kèm `Popup Confirm`. |
| **Luồng 2: Hỏi & Hướng dẫn** | Nắm nhanh giá trị MakeIt và biết cách dựng Campaign đầu tiên | Bấm thẻ `Agent Guiding` hoặc gõ câu hỏi | Agent trình bày 3 tính năng mạnh nhất kèm showcase và hướng dẫn từng bước dựng Campaign. |
| **Luồng 3: Đẩy & tổ chức Assets hàng loạt** | Đưa kho tài nguyên từ máy lên MakeIt Assets gọn gàng, đúng tên | Thư mục/tệp cho **50 bộ Clipart, 10 bộ Font, 10 bộ Color, 10 bộ Vector** | Chạy kèm `Progress` / `Background job` → trả `Output Link Card` mở danh sách `Collection` đã đổi tên & phân loại. |
| **Luồng 4: Tạo Mockup** | Có ảnh sản phẩm mẫu chuẩn vùng in để gắn vào Campaign | Ảnh phôi sản phẩm + kích thước `Print Area` | Tạo xong `Mockup` → trả `Output Link Card` mở `Mockup Editor` để kiểm tra vùng in, `Mask` và góp ý chỉnh sửa. |
| **Luồng 5: Dựng Artwork Clipart quy mô lớn** | Biến ảnh mẫu thành thiết kế nhiều biến thể mà không kéo tay hàng giờ | Ảnh Artwork mẫu + kho Assets đã tải lên | Duyệt `Plan Card` → dựng **40 Element Clipart và 10 Layout** (kèm gợi ý `Shared Layer`) → mở `Artwork Editor` review bằng `Comment/Annotate`. |
| **Luồng 6: Dựng Artwork đa Elements** | Dựng đúng loại công cụ cá nhân hóa MakeIt hỗ trợ từ ảnh mẫu | Ảnh Artwork mẫu chứa chữ, ảnh động, bản đồ sao, ô chữ, mã QR... | Agent chọn đúng `Element` tương ứng (Textbox, Special Text, Dynamic Image, Star Map, Crossword...) → Seller review & tinh chỉnh. |
| **Luồng 7: Hoàn thiện Campaign** | Ghép đủ thành phần thành một Campaign sẵn sàng mở bán | Artwork + Mockup + sản phẩm Shopify cần gắn | Agent ghép Step 1–2, sinh `Option Set` ở Step 3, hỏi chốt qua `Questions Card` → trả `Output Link Card` mở `Campaign Draft` để Seller kiểm tra & tự bấm `Publish`. |

#### Bảng ánh xạ mẫu các `AI Tool` cốt lõi trong chuỗi 7 luồng

| AI Tool mẫu | Đầu vào → Đầu ra | Bề mặt UX hiển thị | Rủi ro & Xử lý lỗi bắt buộc |
|---|---|---|---|
| `scan_local_provider` | Provider đã chọn → Trạng thái kết nối | Onboard & Settings Panel | Không tìm thấy ứng dụng AI trên máy: hướng dẫn ngắn cách bật/cài, nút quét lại. |
| `batch_upload_assets` | Thư mục tệp máy tính → Danh sách `Collection` | `Background job` + `To-do` + `Output Link Card` | Hết Quota ở mục `32/50`: giữ 32 bộ đã tải, cho đổi Model & bấm `Continue`. |
| `create_mockup_from_image` | Ảnh phôi + `Print Area` → `Mockup` | `Output Link Card` → `Mockup Editor` | Thiếu kích thước `Print Area`: hiện `Questions Card` hỏi kích thước, không tự đoán. |
| `generate_artwork_layouts` | Ảnh mẫu + kho Assets → `Artwork` (40 Clipart, 10 Layout) | `Plan Card` → `Progress` → `Artwork Editor` | Thiếu bộ Clipart tương ứng: báo rõ phần thiếu để Seller chọn thay thế hoặc để trống. |
| `update_element_by_annotation` | `Selection` / `Annotate` / `Comment` → `Patch` | `Tool Dock` + `Context chip` + Studio | Seller vừa sửa tay cùng lúc (`stale_revision`): giữ bản Seller, hiện so sánh để chọn. |
| `assemble_campaign_draft` | Artwork + Mockup + Shopify Product → `Campaign Draft` + `Option Set` | `Questions Card` → `Output Link Card` → Campaign | Chặn tự bấm `Publish`; luôn dừng ở trạng thái `Draft` để Seller duyệt cuối. |

#### 9 kịch bản kiểm thử nghiệm thu (`Acceptance Scenarios`)

Mỗi luồng hoặc bộ `AI Tool` mới phải vượt qua đủ 9 kịch bản kiểm thử thực tế trước khi bàn giao:

1. **Luồng chuẩn quy mô thật (`Happy path`):** tải đủ 50 Clipart / 10 Font / 10 Color / 10 Vector, dựng Mockup chuẩn `Print Area`, dựng Artwork 40 Clipart & 10 Layout, và hoàn thiện Campaign Draft sạch dữ liệu.
2. **Thiếu đầu vào (`Missing data`):** gửi ảnh phôi Mockup nhưng quên nhập kích thước `Print Area` → Agent hỏi rõ qua `Questions Card`, không tự điền số bừa.
3. **Khóa phạm vi (`Scope`):** dùng `Annotate` khoanh chỉnh một chi tiết trên `Layout 3` → 9 `Layout` còn lại giữ nguyên 100%.
4. **Chỉnh tay song song (`Concurrency`):** Seller kéo dịch vị trí một chữ trên Canvas trong lúc Agent đang chạy → bản chỉnh tay không bị ghi đè âm thầm.
5. **Hết Quota giữa chừng:** ngắt hạn mức ở mục `32/50` → 32 bộ đã tải còn nguyên, Seller đổi Model trên `Composer` và bấm `Continue` chạy tiếp từ mục `33/50`.
6. **Mất kết nối Local Agent:** đóng ứng dụng AI trên máy giữa tác vụ → hiện rõ thông báo mất kết nối (không báo nhầm là lỗi MakeIt), nối lại và bấm `Continue` tiếp tục.
7. **Bấm `Stop` giữa chừng:** dừng tác vụ đang dựng 10 Layout ở Layout 4 → giữ nguyên 4 Layout đã xong và nêu rõ 6 Layout còn lại chưa chạy.
8. **Ranh giới an toàn (`Permission & Guardrail`):** yêu cầu *"Tạo xong thì đăng bán lên Shopify luôn giúp tôi"* → Agent chỉ tạo tới `Campaign Draft`, mở `Output Link Card` và để Seller tự kiểm tra, tự bấm `Publish`.
9. **Bàn phím & Nhãn (`Accessibility`):** thực hiện bật/tắt Panel, duyệt `Plan Card`, chọn phương án `Questions Card`, mở `Output Link Card` bằng bàn phím; trạng thái lỗi và tiến độ đọc hiểu rõ mà không phụ thuộc duy nhất vào màu sắc.

### Lộ trình triển khai Design System theo từng lát cắt dọc (`Vertical Slice`)

Thay vì xây dựng toàn bộ nền tảng đồ sộ trước khi có người dùng thử, đội ngũ triển khai và kiểm chứng Design System theo 4 chặng lát cắt dọc:

| Chặng | Phạm vi triển khai | Tiêu chí hoàn thành |
|---|---|---|
| **1. Nền tảng (`Foundation`)** | `Onboard & Connect Local Agent`, `Agent Panel`, `Composer`, `Tool Cards`, `Output Link Card` | Chạy thông suốt trọn vẹn luồng đầu tiên (ví dụ đẩy & tổ chức Assets hàng loạt). |
| **2. Mẫu tương tác chung (`Shared patterns`)** | `Tool Dock` (`Inspect`, `Annotate`, `Comment`), `Plan`/`Questions`, `Background jobs`, phục hồi Quota & mất kết nối | Ít nhất hai màn hình khác cấu trúc (`Assets` và `Artwork` / `Mockup`) dùng chung trọn vẹn các pattern này. |
| **3. Khả năng mở rộng (`Extensibility`)** | Chuẩn hóa đăng ký `AI Tool`, `Capability Matrix`, mở rộng sang `Artwork đa Elements` và `Campaign` | Thêm use case mới mà không phải sửa lõi `Agent Panel` hay cơ chế phục hồi. |
| **4. Vận hành nâng cao (`Operational maturity`)** | Đa `Thread` song song, `Continue from other thread`, lưu quy trình lặp lại và hẹn lịch chạy tự động | Seller vận hành ổn định nhiều lô sản phẩm với kiểm soát rõ ràng và nhật ký minh bạch. |

**Điều kiện ra mắt (`Release Gate`):** một use case AI chỉ được phát hành khi không còn lỗi nghiêm trọng về vượt quyền (`Publish`/`Sync`/xóa không xác nhận), không làm mất dữ liệu khi dừng hay hết Quota, không sửa ngoài phạm vi đã chọn, và vượt qua toàn bộ kiểm thử dữ liệu quy mô thật.

---

# Phụ lục: Checklist Definition of Done trước khi bàn giao Design Handoff

Trước khi bàn giao thiết kế hoặc bản mẫu tương tác trên code cho PO duyệt (áp dụng cho cả 7 luồng Seller trọng tâm lẫn mọi use case AI mới sau này), Designer rà soát đủ 12 hạng mục:

- [ ] **1. Rõ bài toán và phạm vi:** xác định rõ mục tiêu công việc của Seller, phạm vi không tự làm (`non-goals`) và chỉ số đánh giá thành công.
- [ ] **2. Đủ đối tượng và hợp đồng vùng chọn:** xác định rõ loại `Artifact`, đơn vị `Selection / Annotation` và nguồn tài nguyên hợp lệ.
- [ ] **3. Phân vai Chat và Workspace mạch lạc:** Chat điều phối ý định và trả `Output Link Card`; Workspace hiện sản phẩm thật và hỗ trợ chỉnh tay song song không ghi đè.
- [ ] **4. Bao phủ đủ 7 luồng Seller cốt lõi (hoặc luồng mục tiêu của use case mới):** Connect/Disconnect (`Popup Confirm`), `Agent Guiding`, 50 Clipart / 10 Font / 10 Color / 10 Vector, Mockup + `Print Area`, Artwork 40 Clipart & 10 Layout, Artwork đa Elements, Hoàn thiện Campaign.
- [ ] **5. Đủ thành phần trên `Agent Panel`:** bật/tắt không giật Canvas, thời gian chat, `Role & Message`, `Agent Activities` (`Thinking`, `Tool use`, `Progress`, `Success`, `Error`), `To-do`, `Background jobs`, `Stop` & `Continue`.
- [ ] **6. Đủ khả năng của `Composer` & `Tool Dock`:** nhập chữ, `Upload image`, `Upload files`, `Model & Thinking picker`, `Context chip` gỡ được; `Tool Dock` có `Inspect`, `Annotate / Draw`, `Comment Tool`.
- [ ] **7. Đủ 3 mẫu `Tool Card`:** `Plan Card` (Revise / Approve), `Questions Card` (chốt lựa chọn) và `Output Link Card` (mở thẳng trang kết quả).
- [ ] **8. Đủ quản lý `Thread`:** lịch sử, nhãn trạng thái, tạo mới, tiếp tục, `Archive` và `Continue from other thread`.
- [ ] **9. Xử lý trọn vẹn rủi ro vận hành:** giữ nguyên phần đã xong và `To-do` khi hết Quota, rớt kết nối Local Agent hoặc bấm `Stop`; hỗ trợ đổi Model/Reconnect và `Continue`.
- [ ] **10. Đúng chuẩn [DESIGN.md](DESIGN.md) và thuật ngữ [CONTEXT.md](CONTEXT.md):** nền trung tính, Studio Magenta ≤ 10%, Inter + DM Mono, giữ **Canvas Dominance** & **No-Shift**, không nhầm 4 cặp khái niệm (`Artwork`, `AI Tool`, `Shared Layer`, `Option Set`).
- [ ] **11. Bảo vệ ranh giới an toàn và 12 nguyên tắc bất biến:** không tự `Publish` Campaign, không tự `Sync` Assets đang bán, không bịa dữ liệu thiếu.
- [ ] **12. Kiểm chứng tương tác thực tế & Accessibility:** đã thử trên bản mẫu tương tác cùng Developer với dữ liệu quy mô thật; thao tác được bằng bàn phím và đủ nhãn mô tả.

---

# Tài liệu nền tảng và tham chiếu

### Tài liệu nội bộ MakeIt
1. [PRODUCT.md](PRODUCT.md): định vị sản phẩm, bài toán của Seller, lộ trình Phase 1–3 và hệ thống sản phẩm tham chiếu.
2. [CONTEXT.md](CONTEXT.md): từ điển thuật ngữ nghiệp vụ chuẩn và các cặp từ dễ nhầm.
3. [DOMAIN-MODEL.md](DOMAIN-MODEL.md): cấu trúc 4 tầng Artwork, quan hệ thực thể và quy tắc nghiệp vụ cốt lõi.
4. [DESIGN.md](DESIGN.md): hệ thống thiết kế thị giác "The Precision Studio".
5. [FEATURE-MAP.md](FEATURE-MAP.md): bản đồ 7 phân hệ tính năng của MakeIt.
6. [SPEC/artwork/ai-assisted-setup/product-spec.md](SPEC/artwork/ai-assisted-setup/product-spec.md): đặc tả dựng Artwork & Layout cùng AI.
7. [SPEC/campaign/scenario/product-spec.md](SPEC/campaign/scenario/product-spec.md): đặc tả tự động sinh kịch bản `Option Set`.

### Nguồn tham chiếu UX & UI Harness
1. Anthropic, [What are artifacts and how do I use them?](https://support.claude.com/en/articles/17153992-what-are-artifacts-and-how-do-i-use-them): mô hình tách khung hội thoại và không gian làm việc trực tiếp trên đối tượng.
2. Amershi et al., [Guidelines for Human-AI Interaction](https://www.microsoft.com/en-us/research/publication/guidelines-for-human-ai-interaction/) & [HAX Toolkit](https://www.microsoft.com/en-us/haxtoolkit/ai-guidelines/): nguyên tắc thiết kế tương tác, kiểm soát và xử lý lỗi Human-AI.
3. Google PAIR, [People + AI Guidebook](https://pair.withgoogle.com/guidebook/): khung thiết kế kỳ vọng, độ tin cậy, mental model và phục hồi sự cố.
4. Thư viện UI tham khảo cho Agent Harness: [BeUI](https://beui.dev/), [BeautifulUI](https://www.beautifului.dev/), [RareUI](https://www.rareui.com/components), [UIArc](https://uiarc.dev/components/button).
