# Research — Cơ chế hoạt động bên dưới của tính năng Layout trong Customily

**Ngày nghiên cứu:** 2026-10-18
**Phạm vi:** Cấu trúc dữ liệu của Layout, vòng đời tạo layout trong Design Studio, quan hệ với Element ID, cơ chế sinh option + conditional logic, runtime storefront, quan hệ với print file và preview, lưu trữ và tái tạo print file
**Nguồn ưu tiên:** Customily Help Center chính thức
**Trạng thái:** Research-only. Item `layout/` chưa được scope, chưa có `task-specs.md`; tài liệu này không phải Design/Engineering Handoff.
**Liên quan:**
- [RESEARCH-customily-auto-option-generation.md](../../elements/vector/research/RESEARCH-customily-auto-option-generation.md) — §6 "Cơ chế layout" là bản ghi ngắn trước đó; tài liệu này thay thế và mở rộng.
- [RESEARCH-customily-personalize-option-settings.md](../../../store-setup/general-settings/research/RESEARCH-customily-personalize-option-settings.md) — Option Type / Function compatibility.

---

## 1. Kết luận ngắn

Layout trong Customily **không phải** "page layout" hay "CSS layout". Nó là một **node container trong cây layer** của Design, có ba thuộc tính quyết định toàn bộ cơ chế:

1. **Identity riêng** — mỗi Layout có một Layout ID, tách biệt hoàn toàn với Element ID của các layer bên trong.
2. **Tên hiển thị** — tên Layout trở thành lựa chọn mà người mua nhìn thấy.
3. **Vị trí trong cây** — cùng cấp thì loại trừ lẫn nhau; khác group thì độc lập; lồng nhau thì phụ thuộc.

Từ ba thuộc tính đó, Customily dựng nên bốn tầng cơ chế:

| Tầng | Cơ chế | Hệ quả |
|---|---|---|
| Cấu trúc | Layout là container lồng được, gom được vào Group | Một Design biểu diễn được cây lựa chọn nhiều tầng |
| Ràng buộc | Mỗi scope (root hoặc group) chỉ một Layout active | Visibility của một layer = AND của toàn bộ ancestor |
| Sinh cấu hình | Mỗi choice set → một option; mỗi value → một Layout ID qua function `Layout Visibility`; mỗi option của element → một condition theo Layout sở hữu | Người mua chỉ thấy option liên quan |
| Render | Active set chiếu ra preview và print file (hai projection độc lập) | Đổi Layout đổi cả ảnh xem trước lẫn file in, nhưng hai bên cấu hình riêng |

Điểm neo xuyên suốt là **Element ID**: Layout quyết định *layer nào đang hiện*, Element ID quyết định *dữ liệu người mua nhập chảy vào layer nào*. Vì Clone Layout giữ nguyên Element ID, lựa chọn của người mua "sống sót" khi đổi Layout; vì Copy/Paste sinh ID mới, nó không sống sót.

> Cách hiểu gọn: **Layout = visibility container có identity; Option Set = projection của cây Layout thành UI; Element ID = kênh dữ liệu bên dưới cả hai.**

---

## 2. Định vị Layout trong mô hình Design / Template

Customily tách bốn khái niệm, và Layout nằm ở tầng Design:

```text
Product Base        →  vùng in (print area), mockup, sản phẩm Shopify
   +
Design              →  artwork (cây layer) + Option Set auto-generate
   │                     └─ Layout  ←  đơn vị tổ chức layer
   ↓
Template            →  Design + Product Base + print file settings + preview settings
```

| Khái niệm | Vai trò | Layout có mặt ở đây? |
|---|---|---|
| Design | Artwork tái sử dụng, gắn với Option Set | **Có** — Layout thuộc Design |
| Template | Design đặt vào Product Base + cấu hình in/xem trước | Không tạo Layout, nhưng render Layout |
| Print file | Canvas = vùng in; nhiều page = nhiều file | Không chứa Layout, chỉ render layer của Layout active |
| Preview | Mockup hiển thị cho người mua | Không chứa Layout, chỉ render layer của Layout active |

Hệ quả quan trọng: **Layout là dữ liệu của Design, không phải của Template.** Cùng một Design dùng cho nhiều Template thì cây Layout đi theo, còn cách render ra file in / mockup thì do Template quyết định.

---

## 3. Mô hình dữ liệu (working model)

Đây là mô hình suy ra từ behavior được tài liệu hóa, **không phải schema nội bộ** do Customily công bố.

```text
Design
 └─ Layer Tree (root)
     ├─ Layout "3 Pets"                  id = L1   name = "3 Pets"
     │   ├─ Layer  text "Pet 1 name"     elementId = 11
     │   ├─ Layer  image "Pet 1 photo"   elementId = 12
     │   ├─ Layout Group "Choose dog or cat"        (group, không phải layout)
     │   │   ├─ Layout "Dog"             id = L2   name = "Dog"
     │   │   │   └─ Layer clipart "Dog body"   elementId = 21
     │   │   └─ Layout "Cat"             id = L3   name = "Cat"
     │   │       └─ Layer clipart "Cat body"   elementId = 31
     │   ├─ Layer  text "Pet 2 name"     elementId = 13
     │   └─ Layer  text "Pet 3 name"     elementId = 14
     ├─ Layout "2 Pets"                  id = L4   name = "2 Pets"
     │   └─ … (clone của L1, elementId giữ nguyên 11–13)
     └─ Layout "1 Pet"                   id = L5   name = "1 Pet"
         └─ … (clone của L1, elementId giữ nguyên 11–12)
```

| Thực thể | Thuộc tính suy ra | Mức bằng chứng |
|---|---|---|
| Layout | `id` (bắt buộc duy nhất), `name` (hiển thị cho shopper), `parent` (root hoặc group), `order`, `hidden`, `locked` | ID/name/parent/hidden/locked: Documented; `order` là Unknown |
| Layout Group | `id`, `name` (thành tên option), danh sách Layout con | Documented |
| Layer | `elementId`, `elementType`, `properties`, `page` (print file) | Documented ở mức element |
| Quan hệ | Layout chứa Layer, Layout, Group; Group chứa Layout | Documented |

**Quy tắc loại trừ:** hai Layout cùng cấp loại trừ lẫn nhau; hai Layout nằm trong hai Group khác nhau thì độc lập, người mua chọn một cái ở mỗi Group.

**Quy tắc visibility (suy ra):**

```text
visible(layer) = active(layout cha trực tiếp)
                 AND active(layout ông)
                 AND … AND active(layout gốc)
```

Đây là suy luận mạnh, không phải phát biểu trực tiếp: tài liệu nói Layout lồng nhau chỉ hiện option khi Layout cha được chọn, và layer trong Layout ẩn không xuất hiện ở preview/print. Cả hai đều đúng nếu và chỉ nếu visibility là phép AND theo chuỗi ancestor.

---

## 4. Vòng đời seller tạo Layout

### 4.1 Flow được tài liệu hóa

1. Trong **Layers Panel**, chọn các layer muốn gom.
2. Bấm **Create Layout** → Customily tạo container chứa đúng các layer đã chọn.
3. **Đổi tên Layout** — tên này là thứ người mua thấy, nên phải viết theo ngôn ngữ bán hàng ("3 Pets", "1 người"), không phải theo ngôn ngữ thiết kế ("Group 4").
4. Lặp lại để tạo Layout thứ hai, hoặc **Clone Layout** rồi sửa.
5. Nếu cần nhiều lựa chọn độc lập trong cùng một Layout → tạo **Layout Group**.
6. Nếu cần lựa chọn phụ thuộc → tạo **nested Layout / sublayout** bên trong Layout.
7. Save Design → Customily phát hiện nhiều Layout và sinh cấu hình option.
8. Kiểm tra bằng Option Set Preview trước khi gắn vào sản phẩm.

**Mẹo chính thức đáng chú ý về mặt cơ chế:** nên bắt đầu từ Layout **nhiều element nhất**, rồi Clone và xóa bớt. Lý do: Clone giữ Element ID, nên các Layout sinh ra từ cùng một gốc chia sẻ identity; làm ngược lại (bắt đầu từ Layout ít element rồi thêm) sẽ tạo ra các element mới với ID mới ở mỗi nhánh, phá vỡ tính liên tục của dữ liệu người mua.

### 4.2 Toán tử trên Layer Panel

| Toán tử | Tác động lên cấu trúc | Tác động lên dữ liệu / hiển thị |
|---|---|---|
| Create Layout | Tạo container mới từ layer đã chọn | Không đổi Element ID |
| Create Group | Tạo scope lựa chọn độc lập | Tên Group thành tên option |
| Clone Layout | Nhân bản Layout **và cây con** | **Giữ nguyên Element ID** → lựa chọn người mua đi theo |
| Rename | Đổi `name` | Đổi nhãn người mua thấy; ID không đổi |
| Hide | Ẩn toàn bộ layer bên trong | Layer không render ở preview và print file, **nhưng Layout vẫn là một lựa chọn của người mua** |
| Lock | Khóa chỉnh sửa | Không ảnh hưởng runtime |
| Remove Layout / Remove Group | Bỏ container, **giữ layer** | Layer trở về cấp cha |
| Delete | Xóa toàn bộ bên trong, **kể cả sublayout và group lồng** | Mất dữ liệu, không hoàn tác |

Hai điểm dễ hiểu sai:

- **Hide ≠ Remove.** Hide là toán tử *render*; Remove là toán tử *cấu trúc*. Một Layout bị Hide vẫn xuất hiện trong danh sách chọn của người mua và vẫn có thể được chọn — chỉ là không vẽ ra gì.
- **Delete là toán tử phá hủy theo cây.** Vì Layout lồng được, xóa một Layout có thể xóa luôn nhiều tầng bên dưới.

### 4.3 Ví dụ chuẩn của Customily (pet)

```text
Layout "3 Pets"
 ├─ Group "Choose dog or cat"
 │   ├─ Layout "Dog"  → clipart chó
 │   └─ Layout "Cat"  → clipart mèo
 ├─ 3 bộ text + photo cho 3 con
 │
 ├─ Clone → "2 Pets"  (đổi ID, đổi tên, xóa bộ thứ 3)
 └─ Clone → "1 Pet"   (đổi ID, đổi tên, xóa bộ thứ 2–3)
```

Ý định thiết kế: **xây sublayout một lần, tái sử dụng qua các nhánh**. Điều này chỉ hoạt động nếu Clone sao chép cả cây con — và đó là lý do phải **đổi ID của Layout mới**.

> Điểm chưa được tài liệu hóa: khi Clone một Layout có sublayout, các sublayout bị clone có ID trùng với bản gốc hay được sinh ID mới? Tài liệu chỉ nói "đổi ID của Layout mới". Nếu sublayout giữ ID cũ thì mỗi nhánh phải sửa ID thủ công; nếu được sinh mới thì ID tham chiếu trong option value phải được remap. Đây là **unknown có ảnh hưởng trực tiếp tới model của MakeIt** (xem §10).

---

## 5. Element ID — cơ chế mang lựa chọn qua Layout

Đây là phần "bên dưới" quan trọng nhất và cũng dễ bị bỏ qua khi chỉ nhìn UI.

### 5.1 Quy tắc

- Mỗi element có **Element ID** (Unique ID), hiển thị ở phía phải Layers Panel.
- ID được cấp tự động từ 1, seller đổi được.
- **Cùng ID = cùng một nguồn dữ liệu.** Nhiều element cùng ID nhận cùng input của người mua, và có thể trông khác nhau (khác font, khác màu, khác vị trí) miễn cùng element type.
- **Copy / Paste** → ID mới → hai element độc lập.
- **Clone** → giữ nguyên ID → hai element đồng bộ.

### 5.2 Hệ quả với Layout

```text
Người mua đang ở Layout "3 Pets", đã nhập tên cho Pet 1/2/3.
        ↓ chọn Layout "2 Pets"
Layout "2 Pets" là clone → elementId 11, 12, 13 trùng với bản gốc
        ↓
Customily tìm element theo ID trong Layout mới → gán lại input cũ
        ↓
Pet 1, Pet 2 vẫn còn tên; Pet 3 biến mất cùng layer của nó.
```

Nếu seller tạo "2 Pets" bằng copy/paste layer thay vì Clone Layout, các layer mới có ID mới → người mua mất toàn bộ nội dung vừa nhập. Đây là lý do kỹ thuật đằng sau lời khuyên "clone, đừng copy" trong tài liệu.

### 5.3 Hai namespace ID

| Namespace | Dùng để | Ai tham chiếu |
|---|---|---|
| **Element ID** | Nối Function ↔ element; đồng bộ input giữa các element | Option value của các function thường (Text, Dynamic Image, …) |
| **Layout ID** | Nối option value ↔ Layout | Function `Layout Visibility` |

Hai namespace này độc lập. Một Layout chứa nhiều element; một element không thuộc hai Layout cùng cấp. Vì vậy khi Clone, **Element ID phải giữ nguyên** (để dữ liệu chảy tiếp) nhưng **Layout ID phải đổi** (để tham chiếu không nhập nhằng). Đây là điểm tinh tế nhất của thiết kế: cùng một thao tác clone, hai loại ID có yêu cầu ngược nhau.

---

## 6. Sinh option và conditional logic

### 6.1 Chuỗi sinh cấu hình

```text
Design có ≥ 2 Layout cùng cấp (hoặc có Group)
        ↓  (khi save Design / tạo Option Set từ Template)
Customily quét cấu trúc Layout
        ↓
Tạo option chọn Layout:
   • option đầu tiên trong Option Set
   • label = "Choose Layout" (root) hoặc tên Group
   • mỗi value = tên một Layout
   • mỗi value mang function Layout Visibility → trỏ tới Layout ID
        ↓
Với mỗi option của element:
   • gắn condition: chỉ hiện khi Layout sở hữu element đang active
        ↓
Option Set hoàn chỉnh, seller sửa được toàn bộ
```

Customily mô tả Option Set auto-generation bằng ba bước: *detect design elements → add the best option for each → assign the proper function*. Với Layout, bước "detect" không chỉ là element mà là **cấu trúc**: số choice set quyết định số option chọn Layout.

### 6.2 Function `Layout Visibility`

- Định nghĩa chính thức: *"Shows or hides a layout section in your design."*
- Không link tới một element — **target được gán theo từng option value**, mỗi value một Layout ID.
- Chỉ một Layout được hiển thị tại một thời điểm trong cùng một scope.
- Khác `Change Template` (thay toàn bộ template) và `Add Shopify Product` (thêm sản phẩm vào cart): cả ba đều là function "không gắn element".

| Function | Target | Phạm vi thay đổi |
|---|---|---|
| `Layout Visibility` | Layout ID (theo value) | Đổi arrangement bên trong cùng template |
| `Change Template` | Template ID (theo value) | Đổi toàn bộ template |
| `Add Shopify Product` | Product (theo value) | Thêm sản phẩm khác vào cart |

### 6.3 Conditional logic được sinh kèm

Tài liệu xác nhận: khi dùng Layout, Customily **tự tạo conditional logic** theo hai bước — (1) tạo option để chọn Layout, (2) dùng lựa chọn đó để điều khiển option nào được hiện.

Mô hình rule (minh họa khái niệm, không phải rule table được công bố):

```text
FOR EACH choice_set IN layout_tree:
    option = create_option(
        label  = choice_set.name || "Choose Layout",
        values = [layout.name FOR layout IN choice_set.children]
    )
    FOR EACH value IN option.values:
        value.functions += LayoutVisibility(target = value.layout.id)

FOR EACH personalizable_element IN design:
    option = generated_option_for(element)          // theo element type
    option.conditions += Show(
        trigger = owning_choice_set.option,
        values  = [owning_layout.name],
        join    = AND với condition của mọi ancestor
    )
```

Hệ quả của `AND` theo ancestor: một option thuộc sublayout chỉ hiện khi **cả** Layout cha **và** sublayout được chọn. Đây chính là điều tài liệu mô tả là "options only appear after the parent selection".

Condition engine còn hỗ trợ các trigger khác (checkbox checked, text equals, text min length) và kết hợp AND/OR — nhưng phần này là conditional logic thủ công, không phải phần Layout sinh ra.

### 6.4 Ranh giới giữa "sinh" và "cấu hình"

| Việc | Ai làm | Ghi chú |
|---|---|---|
| Tạo Layout, Group, sublayout | Seller | Không có auto-layout từ ảnh phẳng |
| Sinh option chọn Layout + value + function | Customily | Tự động khi save/link |
| Sinh condition theo Layout | Customily | Tự động |
| Sửa label, order, default, required | Seller | Generated config là editable draft |
| Đổi Option Type của option chọn Layout | Seller | Tài liệu không nêu rule chọn type ban đầu |

---

## 7. Runtime trên storefront

```text
1. Load Option Set
      → option "Choose Layout" đứng đầu
      → các option còn lại bị condition ẩn/hiện theo Layout

2. Người mua chọn một Layout
      → ghi nhận active layout cho scope tương ứng
      → tính lại active set (đi xuống cây, mỗi scope đúng một nhánh)
      → render lại preview: chỉ layer thuộc nhánh active
      → tính lại visibility của option: chỉ option thuộc Layout active
      → nếu preview hiện tại không chứa element vừa tương tác:
            tự chuyển sang preview phù hợp (multi-preview)

3. Người mua nhập dữ liệu
      → input gắn với Element ID, không gắn với layer cụ thể
      → mọi element cùng ID trong nhánh active nhận cùng giá trị

4. Đổi Layout
      → active set đổi
      → element cùng ID ở nhánh mới nhận lại input cũ
      → element không tồn tại ở nhánh mới bị bỏ khỏi render (input vẫn nằm trong state)
```

Điểm cuối là suy luận: tài liệu nói lựa chọn "carry over" khi đổi Layout nhờ clone giữ ID, nhưng không nói input của element biến mất có bị xóa khỏi state hay được giữ lại. Điều này ảnh hưởng tới hành vi khi người mua đổi qua lại nhiều lần (xem §10).

---

## 8. Preview và print file — hai projection độc lập

Customily tách tuyệt đối hai đầu ra. Layout tác động lên **cả hai**, nhưng cấu hình của chúng không liên quan nhau.

| | Print file | Preview |
|---|---|---|
| Mục đích | File sản xuất | Ảnh mockup cho người mua |
| Canvas | Vùng in (print area) | Ảnh mockup |
| Đơn vị | Page → mỗi page là một file riêng (`File 1`, `File 2`) | Preview → mỗi preview là một mockup riêng |
| Điều khiển bởi Layout | Layer nào thuộc Layout active được render | Layer nào thuộc Layout active được render |
| Cấu hình riêng | Vị trí/kích thước theo vùng in | Vị trí/kích thước/ẩn-hiện theo mockup, background |
| Element của base file | Có | **Không** hiện |

Ba hệ quả vận hành:

1. **Layout có thể trải trên nhiều page.** Element của một Layout có thể nằm ở `File 1` và `File 2`; đổi Layout có thể đổi số file sinh ra. Tài liệu không nói Layout gắn với page hay page gắn với element — theo mô tả layer panel của print file thì page là thuộc tính của element, nên Layout và page là hai chiều độc lập.
2. **Nhiều preview → tự chuyển view.** Khi người mua tương tác với element thuộc preview khác, Customily tự chuyển sang preview đó. Đây là lý do Layout có thể khiến preview nhảy — cần kiểm soát khi thiết kế UX.
3. **Không được ẩn option dựa trên preview.** Tài liệu cảnh báo rõ: preview chỉ là cách nhìn, không phải nguồn sự thật về option nào tồn tại. Ẩn option theo preview sẽ làm người mua mất quyền chọn.

Câu chốt: **Layout là một chiều của dữ liệu; preview và print file là hai hàm render khác nhau trên cùng dữ liệu đó.**

---

## 9. Lưu trữ và tái tạo

| Thời điểm | Cơ chế | Ý nghĩa với Layout |
|---|---|---|
| Trước khi add to cart | Lưu personalization data (tùy chọn cấu hình) | Lưu được lựa chọn Layout + input theo Element ID |
| Cart / order | Property `_customily-customization-url` | URL chứa state; đơn hàng đọc lại để render |
| Xem đơn | Order hiển thị personalization options + link print file | Layout đã chọn là một phần của bản ghi đơn |
| Regenerate | Tạo lại print file từ state đã lưu | Cần Layout ID ổn định — nếu seller đổi/xóa Layout, state cũ có thể trỏ vào Layout không còn tồn tại |

Đây là lý do Layout ID phải là **stable reference**, không phải chỉ là nhãn. Đổi tên Layout an toàn; xóa Layout có thể làm hỏng khả năng tái tạo file in của đơn cũ. Tài liệu không mô tả behavior này — đây là suy luận từ kiến trúc lưu state bằng URL.

---

## 10. Những gì chưa được công bố

| # | Câu hỏi | Vì sao quan trọng với MakeIt |
|---|---|---|
| 1 | Clone Layout có sinh ID mới cho sublayout bên trong không? | Quyết định model clone là "copy subtree + remap" hay "copy subtree + giữ ID" |
| 2 | Layout ID là số tự tăng hay chuỗi seller nhập? Có namespace riêng không? | Quyết định kiểu dữ liệu và validation khi import/export |
| 3 | Điều kiện visibility của option được **materialize** thành Condition record hay tính động từ cây Layout? | Quyết định schema: condition table hay computed view |
| 4 | Thứ tự option sinh ra khi có nhiều Group và sublayout (root trước? theo cây? theo thứ tự tạo?) | Quyết định ordering algorithm |
| 5 | Option Type mặc định của "Choose Layout" là gì (Dropdown? Swatch?) và có rule chọn không | Ảnh hưởng UI storefront |
| 6 | Khi xóa/rename Layout sau khi đã sinh option: value bị xóa, giữ orphan, hay remap? | Ảnh hưởng regeneration contract |
| 7 | Input của element biến mất khi đổi Layout có bị xóa khỏi state hay giữ lại? | Ảnh hưởng trải nghiệm đổi qua lại |
| 8 | Layout nào được chọn mặc định khi load storefront? | Ảnh hưởng first paint và preview mặc định |
| 9 | Một Layout có thể thuộc nhiều Group không? | Ảnh hưởng ràng buộc dữ liệu |
| 10 | Layout có ảnh hưởng tới page assignment của print file theo rule nào không? | Ảnh hưởng pipeline sản xuất |
| 11 | Có giới hạn số Layout/độ sâu lồng nhau không? | Ảnh hưởng guardrail |
| 12 | Hide một Layout có làm value đó biến mất khỏi option không? (Tài liệu nói **không**, nhưng chưa rõ hệ quả render khi người mua chọn Layout đang Hide) | Ảnh hưởng semantics của Hide |

---

## 11. Hàm ý cho MakeIt

1. **Model Layout là node trong cây, không phải list phẳng.** Cần `parentId`, `scope` (root/group), `order`. List phẳng sẽ không biểu diễn được group và sublayout — hai thứ tạo ra phần lớn giá trị của tính năng.
2. **Tách Layout ID khỏi Element ID và khỏi tên.** Ba trường, ba vòng đời khác nhau: ID bất biến, tên đổi tự do, Element ID dùng cho data binding.
3. **Choice set là đơn vị sinh option, không phải Layout.** Một Group sinh một option; một Layout sinh một value. Đây là điểm dễ implement sai nhất.
4. **Visibility là một hàm thuần trên cây.** `visible(layer) = all(active(ancestor))`. Dùng cùng một hàm cho cả render layer và render option để tránh hai nguồn sự thật lệch nhau.
5. **Clone phải có hai chính sách ID ngược nhau.** Clone Layout: giữ Element ID, cấp Layout ID mới. Copy/Paste: cấp Element ID mới. Cần UI cảnh báo khi seller làm thao tác sai.
6. **Preview và print file là hai projection, không phải hai bản sao.** Cùng active set, khác transform. Không cho phép preview ẩn option.
7. **Lưu active layout trong payload cá nhân hóa.** Không lưu thì không tái tạo được print file; lưu mà Layout bị xóa thì phải có fallback (default layout + cảnh báo).
8. **Regeneration cần contract diff/merge.** Đã nêu ở research trước; Layout làm vấn đề khó hơn vì cấu trúc cây thay đổi (thêm/xóa/sắp xếp lại nhánh) chứ không chỉ thêm/bớt option.
9. **Guardrail về độ phức tạp.** Customily tự cảnh báo Layout làm template phức tạp hơn. MakeIt nên có giới hạn độ sâu, số nhánh, và một màn hình xem trước cây lựa chọn trước khi publish.
10. **Onboarding theo hướng "bắt đầu từ Layout lớn nhất".** Đây là workflow signal mạnh: UI nên khuyến khích tạo Layout đầy đủ trước, rồi clone và cắt bớt.

---

## 12. Tenant validation cần thực hiện

Theo thứ tự ưu tiên:

1. Tạo 2 Layout cùng cấp → save → ghi lại: option label, Option Type, thứ tự option, condition sinh ra, Layout nào mặc định.
2. Tạo 2 Group trong cùng một Layout → xác nhận mỗi Group sinh một option độc lập và tên Group thành label.
3. Tạo sublayout lồng 2 tầng → xác nhận option của tầng con chỉ hiện khi cả hai tầng trên được chọn (kiểm chứng giả thuyết AND).
4. Clone một Layout **có sublayout** → kiểm tra ID của sublayout trong bản clone (trùng hay mới), và kiểm tra option value trỏ đúng nhánh.
5. Clone rồi đổi Layout ID → xác nhận value tham chiếu đúng bản clone, không nhảy về bản gốc.
6. Nhập dữ liệu ở Layout A, đổi sang Layout B (clone), đổi lại A → xác nhận input còn/không còn.
7. Hide một Layout → xác nhận value vẫn còn trong option và preview/print không render layer.
8. Xóa một Layout đã sinh option → xác nhận value/condition bị xử lý thế nào; thử regenerate print file của một đơn cũ.
9. Rename Layout → xác nhận label option đổi theo hay giữ nguyên (kiểm tra label có phải snapshot).
10. Xuất print file với từng Layout → xác nhận số file/page thay đổi theo Layout.
11. Cấu hình 2 preview, mỗi preview thuộc một Layout → xác nhận auto-switch preview và option không bị ẩn.

Nên lưu snapshot trước/sau:

```text
layout tree + element IDs
→ generated option set (option, value, function, condition)
→ storefront interactions (chọn layout, nhập liệu, đổi layout)
→ print file output (số file, nội dung)
```

---

## 13. Nguồn chính

Tất cả thuộc Customily Help Center chính thức, truy cập ngày 2026-10-18:

**Layout và Layer Panel**

- **S1.** [Working with Layouts](https://help.customily.com/articles/6361666989-working-with-layouts) — nguồn chính cho §1, §3, §4
- **S2.** [Working with the Layer Panel](https://help.customily.com/articles/2247772245-working-with-the-layer-panel)
- **S3.** [What's the Element's ID?](https://help.customily.com/articles/9397457321-what-s-the-elements-id)
- **S4.** [Copying or Cloning an Element](https://help.customily.com/articles/1038533663-copying-or-cloning-an-element)
- **S5.** [How to Show the Same Content Across Multiple Elements](https://help.customily.com/articles/8994204468-how-to-show-the-same-content-across-multiple-elements-in-customily)

**Option Set và Function**

- **S6.** [Understanding Functions in Option Sets](https://help.customily.com/articles/3655088369-understanding-functions-in-option-sets)
- **S7.** [Assigning Functions to Your Options](https://help.customily.com/articles/6732447523-assigning-functions-to-your-options)
- **S8.** [Using Conditional Logic to Show and Hide Options](https://help.customily.com/articles/1560701035-using-conditional-logic-to-show-and-hide-options)
- **S9.** [How Option Sets Are Created](https://help.customily.com/articles/5818055110-how-option-sets-are-created)
- **S10.** [How to Create an Option Set Automatically](https://help.customily.com/articles/9194505267-how-to-create-an-option-set-automatically)

**Design / Template / Product Base**

- **S11.** [What is a Design?](https://help.customily.com/articles/6596114283-what-is-a-design)
- **S12.** [Template vs Design vs Product Base](https://help.customily.com/articles/2212614193-template-vs-design-vs-product-base)
- **S13.** [Understanding Templates](https://help.customily.com/articles/7630599580-understanding-templates)

**Render: print file và preview**

- **S14.** [Print File Setup](https://help.customily.com/articles/8710037056-print-file-setup)
- **S15.** [Multi-file Templates](https://help.customily.com/articles/5419388498-multi-file-templates)
- **S16.** [Multiple Previews](https://help.customily.com/articles/9278953739-multiple-previews)
- **S17.** [Preview Setup](https://help.customily.com/articles/2701184772-preview-setup)
- **S18.** [Adding Multiple Print Areas to Your Product Base](https://help.customily.com/articles/5065686359-adding-multiple-print-areas-to-your-product-base)

**Lưu trữ và tái tạo**

- **S19.** [Save Personalization Data](https://help.customily.com/articles/15743581317275-save-personalization-data)
- **S20.** [Viewing Orders](https://help.customily.com/articles/7888376979-viewing-orders)
- **S21.** [My Designs Panel Overview](https://help.customily.com/articles/8036464890-my-designs-panel-overview)

### Mức chắc chắn

- **Cao (Documented):** Layout là container layer; cùng cấp loại trừ; Group độc lập và tên Group thành label; sublayout phụ thuộc Layout cha; Clone giữ Element ID, Copy/Paste sinh ID mới; phải đổi Layout ID sau clone; `Layout Visibility` gán theo value; conditional logic được sinh tự động; Hide ẩn layer nhưng không bỏ lựa chọn; Remove giữ layer, Delete xóa cả cây; preview và print file độc lập.
- **Trung bình (Inferred):** visibility = AND theo ancestor; option được sinh theo từng choice set; Layout ID là stable reference cho regeneration; clone sao chép cả cây con.
- **Thấp / Unknown:** mọi mục trong §10, đặc biệt clone ID của sublayout, materialize condition, ordering, default layout, và hành vi khi xóa Layout đã tham chiếu.
