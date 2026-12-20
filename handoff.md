# Handoff: thiết kế AI agent (Fiora) cho Campaign Step 3

Cập nhật: 2026-12-16. Đọc hết file này trước khi làm tiếp.

## 1. Tóm tắt

- **Người dùng** là product designer của MakeIt, trao đổi bằng tiếng Việt.
- **Mục tiêu:** thiết kế trợ lý AI dạng chat trong Campaign **Step 3 – Create option sets**. Seller chat yêu cầu, AI tạo và chỉnh option giúp họ.
- **Cách làm:** người dùng chuẩn bị sẵn các **block chat trên Figma**. AI thật sau này sẽ ghép các block đó thành câu trả lời. Việc hiện tại là thiết kế block, chưa phải viết code.
- **Đang ở đâu:** đã có board 15 nhóm block cho kịch bản "cho buyer đổi màu áo", kèm prototype luồng chính. Việc tiếp theo là ghép khung chat vào màn Step 3 thật (xem mục 7).

**Kịch bản mẫu:** artwork "Cat Mom" có người phụ nữ mặc áo hồng. Seller nhắn *"Let buyers change the color of the woman's shirt"*. Kết quả mong muốn là option kiểu Image swatch gồm các mẫu áo, buyer bấm mẫu nào thì áo trên artwork đổi theo.

## 2. Link và ID Figma

**File chính:** Create-Artwork, fileKey `vcGwy2vzC6VpcVLoghRrOE`, page `6. AI` (`14573:41022`)

| Thứ | Node ID |
|---|---|
| **Board đang làm** "AI Option Set · Add an option" | `19092:27075` |
| **Prototype** "Prototype · Add an option" (9 frame, bắt đầu ở `1 Typing`) | `19103:29245` |
| **Component mới** "Local components · Option set" | `19091:27034` |
| Ref style: AI Text Setup | `18536:21155` |
| Ref style: AI Rename | `18540:21155` |
| Ref style: AI Search Clipart | `18551:21155` |

Link board: https://www.figma.com/design/vcGwy2vzC6VpcVLoghRrOE/Create-Artwork?node-id=19092-27075

**File Campaign:** Create-Kampaign, fileKey `4AvNnaaNPtHSowvSxdGsLg`

| Thứ | Node ID |
|---|---|
| Modal Create option sets | `2922:94072` |
| Demo 4 type (Image swatch, Text swatch, Dropdown swatch, Dropdown) và các setting | `3127:35422` |

Người dùng có thể tự dời hoặc sửa board. Luôn tìm theo node ID và đọc lại trạng thái trước khi sửa, đừng tin tọa độ cũ.

## 3. Quyết định người dùng đã chốt

1. **Xem trước rồi mới làm.** AI đưa đề xuất, seller bấm nút chốt thì mới thêm hoặc lưu.
2. **Chưa có option nào khi bắt đầu.** Entry point là Step 3 trống ("No options yet"), artwork có nhiều page. Vì vậy đã xóa case "Already an option".
3. **Bộ ảnh luôn có sẵn** từ phần Personalize trong Artwork Editor. Không cần case "áo chưa có bộ ảnh".
4. **Mặc định là Image swatch.** Dưới card có một câu chữ gợi ý kiểu khác, **không có nút**, để không gây xao nhãng. Seller hỏi thì mới hiện so sánh bằng hình. Bấm Cancel thì AI gợi ý kiểu khác.
5. **Mọi thứ của AI canh trái**, kể cả nút. Chỉ tin nhắn của user nằm bên phải.
6. **Giọng có cảm xúc, giống người** (Ooh, Yay, Hmm, Oops…).
7. **Follow-up sau mỗi bước hoàn tất chỉ có một nút: "Preview as buyer".**
8. **Đang tập trung happy case.** "Needs a choice" được ẩn (layer `Later · Needs a choice`), không xóa.
9. Hai mẫu áo cờ Mỹ bị trùng được ẩn bớt, còn 6 mẫu.

## 4. Quy tắc thiết kế đang áp dụng

**Layout** (lấy từ 3 ref)
- Card chat rộng 329px, padding 24 trên dưới và 16 hai bên, khoảng cách 16. Nội dung rộng 297px.
- Board: cột trái là số, tên và mô tả nhóm; bên phải là các trạng thái, tối đa 4 trạng thái một hàng.
- Nút: primary nền đen đứng trước, secondary viền xám, Cancel chỉ có chữ. Nhãn nút phải nói rõ kết quả ("Show as images", không dùng "Change").
- Dùng instance của bộ `Fiora/*` có sẵn và token, text style có sẵn. Không vẽ lại.

**Copy**
- UI bằng tiếng Anh. Trả lời người dùng bằng tiếng Việt.
- Mỗi lượt tối đa một từ cảm thán, ở đầu câu, rồi tới thông tin.
- Gọi theo nội dung thiết kế ("her shirt"), tránh từ kỹ thuật ("layer").
- Câu lỗi phải nói rõ có gì bị thay đổi hay không.
- Nút, nhãn và trạng thái giữ trung tính.

**Hành vi**
- Gõ "ok" không được tính là xác nhận, phải bấm nút.
- Sửa bằng chat tạo card mới, card cũ chuyển sang `Replaced`.
- Mỗi câu trả lời chỉ có một block cần quyết định, đặt ở cuối.

## 5. Những gì đã có trên board

| Nhóm | Trạng thái |
|---|---|
| 01 Find the layer | Thinking, Finding, Reading images |
| 02 Preview before adding | Ready to review, Trying a color, Steps opened |
| 03 Add the option | Adding, Added |
| 04 Compare styles | Hint under the card, Compare, Picked, New card |
| 05 Ask for a style directly | Text swatch, Dropdown, Added |
| 06 Rename the title | Review, Saved |
| 07 Mark as required | Review, Saved, Make it optional |
| 08 Show help text | Draft ready, New draft, Saved |
| 09 Set a default | Pick one, Picked, Asked by name, Saved |
| 10 Several at once | Review, Saved |
| 11 Add more options | Review, One unchecked, Adding, Added |
| 12 Add a new color | Not in the artwork |
| 13 Change or cancel | Changed by chat, Canceled, Typed "ok" |
| 14 Stop and errors | Couldn't add, Stopped |
| 15 Composer | Empty, Typing, Running |

**Component mới đã tạo**

| Component | Node ID | Dùng để |
|---|---|---|
| `Fiora/Option set card` | `19091:27175` | Card đề xuất. Image swatch có Review, Adding, Added, Canceled, Replaced. Ba type còn lại chỉ có Review và Added |
| `Fiora/Swatch option` | `19091:27043` | Một ô mẫu: Default, Hover, Selected |
| `Fiora/Setting change` | `19109:27936` | Thay đổi setting dạng cũ → mới: Review, Saved, Canceled |
| `Fiora/Style option` | `19116:28651` | Thẻ so sánh kiểu hiển thị: 3 type × Selected Yes/No |

**Giới hạn đã biết**
- Prototype chỉ nối luồng chính, áo đỏ/hồng và Cancel. Chưa nối nhánh đổi kiểu, Stop và Preview as buyer. Chọn áo đỏ rồi Add thì màn sau vẫn hiện áo hồng. Chưa ai bấm thử ở chế độ Present.
- Ảnh áo cắt từ ảnh chụp màn hình nên độ phân giải thấp, cần thay bằng asset gốc.

## 6. Kiến thức nền về sản phẩm

Nguồn: `SPEC/campaign/` (đọc `overview.md`, `step3-option-set/product-spec.md`, `scenario/product-spec.md` trước). Step 1 và Step 2 mới nắm qua overview, chưa đọc chi tiết.

- **Campaign** = 1 Artwork + nhiều Mockup + nhiều sản phẩm Shopify + Option Set. Ba bước: chọn artwork và mockup, gắn sản phẩm, thiết lập option.
- **Option "From design element"** gắn với layer trong artwork: đổi preview, vào đơn hàng và Printfile. Gỡ ra chỉ là xóa mềm. **Không thêm được giá trị mới** ở Step 3, nên muốn thêm màu phải vào artwork.
- **Custom option** không đổi preview, không vào đơn hàng hay Printfile. Vì vậy AI không được tạo Custom option "Shirt" thay cho option lấy từ layer: nhìn giống nhưng áo không đổi.
- Image swatch, Text swatch, Dropdown swatch và Dropdown đổi qua lại tự do, dùng chung bộ giá trị.
- Setting của swatch: Type, Option label, Swatch value (sửa tên, ẩn/hiện, sắp xếp), Mark option as required, Show help text, Default value.

## 7. Việc cần làm tiếp

**Ưu tiên: ghép khung chat vào màn Step 3 thật**, từ lúc "No options yet" đến khi có option "Shirt", kèm layer áo sáng lên trên artwork và dòng "Shirt" hiện mờ ở cột trái khi đang chờ duyệt. Cần người dùng gửi **link Figma của màn Step 3 trống** (mới chỉ có ảnh chụp).

**Câu hỏi đang chờ người dùng trả lời** (các đề xuất dưới đây chưa được duyệt):

| Câu hỏi | Đề xuất |
|---|---|
| Khung chat đặt ở đâu? | Thêm mục **Fiora** ở menu trái dưới "Add", và nút **Ask Fiora** cạnh "Add option" |
| Card có ghi tên page không? | Có, ví dụ "Image swatch · 6 values · Front page" |
| Option mới mặc định bắt buộc hay không? | Chưa rõ. Card đang có dấu `*`, nhưng ảnh setting lại chưa tick, và nhóm 07 giả định chưa bắt buộc |
| Thay đổi nhỏ (đổi tên…) có cần bấm xác nhận? | Đang giữ xác nhận. Cách khác: làm luôn kèm Undo |
| "Thêm các option" nghĩa là thêm option khác hay thêm màu? | Đã vẽ cả hai (11 và 12), có thể ẩn bớt |
| Block so sánh kiểu có quá cao không? | Có thể bỏ Dropdown thường |
| Ẩn nhóm 14 để chỉ còn happy case? | Nên ẩn |
| Sửa 3 board ref theo canh trái và giọng mới? | Chưa làm, hỏi trước khi sửa |
| Nối Preview as buyer và nhánh đổi kiểu vào prototype? | Cần link màn Preview as buyer |

## 8. Thư mục và môi trường

Gốc: `/Users/nguyentoan/Documents/Campaign agent` (không phải git repo)

| Đường dẫn | Nội dung |
|---|---|
| `SPEC/` | Đặc tả sản phẩm MakeIt |
| `fe-editor-dev/` | Code FE thật (Next.js 15, React 19, pnpm, Node 22.13.1). Tải ZIP nên không có git. Chưa cài dependency, chưa có `.env`. Option set ở `src/components/campaign/option-sets/`. Đọc `AGENTS.md` trước khi sửa; không tự commit hay push |
| `poc-main/fiora/` | POC chat Fiora (Vite, React). Chạy theo kịch bản viết sẵn, chưa có AI thật. Luật ghép block ở `src/components/fiora-chat/compose/agent.ts`, vòng đời xác nhận ở `engine/decisions.ts` |
| `collab-canvas/` | Repo phát hành của Collab, không có mã nguồn |
| `.collab/` | Dữ liệu canvas, đừng xóa hay commit |
| `logo-t.png` | Logo chữ T đã tách nền, dùng cho việc portfolio |

**Collab** (canvas local, bản 0.10.1, cài ở `~/.collab/`, lệnh `collab` đã nằm trong PATH qua `~/.zshrc`): http://127.0.0.1:4310, có 2 frame là "Create option sets" và "Fiora – Artwork Editor (POC)". Frame Fiora cần dev server đang chạy:

```sh
cd "/Users/nguyentoan/Documents/Campaign agent/poc-main/fiora" && npx vite --host 127.0.0.1 --port 5174 --strictPort
```

Mở lại canvas: `collab open --dir "/Users/nguyentoan/Documents/Campaign agent"` (nếu terminal chưa nhận lệnh, mở terminal mới hoặc gọi `~/.collab/bin/collab`). Canvas của `~/Documents/Port` chạy riêng, cổng đổi mỗi lần mở.

**GitHub:** lần kiểm tra gần nhất, máy chưa đăng nhập GitHub ở terminal và chưa có `gh`, `brew`. Repo private của `MakeIT-POD` phải tải ZIP từ web.

## 9. Lưu ý kỹ thuật khi sửa Figma

- Cần Figma MCP có quyền ghi (`use_figma`). Đọc skill `figma-use` trước, và chạy các lệnh ghi lần lượt.
- `findOne`/`findAll` **không tìm được bên trong instance vừa clone**. Đi qua `.children` từng lớp.
- Gọi `setReactionsAsync` có thể tự thêm flow starting point. Lọc trùng trước khi gán `flowStartingPoints`.
- Nút dùng property `Label#18579:0`, tin nhắn user dùng `Message#18580:10`.
- Thêm nhóm vào board thì đánh số lại các nhóm sau, và kiểm tra board có đè lên prototype hay node khác không.
- Chụp ảnh kiểm tra sau mỗi lần sửa. Mỗi lần gọi trả tối đa 5 ảnh.

## 10. Việc khác đang dở: portfolio cá nhân

Tách biệt với Campaign. Chưa sửa gì vì **chưa biết code nằm ở đâu**.
- Phần liên hệ: từ 4 card còn 3 (Email, LinkedIn, Phone), bỏ hoặc thay các dòng phụ. Hỏi lại người dùng thông tin liên hệ, file này cố ý không ghi.
- Thay logo chữ "Toan" bằng `logo-t.png`.
- Có thể nằm trong `~/Documents/Port` (có `CGMWTJULY2026` và `blunt-original`), chưa được xác nhận.

## 11. Cách làm việc với người dùng

- Trả lời tiếng Việt, ngắn, dễ hiểu. Tránh thuật ngữ kỹ thuật, giải thích bằng ví dụ khi họ nói "không hiểu".
- Với ý tưởng mới: đề xuất và chờ duyệt, rồi mới vẽ trên Figma.
- Khi họ chốt một quy tắc, rà và áp dụng cho toàn bộ board, kể cả prototype.

## 12. Case thứ hai: Skin color (làm ngày 2026-12-16)

- **Artwork:** `Image/Artwork/` là ornament "The Year I Became a Godmother" (người mẹ đỡ đầu và em bé, tên Harper, Sophia). Ảnh giá trị nằm trong `Image/Skin color/` (4 ảnh webp có tên in sẵn: Light, Tan, Brown, Dark). `Image/` còn có `Boy hair`, `Girl hair`, `Sex` đã chuẩn bị cho các option sau.
- **Board:** "AI Option Set · Skin color", node `19275:28714`, cùng page `6. AI`, nằm bên phải board áo. 14 nhóm, cùng cấu trúc board áo (bỏ nhóm "Already an option" và "Needs a choice"), tên nhóm 12 đổi thành "Add a new skin tone". Không có prototype.
- **Component mới** (frame `Local components · Skin color`, `19271:28669`): `Fiora/Swatch option · Skin`, `Fiora/Option set card · Skin` (4 ô trên một hàng, 4 type), `Fiora/Style option · Skin`. `Fiora/Setting change` dùng lại bản cũ.
- **Đã chốt:** option đổi màu da của **em bé** (tên option "Baby skin color", layer "Baby skin"). Giả định còn lại: mặc định chọn **Tan**, layer nằm trên "Front page".

## 13. Ba board tiếp theo (làm ngày 2026-12-16)

Cùng page `6. AI`, nằm nối tiếp bên phải board Skin color, cùng cấu trúc 14 nhóm. Mỗi board có frame component riêng (`Local components · <tên>`) gồm Swatch option, Option set card, Style option.

| Board | Node | Giá trị | Ảnh |
|---|---|---|---|
| AI Option Set · Boy hair style | `19282:30163` | 5: Auburn, Blonde, Curly, Swept, Side part | `Image/Boy hair` |
| AI Option Set · Girl hair style | `19284:31301` | 4: Buns, Wavy, Bow bun, Pigtails | `Image/Girl hair` |
| AI Option Set · Choose Baby's Gender | `19287:32380` | 2: Boy, Girl (mặc định Girl) | `Image/Sex` |

- **Tên giá trị tóc là do mình tự đặt** theo hình, vì file ảnh không có chữ. Người dùng nên đổi lại nếu có tên chính thức.
- Board giới tính dùng ô vuông 72px, các board khác dùng ô theo số lượng giá trị.
- Ngữ cảnh: giới tính của baby đổi ảnh baby trong artwork. Chưa vẽ case "hiện kiểu tóc theo giới tính" (điều kiện ẩn/hiện Boy hair hay Girl hair theo lựa chọn giới tính). Đây là bước hợp lý tiếp theo.
- Chưa làm prototype bấm thử cho 4 board skin color, boy hair, girl hair, gender.

## 14. Board text input: Baby's Name (làm ngày 2026-12-16)

- **Board:** "AI Option Set · Baby's Name", node `19291:33208`, cùng page `6. AI`, nối tiếp bên phải board giới tính. 11 nhóm: 01 đến 03 happy path, 04 đến 07 đổi setting bằng chat (giới hạn ký tự, viết hoa, câu chữ, nhiều thay đổi), 08 setting xung đột (emoji, Trim text), 09 sửa hoặc hủy, 10 lỗi, 11 composer.
- **UI text input** lấy từ thư viện MI-System, file `9LVRqcPv8bjdhb17s9J3Zi`, component set `option-preview/ text-input` (key `8d2b4212c9528f76c44d64b748acd33d840095ab`). Import bằng `importComponentByKeyAsync`: variant `active` key `490efe819761f4aa5ff8e9827a6946fdff6f3ab2`, `default` key `d55425d3d89546357451b7175997c5d931a65fe2`. Variant `default` **không vẽ dấu `*` bắt buộc** dù có property `required`, nên dùng variant `active` và đổi màu chữ placeholder cho giống `default`.
- **Component mới:** `Fiora/Text option card · Baby name` (`19290:33372`, 6 trạng thái: Review, Typing, Adding, Added, Canceled, Replaced), nằm trong frame `Local components · Baby name`. Card gồm UI text input giống hình mục tiêu (label, ô nhập, counter `0/12`, help text). **Bảng Settings đã bị bỏ theo yêu cầu của người dùng**, setting chỉ được nói trong lời AI và phần trace.
- **Setting Fiora chọn từ yêu cầu** (khớp panel Text input thủ công trong Create-Kampaign node `656:43122`): Option label `Baby's Name`, Mark required bật, Placeholder `Type here`, Max length 12, Show help text bật kèm câu hướng dẫn, Restrict input Custom (chỉ chữ cái tiếng Anh và khoảng trắng), Allow emojis tắt, **Trim text tắt** để một dấu cách vẫn được tính là "không có chữ". Capitalization, Initial value và Add chains to nameplate giữ mặc định.
- Các setting còn lại của panel (Type Text area, Max number of lines, Max characters per line) chưa có kịch bản riêng. Gợi ý "longer message box" chỉ là một dòng chữ nhạt.

## 15. Board điều kiện hiển thị (làm ngày 2026-12-16)

- **Board:** "AI Option Set · Conditions", node `19304:33997`, cùng page `6. AI`, nối tiếp bên phải board Baby's Name. 11 nhóm: 01 đến 03 happy path (2 rule Boy và Girl, mỗi rule có Show và When), 04 một rule, 05 nhiều option chung một rule, 06 hai điều kiện với And hoặc Or, 07 vòng lặp, 08 thay rule cũ, 09 xóa option mà option khác phụ thuộc, 10 sửa hoặc hủy, 11 lỗi.
- **Kịch bản:** *"If the gender is boy, show skin color, boy hair style and baby's name. If it's girl, show skin color, girl hair style and baby's name."* AI tạo 2 rule với When là `Choose Baby's Gender` `is any of` `Boy` hoặc `Girl`. Skin color và Baby's Name nằm trong cả hai rule.
- **UI lấy từ luồng manual** (Create-Kampaign nodes `656:45220` và `1127:60918`): khối **Show** (nhãn hồng, các chip có icon), mũi tên, khối **When** (nhãn xanh) chứa thẻ `when-item` (tên option, toán tử, giá trị, thùng rác), nối nhau bằng `And ▾` hoặc `Or ▾`. Rule nhiều option chung một điều kiện đúng như multi-select Add condition.
- **Component:** `Fiora/Condition rule` (`19297:34198`, 3 trạng thái Review, Applied, Canceled, có property Title, Chip 1 đến 3, Show chip 2 và 3, Second condition, Logic). Thẻ `when-item` và `when-item-2` import từ thư viện bằng `importComponentSetByKeyAsync` (keys `67d3b4ea03c0af8bf637c78e0bd5bea95b024ff3` và `2a5429079c0234ad0c8093328789132eb3068787`). Khi nhúng vào chat phải đặt khung `dropdown/expand` bên trong thành FILL thì thẻ mới co vừa 297px.
- **Không import được** component set `card-condition/ show-when` (key `86894d56d58cbfdcf75b2b91492a7b09b74d1319`) vì chưa publish cho file này. Khối Show và When được dựng lại theo đúng số đo trong file gốc: nền `#f7f8f9`, bo 16, padding 12, nhãn Show `#eb2f96`, nhãn When `#1188ff`, chip nền `#f4f4f5` viền `#e4e4e7` bo 12.
- **Giả định:** quy tắc "Or" khi một option thuộc cả hai rule được thể hiện bằng hai rule Boy và Girl, kèm một câu ghi chú.

## 16. Fiora tạo Campaign (Step 3) từ Artwork (cập nhật 2026-12-20)

### 16.1 Bối cảnh và mục tiêu
- Fiora là AI agent hỗ trợ seller ở **Campaign Step 3 (Option Set)**. Việc đang làm là thiết kế **block chat trên Figma** để sau này ghép thành UI prototype. Chưa viết code.
- **Job chính của seller:** *Khi có một artwork đã setup xong, tôi muốn mở bán nó thật nhanh, buyer dễ chọn, để bán được hàng mà không mất thời gian setup.*
- Phạm vi: **chỉ Step 3**, **chỉ happy case** (artwork đã đủ Personalize). Chưa tính: thiếu setup, artwork tĩnh, AI lỗi / Retry, link không đọc được, artwork đổi giữa chừng.
- Cách nghĩ: **JTBD nhìn từ seller** (nỗi lo, kết quả họ muốn), không cắt theo task của AI. Seller non-tech chỉ gõ chung chung ("set conditions"), nên Fiora phải **hỏi lại bằng lựa chọn cụ thể** thay vì chờ seller mô tả.

### 16.2 Hai case
| | Case 1 · Dùng scenario có sẵn | Case 2 · Tạo từ đầu |
|---|---|---|
| Điểm bắt đầu | Mở Step 3, hệ thống đã sinh sẵn scenario từ Personalize. Seller bấm "Use this scenario" rồi vào Editor | Seller bấm "Start from scratch" hoặc nhờ Fiora làm |
| Ai làm chính | Seller thao tác trên giao diện | Fiora (plan → tạo → hỏi) |
| Fiora | **Không tự lên tiếng.** Seller gọi mới trả lời | Dẫn dắt cả luồng |
| Block | Panel, E1–E6 | Section flows cũ, C1–C6, S1–S7 |

- **Scenario** = thứ tự các option trên form buyer. Engine sinh tối đa 2 scenario (khác nhau chỉ ở thứ tự: Layout → Quote → Nhân vật hoặc ngược lại). Artwork ornament College Student gần như chỉ có 1. **Quyết định:** Fiora không nhắc tới scenario với seller.
- **Vị trí Fiora trong Option Set Editor:** panel bên phải, bật/tắt được. Khi thu gọn là chat box ở cuối modal (kiểu Shopify Sidekick). Composer tự gắn chip option đang chọn.

### 16.3 Ràng buộc từ SPEC và code (không phá)
- Option sinh từ Personalize: **type, required, default, value do hệ thống khóa**. AI chỉ được đề xuất label (ngôn ngữ store), group theo nhân vật, thứ tự, condition theo ngữ nghĩa.
- Fiora được **đổi display type** (cùng nhóm: text ↔ text, value ↔ value) và **ẩn value** theo prompt. Không thêm value mới cho option từ design element, không đổi required / default.
- Condition bắt buộc (layout, collection) hệ thống tự gắn, không hỏi. Condition ngữ nghĩa mới cần hỏi seller.
- Seller đã chọn option nào hiện ở Personalize nên **không có bước xác nhận danh sách option**.
- Publish là rủi ro mức 4: Fiora chỉ dựng draft, **không tự Publish**.
- Nguồn: `SPEC/campaign/scenario/*`, `SPEC/campaign/step3-option-set/product-spec.md`, `AI-UX-FRAMEWORK.md`. Code: `fe-editor-dev/src/components/campaign/option-sets/` (chưa có code AI nào cho campaign).

### 16.4 Những gì đã vẽ trên Figma
**File Create-Artwork** (`vcGwy2vzC6VpcVLoghRrOE`), page `Địt con mẹ mày Final` (`19381:15806`). Mọi section campaign nằm trong section **`Toàn`** (`19552:23595`). Các section cũ **giữ nguyên để so sánh**, không xóa.

| Section | ID | Nội dung |
|---|---|---|
| Campaign · Fiora flows | `19531:19811` | 4 flow đầu tiên: 01 prompt chung chung (4 cột), 02 prompt chi tiết, 03 ảnh tham chiếu (3 cột), 04 link tham chiếu (3 cột) |
| Campaign · JTBD × Blocks | `19552:21406` | C1–C6: cắt theo task của Fiora (Kiểm tra Personalize, Tạo Option Set, Condition, Tham chiếu, Review & bàn giao, Sửa nhanh) |
| Campaign · Seller JTBD × Blocks | `19552:22509` | S1–S7: cắt theo job của seller, gom block theo từng nỗi lo |
| Campaign · Case 1 · Use scenario × Fiora | `19554:89079` | Cột P (panel) + E1–E6 (case 1, seller gõ chung chung → Fiora hỏi 1 câu → làm → Undo) |

**Case 1** (E1–E6): mỗi cột gồm job → Seller gõ / Fiora hỏi / Kết quả → block theo trạng thái. Mọi câu hỏi có phương án **(Recommended)** đầu tiên và ô "Or type your answer…".
- P: panel thu gọn, mở rộng, composer có chip option
- E1 condition · E2 help text (2 bước, cần duyệt bản nháp) · E3 giới hạn nhập · E4 gọn form · E5 sửa option đang chọn · E6 hỏi "đã ổn chưa"
- Còn thiếu trong S4: chưa có block cho seller biết thứ tự và kiểu hiển thị Fiora đã chọn.

### 16.5 Component
**Dùng lại, không tạo trùng**
- Kiên: `message` (User/Assistant), `status` (thinking/working), `Sidekick / Choice` (Single, Step 1, Last step, Answered), `button`, `Attachment`, `Fiora / Panel composer`, `Fiora / Composer controls`.
- Fiora iMsg (page "7. Fiora Agent", frame `19003:15450`): `Progress List` + `Task state`, `Validation List`, `Table`, `Key–Value`, `Output Link`, `Comparison` (variant `Selected=Custom` để tô cột After).

**Tạo mới** (đặt trong section Case 1)
- `Fiora / Composer · Collapsed` (`19554:89085`): chat box khi panel thu gọn.
- `Fiora / Checkbox` (`19554:89795`): swap vào chỗ `Number` của choice row khi chọn nhiều (prop `Show checkbox` của choice row không có layer nào).
- `Fiora / Attachment · Link` (`19531:17952`): **đã bị gỡ khỏi canvas** cùng section `Campaign · New components`. Instance cũ trong flow 04 vẫn hiện. Nếu cần khôi phục thì dùng version history.

### 16.6 Quyết định đã chốt
- Chỉ Step 3, happy case. Fiora không nhắc tới scenario.
- Case 1: AI không tự lên tiếng. Seller gọi thì Fiora hỏi tối đa 2 câu, ưu tiên 1 câu, câu đầu có Recommended.
- Bỏ câu hỏi "Which character first?" vì defaults lấy từ artwork.
- Ảnh/link tham chiếu chỉ là demo. Option chỉ ref có thì Skip và báo, option chỉ artwork có thì hỏi giữ hay bỏ.
- Plan chạy luôn, không chờ seller Approve (để giữ ≤ 3 prompt).

### 16.7 Chưa chốt / việc tiếp theo
1. Plan Card chạy luôn hay chờ Approve (AI-UX framework xếp "tạo trọn Campaign Draft" vào rủi ro 3, cần Plan Card duyệt).
2. Thumbnail trong `Output Link` (C5, S7) và có thể cả chip Attachment bị cắt, anh/chị yêu cầu tăng width/height. **Đang xử lý.**
3. E2–E6 chưa rà lại cho dễ hiểu như E1, E3, E5 (đã đổi sang 1 câu có dòng giải thích).
4. Block cho thứ tự và kiểu hiển thị Fiora đã chọn (S4).
5. Cách highlight option vừa sửa trong Editor cần thống nhất với phía Editor.
6. Kampaign (file `4AvNnaaNPtHSowvSxdGsLg`): vẫn còn các section `Old · …` và `Source components`, chưa biết có xóa không.

### 16.8 Lưu ý kỹ thuật khi sửa Figma
- Làm qua **figma-console MCP** (plugin Desktop Bridge phải đang mở trong file). Figma MCP chính thức không có quyền vào file này. Nếu `figma_execute` báo không kết nối: mở lại plugin, hoặc gọi `figma_get_status` với `probe:true`.
- Script chạy lâu phải truyền `timeout` lớn. Mặc định chỉ 7 giây.
- Bubble `message`: instance FIXED width (≤ 312), body FILL, text FILL + HEIGHT.
- Sửa nhãn trong `Sidekick / Choice`: sửa trực tiếp text trong instance `Label` và `Hint` lồng bên trong, prop `Selectable label` không ăn. Sidekick `Step 1` không có `Hint`, dùng `Single`.
- Chữ trên nút: prop `↪ cta#641:19` của `MI / button` lồng bên trong.
- `Task state` Status=Stopped làm lỗi công cụ chụp ảnh, dùng Pending kèm chữ "Skipped".
- `Comparison`: đổi `Selected` sang `Custom` để tô cột After. Đổi variant xong phải set lại các prop text.
- Instance bị ẩn khi clone từ flow cũ: gán `node.visible = true`.
- Dùng `getMainComponentAsync()` thay vì `mainComponent` khi page chưa load đầy đủ.

## 17. Đối chiếu design system + Block mới Campaign editing (2026-12-20)

**Design system chuẩn:** https://fiora-playground-tmqptz6s.vercel.app/ (app JS, đọc bằng cách tải bundle `/assets/index-*.js` rồi lấy chữ). Quy tắc chính: Assistant canh trái, bubble co theo nội dung (tối đa ~312px trên board), block cùng lượt cách 8, khác người nói cách 16, chọn nhiều dùng `Choice / Extended · Multi-select` (`19534:17832`) với nút Apply.

**Đã sửa trên section `Toàn`:** nút Undo / Preview as buyer canh trái; 31 bubble hug nội dung; câu hỏi chọn nhiều ở E2, E4 dùng component mới `Fiora / Choice · Multi-select + Custom answer` (`19652:1596835`, = Multi-select gốc + `text-field` MI "Or type your answer…"). Block ngoài DS nhưng dựng từ component gốc (Table, Progress List, Validation List, Comparison, Key–Value) giữ nguyên. `Composer · Collapsed` và `Attachment · Link` còn màu/chữ chưa gắn token, chưa sửa.

**Section mới:** `Campaign · New blocks · Campaign editing` (`19654:1597023`), nằm dưới Case 1 trong `Toàn`. 5 cột theo option type, happy case:
N1 Image swatch · đổi kiểu hiển thị · N2 Text swatch · đổi tiêu đề option · N3 Dropdown swatch · ẩn bớt giá trị · N4 Dropdown · đổi kiểu sang hình (Image swatch) · N5 Text input · đổi placeholder/help text.

**Rule đã chốt (người dùng, 2026-12-20):** item trong option lấy từ artwork (ví dụ 6 mẫu áo seller chọn lúc tạo artwork) thì ở Campaign **chỉ được đổi kiểu hiển thị và ẩn bớt item**. Không thêm item mới, không đổi tên item, không sắp xếp lại item. Đổi tiêu đề option, help text, placeholder, thứ tự giữa các option vẫn được.
Quy tắc: seller gõ **chung chung** → Fiora **vẽ ra** (block trực quan, seller Apply); gõ **cụ thể** → Fiora sửa luôn, trả lời 1 câu "Changed X from A to B" + Undo.

**Component mới** (trong section đó): `Fiora / Style picker` (`19654:1597026`, từ `Fiora/Style option` + button; **không có ô tự gõ** vì kiểu hiển thị chỉ chọn trong các loại hệ thống có sẵn) và `Fiora / Edit preview` (`19654:1597137`, từ `Fiora/Option set card` hoặc `Text option card` + 3 `Fiora/Setting change` + button). Lưu ý: swap card lồng bên trong giữ override tên giá trị cũ, phải đặt lại tên sau khi swap.

## 18. Block mới · Create Campaign Preview (Step 1) (2026-12-20)

JTBD row 17 trong sheet "DANH MỤC AI TOOLS MAKEIT": seller có artwork hoàn chỉnh, muốn có ảnh preview trên nhiều mockup một lần. **Chỉ happy case** (người dùng yêu cầu, không vẽ edge case như page thiếu chỗ, tràn biên).
Section `Campaign · New blocks · Create Campaign Preview (Step 1)` (`19664:1600811`), nằm dưới section Campaign editing trong `Toàn`. Ví dụ: artwork Weekend Club + 6 mockup mũ.
- R1 Nhiều mockup: gõ chung chung → `ImageCard / Grid 2×3` (mockup gợi ý) + `Sidekick / Choice` → Answered → Progress List → Output Link + Undo. Gõ cụ thể → 1 câu + Undo.
- R2 Artwork nhiều page: `Fiora iMsg / Table` Page ↔ Mockup ↔ Print area + nút Apply (main) / Change → Output Link + Undo.
- R3 Mockup chưa có vùng in (ảnh tự tải): `Attachment` + message → Fiora đặt vào giữa → Output Link + Undo.
Không tạo component mới. Nút: prop `style` của `button` là `main`/`Secondary`, chữ đổi qua `↪ cta#641:19` của `MI / button` lồng bên trong.

Bản trình bày dạng catalog block (giống frame `Blocks` của Kiên `19386:31687`, không theo luồng chat): section `Campaign · Blocks (dạng catalog)` (`19665:1603100`) dưới các section khác trong `Toàn`. Hai frame 624px: `Blocks · Create Campaign Preview` và `Blocks · Campaign editing`, mỗi block đứng riêng kèm nhãn tên component. Bản cũ (theo luồng chat) giữ nguyên.

Bộ block Create Campaign Preview dựng lại theo 3 màn wizard Step 1 (happy case, để sau ghép thành 1 câu trả lời): section `Campaign · Blocks · Create Campaign Preview (theo 3 màn wizard)` (`19668:1603940`), frame `19668:1603941`. Màn 1 chọn artwork (`Sidekick / Choice` Single + Answered) · Màn 2 chọn mockup (`ImageCard / Grid 2×3` + `Sidekick / Choice/Extended` Multi-select + Answered) · Màn 3 đặt lên vùng in (status working, Progress List, Table Page ↔ Mockup, nút Apply/Change) · Kết quả (message, Output Link, Undo). Không tạo component mới. Lưu ý: trong plugin, set chữ nên `loadFontAsync(t.fontName)` rồi gán thẳng, tránh `getRangeAllFontNames` trên text trong instance vì có lúc bị treo.
Catalog cũ (`19665:1603100`) và 3 cột R1–R3 (`19664:1600811`) giữ nguyên.

Bộ block Create Campaign Preview (frame `19668:1603941`) đã rút gọn theo yêu cầu: status thinking → status working → Progress List 3 task chính (Choose product mockups · Apply to mockups · Add artwork to the mockup's print area) → message Done → Output Link tới campaign vừa tạo. Artwork ví dụ: "First Christmas · College Student" (ornament acrylic nữ sinh). Prompt seller đã chốt hướng: "I already have my artwork ready. Put it on all my mockups so I can see how it looks on each product." Thumbnail Output Link vẫn là ảnh mũ có sẵn, cần thay ảnh ornament khi có.

## 19. Block Link Shopify Product Variants (stt 18, Step 2) (2026-12-20)

Happy case, đơn giản, dựng từ component có sẵn. Section `Campaign · Blocks · Link Shopify Product Variants (stt 18)` (`19674:1604649`), frame `19674:1604650`. Thứ tự: status thinking → message "tìm thấy sản phẩm Classic Unisex Tee" → `Table` Mockup ↔ Variant (nhóm theo màu) → nút Apply/Change (sheet yêu cầu Plan Card duyệt trước khi ghép) → status working → Progress List (Choose Shopify product · Link mockups to all variants by color) → message Done → Output Link mở Step 2.
Context code (`fe-editor-dev/src/components/campaign/products/`): `SelectProductsModal` (bảng Status/Sort/Search, sản phẩm `Used` bị khóa, chọn nhiều) và `LinkMockupModal` (nhóm biến thể theo Color/Size, gắn mockup cho cả nhóm, chỉ cần ≥ 1 variant gắn mockup để Save). Tên sản phẩm/mockup trong block là ví dụ (Classic Unisex Tee, White/Black/Blue tee), cần khớp với mockup đã chọn ở Step 1 khi chốt.
Đã thêm block `message · User` (câu seller gõ) ở đầu cả hai frame. stt 17: "Apply my First Christmas artwork to all my mockups". stt 18: "Link my Classic Unisex Tee to this campaign and match each mockup to its color".

Cập nhật bộ block stt 18 (frame `19674:1604650`) theo case thêm nhiều sản phẩm một lúc: seller gõ "Add all my Shopify products that are not in a campaign yet" → thinking → message "tìm thấy 12 sản phẩm chưa gắn campaign" → `Table` sản phẩm (Product · Store · Status, 4 dòng + "+ 8 more products") → `Sidekick / Choice` "Add all 12?" (Recommended: Yes, add all 12) → Answered → message + `Table` Mockup ↔ Variant áp cho cả 12 sản phẩm + Apply/Change → working → Progress List (Choose 12 Shopify products · Link mockups to variants by color) → Done "3 mockups, 87 variants, 12 products" → Output Link Step 2. Giới hạn code: `CAMPAIGN_MAX_PRODUCTS = 50`. Số 87 variant và tên sản phẩm là ví dụ.
Sửa stt 18 (frame `19674:1604650`): câu seller cụ thể hơn là "Add the Shopify products that match the mockups I picked"; Fiora trả lời "I found 12 tees in your stores that match your 3 mockups and are not in another campaign." Bảng sản phẩm đổi thành các loại áo (Classic Unisex Tee, Heavyweight Tee, Oversized Tee, V-Neck Tee, + 8 more) để khớp mockup áo. Lưu ý code không có logic ghép mockup với loại sản phẩm (seller tự gắn, hệ thống không chặn); việc "match" là phần Fiora làm thêm.
Sửa stt 17 (frame `19668:1603941`): mockup ví dụ là áo, cốc, túi. Câu seller: "Add my First Christmas artwork to my tee, mug and tote bag mockups". Task list: Choose artwork · Choose mockups: tee, mug and tote bag · Add artwork to the tee, mug and tote bag print areas. Message Done: "…is on your tee, mug and tote bag mockups." Lưu ý stt 18 vẫn dùng mockup White/Black/Blue tee, cần đồng bộ nếu chốt mockup là áo/cốc/túi.
Đồng bộ stt 18 với mockup áo, cốc, túi: 12 sản phẩm gồm áo, cốc, túi (Classic Unisex Tee, Ceramic Mug, Canvas Tote Bag, Heavyweight Tee, + 8 more). Bảng ghép: Tee mockup (Group by Color, 6 sản phẩm) · Mug mockup (Group by Size, 4) · Tote bag mockup (All variants, 2). Progress List: "Link each mockup to its matching variants".
