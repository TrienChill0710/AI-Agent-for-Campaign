# RESEARCH: Customily Personalize Option Settings — Tham chiếu theo Option Type

> **Ngày:** 2026-07-14
> **Trạng thái:** Research Complete — *caveat: nghiên cứu dựa trên Customily Help Center (live pages, truy cập 2026-07-14); các giá trị mặc định chỉ được ghi khi nguồn chính thức phát biểu rõ, phần còn lại đánh dấu `Không công bố`.*
> **Phạm vi:** Toàn bộ settings trong **Option panel editor** của Customily Personalize Option, phân theo 13 Option Type chính thức, kèm lớp cấu hình element-side ảnh hưởng đến option được sinh ra.
> **Quy tắc nguồn:** Khi có xung đột giữa Help Center hiện hành và `DISCOVERY/dynamic-vector-vector-placeholder/research/RESEARCH-element-types-v2.md`, nội dung Help Center hiện hành được lấy làm chuẩn. Không chỉnh sửa tài liệu cũ.
> **Maintained by:** BA

---

## Mục lục

- [1. Tóm tắt điều hành](#1-tóm-tắt-điều-hành)
- [2. Kiến trúc & phân tầng](#2-kiến-trúc--phân-tầng)
- [3. Thuật ngữ cốt lõi](#3-thuật-ngữ-cốt-lõi)
- [4. Danh mục 13 Option Type chính thức](#4-danh-mục-13-option-type-chính-thức)
- [5. Báo cáo settings theo từng Option Type](#5-báo-cáo-settings-theo-từng-option-type)
  - [5.1 Text Input](#51-text-input)
  - [5.2 Dropdown](#52-dropdown)
  - [5.3 Dropdown Swatch](#53-dropdown-swatch)
  - [5.4 Swatch](#54-swatch)
  - [5.5 Text Swatch](#55-text-swatch)
  - [5.6 Image Upload](#56-image-upload)
  - [5.7 Vector Upload](#57-vector-upload)
  - [5.8 Color Picker](#58-color-picker)
  - [5.9 Checkbox](#59-checkbox)
  - [5.10 Map](#510-map)
  - [5.11 Star Map](#511-star-map)
  - [5.12 Date Picker](#512-date-picker)
  - [5.13 QR Code](#513-qr-code)
- [6. Cấu hình element-side ảnh hưởng đến option sinh ra (lớp riêng)](#6-cấu-hình-element-side-ảnh-hưởng-đến-option-sinh-ra-lớp-riêng)
- [7. Hành vi vận hành cấp Option Set](#7-hành-vi-vận-hành-cấp-option-set)
- [8. Phụ lục nguồn](#8-phụ-lục-nguồn)
- [9. Chú giải mức độ tin cậy / mặc định](#9-chú-giải-mức-độ-tin-cậy--mặc-định)
- [10. Khoảng thông tin & checklist xác thực](#10-khoảng-thông-tin--checklist-xác-thực)
- [11. Implications cho MakeIt](#11-implications-cho-makeit)

---

## 1. Tóm tắt điều hành

Tài liệu này hệ thống hóa **toàn bộ settings có thể cấu hình trong Option panel editor** của Customily Personalize Option, phân theo từng **Option Type**. Đối tượng nghiên cứu là **lớp Option Set** (giao tiếp buyer-facing) — *không phải* lớp cấu hình element trên canvas (Properties panel), và *không phải* lớp Setting cấp storefront widget (xem `DISCOVERY/settings/research/SETTING.md`).

Customily hiện chính thức liệt kê **13 Option Type** (xem [What are Option Types?](https://help.customily.com/hc/en-us/articles/9382915242)). Mỗi Option trong Option Set mang **hai thuộc tính bắt buộc**: **Option Type** (cách buyer tương tác) và **Function** (hiệu ứng lên canvas element). Function kết nối tới element qua Unique ID. Tự động sinh Option Set từ design/template sẽ gán sẵn function phù hợp; xây/tùy chỉnh thủ công thì seller tự gán.

**Phát hiện chính đã xác thực lần này:**

- **Text Input** — Capitalization mặc định = `Original case` (nguồn phát biểu rõ). Restrict Input có 6 chế độ; *không công bố* mặc định.
- **Selection-based types** (Dropdown / Dropdown Swatch / Swatch / Text Swatch) đều có `Mark as selected` để chỉ định giá trị pre-selected; tài liệu không mô tả rõ fallback khi seller không đánh dấu value nào.
- **Image Upload** — có Initial Image, Button Text, Minimum image size; *không công bố* giá trị mặc định cụ thể.
- **Color Picker** — có Default Color (seller chọn); UI cố định hiển thị spectrum + slider + ô nhập `HEX / RGBA / HSLA`; *không công bố* màu mặc định.
- **Checkbox** — Start Selected toggle (ngụ ý mặc định Tắt).
- **Star Map** — date picker pre-fill **hôm nay**; nhãn date cố định **"Pick a date"** (không đổi được).
- **Map / Star Map** — popup map chạy trên **Mapbox**, live suggestions khi gõ.
- **Element-side defaults** (lớp riêng): Map style mặc định = **Street**; Star Map style mặc định = **Dark**; Image/Vector Placeholder mặc định **Fit** và **free rotation**; mode "Full Color" được mô tả là *"standard mode"* (cần phân biệt cách nói "standard mode" với "mặc định UI" — xem [§6](#6-cấu-hình-element-side-ảnh-hưởng-đến-option-sinh-ra-lớp-riêng) và [§9](#9-chú-giải-mức-độ-tin-cậy--mặc-định)).

> **Caveat:** Trang Help Center **không có** một trang settings riêng cho Option Type "QR Code" — chỉ có trang element QR Code ([§5.13](#513-qr-code)). Mọi cài đặt không được nguồn phát biểu rõ đều đánh dấu `Không công bố` thay vì phỏng đoán.

---

## 2. Kiến trúc & phân tầng

Customily tách **ba lớp** liên quan đến personalization. Tài liệu này tập trung lớp giữa (Option Set). Lớp cấu hình element (Properties panel) chỉ xuất hiện tại [§6](#6-cấu-hình-element-side-ảnh-hưởng-đến-option-sinh-ra-lớp-riêng) ở mức "ảnh hưởng đến option sinh ra".

```
                    ┌─────────────────────────────────────────────┐
   LỚP STOREFRONT   │ Storefront Widget  (Setting cấp store)       │  ← DISCOVERY/settings/research/SETTING.md
   (KHÔNG TRONG     │ - preview behavior, swatch style, sticky...  │    (ngoài scope tài liệu này)
    PHẠM VI NÀY)    └─────────────────────────────────────────────┘
                                  ▲ render
                                  │
   LỚP OPTION SET  ┌─────────────────────────────────────────────┐  ← SCOPE TÀI LIỆU NÀY
   (BUYER-FACING)  │ Option Set                                    │
                   │  └─ Option  ─┬─ Option Type  (CÁCH buyer tương tác) │
                   │              └─ Function(s)   (HIỆU ỨNG lên element) │
                   │                   └─ connect qua Unique ID → ─┐    │
                   └─────────────────────────────────────────────┘    │
                                  ▲ effect                           │
                                  │                                   │
   LỚP CANVAS     ┌─────────────────────────────────────────────────┘
   (ELEMENT)      │ Canvas Element  (Text box, Dynamic Vector, Map...)│  ← §6 (chỉ phần liên quan option)
                   │ Properties panel: Transform, Mode, Behavior...   │
                   └──────────────────────────────────────────────┘
```

```
Option Set ── Option ──┬─ Option Type  = "buyer nhập/chọn thế nào?"
                      └─ Function     = "làm gì với element nào?"
                            └─ link via Personalizable Element ID (Unique ID)
```

---

## 3. Thuật ngữ cốt lõi

| Thuật ngữ | Định nghĩa (theo nguồn) |
|---|---|
| **Option Set** | Nhóm các personalization field buyer tương tác trên product page. ([How Option Sets Work](https://help.customily.com/hc/en-us/articles/1529215350)) |
| **Option** | Mỗi field trong Option Set; có Option Type + Function. |
| **Option Type** | Xác định *cách* buyer tương tác (text field, dropdown, swatch, upload, checkbox, map...). ([What are Option Types?](https://help.customily.com/hc/en-us/articles/9382915242)) |
| **Function** | Xác định *hiệu ứng* của option lên element trên template (đổi text, đổi màu, thay image...). ([Functions](https://help.customily.com/hc/en-us/articles/3655088369)) |
| **Value** | Một lựa chọn cụ thể trong option dạng danh sách (Dropdown/Swatch...); mỗi value gắn tới một design option. |
| **Mark as selected** | Đánh dấu value là pre-selected khi product load (tuỳ chọn, có trong các selection-based types). |
| **Element** | Đối tượng trên canvas (Text box, Dynamic Image, Map...) mà Function kết nối tới qua Unique ID. |

> **Cảnh báo nhầm lẫn:** Đừng gộp "Option Type" (buyer UI) với "Function" (hiệu ứng) với "Element Type" (canvas object) với "cấu hình element-side" (Properties panel). Tài liệu này giữ chúng tách biệt.

---

## 4. Danh mục 13 Option Type chính thức

Nguồn: [What are Option Types?](https://help.customily.com/hc/en-us/articles/9382915242) — inventory chính thức, truy cập 2026-07-14.

| # | Option Type | Mô tả ngắn (nguồn) | Function đi kèm (liệt kê trong trang option-type) |
|---|---|---|---|
| 1 | **Text Input** | Text field buyer nhập nội dung (tên, câu, lời chúc). | Text, Dynamic Image, Dynamic Vector, Add Shopify Product, Prompt, Crossword, Spotify Player, QR Code |
| 2 | **Dropdown** | Danh sách compact chọn 1 giá trị. | Text, Text Color, Text Outline Color, Font Type, Dynamic Image, Dynamic Vector, Image Color, Dynamic Vector Color, Change Template, Add Shopify Product, Layout Visibility |
| 3 | **Dropdown Swatch** | Dropdown + thumbnail ảnh bên cạnh mỗi value. | (giống Dropdown) |
| 4 | **Swatch** | Tất cả lựa chọn hiển thị cùng lúc (màu hoặc ảnh). | Text, Text Color, Text Outline Color, Font Type, Dynamic Image, Dynamic Vector, Image Color, Dynamic Vector Color, Map Style, Star Map Style, Change Template, Add Shopify Product, Layout Visibility |
| 5 | **Text Swatch** | Nút văn bản (không ảnh/màu). | (giống Swatch) |
| 6 | **Image Upload** | Nút upload ảnh của buyer. | Image Upload (auto-defined); liên kết Image Placeholder / Meta Filtered Image |
| 7 | **Vector Upload** | Nút upload vector của buyer. | Vector Upload (auto-defined); liên kết Vector Placeholder |
| 8 | **Color Picker** | Chọn màu tự do. | Text Color, Text Outline Color, Image Color, Dynamic Vector Color |
| 9 | **Checkbox** | Toggle on/off. | Text Color, Text Outline Color, Font Type, Dynamic Image, Dynamic Vector, Image Color, Dynamic Vector Color, Star Map Display, Add Shopify Product |
| 10 | **Map** | Ô tìm kiếm location + popup map (Mapbox). | Map Search (auto-defined); liên kết Map element |
| 11 | **Star Map** | Ô tìm location + date picker. | Star Map Search (auto-defined); liên kết Star Map element |
| 12 | **Date Picker** | Lịch chọn ngày. | Text, Calendar, Moon Phase Calendar |
| 13 | **QR Code** | Text input đặc biệt cho link → QR code; chỉ chấp nhận URL hợp lệ. | QR Code |

### Các type *không có* trong inventory hiện hành

Các kiểu **Radio, Slider, Numeric, Multi-select** **không xuất hiện** trong inventory 13 type chính thức ([What are Option Types?](https://help.customily.com/hc/en-us/articles/9382915242)). Lưu ý: đây là kết quả kiểm kê theo nguồn đã xác thực; **không kết luận** rằng chúng không tồn tại trong Customily nói chung — chỉ rằng chúng không thuộc bộ Option Type được tài liệu hóa tính ngày 2026-07-14. Cần kiểm tra tenant UI thực tế để loại trừ hoàn toàn (xem [§10](#10-khoảng-thông-tin--checklist-xác-thực)).

---

## 5. Báo cáo settings theo từng Option Type

Mỗi mục chứa: **Mục đích · Buyer data type · Function tương thích · Bảng settings (`Setting | Data type | Giá trị & ý nghĩa | Mặc định`) · Value configuration (nếu có) · Nguồn.**

Quy ước ký hiệu mặc định: `Công bố` = nguồn phát biểu rõ; `Ngụ ý` = suy từ cách diễn đạt ("by enabling", "If enabled"); `Không công bố` = nguồn không phát biểu. Xem [§9](#9-chú-giải-mức-độ-tin-cậy--mặc-định).

---

### 5.1 Text Input

**Mục đích:** Field để buyer nhập text cá nhân hóa (tên, câu, lời chúc...).
**Buyer data type:** Chuỗi ký tự (single-line hoặc multi-line).
**Function tương thích:** Text, Dynamic Image, Dynamic Vector, Add Shopify Product, Prompt, Crossword, Spotify Player, QR Code.

#### Settings

| Setting | Data type | Giá trị & ý nghĩa | Mặc định |
|---|---|---|---|
| **Label** (Basic) | Text | Nhãn hiển thị trên input (VD: "Enter your name"). | `Không công bố` |
| **Required** (Basic) | Toggle | Bắt buộc điền; hiển thị `*` cạnh label. | `Ngụ ý` Tắt (mô tả: "by enabling this toggle"). |
| **Help Text** (Basic) | Text | Mô tả ngắn dưới input. | `Không công bố` |
| **Placeholder** (Basic) | Text | Text mờ trong field trước khi buyer gõ; biến mất khi bắt đầu nhập. | `Không công bố` |
| **Initial Value** (Basic) | Text | Giá trị pre-fill, hiển thị trong preview ngay và được submit trừ khi sửa. | `Không công bố` |
| **Max Length** (Basic) | Number | Giới hạn số ký tự. | `Không công bố` |
| **Make it textarea** (Basic) | Toggle | Chuyển sang multi-line; khi bật thêm: *Max number of lines*, *Max characters per line*. | `Ngụ ý` Tắt (bật để chuyển multi-line). |
| **Restrict Input** (Basic) | Enum | `No restriction` / `Only numbers (no spaces)` / `Only numbers (with spaces)` / `Only letters (no spaces)` / `Only letters (with spaces)` / `Custom restriction` (regex). | `Không công bố` (nguồn chỉ liệt kê, không nêu mặc định). |
| **Capitalization** (Basic) | Enum | `All UPPERCASE` / `all lowercase` / `Capitalize Each Word` / `Original case`. | **`Công bố` — Original case** (nguồn ghi rõ "(default)"). |
| **Variable Name** (Advanced) | Text | Biến ẩn, cho pre-fill qua URL. | `Không công bố` |
| **Custom CSS Class** (Advanced) | Text | Class CSS nhắm tới styling. | `Không công bố` |
| **Add Chains to Nameplate** (Advanced) | Toggle | Thêm `{}` trước/sau text — chỉ cho font khắc nameplate. | `Ngụ ý` Tắt. |
| **Hide Option** (Advanced) | Toggle | Ẩn option khỏi buyer (giữ fixed text trong preview). | `Ngụ ý` Tắt. |

**Value configuration:** Không áp dụng (Text Input không dùng Values list).

**Nguồn:**
- Text input — https://help.customily.com/hc/en-us/articles/39187896334363
- What are Option Types? — https://help.customily.com/hc/en-us/articles/9382915242

---

### 5.2 Dropdown

**Mục đích:** Danh sách compact chọn 1 giá trị (font, quote, size...).
**Buyer data type:** Lựa chọn đơn từ danh sách predefined values.
**Function tương thích:** Text, Text Color, Text Outline Color, Font Type, Dynamic Image, Dynamic Vector, Image Color, Dynamic Vector Color, Change Template, Add Shopify Product, Layout Visibility.

#### Settings

| Setting | Data type | Giá trị & ý nghĩa | Mặc định |
|---|---|---|---|
| **Label** (Basic) | Text | Nhãn trên dropdown. | `Không công bố` |
| **Required** (Basic) | Toggle | Bắt buộc chọn; `*` cạnh label. | `Ngụ ý` Tắt. |
| **Help Text** (Basic) | Text | Mô tả ngắn dưới dropdown. | `Không công bố` |
| **Placeholder** (Basic) | Text | Text hiển thị trước khi chọn (VD: "Select a style"). | `Không công bố` |
| **Variable Name** (Advanced) | Text | Biến ẩn pre-fill qua URL. | `Không công bố` |
| **Custom CSS Class** (Advanced) | Text | Class CSS. | `Không công bố` |
| **Hide Option** (Advanced) | Toggle | Ẩn option khỏi buyer. | `Ngụ ý` Tắt. |

#### Value configuration

Mỗi value = một lựa chọn; cấu hình qua **Values section → "Add Dropdown Value"**:

| Thuộc tính value | Mô tả |
|---|---|
| **Name** | Văn bản buyer thấy trong list. |
| **Mark as selected** (tuỳ chọn) | Đánh dấu value này là pre-selected khi product load. Tài liệu không nêu fallback nếu không đánh dấu value nào. |
| **Link to design option** | Gắn value tới design option: Text → nhập text chính xác; Color/Font/Image/Vector → link tới option số thứ tự (VD: Font Option 1, Color Option 2); Change Template → ID template; Add Shopify Product → chọn product; Layout Visibility → ID layout. Nếu không gán, Customily auto-number 1,2,3… (có thể sai khớp design). |

> **Lưu ý scope/version:** `DISCOVERY/dynamic-vector-vector-placeholder/research/RESEARCH-element-types-v2.md` trước đây liệt kê Dropdown chỉ tương thích một nhóm Function hẹp hơn. Help Center hiện hành ([Dropdown](https://help.customily.com/hc/en-us/articles/39234189058075)) cho thấy khả năng tương thích rộng hơn (thêm Text Color, Text Outline Color, Image Color, Dynamic Vector Color, Change Template, Add Shopify Product, Layout Visibility). Tài liệu cũ giữ nguyên không sửa.

**Nguồn:** https://help.customily.com/hc/en-us/articles/39234189058075

---

### 5.3 Dropdown Swatch

**Mục đích:** Dropdown + thumbnail ảnh cạnh mỗi value (buyer thấy preview khi chọn font/clipart).
**Buyer data type:** Lựa chọn đơn + preview ảnh.
**Function tương thích:** Giống Dropdown (Text, Text Color, Text Outline Color, Font Type, Dynamic Image, Dynamic Vector, Image Color, Dynamic Vector Color, Change Template, Add Shopify Product, Layout Visibility).

#### Settings

| Setting | Data type | Giá trị & ý nghĩa | Mặc định |
|---|---|---|---|
| **Label** (Basic) | Text | Nhãn trên dropdown swatch. | `Không công bố` |
| **Required** (Basic) | Toggle | Bắt buộc chọn. | `Ngụ ý` Tắt. |
| **Help Text** (Basic) | Text | Mô tả ngắn. | `Không công bố` |
| **Placeholder** (Basic) | Text | Text trước khi chọn. | `Không công bố` |
| **Variable Name** (Advanced) | Text | Biến ẩn pre-fill URL. | `Không công bố` |
| **Custom CSS Class** (Advanced) | Text | Class CSS. | `Không công bố` |
| **Hide Option** (Advanced) | Toggle | Ẩn option. | `Ngụ ý` Tắt. |

#### Value configuration

Giống Dropdown, nhưng mỗi value **thêm "Add an Image"** (ảnh hiển thị trái tên value). Còn lại: Name, Mark as selected, Link to design option (cùng quy tắc link như [5.2](#52-dropdown)).

**Nguồn:** https://help.customily.com/hc/en-us/articles/39273058958363

---

### 5.4 Swatch

**Mục đích:** Hiển thị **tất cả** lựa chọn cùng lúc (màu hoặc ảnh) — color/clipart selector.
**Buyer data type:** Lựa chọn đơn, hiển thị trực quan (color value hoặc image).
**Function tương thích:** Text, Text Color, Text Outline Color, Font Type, Dynamic Image, Dynamic Vector, Image Color, Dynamic Vector Color, Map Style, Star Map Style, Change Template, Add Shopify Product, Layout Visibility.

#### Settings

| Setting | Data type | Giá trị & ý nghĩa | Mặc định |
|---|---|---|---|
| **Label** (Basic) | Text | Nhãn trên swatch (VD: "Choose a color"). | `Không công bố` |
| **Required** (Basic) | Toggle | Bắt buộc chọn. | `Ngụ ý` Tắt. |
| **Help Text** (Basic) | Text | Mô tả ngắn. | `Không công bố` |
| **Variable Name** (Advanced) | Text | Biến ẩn pre-fill URL. | `Không công bố` |
| **Custom CSS Class** (Advanced) | Text | Class CSS. | `Không công bố` |
| **Hide Option** (Advanced) | Toggle | Ẩn option. | `Ngụ ý` Tắt. |

#### Value configuration

Qua **Values section → "Add Swatch Value"**:

| Thuộc tính value | Mô tả |
|---|---|
| **Name** | Tooltip khi hover; xuất hiện trong cart/order summary. |
| **Add an Image OR Pick a color** | Chọn hiển thị: upload ảnh (clipart/texture/thumbnail) **hoặc** đặt color value (cho color selection). |
| **Mark as selected** (tuỳ chọn) | Đánh dấu value này pre-selected khi product load. Tài liệu không nêu fallback nếu không đánh dấu value nào. |
| **Link to design option** | Cùng quy tắc với Dropdown ([5.2](#52-dropdown)). |

**Nguồn:** https://help.customily.com/hc/en-us/articles/39273886105627

---

### 5.5 Text Swatch

**Mục đích:** Nút văn bản (không ảnh/màu) — chọn nhanh size, initial, style name.
**Buyer data type:** Lựa chọn đơn dạng nút văn bản.
**Function tương thích:** Giống Swatch (Text, Text Color, Text Outline Color, Font Type, Dynamic Image, Dynamic Vector, Image Color, Dynamic Vector Color, Map Style, Star Map Style, Change Template, Add Shopify Product, Layout Visibility).

#### Settings

| Setting | Data type | Giá trị & ý nghĩa | Mặc định |
|---|---|---|---|
| **Label** (Basic) | Text | Nhãn (VD: "Choose number of pets"). | `Không công bố` |
| **Required** (Basic) | Toggle | Bắt buộc chọn. | `Ngụ ý` Tắt. |
| **Help Text** (Basic) | Text | Mô tả ngắn. | `Không công bố` |
| **Variable Name** (Advanced) | Text | Biến ẩn pre-fill URL. | `Không công bố` |
| **Custom CSS Class** (Advanced) | Text | Class CSS. | `Không công bố` |
| **Hide Option** (Advanced) | Toggle | Ẩn option. | `Ngụ ý` Tắt. |

#### Value configuration

Qua **Values section → "Add Swatch Value"**: Name (tooltip + order), **Mark as selected** (tuỳ chọn), Link to design option (cùng quy tắc). **Không có** "Add an Image / Pick a color" (đặc trưng Text Swatch).

**Nguồn:** https://help.customily.com/hc/en-us/articles/39335755730459

---

### 5.6 Image Upload

**Mục đích:** Nút để buyer upload ảnh (photo, logo, drawing); ảnh tự động vào preview.
**Buyer data type:** File ảnh (JPG, PNG, BMP, HEIC — theo element Image Placeholder).
**Function:** **Image Upload** auto-defined (không gán thủ công); liên kết Image Placeholder hoặc **Meta Filtered Image** (áp AI filter trước khi hiển thị).

#### Settings

| Setting | Data type | Giá trị & ý nghĩa | Mặc định |
|---|---|---|---|
| **Label** (Basic) | Text | Nhãn trên nút upload (VD: "Add your photo"). | `Không công bố` |
| **Required** (Basic) | Toggle | Bắt buộc upload; `*` cạnh label. | `Ngụ ý` Tắt. |
| **Help Text** (Basic) | Text | Mô tả ngắn gợi ý loại ảnh/kích thước khuyến nghị (VD: "Upload a clear, front-facing photo for best results."). | `Không công bố` |
| **Initial Image** (Basic) | Image | Pre-fill placeholder với ảnh cụ thể hiển thị ngay trong preview (VD: ảnh "your image goes here" / ảnh mẫu). | `Không công bố` (tuỳ chọn seller đặt). |
| **Button Text** (Basic) | Text | Nhãn nút upload (VD: "Upload", "Add Your Pet's Photo"). | `Không công bố` |
| **Minimum image size** (Basic) | Number (W×H px) | Đặt min width/height (px); ảnh quá nhỏ → lỗi, buyer phải upload ảnh lớn hơn. | `Không công bố` |
| **Custom CSS Class** (Advanced) | Text | Class CSS. | `Không công bố` |
| **Hide Option** (Advanced) | Toggle | Ẩn option (giữ fixed image trong preview). | `Ngụ ý` Tắt. |

**Value configuration:** Không áp dụng (upload, không dùng Values list).

> **Ghi chú:** Image Upload **không có Variable Name** (Advanced chỉ có Custom CSS Class + Hide Option) — khác Text Input/Dropdown/Swatch. Phân biệt rõ với `Minimum image size` (cấu hình option-side) và `Limit image size to placeholder area` (cấu hình element-side, [§6](#6-cấu-hình-element-side-ảnh-hưởng-đến-option-sinh-ra-lớp-riêng)).

**Nguồn:** https://help.customily.com/hc/en-us/articles/39351555636891

---

### 5.7 Vector Upload

**Mục đích:** Nút để buyer upload file vector (logo, monogram, line-art) độ phân giải cao.
**Buyer data type:** File vector (SVG, PDF, EPS — theo element Vector Placeholder).
**Function:** **Vector Upload** auto-defined (không gán thủ công); liên kết Vector Placeholder.

#### Settings

| Setting | Data type | Giá trị & ý nghĩa | Mặc định |
|---|---|---|---|
| **Label** (Basic) | Text | Nhãn trên nút upload (VD: "Add your logo"). | `Không công bố` |
| **Required** (Basic) | Toggle | Bắt buộc upload; `*` cạnh label. | `Ngụ ý` Tắt. |
| **Help Text** (Basic) | Text | Gợi ý loại file (VD: "Upload SVG, PDF or EPS files"). | `Không công bố` |
| **Button Text** (Basic) | Text | Nhãn nút upload (VD: "Upload", "Add Your Logo"). | `Không công bố` |
| **Custom CSS Class** (Advanced) | Text | Class CSS. | `Không công bố` |
| **Hide Option** (Advanced) | Toggle | Ẩn option (giữ fixed image). | `Ngụ ý` Tắt. |

**Value configuration:** Không áp dụng.

> **Ghi chú:** Vector Upload **không có Initial Image, Minimum image size, Variable Name** (ít setting hơn Image Upload). Phân biệt: cấu hình Fit/Fill/Rotation là element-side ([§6](#6-cấu-hình-element-side-ảnh-hưởng-đến-option-sinh-ra-lớp-riêng)), không phải option-side.

**Nguồn:** https://help.customily.com/hc/en-us/articles/39411257923739

---

### 5.8 Color Picker

**Mục đích:** Buyer chọn màu tự do (không giới hạn swatch predefined).
**Buyer data type:** Color value.
**Function tương thích:** Text Color, Text Outline Color, Image Color, Dynamic Vector Color.

#### Settings

| Setting | Data type | Giá trị & ý nghĩa | Mặc định |
|---|---|---|---|
| **Label** (Basic) | Text | Nhãn trên color picker (VD: "Choose text color"). | `Không công bố` |
| **Required** (Basic) | Toggle | Bắt buộc chọn màu. | `Ngụ ý` Tắt. |
| **Help Text** (Basic) | Text | Gợi ý màu phù hợp. | `Không công bố` |
| **Default Color** (Basic) | Color | Màu hiển thị trong preview ngay; seller chọn để khớp style/đề xuất điểm bắt đầu. | `Không công bố` (giá trị cụ thể do seller đặt; nguồn không nêu màu mặc định). |
| **Variable Name** (Advanced) | Text | Biến ẩn pre-fill URL. | `Không công bố` |
| **Custom CSS Class** (Advanced) | Text | Class CSS. | `Không công bố` |
| **Hide Option** (Advanced) | Toggle | Ẩn option. | `Ngụ ý` Tắt. |

**UI cố định (không cấu hình được):** Shopper luôn thấy — color spectrum selector; slider điều chỉnh màu (hue & opacity); ô nhập trực tiếp giá trị **`HEX` / `RGBA` / `HSLA`**. Các format này **cố định**, không thể đổi (nguồn phát biểu rõ).

**Value configuration:** Không áp dụng (free-form color, không Values list).

**Nguồn:** https://help.customily.com/hc/en-us/articles/39411467561243

---

### 5.9 Checkbox

**Mục đích:** Toggle on/off — add-on tuỳ chọn, xác nhận, hoặc bật/tắt element.
**Buyer data type:** Boolean (checked / unchecked).
**Function tương thích:** Text Color, Text Outline Color, Font Type, Dynamic Image, Dynamic Vector, Image Color, Dynamic Vector Color, Star Map Display, Add Shopify Product.
*(Nhiều trường hợp Checkbox không gán Function trực tiếp mà dùng với **Conditions** để show/hide option khác.)*

#### Settings

| Setting | Data type | Giá trị & ý nghĩa | Mặc định |
|---|---|---|---|
| **Label** (Basic) | Text | Nhãn cạnh checkbox (VD: "Add frame"). | `Không công bố` |
| **Required** (Basic) | Toggle | Bắt buộc check để tiếp tục (VD: xác nhận personalization đúng). `*` cạnh label. | `Ngụ ý` Tắt. |
| **Help Text** (Basic) | Text | Ngắn dưới label, thêm ngữ cảnh (VD: "Your gift will be wrapped..."). | `Không công bố` |
| **Start Selected (checked by default)** (Basic) | Toggle | Nếu bật → checkbox pre-checked khi buyer thấy product lần đầu. | `Ngụ ý` Tắt (mô tả: "If enabled, the checkbox will be pre-checked"). |
| **Variable Name** (Advanced) | Text | Biến ẩn pre-fill URL. | `Không công bố` |
| **Custom CSS Class** (Advanced) | Text | Class CSS. | `Không công bố` |
| **Hide Option** (Advanced) | Toggle | Ẩn option. | `Ngụ ý` Tắt. |

**Value configuration:** Không áp dụng.

**Nguồn:** https://help.customily.com/hc/en-us/articles/39418527629211

---

### 5.10 Map

**Mục đích:** Ô tìm kiếm location; popup map (Mapbox) live suggestion khi buyer gõ.
**Buyer data type:** Location (address / city / place name).
**Function:** **Map Search** auto-defined (không gán thủ công); liên kết Map element (hiển thị street map theo location buyer chọn).

#### Settings

| Setting | Data type | Giá trị & ý nghĩa | Mặc định |
|---|---|---|---|
| **Label** (Basic) | Text | Nhãn trên ô search (VD: "Enter a special location"). | `Không công bố` |
| **Required** (Basic) | Toggle | Bắt buộc chọn location. | `Ngụ ý` Tắt. |
| **Help Text** (Basic) | Text | Mô tả ngắn. | `Không công bố` |
| **Placeholder** (Basic) | Text | Text mờ trong field trước khi gõ (VD: "Search for a place…"). | `Không công bố` |
| **Custom CSS Class** (Advanced) | Text | Class CSS. | `Không công bố` |
| **Hide Option** (Advanced) | Toggle | Ẩn option (giữ fixed map). | `Ngụ ý` Tắt. |

**Hành vi Mapbox (live):** Khi buyer gõ → popup map (powered by **Mapbox**) xuất hiện với **live suggestions** và preview trực quan; buyer chọn để pin-point location. (Nguồn phát biểu rõ.)

**Tính năng phụ — coordinates as text:** Có thể link Map element tới Text Box element (icon link) để Text Box tự hiển thị tọa độ; chọn format tọa độ khi link.

**Value configuration:** Không áp dụng.

> **Phân biệt:** "Initial location" (location nạp ban đầu) là cấu hình **element-side** trên Map element ([§6.7](#67-map)), *không phải* setting của option Map.

**Nguồn:**
- Map Search — https://help.customily.com/hc/en-us/articles/39656874876955
- Map element — https://help.customily.com/hc/en-us/articles/16195841828891

---

### 5.11 Star Map

**Mục đích:** Ô tìm location + date picker; star map tự cập nhật theo location + date.
**Buyer data type:** Location (text + live suggestion) **và** Date (calendar).
**Function:** **Star Map Search** auto-defined (không gán thủ công); liên kết Star Map element.

> **Đặc thù:** 1 option Star Map tạo **1 field backend**, nhưng shopper thấy **2 input** trên product page (location + date). Hai input **không tách rời**.

#### Settings

| Setting | Data type | Giá trị & ý nghĩa | Mặc định |
|---|---|---|---|
| **Label** (Basic) | Text | Nhãn trên ô location (VD: "Enter a special location"). Date picker luôn xuất hiện dưới với nhãn cố định **"Pick a date"**. | `Không công bố` (nhãn location); nhãn date = **`Công bố` "Pick a date"** (cố định, không đổi). |
| **Required** (Basic) | Toggle | Bắt buộc chọn location (chỉ áp dụng field location). | `Ngụ ý` Tắt. |
| **Help Text** (Basic) | Text | Mô tả ngắn, hiển thị **dưới date picker**. | `Không công bố` |
| **Custom CSS Class** (Advanced) | Text | Class CSS áp cho cả 2 input. | `Không công bố` |
| **Hide Option** (Advanced) | Toggle | Ẩn cả 2 option. | `Ngụ ý` Tắt. |

**Hành vi date (đã xác thực):** Date picker **pre-fill bằng ngày hôm nay**; shopper có thể đổi bằng cách click chọn ngày khác → star map cập nhật theo ngày đó. (Nguồn phát biểu rõ.)

**Value configuration:** Không áp dụng.

> **Phân biệt:** "Initial location" và "Initial date" (nạp ban đầu cho element) là cấu hình **element-side** trên Star Map element ([§6.8](#68-star-map)), *không phải* setting của option Star Map.

**Nguồn:**
- Star Map Search — https://help.customily.com/hc/en-us/articles/39659728170651
- Star Map element — https://help.customily.com/hc/en-us/articles/16196151019291

---

### 5.12 Date Picker

**Mục đích:** Lịch chọn ngày; buyer có thể gõ hoặc chọn từ calendar trực quan.
**Buyer data type:** Date.
**Function tương thích:** Text (hiển thị date trên text element), Calendar (hiển thị trên calendar element), Moon Phase Calendar (moon phase theo date).

#### Settings

| Setting | Data type | Giá trị & ý nghĩa | Mặc định |
|---|---|---|---|
| **Label** (Basic) | Text | Nhãn trên date field (VD: "Choose a date"). | `Không công bố` |
| **Required** (Basic) | Toggle | Bắt buộc chọn date. | `Ngụ ý` Tắt. |
| **Help Text** (Basic) | Text | Mô tả ngắn (VD: "Select a meaningful date — you can type it or choose from the calendar."). | `Không công bố` |
| **Variable Name** (Advanced) | Text | Biến ẩn pre-fill URL. | `Không công bố` |
| **Custom CSS Class** (Advanced) | Text | Class CSS. | `Không công bố` |
| **Hide Option** (Advanced) | Toggle | Ẩn option. | `Ngụ ý` Tắt. |

**Value configuration:** Không áp dụng.

> **Phân biệt:** Date Picker (option) khác Star Map date picker — Date Picker là option độc lập; date trong Star Map đi kèm location và gắn Star Map Search function.

**Nguồn:** https://help.customily.com/hc/en-us/articles/39662338620187

---

### 5.13 QR Code

**Mục đích:** Text input đặc biệt — buyer dán link; hệ thống sinh QR code đặt vào design. **Chỉ chấp nhận URL hợp lệ.**
**Buyer data type:** Chuỗi URL (valid URL).
**Function:** **QR Code** (generate scannable QR từ URL buyer cung cấp).

> **Caveat dữ liệu:** Help Center **không có trang settings riêng cho Option Type "QR Code"** — chỉ có trang **element** QR Code (transform/test tool). Thông tin settings-option dưới đây giới hạn ở mô tả tổng quan + trang element; các settings cụ thể trong Option panel **chưa được tài liệu hóa riêng** → đánh dấu `Không công bố` và cần xác thực tenant UI (xem [§10](#10-khoảng-thông-tin--checklist-xác-thực)).

#### Settings (option-panel — chưa tài liệu hóa riêng)

| Setting | Data type | Giá trị & ý nghĩa | Mặc định |
|---|---|---|---|
| *(cấu hình option-panel QR Code)* | — | Nguồn không có trang settings riêng cho Option Type QR Code. | `Không công bố` |

#### Element-side QR Code (lớp element, *không phải* option settings)

| Thuộc tính element | Mô tả |
|---|---|
| **Name** (editable) + **Unique ID** | Định danh element. |
| **Transform** (Position / Rotation / Size / Flip / Order) | Biến đổi QR code trên canvas. |
| **Test tool** ("Generate QR") | Nhập URL → sinh QR test; QR test **không lưu**, **không hiển thị** cho buyer. |

**Nguồn:**
- QR Code element — https://help.customily.com/articles/4081325259-qr-code
- What are Option Types? (mô tả QR Code option type) — https://help.customily.com/hc/en-us/articles/9382915242

---

## 6. Cấu hình element-side ảnh hưởng đến option sinh ra (lớp riêng)

> **Cảnh báo:** Đây là **lớp cấu hình element trên canvas (Properties panel)** — KHÔNG phải settings của Option panel ([§5](#5-báo-cáo-settings-theo-từng-option-type)). Chỉ đưa vào đây phần **ảnh hưởng trực tiếp đến option được sinh ra cho buyer** (VD: số color/font option quyết định có hay không có Swatch/Color Picker option). Các default chỉ ghi khi nguồn phát biểu rõ.

### 6.1 Text Box / Curved Text

Cấu hình element-side quyết định option phụ (color/font) sinh ra:

| Cấu hình element | Mô tả | Mặc định (xác thực) |
|---|---|---|
| **Font Option(s)** | 1 hoặc nhiều font (manual add hoặc Font Library). Nhiều font → sinh option Font Type (Dropdown/Swatch/Text Swatch). 1 font → không sinh option font. | `Không công bố` |
| **Fill Color options** | Solid/Gradient/Alternating; Hex/RGB-A/CMYK-A + Alpha. Nhiều color option → sinh Text Color (Swatch/Color Picker). | `Không công bố` |
| **Stroke** (outline) | Width + Color; nhiều color → sinh Text Outline Color option. | `Không công bố` |
| **Character toolbox** (Font size min/max, Alignment, Tracking, Line Spacing, Automatic Multiline, All Caps, Vertical Text) | Cấu hình hiển thị text, **không** sinh option cho buyer. | `Không công bố` |
| **Advanced** (Prefix/Suffix, Allow Movable Text, Use as Mask, Autofill) | Behaviour element, không sinh option buyer trừ Movable. | `Không công bố` |

> Curved Text khác Text Box ở: text theo path cong, có Text String length (Start/End markers) và Text Side (concave/convex); không có Automatic Multiline/Vertical Text theo cách Text Box.

**Nguồn:**
- Text Box — https://help.customily.com/articles/17878483906715-text-box
- Curved Text — https://help.customily.com/articles/16195518018971-curved-text

---

### 6.2 Dynamic Image

| Cấu hình element | Mô tả | Mặc định (xác thực) |
|---|---|---|
| **Image Options list** | 1 ảnh → fixed graphic, **không sinh option**. N ảnh → sinh Dropdown/Swatch/Dropdown Swatch + Dynamic Image function. | `Không công bố` |
| **Image Mode** | Full Color / Greyscale / Single Color (Image Tracing → vector silhouette). Single Color + color options → sinh Image Color (Swatch/Color Picker). | `Không công bố` |
| **Allow moving image bounding box** | Toggle; bật → buyer drag ảnh trong bounding box đỏ. | `Ngụ ý` Tắt. |
| **Transform** | Position/Rotation/Size/Flip/Order — áp cho tất cả ảnh trong container. | `Không công bố` |

> Full Color được mô tả là "the standard mode for images" — **phân biệt**: đây là mô tả ngữ nghĩa ("standard mode"), **không phải** phát biểu rõ "đây là giá trị UI mặc định". Xem [§9](#9-chú-giải-mức-độ-tin-cậy--mặc-định).

**Nguồn:** https://help.customily.com/articles/3375921582-dynamic-image

---

### 6.3 Dynamic Vector

| Cấu hình element | Mô tả | Mặc định (xác thực) |
|---|---|---|
| **Vector Options list** | 1 vector → fixed graphic, không sinh option. N vector → sinh Dropdown/Swatch + Dynamic Vector function. | `Không công bố` |
| **Vector Mode** | Full Color / Single Color (silhouette + color options). Single Color + colors → sinh Dynamic Vector Color (Swatch/Color Picker). | `Không công bố` |
| **Allow moving vector bounding box** | Toggle; bật → bounding box đỏ. | `Ngụ ý` Tắt. |
| **File format (seller)** | EPS duy nhất. | N/A |

> Full Color = "the standard mode for vectors" — lại là **mô tả ngữ nghĩa**, không phát biểu rõ UI default. Xem [§9](#9-chú-giải-mức-độ-tin-cậy--mặc-định).

**Nguồn:** https://help.customily.com/articles/6257837115-dynamic-vector

---

### 6.4 Image Placeholder

| Cấu hình element | Mô tả | Mặc định (xác thực) |
|---|---|---|
| **Image Type** | Full Color / Greyscale / Single Color (Image Tracing). Single Color + colors → sinh Image Color option. | `Không công bố` (Full Color = "standard mode for images" — mô tả ngữ nghĩa, không phải UI default rõ). |
| **Fit / Fill** | Fit (vừa placeholder) hoặc Fill (cover toàn placeholder, resize tỉ lệ). | **`Công bố` — Fit** ("By default, customer-uploaded images are set to fit the placeholder"). |
| **Limit image size to placeholder area** | Cùng với Fill → buyer không thể để blank space; giới hạn di chuyển ảnh. | `Ngụ ý` Tắt. |
| **90 Degree Rotation Lock** | Bật → buyer chỉ xoay 90° increments. | **`Công bố` — Free rotation** ("By default, customer-uploaded images can be rotated freely"). |
| **Add a mask** | Upload JPG (black shape on white bg, ≥1000×1000px). | `Không công bố` |
| **Outline (Stroke)** | Width + Color quanh ảnh buyer upload. | `Không công bố` |
| **AI Filters / Effects / Text to image** | Tools, Style Modifiers, Custom Prompts (Gemini/OpenAI/OpenRouter); Text-to-image có default prompt. | `Không công bố` |
| **Test tool** ("Try with an image") | Seller preview; ảnh test không lưu, không hiển thị buyer. | N/A |
| **File format (buyer)** | JPG, PNG, BMP, HEIC. | N/A |

> Image Type ảnh hưởng option sinh ra (Single Color + colors → Color option). Fit/Fill/Rotation Lock ảnh hưởng **hành vi upload** — không sinh option mới, nhưng cần thiết kế UX Image Upload cho khớp.

**Nguồn:** https://help.customily.com/articles/8302778120-image-placeholder

---

### 6.5 Vector Placeholder

| Cấu hình element | Mô tả | Mặc định (xác thực) |
|---|---|---|
| **Vector Mode** | Full Color / Single Color. Single Color + colors → sinh Color option (Swatch/Color Picker). | `Không công bố` (không phát biểu rõ UI default giữa 2 mode). |
| **Fit / Fill** | Fit / Fill (cover toàn placeholder, tỉ lệ). | **`Công bố` — Fit** ("By default, customer-uploaded vectors are set to fit the placeholder"). |
| **90 Degree Rotation Lock** | Bật → chỉ xoay 90° increments. | **`Công bố` — Free rotation** ("By default, customer-uploaded vectors can be rotated freely"). |
| **Test tool** ("Try with a SVG, EPS, or PDF") | Seller preview; không lưu, không hiển thị buyer. | N/A |
| **File format (buyer)** | PDF, SVG, EPS (1 vector / placeholder). | N/A |

**Nguồn:** https://help.customily.com/articles/2935892575-vector-placeholder

---

### 6.6 (Map nằm tại §6.7)

### 6.7 Map

| Cấu hình element | Mô tả | Mặc định (xác thực) |
|---|---|---|
| **Initial location** | Location nạp ban đầu (address/city/country) + zoom. Chỉ ảnh hưởng loading đầu — buyer vẫn luôn phải chọn location. | `Không công bố` (do seller đặt). |
| **Map Style(s)** | 1 hoặc nhiều style (Street, Vintage, Dark...). 1 style → fixed. N style → sinh Map Style option (Swatch/Text Swatch). Dùng ★ chọn style nạp mặc định. | **`Công bố` — Street** ("By default, the street style comes selected"). |
| **Add a mask** | JPG black-on-white, ≥1000×1000px. | `Không công bố` |
| **Custom Map Styles** | Mapbox Studio style URL → add custom style. | N/A |
| **Transform** | Position/Rotation/Size/Flip/Order. | `Không công bố` |

> Map style mặc định **Street** là phát biểu rõ ("By default, the street style comes selected"). ★ dùng để chọn style load mặc định khi nhiều style.

**Nguồn:** https://help.customily.com/hc/en-us/articles/16195841828891

---

### 6.8 Star Map

| Cấu hình element | Mô tả | Mặc định (xác thực) |
|---|---|---|
| **Initial location + initial date** | Location/date nạp ban đầu; chỉ ảnh hưởng loading đầu — buyer luôn phải chọn. | `Không công bố` (do seller đặt). |
| **Map Style(s)** | 1 hoặc nhiều style (dark, navy, transparent...). N style → sinh Star Map Style option. | **`Công bố` — Dark** ("By default, the dark style comes selected"). |
| **Constellations / Grid lines / Milky Way** | Mỗi cái: check → cố định hiển thị; hoặc "Let shoppers choose" → sinh **Star Map Display** option (Checkbox) cho buyer bật/tắt. | `Không công bố` |
| **Transform** | Position/Rotation/Size/Flip/Order. | `Không công bố` |

> Star Map style mặc định **Dark** phát biểu rõ. "Let shoppers choose" bật → sinh Star Map Display option (checkbox) — đây là cầu nối giữa cấu hình element và option sinh ra.

**Nguồn:** https://help.customily.com/hc/en-us/articles/16196151019291

---

## 7. Hành vi vận hành cấp Option Set

Nguồn chính: [How Option Sets Work](https://help.customily.com/hc/en-us/articles/1529215350), [Functions in Option Sets](https://help.customily.com/hc/en-us/articles/3655088369), [Assigning Functions to Your Options](https://help.customily.com/hc/en-us/articles/39751232462491), [How to Edit an Option Set](https://help.customily.com/hc/en-us/articles/38872703234715).

| Hành vi | Mô tả |
|---|---|
| **Tạo tự động vs thủ công** | Khi tạo Option Set từ design/template → Customily gán sẵn Option Type + Function phù hợp. Khi tạo/sửa thủ công → seller tự chọn Option Type và gán Function. |
| **Compatible-function enforcement** | Không phải Function nào cũng chạy với mọi Option Type. Customily **chỉ hiện combination tương thích** khi gán Function (tránh mismatch). |
| **Một option / nhiều function** | Một option có thể gán **nhiều Function** (VD: 1 Swatch đổi màu nhiều text element cùng lúc; 1 Dropdown đổi font nhiều text box). Thêm = "+ Add Customily Function". |
| **Option không có Function** | Nếu skip gán Function → option vẫn hiển thị trên product page **nhưng không ảnh hưởng** preview/print file (chỉ là field rỗng). |
| **Function liên kết element** | Đa số Function link tới design element (qua Unique ID, tìm bằng magnifying glass). **Ngoại lệ** không link element: Layout Visibility (gán layout cho từng value), Change Template (gán template cho từng value), Add Shopify Product (gán product cho value hoặc định nghĩa trong function settings). |
| **Auto-defined Function** | Image Upload / Vector Upload / Map / Star Map đã có Function định sẵn (Image Upload / Vector Upload / Map Search / Star Map Search) — chỉ cần link element, không gán thủ công. |
| **Conditions** | Conditional logic show/hide option dựa trên giá trị option khác (VD: Checkbox "Add return address?" bật → hiện nhóm field địa chỉ). Dùng Group View để xem option lồng nhau. |
| **Quản lý option** | Trong Option Set: drag-drop reorder (trang hiện tại), Reorder button (qua trang), Clone, Delete, bulk actions (Move/Clone/Delete/Mark required/optional/Add conditional logic), search, pagination (10/20/40, default 20). |
| **Live Preview** | Preview toggle trong editor phản ánh settings (input type, default value, conditional logic) — phiên bản đơn giản, không phản ánh style store thực. |
| **Thêm option mới** | 3 cách: (1) Create from scratch; (2) Create from Template element (chọn element → auto link); (3) Import from another Option Set. |

---

## 8. Phụ lục nguồn

Tất cả link thuộc domain chính thức `help.customily.com`.

| # | Trang | URL |
|---|---|---|
| 1 | What are Option Types? (overview 13 type) | https://help.customily.com/hc/en-us/articles/9382915242 |
| 2 | Understanding How Option Sets Work | https://help.customily.com/hc/en-us/articles/1529215350 |
| 3 | Understanding Functions in Option Sets | https://help.customily.com/hc/en-us/articles/3655088369 |
| 4 | Assigning Functions to Your Options | https://help.customily.com/hc/en-us/articles/39751232462491 |
| 5 | How to Edit an Option Set | https://help.customily.com/hc/en-us/articles/38872703234715 |
| 6 | Text input (option) | https://help.customily.com/hc/en-us/articles/39187896334363 |
| 7 | Dropdown (option) | https://help.customily.com/hc/en-us/articles/39234189058075 |
| 8 | Dropdown Swatch (option) | https://help.customily.com/hc/en-us/articles/39273058958363 |
| 9 | Swatch (option) | https://help.customily.com/hc/en-us/articles/39273886105627 |
| 10 | Text Swatch (option) | https://help.customily.com/hc/en-us/articles/39335755730459 |
| 11 | Image Upload (option) | https://help.customily.com/hc/en-us/articles/39351555636891 |
| 12 | Vector Upload (option) | https://help.customily.com/hc/en-us/articles/39411257923739 |
| 13 | Color Picker (option) | https://help.customily.com/hc/en-us/articles/39411467561243 |
| 14 | Checkbox (option) | https://help.customily.com/hc/en-us/articles/39418527629211 |
| 15 | Map Search (option) | https://help.customily.com/hc/en-us/articles/39656874876955 |
| 16 | Star Map Search (option) | https://help.customily.com/hc/en-us/articles/39659728170651 |
| 17 | Date Picker (option) | https://help.customily.com/hc/en-us/articles/39662338620187 |
| 18 | QR Code (element) | https://help.customily.com/articles/4081325259-qr-code |
| 19 | Text box (element) | https://help.customily.com/articles/17878483906715-text-box |
| 20 | Curved text (element) | https://help.customily.com/articles/16195518018971-curved-text |
| 21 | Dynamic image (element) | https://help.customily.com/articles/3375921582-dynamic-image |
| 22 | Dynamic vector (element) | https://help.customily.com/articles/6257837115-dynamic-vector |
| 23 | Image placeholder (element) | https://help.customily.com/articles/8302778120-image-placeholder |
| 24 | Vector placeholder (element) | https://help.customily.com/articles/2935892575-vector-placeholder |
| 25 | Map (element) | https://help.customily.com/hc/en-us/articles/16195841828891 |
| 26 | Star map (element) | https://help.customily.com/hc/en-us/articles/16196151019291 |

> **Ghi chú URL:** Một số trang element dùng path `.../articles/<id>-<slug>` cũ (Text box, Curved text, Dynamic image/vector, Image/Vector placeholder, QR Code), các trang option-type dùng path `.../hc/en-us/articles/<id>`. Cả hai đều thuộc domain `help.customily.com` chính thức.

---

## 9. Chú giải mức độ tin cậy / mặc định

| Nhãn | Ý nghĩa | Ví dụ |
|---|---|---|
| **`Công bố`** | Nguồn phát biểu rõ giá trị mặc định. | Capitalization = "Original case (default)"; Map style = Street; Star Map style = Dark; Image/Vector Placeholder = Fit; rotation = free. |
| **`Ngụ ý`** | Suy luận hợp lý từ cách diễn đạt ("by enabling this toggle", "If enabled, the checkbox will be pre-checked"). Dùng cho toggle mặc định Tắt. | Required, Start Selected, Allow moving, Hide Option. |
| **`Không công bố`** | Nguồn **không phát biểu** giá trị mặc định. Không phỏng đoán — cần xác thực tenant UI. | Default Color (Color Picker), Initial Image, Button Text, Max Length, Restrict Input, Map initial location, Vector/Image Mode mặc định. |

> **"Standard mode" ≠ "UI default":** Dynamic Vector/Image Placeholder mô tả Full Color là "the standard mode for vectors/images". Đây là mô tả ngữ nghĩa (mode thông dụng/khuyến nghị), **không phải** phát biểu rõ "giá trị UI mặc định khi tạo element". Do đó Image Type / Vector Mode mặc định được đánh dấu `Không công bố` chứ không "Công bố". Phân biệt rõ hai cách nói này để tránh over-claim.

---

## 10. Khoảng thông tin & checklist xác thực

### Defaults chưa được công bố (cần xác thực tenant UI)

| Mục | Vị trí | Lý do chưa công bố |
|---|---|---|
| Color Picker — giá trị Default Color | [§5.8](#58-color-picker) | Nguồn nói seller *chọn* Default Color; không nêu giá trị mặc định ban đầu. |
| Image Upload — Initial Image / Button Text / Minimum image size mặc định | [§5.6](#56-image-upload) | Chỉ mô tả khả năng cấu hình; không nêu giá trị mặc định. |
| Text Input — Restrict Input / Max Length / Placeholder mặc định | [§5.1](#51-text-input) | Liệt kê enum; không nêu mặc định. |
| Checkbox — Required mặc định | [§5.9](#59-checkbox) | Ngụ ý Tắt; chưa xác thực UI. |
| Map — Initial location mặc định | [§6.7](#67-map) | Do seller đặt; không nêu default. |
| Star Map — Initial location/date mặc định | [§6.8](#68-star-map) | Do seller đặt; không nêu default (date *picker option* pre-fill hôm nay đã xác thực, khác với element initial date). |
| Dynamic Vector / Dynamic Image / Image Placeholder — Image/Vector Mode mặc định giữa Full Color & Single Color | [§6.2](#62-dynamic-image), [§6.3](#63-dynamic-vector), [§6.4](#64-image-placeholder) | "Standard mode" là mô tả ngữ nghĩa, không phải UI default rõ. |
| QR Code — Option-panel settings | [§5.13](#513-qr-code) | Không có trang settings riêng cho Option Type QR Code; chỉ có trang element. |

### Checklist xác thực cần làm (direct tenant UI)

1. **Kiểm kê 13 type trong tenant** — xác nhận không có type ngoài 13 (radio, slider, numeric, multi-select). Hiện chỉ kiểm kê qua Help Center, không type-trừ tuyệt đối.
2. **Default Color (Color Picker)** — kiểm giá trị mặc định khi chưa seller-set.
3. **Image Upload defaults** — Button Text/Initial Image/Minimum image size khi tạo mới.
4. **Restrict Input / Max Length** — giá trị mặc định khi tạo Text Input mới.
5. **Vector/Image Mode** — trạng thái mặc định thực tế khi tạo element mới (Full Color hay Single Color).
6. **QR Code option panel** — mở Option Type QR Code trong tenant, chụp settings thực (vì Help Center thiếu trang riêng).
7. **Star Map element initial date** — phân biệt "date picker pre-fill hôm nay" (đã xác thực, option-side) vs "element initial date" (chưa xác thực).
8. **Map initial location** — có default khi chưa set hay không.

---

## 11. Implications cho MakeIt

> Tách riêng, ngắn gọn, không phải requirement — chỉ ghi nhận hệ quả nghiên cứu.

- MakeIt kế thừa taxonomy `Option Set → Option {Option Type, Function} → Element`; cần giữ ba lớp tách biệt trong model dữ liệu (đã có trong `DOMAIN-MODEL.md`).
- Settings option-side ([§5](#5-báo-cáo-settings-theo-từng-option-type)) khác settings element-side ([§6](#6-cấu-hình-element-side-ảnh-hưởng-đến-option-sinh-ra-lớp-riêng)) khác Setting storefront (`DISCOVERY/settings/research/SETTING.md`) — ba bộ cần model/cấu hình độc lập.
- Các default chưa công bố phải được quyết định khi triển khai MakeIt (vì Customily không cung cấp) — đây là điểm quyết định sản phẩm, không phải copy mặc định Customily.
- QR Code thiếu tài liệu option-panel → cần test tenant thật trước khi đặc tả.
- Map/Star Map phụ thuộc Mapbox (live location) → cần xét dependency vận hành khi triển khai.

---

<!--
  RESEARCH STATUS
  ✅ §1 Executive summary + caveat
  ✅ §2 ASCII architecture (3 layers)
  ✅ §3 Core terminology (Option Type vs Function vs Element)
  ✅ §4 13 official option types + absent types note (radio/slider/numeric/multi-select — no absolute exclusion)
  ✅ §5 Per-type report (13/13): purpose, buyer data type, compatible functions, settings table, value config, sources
  ✅ §6 Element-side settings driving generated options (Text/Curved, DynImage, DynVector, ImgPh, VecPh, Map, StarMap) — labelled separate layer, confirmed defaults only
  ✅ §7 Option Set-wide operational behavior (auto/manual, compatible-function enforcement, multi-function, no-function, conditions, management, live preview)
  ✅ §8 Source appendix (all help.customily.com)
  ✅ §9 Confidence/default legend (Công bố / Ngụ ý / Không công bố; "standard mode" vs UI default)
  ✅ §10 Information gaps & validation checklist
  ✅ §11 Implications for MakeIt (separated)

  CAVEATS
  - Defaults only claimed when source states them; otherwise "Không công bố".
  - QR Code has no dedicated option-type settings page; element page only.
  - "standard mode" wording distinguished from explicit UI default.
  - Older DISCOVERY/dynamic-vector-vector-placeholder/research/RESEARCH-element-types-v2.md not edited; scope/version note documented for Dropdown compatibility.

  ALL SOURCES VERIFIED via direct extraction from Customily Help Center (live pages, 2026-07-14)
-->