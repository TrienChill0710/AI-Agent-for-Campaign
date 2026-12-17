# Research — Customily auto-generates Option Sets từ artwork như thế nào?

**Ngày nghiên cứu:** 2026-08-10
**Phạm vi:** Cơ chế tạo Option Set từ Design/Template; rule theo element; layout; cập nhật sau khi artwork thay đổi
**Nguồn ưu tiên:** Customily Help Center chính thức
**Liên quan:** [RESEARCH-customily-personalize-option-settings.md](../../../../store-setup/general-settings/research/RESEARCH-customily-personalize-option-settings.md)

---

## 1. Kết luận

Các Help Center pages được rà soát mô tả behavior phù hợp với cơ chế
**rule-based/schema-driven auto-generation**. Chúng không công bố implementation
nội bộ và không đề cập việc “phân tích artwork” bằng computer vision, AI hoặc hiểu
ngữ nghĩa hình ảnh. Vì vậy, không thể dùng bộ nguồn này để khẳng định capability đó
không tồn tại; chỉ có thể kết luận nó không phải một phần của behavior được tài liệu hóa.

Behavior được tài liệu hóa sử dụng **cấu trúc có sẵn trong Design/Template**:

- loại element trên canvas;
- properties và choices đã được seller cấu hình cho element;
- Personalizable Element ID (Unique ID);
- tên layer;
- layouts đã được seller tạo.

Từ personalization elements trong cấu trúc này, Customily:

1. phát hiện các element có thể personalize;
2. chọn một Option Type mà tài liệu gọi là **“best Option Type”**;
3. tạo Function phù hợp và link Function với element;
4. pre-fill values cho option dạng lựa chọn;
5. dùng tên layer làm label ban đầu;
6. tạo Option Set ở background hoặc khi seller yêu cầu tạo từ Template. [S1–S3]

Điểm giới hạn quan trọng:

- Bộ nguồn được rà soát **không mô tả việc tự thiết kế hoặc tự sinh layout** từ
  artwork. Flow được tài liệu hóa yêu cầu seller tạo layout trước; khi có nhiều layout,
  Customily sinh option cho buyer chọn layout. [S9]
- Tài liệu không công bố bảng rule đầy đủ dùng để quyết định giữa Dropdown, Swatch,
  Text Swatch, Color Picker, v.v.
- Khi Design thay đổi, hệ thống hỏi seller có muốn update Option Set hay không.
  Không có bằng chứng về auto-sync im lặng, merge strategy hoặc idempotency.

Vì vậy, behavior gần nhất với mục tiêu của MakeIt là:

> Seller hoàn thiện **artwork có cấu trúc** → hệ thống đọc personalization elements
> → sinh draft Option Set theo behavior có tính rule → seller review/chỉnh sửa.

Không có bằng chứng trong bộ nguồn đã rà soát cho flow:

> Seller upload một artwork phẳng → hệ thống tự suy luận các vùng, layout và ý định
> personalization từ nội dung hình ảnh.

---

## 2. Mô hình dữ liệu mà cơ chế dựa vào

```text
Design / Template
  ├─ Element
  │    ├─ Element Type
  │    ├─ Unique ID
  │    ├─ Layer Name
  │    └─ Element Properties / Choices
  └─ Layouts (seller-created)
          │
          ▼ rule-based generation
Option Set
  └─ Option
       ├─ Label          ← Layer Name / Layout Name
       ├─ Option Type    ← buyer nhập/chọn như thế nào
       ├─ Function       ← thay đổi gì trên artwork
       ├─ Target         ← Element ID hoặc layout/template reference
       └─ Values         ← choices lấy từ element/layout
```

Customily tách rõ:

- **Element Type:** đối tượng trên canvas, ví dụ Text Box, Dynamic Image,
  Image Placeholder, Map.
- **Option Type:** control buyer sử dụng, ví dụ Text Input, Dropdown, Swatch,
  Image Upload.
- **Function:** hành động mà option thực hiện, ví dụ Text, Font Type,
  Dynamic Image, Layout Visibility.
- **Unique ID:** khóa nối Function với element. Nhiều element có cùng ID có thể
  nhận cùng một buyer input. [S6, S12]

Sơ đồ trên là **working model** tổng hợp từ behavior công khai, không phải schema
nội bộ do Customily công bố. Các nguồn mô tả personalization elements, Function,
values và Unique ID; chúng không mô tả pixel-analysis pipeline. [S1–S6, S12]

---

## 3. Các trigger tạo Option Set

### 3.1 Save Design

Khi seller tạo và save Design, Customily tạo Option Set ở background. Mỗi element
có thể personalize sẽ sinh option tương ứng, Function được link sẵn và các values
được pre-fill. [S1–S3]

### 3.2 Link Template vào product

Khi thêm personalization vào listing, seller có thể:

- dùng Option Set có sẵn; hoặc
- chọn **Create new one from the template**.

Với cách thứ hai, Customily scan personalization elements trong Template rồi tạo
và link các options với đúng template layers. [S3]

### 3.3 Tạo một option từ một Template element

Trong Option Set editor, seller có thể chọn **Create Option from Template element**.
Customily tạo một option đã link với element được chọn. Đây là cùng cơ chế mapping,
nhưng chạy cho một element thay vì toàn bộ template. [S7]

---

## 4. Pipeline behavior và working model

| Bước | Behavior quan sát được | Mức bằng chứng | Nguồn |
|---|---|---|---|
| 1 | Customily scan personalization elements trong Design/Template | Documented outcome; predicate chi tiết không công bố | S1–S3 |
| 2 | Chọn “best Option Type” cho element | Documented outcome; thuật toán chọn type không công bố | S1, S4 |
| 3 | Gán Function phù hợp | Documented outcome; exact mapping theo property có phần inferred | S1, S5–S6 |
| 4 | Link Function với element | Documented outcome; đa số Function dùng Unique ID | S5–S6, S12 |
| 5 | Pre-fill values | Documented outcome; cách map từng choice nội bộ không công bố | S3 |
| 6 | Dùng layer/layout name làm initial label | Documented UI behavior | S9, S11 |
| 7 | Lưu Option Set để seller tiếp tục chỉnh sửa | Documented outcome | S3, S7 |

Việc engine nội bộ đọc property nào, theo thứ tự nào và dùng identifier nào ngoài
Element Unique ID là **inferred/unknown**, không phải pipeline được Customily công bố.

Sau khi sinh, Option Set không bị khóa. Seller vẫn có thể:

- đổi Option Type, ví dụ Swatch thành Dropdown;
- sửa label, required, help text và default;
- sửa Function hoặc thêm nhiều Function vào cùng một option;
- sửa/reorder values;
- thêm conditions;
- reorder, clone hoặc delete option.

Do đó output nên được hiểu là **editable generated configuration**, không phải
compiled configuration chỉ đọc.

---

## 5. Rule matrix đã có bằng chứng

Ký hiệu:

- **Documented:** nguồn phát biểu trực tiếp.
- **Inferred:** suy luận mạnh từ nhiều mô tả chính thức nhưng rule không được công bố.
- **Unknown:** chưa tìm thấy bằng chứng.

| Artwork signal | Option được sinh | Function | Mức bằng chứng / lưu ý |
|---|---|---|---|
| Text Box cho buyer nhập nội dung | Text Input | Text | Gần như Documented; trang element nói buyer thấy text input |
| Text Box có nhiều font | Option chọn font; control cụ thể chưa rõ | Font Type | Có option: Documented; Dropdown/Swatch nào: Unknown |
| Text Box có nhiều fill colors | Option chọn màu; control cụ thể chưa rõ | Text Color | Có option: Documented; control cụ thể: Unknown |
| Text Box có nhiều stroke colors | Option chọn outline color | Text Outline Color | Function Documented; auto-selected control: Unknown |
| Dynamic Image có nhiều images | Dropdown hoặc Swatch | Dynamic Image | Documented ở mức hai type khả dụng; rule chọn type: Unknown |
| Dynamic Vector có nhiều vectors | Dropdown hoặc Swatch | Dynamic Vector | Documented ở mức hai type khả dụng; rule chọn type: Unknown |
| Dynamic Image có color choices | Chưa xác nhận | Chưa xác nhận | Unknown; trang Dynamic Image hiện hành không xác nhận color mode/function |
| Image Placeholder ở Single Color mode có color choices | Option chọn màu | Image Color | Function/capability Documented; việc auto-generate control là Inferred [S20] |
| Dynamic Vector ở Single Color mode có color choices | Option chọn màu | Dynamic Vector Color | Option/function có cơ sở; auto-selected control: Inferred |
| Image Placeholder | Image Upload | Image Upload | Documented; Function được auto-define |
| Vector Placeholder | Vector Upload | Vector Upload | Documented; Function được auto-define |
| Map | Map search | Map Search | Documented; Function được auto-define |
| Map có nhiều styles | Option chọn map style | Map Style | Documented |
| Star Map | Location + date input | Star Map Search | Documented; Function được auto-define |
| Star Map có nhiều styles | Option chọn style | Star Map Style | Documented |
| Star Map bật “Let shoppers choose” cho constellation/grid/milky way | Buyer-facing display option | Star Map Display | Option behavior Documented; exact generated control cần tenant validation |
| QR Code element | URL input | QR Code | Documented ở mức element/function; option settings chi tiết còn thiếu [S21] |
| Design có nhiều layouts | Option chọn layout | Layout Visibility | Documented outcome; layouts phải tồn tại trước [S9] |
| Layer name | Initial option label | — | Documented |
| Layout name | Initial layout-option label | — | Documented; value representation nội bộ không công bố [S9] |

### Những rule chưa được Customily công bố

Tài liệu không trả lời:

- bao nhiêu choices thì chọn Swatch thay vì Dropdown;
- khi nào dùng Text Swatch thay vì Swatch;
- color choices sinh Swatch hay Color Picker;
- một element có nhiều property cá nhân hóa sẽ sinh một option có nhiều Function
  hay nhiều option độc lập;
- element chỉ có một choice có sinh option hay được coi là fixed;
- thứ tự option được tính theo layer order, element ID hay rule priority;
- collision handling khi nhiều elements dùng cùng Unique ID;
- default/required/conditional logic được derive như thế nào.

Các điểm này phải được xem là **implementation detail chưa biết**, không nên sao chép
vào solution MakeIt dưới dạng fact.

---

## 6. Cơ chế layout

> **Đã được mở rộng:** mục này chỉ là bản ghi ngắn. Cơ chế đầy đủ — Layout Group,
> nested Layout, quan hệ Layout ID vs Element ID, clone semantics, condition sinh
> tự động, render print file/preview — nằm ở
> [RESEARCH-customily-layout-mechanism.md](../../../layout-and-page/research/RESEARCH-customily-layout-mechanism.md).
> Đọc mục đó thay cho mục này khi cần chi tiết.

Trong bộ nguồn đã rà soát, flow được tài liệu hóa là:

1. seller chọn các elements và tạo Layout trong Layer Panel;
2. seller clone/chỉnh các layout để tạo biến thể;
3. Customily phát hiện Design có nhiều layout;
4. hệ thống tạo option sử dụng Function `Layout Visibility`;
5. mỗi value được gán một layout reference;
6. trên storefront, buyer chọn layout và chỉ thấy các options liên quan đến layout đó.

`Layout Visibility` khác `Change Template`:

| Function | Target | Ý nghĩa |
|---|---|---|
| Layout Visibility | Layout được gán cho value | Chuyển giữa các arrangements trong cùng template |
| Change Template | Template được gán cho value | Thay toàn bộ template |

Hai Function này không link tới một element cụ thể; target được gán theo từng option
value.

Kết luận chính xác là:

> Customily auto-generates **layout selection options** từ layouts đã có. Việc
> auto-generate chính các layouts không được mô tả trong bộ nguồn đã rà soát.

---

## 7. Cập nhật khi artwork thay đổi

Nguồn chính thức xác nhận: sau khi seller sửa Design và save, Customily hỏi seller
có muốn update linked Option Set hay không. Nếu personalization elements thay đổi,
tài liệu khuyến nghị update.

Chưa tìm thấy tài liệu trong bộ nguồn đã rà soát cho các tình huống sau:

| Tình huống | Câu hỏi chưa có đáp án |
|---|---|
| Thêm element | Append option mới hay rebuild toàn bộ? |
| Xóa element | Option cũ bị xóa, disable hay giữ orphan? |
| Rename layer | Label seller đã sửa có bị ghi đè? |
| Đổi Unique ID | Function tự relink hay trở thành broken reference? |
| Đổi choices | Merge values hay replace values? |
| Seller đã customize generated option | Generated update bảo toàn hay overwrite thay đổi thủ công? |
| Chạy generate nhiều lần | Có idempotent hay sinh Option Set/options trùng? |
| Sửa Template thay vì Design | Có cùng update prompt hay không? |
| Clone Design | Clone Option Set hay generate Option Set mới? |

Đây là gap quan trọng nhất nếu MakeIt muốn hỗ trợ regeneration an toàn. Customily
có UX xác nhận update, nhưng tài liệu công khai chưa đủ để kết luận conflict/merge
strategy.

---

## 8. Diễn giải “rule based” của Customily

Cách hiểu phù hợp nhất với bằng chứng:

```text
IF element.type = ImagePlaceholder
THEN create option(type = ImageUpload)
     attach function(type = ImageUpload, target = element.uniqueId)

IF element.type = DynamicImage
AND element has multiple choices
THEN create selection option
     attach function(type = DynamicImage, target = element.uniqueId)
     copy element.choices → option.values

IF design has multiple layouts
THEN create selection option
     attach function(type = LayoutVisibility)
     assign one layout reference to each option value
```

Đây là **minh họa khái niệm**, không phải source code hoặc rule table được Customily
công bố. Exact Option Type, threshold và behavior khi chỉ có một choice vẫn là unknown.

Engine có thể được mô hình hóa thành bốn nhóm rule:

1. **Presence rule:** element tồn tại → tạo input cơ bản.
2. **Multiplicity rule:** property có nhiều choices → tạo selection option.
3. **Capability rule:** element/property chỉ tương thích với một tập Function nhất định.
4. **Structural rule:** nhiều layouts → tạo Layout Visibility option và buyer chỉ
   thấy các options tương ứng với layout được chọn. Việc hệ thống có materialize
   behavior này thành Condition records hay không chưa được công bố.

---

## 9. Hàm ý cho giải pháp MakeIt

Các bài học có thể dùng làm input cho technical design:

1. **Generate từ normalized artwork graph.** Đây là working model đề xuất cho MakeIt:
   auto-generation nên chạy trên element model có type, stable ID, properties và
   choices thay vì yêu cầu pixel inference.
2. **Generated config cần provenance.** Mỗi generated option nên biết rule nào sinh
   nó và source element/property/layout nào là target.
3. **Tách stable identity khỏi display name.** Layer name chỉ nên là initial label;
   rename layer không được làm mất link hoặc vô tình overwrite label seller đã sửa.
4. **Output là draft có thể review.** Seller vẫn cần chỉnh label, presentation type,
   default, required, conditions và ordering.
5. **Regeneration cần diff/merge contract.** Phải định nghĩa add/update/delete/orphan,
   bảo toàn manual override và idempotency trước khi cho phép chạy lại.
6. **Layout generation và layout-option generation là hai capability khác nhau.**
   Nếu MakeIt muốn tự tạo layout, đó là scope ngoài behavior Customily được tài liệu
   hóa và cần rule/model riêng.
7. **Không nên dùng “best Option Type” như một black box.** MakeIt nên có rule table
   versioned, giải thích được và cho phép override.

Các hàm ý này là synthesis phục vụ thiết kế MakeIt, không phải claim về implementation
nội bộ của Customily.

---

## 10. Tenant validation cần thực hiện

Các experiment ưu tiên, theo thứ tự ảnh hưởng tới design:

1. Tạo một Design chứa Text Box nhiều fonts/colors, Dynamic Image nhiều choices,
   Dynamic Vector, Image/Vector Placeholder, Map và Star Map; save rồi ghi lại exact
   Option Type, Function, value mapping và option order được sinh.
2. Tạo Text Box/Dynamic Image chỉ có một choice để xác nhận có sinh option hay fixed.
3. Tạo hai layouts, save và kiểm tra Layout Visibility option, labels, values và
   conditional visibility của options theo layout.
4. Sửa generated options thủ công; sau đó add/rename/delete element và chọn update
   linked Option Set để xác định merge/overwrite policy.
5. Chạy create-from-template hai lần để xác định idempotency và duplicate behavior.
6. Đổi Unique ID sau khi generate để kiểm tra relink/broken-reference behavior.
7. Test các element mới như Word Cloud, Word Search, Meta Filtered Image, Calendar,
   Moon Phases, Crossword và Spotify Player.

Nên lưu trước/sau dưới dạng snapshot:

```text
design elements + properties + IDs
→ generated option set
→ seller overrides
→ changed design
→ updated option set
```

---

## 11. Nguồn chính

Tất cả nguồn dưới đây thuộc Customily Help Center chính thức, truy cập ngày
2026-08-10:

- **S1.** [How Option Sets Are Created](https://help.customily.com/hc/en-us/articles/38864161512347)
- **S2.** [What is an Option Set?](https://help.customily.com/hc/en-us/articles/38832999263643)
- **S3.** [How to Create an Option Set Automatically](https://help.customily.com/hc/en-us/articles/39182724178459)
- **S4.** [What are Option Types?](https://help.customily.com/hc/en-us/articles/39703466941467)
- **S5.** [Understanding Functions in Option Sets](https://help.customily.com/hc/en-us/articles/3655088369)
- **S6.** [Assigning Functions to Your Options](https://help.customily.com/hc/en-us/articles/39751232462491)
- **S7.** [How to Edit an Option Set](https://help.customily.com/hc/en-us/articles/38872703234715)
- **S8.** [How to create an Option Set manually](https://help.customily.com/hc/en-us/articles/38942903765403)
- **S9.** [Layouts](https://help.customily.com/articles/6361666989-working-with-layouts)
- **S10.** [My Designs panel overview](https://help.customily.com/hc/en-us/articles/17040199954971)
- **S11.** [How to create a My Design from scratch](https://help.customily.com/hc/en-us/articles/8238538474)
- **S12.** [Element ID](https://help.customily.com/hc/en-us/articles/9397457321)
- **S13.** [Text box](https://help.customily.com/hc/en-us/articles/17878483906715)
- **S14.** [Dynamic image](https://help.customily.com/hc/en-us/articles/3375921582)
- **S15.** [Dynamic vector](https://help.customily.com/hc/en-us/articles/6257837115)
- **S16.** [Image placeholder](https://help.customily.com/hc/en-us/articles/8302778120)
- **S17.** [Vector Placeholder](https://help.customily.com/hc/en-us/articles/2935892575)
- **S18.** [Map](https://help.customily.com/hc/en-us/articles/16195841828891)
- **S19.** [Star Map](https://help.customily.com/hc/en-us/articles/16196151019291)
- **S20.** [Color Picker](https://help.customily.com/hc/en-us/articles/39411467561243)
- **S21.** [QR Code](https://help.customily.com/articles/4081325259-qr-code)

### Mức chắc chắn

- **Cao:** trigger auto-generation; Element → Option + Function + link; pre-filled
  values; layer name → label; layout phải được tạo trước; update có seller prompt.
- **Trung bình:** một số mapping cụ thể suy từ trang element và Function inventory.
- **Thấp/chưa biết:** exact type-selection rules; regeneration diff/merge; idempotency;
  edge cases khi ID/element/template thay đổi.
