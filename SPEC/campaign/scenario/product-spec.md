# Đặc tả sản phẩm — Tự động sinh Scenario từ Artwork

- **Tính năng:** Tự động sinh Scenario từ Artwork (`5.4.1` trong [FEATURE-MAP.md](../../../FEATURE-MAP.md))
- **Đối tượng sử dụng:** Seller (nhận, xem trước và chọn kịch bản Option Set khởi tạo từ Artwork) · Buyer (trải nghiệm bộ tùy chọn có tổ chức trên Storefront)
- **Trạng thái:** `ready-for-dev`
- **Cập nhật:** 2026-12-05
- **Thiết kế Figma:** [Create Kampaign — 3. Setup option sets](https://www.figma.com/design/4AvNnaaNPtHSowvSxdGsLg/Create-Kampaign?node-id=121-13087&m=dev)

## 1. Overview

Tự động sinh Scenario là cơ chế chuyển đổi cấu hình cá nhân hóa đã bật trên Artwork thành một hoặc nhiều kịch bản Option Set khởi tạo ngay khi Seller mở Step 3 của Campaign. Mỗi kịch bản tự động tạo đầy đủ tùy chọn từ thiết kế, tùy chọn chọn bố cục theo trang, nhánh chọn bộ sưu tập và điều kiện ẩn/hiện bắt buộc, kết hợp AI đặt nhãn dễ hiểu theo ngôn ngữ cửa hàng, gom nhóm quản lý theo nhân vật và sắp xếp thứ tự hợp lý trước khi Seller xem trước và chọn áp dụng.

Mọi kịch bản chỉ đóng vai trò bộ đề xuất khởi tạo: sau khi chọn, Seller có toàn quyền chỉnh sửa mọi tùy chọn, nhãn, thứ tự và điều kiện trong Option Set Editor; những tham số nguồn chưa khai báo được giữ trống để Seller tự hoàn thiện thay vì bị tự động điền giá trị giả định.

**Phạm vi triển khai:**
- [x] Chuẩn hóa dữ liệu đầu vào chung và cơ chế phân loại 5 trường hợp sinh kịch bản (đủ cấu hình, thiếu tham số setup, thiếu định nghĩa khả năng, dữ liệu nguồn hỏng, Artwork tĩnh).
- [x] Sinh tự động toàn bộ tùy chọn cho 15 Elements (6 Core Elements và 9 Personalize Elements) cùng hỗ trợ mở rộng cho plugin mới theo hợp đồng đầu vào chung.
- [x] Xử lý chuẩn `Shared Layer`, chọn bố cục độc lập từng trang, phân nhánh nhiều bộ sưu tập và các điều kiện ẩn/hiện bắt buộc.
- [x] Tích hợp lớp AI theo hướng dẫn cố định để đề xuất nhãn tùy chọn theo ngôn ngữ cửa hàng, nhóm quản lý theo nhân vật, thứ tự hiển thị và điều kiện ngữ nghĩa.
- [x] Hỗ trợ đầy đủ luồng Seller trong màn chọn kịch bản gồm xem trước từng kịch bản, chọn áp dụng, bắt đầu trống, tạo lại khi Artwork đổi và cơ chế tự thử lại khi AI gặp lỗi.

## 2. Context & Usecases

Một Artwork hoàn chỉnh có thể bật hàng chục quyền cá nhân hóa trên nhiều trang, nhiều biến thể bố cục và nhiều bộ sưu tập tài nguyên (tóc, áo, phông chữ, màu sắc, hiệu ứng ảnh, đồ họa bản đồ sao hay lịch kỷ niệm). Nếu Seller phải tự thêm từng tùy chọn, đặt tên, tạo công tắc chuyển bộ sưu tập và nối từng điều kiện ẩn/hiện bằng tay thì rất tốn thời gian và dễ sai sót liên kết.

Các tình huống sử dụng chính:
- **Nhận nhanh bộ Option Set sẵn sàng tinh chỉnh khi mở Step 3 lần đầu:** Seller bấm bắt đầu Step 3, xem trước các phương án sắp xếp (như đặt lời chúc trước hay đặt chọn bố cục trước), chọn phương án ưng ý rồi vào Editor chỉnh thêm chi tiết.
- **Tự động tách nhánh cho phần tử dùng nhiều bộ sưu tập:** Khi một vùng ảnh động gắn 2 bộ sưu tập (như Tóc Hè và Tóc Đông), hệ thống tự sinh 1 ô chọn bộ sưu tập và 2 tùy chọn nhánh kèm điều kiện hiển thị tương ứng mà Seller không cần nối thủ công.
- **Giữ rõ ranh giới khi Artwork chưa đủ tham số hoặc gặp lỗi nguồn:** Nếu Artwork chưa đặt sẵn giới hạn ký tự hay kiểu hiển thị cụ thể, hệ thống vẫn sinh cấu trúc tùy chọn và giữ trống trường thiếu để Seller tự điền trong Editor; còn nếu tài nguyên tham chiếu đã bị xóa thì hệ thống báo đúng điểm lỗi và chặn áp dụng thay vì bịa giá trị thay thế.

## 3. Expected Results

Sau khi sử dụng cơ chế tự động sinh Scenario, Seller có được:
- **Tiết kiệm thời gian dựng Option Set cho mọi quy mô Artwork:**
  - **Bao phủ đồng nhất toàn bộ 15 Elements:** từ văn bản, ảnh, vector đến bản đồ sao, mã QR, ô chữ, tìm chữ, đám mây từ, lịch, Spotify, pha mặt trăng và bản đồ địa điểm.
  - **Gọn gàng ngay từ lúc khởi tạo:** nhãn hiển thị đúng ngôn ngữ cửa hàng, gom nhóm theo từng nhân vật/chủ thể để dễ quản lý và sắp thứ tự hợp lý cho Buyer.
  - **Không sai liên kết nguồn:** mọi liên kết trang, bố cục, `Shared Layer`, bộ sưu tập và điều kiện bắt buộc do hệ thống khóa chặt thay vì giao cho AI suy đoán.
- **Toàn quyền kiểm soát và tinh chỉnh sau khi chọn kịch bản:** mọi tùy chọn sinh ra đều chỉnh sửa tự do trong Option Set Editor, mở lại không bị ghi đè và không tự điền giá trị mặc định ngoài ý muốn của Seller.
- **Xử lý an toàn mọi tình huống lỗi:** Artwork thay đổi giữa chừng, tài nguyên bị xóa hoặc AI trả kết quả sai ràng buộc đều được chặn rõ ràng, giữ nguyên bộ tùy chọn hiện tại của Seller.

## 4. Userflows

### 4.1 Luồng khởi tạo, chọn kịch bản (`ScenarioPicker`) và xử lý thay thế

| Bước 1: Mở Step 3 từ Campaign Overview | Bước 2: Phân tích & sinh kịch bản (`Loading`) | Bước 3: Xem trước & áp dụng (`ScenarioPicker`) |
|---|---|---|
| ![Điểm bắt đầu Step 3 Setup option sets trên Campaign Overview](../step3-option-set/images/option-set-start-01-step3-entry.png) | ![Đang phân tích Artwork và sinh Scenario](../step3-option-set/images/option-set-start-02-building-loading.png) | ![Chọn Scenario gợi ý hoặc Start from scratch kèm khung xem trước](../step3-option-set/images/option-set-start-03-scenarios.png) |
| Mở Step 3 lần đầu (hoặc chủ động yêu cầu tạo lại) sẽ đọc Artwork hiện tại theo từng trang; mở lại bộ đã lưu sẽ vào thẳng Editor giữ nguyên chỉnh sửa. | Hệ thống sinh bộ tùy chọn nguồn, điều kiện bắt buộc và gọi AI tổ chức nhãn/nhóm/thứ tự; nhấn hủy (`Cancel` / `×`) dừng ngay và giữ nguyên bộ cũ. | Chuyển qua lại giữa các kịch bản để xem nhãn, nhóm, thứ tự, điều kiện và khung xem trước; bấm chọn dùng (`Use this scenarios`) nạp vào Editor (có cảnh báo nếu thay thế bộ đang có) hoặc bắt đầu trống (`Start from scratch`). |

## 5. Business Rules & Data

### 5.1 Phân công trách nhiệm Hệ thống vs. AI và phân loại 5 trường hợp đầu vào
- **Phân công cố định:**
  - **Hệ thống quyết định:** tùy chọn nào được phép sinh, kiểu dữ liệu, đích áp dụng, `Shared Layer`, tập giá trị hợp lệ, tham số khởi tạo, liên kết `Layout` / `Collection` và `Option Conditional` bắt buộc.
  - **AI chỉ đề xuất (theo [guideline cố định](ai-guideline.md)):** `Option Label`, `Group` quản lý (cả hai theo **ngôn ngữ cửa hàng** gắn với Campaign), `Option Order`, `Option Conditional` theo ý nghĩa thiết kế và `Custom Swatch Option` dùng chung khi nhiều bộ sưu tập có quan hệ ánh xạ đầy đủ 1-1. AI tuyệt đối không quyết định `Required`, giới hạn nhập, `Default value`, `Initial value`, quyền upload hay tập tài nguyên.
- **5 trường hợp phân loại đầu vào bắt buộc:**
  - **Đủ cấu trúc, đủ cấu hình:** sinh đầy đủ và cho chọn vào Editor.
  - **Đủ cấu trúc, thiếu tham số setup (default, kiểu hiển thị, nguồn giá trị trống):** giữ cấu trúc đã biết, để trống trường thiếu để Seller tự hoàn thiện trong Editor; không tự lấp bằng mặc định ngầm của MakeIt (như `Inter`, `Trim text`, ngày hiện tại, `New York` hay Layout/Collection đầu tiên).
  - **Thiếu định nghĩa hoặc chưa tích hợp adapter của khả năng:** báo rõ `Page` / phần tử / khả năng thiếu; chặn lần sinh và giữ nguyên bộ cũ (không gọi AI bịa định nghĩa, không âm thầm bỏ phần tử).
  - **Dữ liệu nguồn hỏng (tài nguyên đã xóa, default trái ràng buộc, liên kết shared sai):** báo chính xác nguồn lỗi, chặn lần sinh và giữ nguyên bộ cũ.
  - **Artwork hoàn toàn tĩnh (không bật khả năng cá nhân hóa nào):** không gọi AI, thông báo không có tùy chọn nguồn và cho Seller chọn `Start from scratch`.

### 5.2 Quy tắc sinh tùy chọn nguồn, `Shared Layer`, `Select layout` và `Collection`
- **Tính độc lập của khả năng cá nhân hóa:** lớp tĩnh và công tắc tắt không sinh tùy chọn. Mỗi khả năng độc lập đang bật sinh tùy chọn tương ứng (ví dụ tắt `Personalize text` nhưng bật `Font`/`Text color` vẫn sinh tùy chọn cho chữ cố định; tắt chọn/tải vector nhưng bật `Allow adjust color` ở `Single color` vẫn sinh tùy chọn đổi màu). Không suy ra quyền cá nhân hóa chỉ vì tab `Design` có thuộc tính đó.
- **`Shared Layer`:** đọc 1 bộ `Personalize Settings` dùng chung cho toàn liên kết, sinh 1 bộ tùy chọn duy nhất (không nhân theo số lớp hay số Layout), đặt **ngoài `Group`**, và dùng điều kiện hợp các Layout có chứa thành viên (bỏ điều kiện Layout nếu xuất hiện ở mọi Layout của Page).
- **`Select layout`:** mỗi Page có `> 1` Layout sinh riêng 1 `Swatch Option` (`Required = true`); Page chỉ có `1` Layout không sinh `Select layout`.
- **Phân nhánh `Collection` (áp dụng độc lập cho Image, Vector, Font, Color, Pattern):**
  - `1` Collection: sinh trực tiếp `1` tùy chọn chọn mục trong Collection đó.
  - `N >= 2` Collections: sinh `1` `Custom Swatch Option` chọn Collection (`Required = true`) và `N` tùy chọn nhánh liên kết cùng thuộc tính đích, mỗi nhánh gắn `Option Conditional` trỏ về đúng giá trị Collection.
  - `Swatch Option` chung do AI đề xuất chỉ hợp lệ khi mỗi giá trị ánh xạ đầy đủ sang tất cả các khả năng mà nó điều khiển (không được ẩn bớt hoặc dùng lại sai nhánh khi thiếu bộ tương ứng).

### 5.3 Quy tắc khởi tạo tham số tối thiểu và đặc thù các Element
- **Khởi tạo tối thiểu (giữ nguyên khi nạp vào Editor):**
  - `Required = true` mặc định cho tùy chọn nội dung, `Select layout` và `Swatch Option` chọn Collection (bỏ qua `Required` khi bị ẩn bởi `Condition`).
  - `Initial value` của Text lấy đúng nội dung Artwork (không gồm `Prefix`/`Surfix`, không lấy dữ liệu thử ở `Buyer preview`); `Default value` tài nguyên lấy đúng giá trị mặc định hợp lệ của Artwork; `Thumbnail` của giá trị lấy thumbnail của tài nguyên nguồn.
  - Các trường chưa khai báo ở nguồn (`Placeholder`, `Help text`, `Tooltip`, `Button CTA`, `Display font`, `Capitalization`, `Trim text`, `Allow emojis`, `Max. length`, `Regex`, `Default Layout`, `Default Collection`) **phải giữ trống / chưa cấu hình** cho Seller tự thiết lập.
- **Quy tắc đặc thù theo nhóm Element (chi tiết đầy đủ tại [ma trận sinh option](option-generation-matrix.md)):**
  - **`Text color` và `Text pattern`:** áp dụng cho cả `Textbox` và toàn bộ 7 loại `Special Text` (gồm cả `Circle`); Artwork chặn bật đồng thời, còn dữ liệu cũ nếu có cả hai thì lựa chọn Buyer bấm sau thay thế lựa chọn trước (không pha màu lên Pattern).
  - **`Image Placeholder` và `Apply effects`:** chỉ có `Upload image` + `Apply effects` (bỏ `Apply tools`); `1` effect thì tự áp (không sinh tùy chọn chọn effect); `>= 2` effects sinh thêm `1` `Swatch Option` chọn effect (`Default value` là giá trị đầu tiên, không có `Original`/`No effect`, hiển thị cả trước khi tải ảnh).
  - **9 Personalize Elements:** tuân thủ đúng bộ công tắc nguồn đã chốt cho `Star Map` (`Date and Location` 00:00 giờ địa phương + `Style`), `Crossword` (`Personalize text`), `QR Code` (`Personalize link` + `Upload icon/logo`), `Word Search` (`Personalize text` word tags), `Word Cloud` (`Personalize text` tách `Main word` và `Other words`), `Calendar` (`Date` đồng bộ 5 thành phần), `Spotify` (`Song` đồng bộ 5 thành phần), `Moonphase` (`Date` + `Style`) và `Map` (`Location` + `Style`).

### 5.4 `Group`, `Option Order`, `Option Conditional`, giữ dữ liệu tạm và xử lý lỗi AI
- **`Group` và `Option Order`:**
  - Chỉ tạo `Group` ở cấp nhân vật/chủ thể (làm phẳng group lồng nhau trong cùng nhân vật, không tạo group rỗng; Buyer trên Storefront luôn thấy danh sách phẳng nhưng các tùy chọn cùng nhân vật đứng liền kề).
  - `Swatch Option` luôn đứng trước tùy chọn phụ thuộc. Biến thể thứ tự chính gồm `Layout → Quote → Nhân vật` và `Quote → Layout → Nhân vật` (chỉ đặt `Quote` trước `Layout` khi `Quote` không phụ thuộc `Layout`; không ép phải luôn có `Quote` hay luôn có đúng `2` Scenario).
- **`Option Conditional` và giữ tạm dữ liệu trong cùng phiên cá nhân hóa:**
  - Bảo toàn điều kiện `Layout` và `Collection` bắt buộc kết hợp `And` với điều kiện ngữ nghĩa AI đề xuất.
  - Khi tùy chọn bị ẩn do điều kiện: ẩn khỏi Buyer, bỏ qua `Required`, thuộc tính Artwork không còn tùy chọn hiệu lực trở về mặc định thiết kế (không tự xóa phần tử hay reset thuộc tính khác), đồng thời **giữ tạm giá trị Buyer đã nhập** trong cùng lần cá nhân hóa để khôi phục ngay khi tùy chọn hiện lại.
  - Đơn hàng và Printfile chỉ lấy dữ liệu có hiệu lực của Layout đang chọn trên từng Page; `Custom option` không đưa vào Order/Printfile.
- **Cơ chế hủy, đổi phiên bản Artwork và thử lại lỗi AI:**
  - Artwork thay đổi trong lúc đang sinh/xem Scenario: không cho áp dụng bản cũ, báo Artwork đã thay đổi và yêu cầu sinh lại từ phiên bản mới.
  - Lỗi gọi AI: tự động thử lại ngầm `3` lần; nếu lỗi đến lần thứ `4` mới hiển thị lỗi và nút `Retry`, giữ nguyên bộ tùy chọn hiện tại (không tự chuyển sang bộ rỗng hay bộ cơ bản). Bấm `Retry` mở chu kỳ đếm mới. Nếu kết quả AI vi phạm ràng buộc hợp lệ (mất/nhân đôi khả năng, vòng lặp điều kiện, ghi đè cạnh tranh cùng đích) thì chặn áp dụng, chỉ rõ điểm vi phạm và cho `Retry`.

## 6. Decisions

| Chủ đề | Quyết định |
|---|---|
| Ranh giới Hệ thống vs. AI | Hệ thống khóa chặt cấu trúc nguồn, liên kết, giá trị và tham số; AI chỉ đề xuất `Option Label`, `Group`, `Option Order`, `Option Conditional` ngữ nghĩa và `Custom Swatch Option` chung (khi ánh xạ đủ 1-1). |
| Khởi tạo tối thiểu (không bịa default) | Tham số chưa có ở nguồn luôn giữ trống để Seller tự thiết lập trong Editor; chỉ giữ các mặc định nghiệp vụ rõ ràng (`Required = true` cho tùy chọn nội dung / `Select layout` / `Collection Swatch`, và giá trị đầu tiên cho `Swatch Option` chọn effect khi có `>= 2` effects). |
| Ngôn ngữ đầu ra của AI | `Option Label` và tên `Group` dùng ngôn ngữ của cửa hàng (`Store`) gắn với Campaign, không lấy ngôn ngữ tên layer hay ngôn ngữ cố định. |
| Xử lý lỗi AI & xung đột phiên bản | Thử lại ngầm `3` lần, báo lỗi + `Retry` ở lần thứ `4` (giữ bộ cũ, không fallback bộ cơ bản); chặn áp dụng nếu Artwork đổi giữa chừng hoặc đầu ra vi phạm ràng buộc. |
| Giữ tạm dữ liệu khi ẩn bởi Condition | Giữ tạm giá trị Buyer đã nhập trong cùng lần cá nhân hóa để khôi phục khi tùy chọn hiện lại, nhưng khi đang ẩn chỉ dùng mặc định Artwork cho Preview và không đưa dữ liệu bị ẩn vào Printfile. |

## 7. References

- **Tài liệu chi tiết cùng thư mục Scenario:**
  - [Ma trận sinh option cho toàn bộ Elements](option-generation-matrix.md)
  - [Guideline AI cố định](ai-guideline.md)
  - [Bộ ví dụ kiểm chứng đầu vào và kết quả](examples.md)
  - [Engineering Handoff: Hợp đồng dữ liệu và kiểm chứng](engineering-handoff.md)
  - [Phụ thuộc nguồn khi tích hợp capability](working-notes.md)
- **Tài liệu cùng phân hệ và liên quan:** [Tổng quan Campaign](../overview.md) · [Step 3: Setup Option Sets](../step3-option-set/product-spec.md) · [Tổng quan Elements](../../artwork/elements/overview.md)
- **Tài liệu nền tảng:** [FEATURE-MAP.md](../../../FEATURE-MAP.md) · [CONTEXT.md](../../../CONTEXT.md) · [DOMAIN-MODEL.md](../../../DOMAIN-MODEL.md)
