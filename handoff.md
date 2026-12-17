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
