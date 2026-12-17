# Product Spec: Dynamic Vector & Vector Placeholder Configuration

> **Feature:** Cấu hình element type Dynamic Vector & Vector Placeholder trong Artwork Editor
> **Status:** Draft
> **Owner:** BA → UIUX team
> **Last updated:** 2026-06-24
> **Related domains:** Artwork Editor, Option Set, Vector Library, Storefront Widget, Printfile Engine
> **Research source:** [`RESEARCH-element-types-v2.md`](./RESEARCH-element-types-v2.md) — full Customily reference

---

## 1. Tổng quan tính năng

### 1.1. Tính năng này là gì?

Tính năng này cung cấp **giao diện cấu hình (Properties Panel)** cho 2 element types trong Artwork Editor:

1. **Dynamic Vector** — seller pre-set một hoặc nhiều vector graphics (EPS/SVG) lên canvas; buyer chọn từ danh sách seller cung cấp (hoặc xem graphic cố định nếu chỉ 1 option).
2. **Vector Placeholder** — seller chỉ định vùng (bounding box) trên canvas; buyer upload file vector của chính họ (PDF/SVG/EPS) vào vùng đó.

Cả hai element type đều được thêm vào canvas qua **Left Tool Panel** — 1 button "Vector" với sub-panel chứa 2 options: "Dynamic Vector" và "Vector Placeholder" (kế thừa UX pattern từ Image button). Properties Panel cho mỗi element dùng **2 segmented tabs**: **Design** (controls ảnh hưởng appearance/placement trên canvas) và **Personalize** (controls ảnh hưởng buyer-facing customization). Header chỉ hiển thị **Layer Name** — **KHÔNG hiển thị layer ID** (ID chỉ tồn tại nội bộ, ẩn với user). Sau khi seller cấu hình xong và Save Artwork, hệ thống **auto-generate Option Set** tương ứng cho buyer tương tác trên storefront.

> **Phân biệt cốt lõi:** "Dynamic" = seller cung cấp nội dung, buyer chọn → sinh Dropdown/Swatch. "Placeholder" = buyer tự upload nội dung → sinh File Upload.

### 1.2. Tính năng này giúp ai, trong bối cảnh nào?

**Người dùng chính**

- **Seller / Designer** — tạo và cấu hình artwork template, cần pre-set vector options hoặc cho phép buyer upload vector.
- **Fulfillment ops** — cần đảm bảo cấu hình element sinh ra Option Set đúng để buyer tương tác suôn sẻ → giảm lỗi vận hành.
- **Buyer (gián tiếp)** — trải nghiệm trên storefront phụ thuộc hoàn toàn vào cấu hình seller; không trực tiếp dùng tính năng này nhưng là người hưởng kết quả.

**Bối cảnh sử dụng**

Seller đang tạo Artwork trong Artwork Editor — bước "cấu hình element properties" trong chuỗi:

```
Seller tạo Artwork → Phân loại layer thành Element Type → Cấu hình element properties
→ Save → Auto-generate Option Set → Buyer tương tác trên storefront → Printfile sinh ra
```

Hiện tại, MakeIt đã có element type selection trong import flow ([Import PSD & Import Canva](../../../create-artwork/product-spec.md)) — seller map layer → element type qua dropdown. **Nhưng chưa có UI cấu hình** cho các element type sau khi đã vào editor. Spec này lấp khoảng trống đó cho Dynamic Vector & Vector Placeholder.

### 1.3. Giá trị tính năng mang lại

**Đối với người dùng (Seller)**

- Seller có thể pre-set clipart/vector options cho buyer chọn, hoặc mở vùng upload vector cho buyer — 2 use case phổ biến trong POD (team logo, pet icon, monogram).
- Cấu hình trực quan trên Properties Panel, thấy preview ngay trên canvas — không cần guess kết quả.
- Auto-generate Option Set — seller không cần manually tạo buyer-facing options.

**Đối với business**

- Mở rộng danh mục element types có thể cấu hình → seller tạo được nhiều loại sản phẩm cá nhân hóa hơn (logo upload, clipart selector, decorative vector).
- Giảm lỗi vận hành: cấu hình đúng → Option Set đúng → buyer tương tác đúng → printfile đúng.
- Tăng tính cạnh tranh vs Customily: MakeIt đã có Canva import hỗ trợ vector/shape layers (Customily PSD import không hỗ trợ vector layers).

### 1.4. Scope của phase / v1

**Trong phạm vi**

- Giao diện cấu hình Properties Panel cho **Dynamic Vector** — đầy đủ properties: Transform, Vector Options, Vector Mode.
- Giao diện cấu hình Properties Panel cho **Vector Placeholder** — đầy đủ properties: Transform, Vector Behavior, Vector Mode, Test Tool.
- 1 button "Vector" trong Left Tool Panel (click → sub-panel chứa 2 options: Dynamic Vector, Vector Placeholder) — kế thừa UX pattern từ Image button.
- Visual representation trên canvas: dashed line border cho cả 2 types.
- Auto-generate Option Set mapping (Dynamic Vector → Dropdown/Swatch; Vector Placeholder → File Upload).
- Buyer-side storefront experience (mô tả ngắn — chỉ để nêu tác động, chi tiết sẽ trong spec Storefront Widget).

**Ngoài phạm vi**

- **Text element** — đã có đặc tả tại [`text/textbox/product-spec.md`](../../text/textbox/product-spec.md).
- **Dynamic Image & Image Placeholder** — xem đặc tả tại [`image/product-spec.md`](../../image/image-placeholder/product-spec.md).
- **Curved Text, Map, Star Map** — chưa trong MakeIt MVP scope (open question).
- **AI Features** (Remove Background, Face Cut Out, Text-to-Image) — thuộc Image Placeholder scope, không thuộc spec này.
- **Technical render pipeline / API schema** — chỉ nêu dependency, không thiết kế.
- **PSD/Canva Import configuration override** — import flow đã có spec riêng tại [`create-artwork/product-spec.md`](../../../create-artwork/product-spec.md).
- **"Allow moving" feature (Dynamic Vector)** — đã remove khỏi scope (xem D-DV-11, OQ-05). Buyer không thể di chuyển vector trong Dynamic Vector.
- **Mask feature** — không trong scope (xem D-DV-12, OQ-07).

---

## 2. Problem space

### 2.1. Vấn đề hiện tại

MakeIt đã implement element type selection trong import flow (PSD/Canva import), nơi seller map từng layer → element type qua dropdown. Tuy nhiên, **sau khi element đã vào canvas, không có UI nào cho seller cấu hình thuộc tính của element type đó**. Seller có thể chọn "Dynamic Vector" cho một layer, nhưng không thể:

- Thêm/bớt vector options (cho Dynamic Vector).
- Cấu hình color mode (Full Color / Single Color).
- Thiết lập behavior (Fit/Fill, Rotation Lock).
- Test placeholder (cho Vector Placeholder — "Try with SVG/EPS/PDF").

**Hệ quả:** Seller không thể tận dụng element type đã chọn — Artwork không sinh ra Option Set đúng → buyer không có option tương tác trên storefront → printfile không đúng. Tính năng element type selection trong import flow trở nên vô dụng nếu không có bước cấu hình đi kèm.

Nếu không giải quyết: MakeIt chỉ có "label" element type mà không có "behavior" → không khác biệt so với việc không có element type. Đây là bottleneck trong chuỗi personalization.

### 2.2. Personas liên quan

**Seller / Designer**

- **Vai trò:** Tạo artwork template, phân loại layer → element type, cấu hình properties để định nghĩa trải nghiệm buyer.
- **Pain point chính:** Chọn element type xong nhưng không biết phải làm gì tiếp theo — không có UI để cấu hình; phải guess behavior qua code hoặc tài liệu.
- **Điều cần đạt được:** Cấu hình element type trực quan, thấy preview trên canvas, và tin rằng Save sẽ sinh ra đúng Option Set cho buyer.

**Buyer (gián tiếp)**

- **Vai trò:** Tương tác với Option Set trên storefront (Dropdown/Swatch cho Dynamic Vector; File Upload cho Vector Placeholder).
- **Pain point chính:** Nếu seller cấu hình sai hoặc thiếu → buyer thấy option lỗi/không tương tác được → mất tự tin mua hàng.
- **Điều cần đạt được:** Buyer chọn vector hoặc upload vector mượt mà, preview cập nhật realtime, kết quả đúng như preview.

### 2.3. JTBD và User Goal

#### JTBD-01 — Cung cấp vector options để buyer chọn (Dynamic Vector)

> Khi mình thiết kế sản phẩm có nhiều graphic options (icon, clipart, motif), mình muốn pre-set các vector options lên canvas để buyer chọn từ danh sách mình cung cấp, để buyer cá nhân hóa theo ý thích mà mình vẫn kiểm soát được chất lượng design.

**User goals**

- Seller định nghĩa được danh sách vector options (1 hoặc nhiều) cho buyer chọn.
- Seller kiểm soát được cách vector hiển thị (color mode, vị trí, kích thước).
- Buyer thấy danh sách vector options trên storefront, chọn được, và preview cập nhật realtime.

**Nhu cầu chi tiết**

- Thêm vector graphics (EPS/SVG) vào Dynamic Vector element từ Vector Library để buyer có danh sách graphic để chọn.
- Cấu hình color mode (Full Color hoặc Single Color) cho Dynamic Vector để kiểm soát hiển thị màu sắc trên storefront và printfile.
- Chỉ thêm 1 vector duy nhất (fixed graphic) để buyer thấy decoration cố định mà không cần tương tác.

#### JTBD-02 — Mở vùng upload vector cho buyer (Vector Placeholder)

> Khi mình bán sản phẩm cần buyer upload file vector của họ (logo công ty, custom artwork, monogram), mình muốn định nghĩa vùng upload trên canvas và kiểm soát cách vector hiển thị, để buyer upload được file đúng format và kết quả in ra đúng.

**User goals**

- Seller định nghĩa được vùng (bounding box) cho buyer upload vector.
- Seller kiểm soát behavior: vector fit hay fill vùng placeholder, buyer có xoay tự do hay chỉ 90° increment.
- Seller test được placeholder bằng "Try with SVG/EPS/PDF" để xem trước trải nghiệm buyer.
- Buyer upload được 1 file vector (PDF/SVG/EPS), preview hiển thị đúng, có thể di chuyển vector trong placeholder.

**Nhu cầu chi tiết**

- Đặt Vector Placeholder lên canvas và định nghĩa kích thước vùng upload để buyer biết giới hạn vùng upload.
- Cấu hình Fit/Fill và Rotation Lock để kiểm soát cách vector buyer upload hiển thị trong placeholder.
- Test placeholder bằng "Try with SVG/EPS/PDF" trước khi publish để đảm bảo trải nghiệm buyer mượt mà.
- Cấu hình Single Color mode cho Vector Placeholder để hỗ trợ use case laser cutting/engraving/monogram.

#### JTBD-03 — Đảm bảo cấu hình sinh ra đúng Option Set cho buyer

> Khi mình cấu hình xong element type và Save Artwork, mình muốn hệ thống tự động sinh ra đúng Option Set cho buyer tương tác trên storefront, để mình không phải manually tạo options và đảm bảo buyer experience khớp với design.

**User goals**

- Seller Save Artwork → Option Set tự động sinh đúng option type (Dropdown/Swatch cho Dynamic Vector nhiều options; File Upload cho Vector Placeholder).
- Seller không cần manually kết nối Function ↔ Element — hệ thống tự map qua Unique ID.
- Seller có thể preview trước buyer-side experience (qua Test Tool cho Vector Placeholder).

**Nhu cầu chi tiết**

- Save Artwork → hệ thống auto-generate Option Set với đúng option type để không phải tạo thủ công.
- Tùy chọn color cho vector (Single Color + color options) sinh ra Color Swatch trên storefront để buyer chọn màu vector.

### 2.4. Các lo lắng chính của user

- **"Hai element type đều dùng dashed line — làm sao phân biệt?"** Cả Dynamic Vector và Vector Placeholder đều hiển thị dashed line border trên canvas. Seller có thể nhầm giữa hai loại khi nhìn canvas. Cần visual distinction (icon badge, label, hoặc dash style khác).
- **"Vector buyer upload có đúng format không?"** Seller lo buyer upload sai format (PNG/JPG thay vì PDF/SVG/EPS) → preview lỗi. Cần validation message rõ trên storefront (không trong scope spec này, nhưng là dependency).
- **"Nếu chỉ 1 vector option thì có sinh ra option thừa không?"** Dynamic Vector với 1 vector duy nhất không tạo buyer option (fixed graphic). Seller cần biết rule này để không kỳ vọng sai.
- **"Test Tool có save không?"** Vector Placeholder có "Try with SVG/EPS/PDF" — seller lo test lỡ save. Cần rõ: test file là temporary, không save, không visible cho buyer.
- **"Single Color áp dụng cho tất cả vector options hay từng option?"** Dynamic Vector Single Color áp dụng cho **tất cả** vector options trong container — seller cần biết để không cấu hình sai.

---

## 3. Solution space

### 3.1. Solution concept

Giải bài toán bằng cách cung cấp **Properties Panel** (right sidebar) khi seller select element trên canvas. Properties Panel dùng chung cấu trúc cho mọi element type:

- **Header** — Layer Name (editable). **Không hiển thị layer ID** — ID chỉ tồn tại nội bộ để map element ↔ buyer option, ẩn hoàn toàn với user.
- **2 segmented tabs** — **Design** (controls ảnh hưởng appearance/placement trên canvas) và **Personalize** (controls ảnh hưởng buyer-facing customization).

Mỗi element type có tập sections riêng trong từng tab:

- **Dynamic Vector — Design tab:** Transform + Appearances (Opacity, Blending mode) + Vector Mode (fixed visual color). **Personalize tab:** Allow buyer choose vector toggle + Vector Options + Buyer color personalization.
- **Vector Placeholder — Design tab:** Transform + Appearances + Placeholder visual style. **Personalize tab:** Allow buyer upload vector toggle + accepted file format + Fit/Fill + Rotation Lock + Vector Mode/buyer color options + Test Tool.

Section **Transform** dùng chung cho tất cả element types (kế thừa từ Textbox). Các section khác là type-specific.

**Điểm chạm:**

1. **Left Tool Panel** — 1 button "Vector" (click → sub-panel với 2 options: Dynamic Vector, Vector Placeholder). Seller chọn option → element xuất hiện giữa canvas với dashed line border.
2. **Properties Panel** — hiển thị type-specific toolboxes khi element được select. Seller cấu hình tại đây.
3. **Canvas** — preview realtime: dashed line border, vector hiển thị (Dynamic Vector), vùng trống (Vector Placeholder), red bounding box khi Test mode.
4. **Save → Option Set** — auto-generate dựa trên cấu hình element (mô tả logic ở §3.2).

> **Tại sao 1 button "Vector" với sub-panel (kế thừa Image pattern)?** — Đã chốt: kế thừa UX pattern từ Image button (1 button → sub-panel với options). Giảm clutter trong Left Tool Panel. Seller chọn loại vector element trong sub-panel — pattern nhất quán với Image tool. 2 options có icon + mô tả ngắn giúp seller phân biệt nhanh (Dynamic Vector: seller pre-set vector options, buyer chọn; Vector Placeholder: buyer upload vector của họ).

### 3.2. Logic nghiệp vụ & policy

#### POL-01: Option Set Auto-generation Rules

Khi seller Save Artwork, hệ thống auto-generate Option Set dựa trên element type và cấu hình:

| Element Type | Cấu hình | Option Type sinh ra | Function |
|---|---|---|---|
| Dynamic Vector | 1 vector duy nhất | **Không tạo option** (fixed graphic) | N/A |
| Dynamic Vector | Nhiều vectors | **Dropdown / Swatch** | Dynamic Vector |
| Dynamic Vector + Single Color + color options | Nhiều colors | **Color Swatch** (secondary option) | Dynamic Vector Color |
| Vector Placeholder | (luôn) | **Vector Upload** (File Upload) | Vector Upload |
| Vector Placeholder + Single Color + color options | Nhiều colors | **Color Swatch** (secondary option) | (color function) |

- Function kết nối Element qua **layer ID (Unique ID)** (Personalizable Element ID) — tự động, seller không cần manual map. **ID ẩn với user** — không hiển thị trong Properties Panel UI.
- 1 element có thể sinh ra **nhiều options** (VD: Dynamic Vector nhiều vectors → Dropdown option + Color Swatch option).

#### POL-02: File Format Constraints

| Element Type | Ai upload | Format hỗ trợ | Format không hỗ trợ |
|---|---|---|---|
| Dynamic Vector | **(Vector Library content)** | EPS, SVG | PDF |
| Vector Placeholder | **Buyer** | PDF, SVG, EPS | PNG, JPG, BMP, HEIC |

- **Dynamic Vector — EPS/SVG recommendation (Vector Library content):** Vector thêm vào Dynamic Vector chỉ qua Pick Library — seller không upload file trực tiếp. Vector trong Vector Library phải là EPS/SVG, nên chứa vector elements. Nếu file có image elements (PNG/JPG) hoặc text elements (font info), cần transform → curves trước khi thêm vào Library. *(Đã chốt: hỗ trợ cả EPS và SVG — xem D-DV-09).*
- **Dynamic Vector — Size recommendation:** Tất cả vector options nên có size giống hoặc gần giống nhau để tránh unwanted resize khi buyer switch option. Vector trong Dynamic Vector luôn **fit** vùng element.
- **Vector Placeholder — 1 vector per placeholder:** Buyer chỉ upload được 1 file cho 1 placeholder.

#### POL-03: Transform Applies to Container

- Dynamic Vector: Transform (position, rotation, size, flip, order) áp dụng cho **toàn bộ container** — tức tất cả vector options bên trong đều bị transform. Nếu seller muốn transform từng vector option riêng, phải edit vector trước khi upload.
- Vector Placeholder: Transform áp dụng cho **vùng placeholder** (bounding box).

#### POL-04: Vector Mode (Color) Behavior

| Mode | Mô tả | Áp dụng cho |
|---|---|---|
| **Full Color** | Vector hiển thị nguyên gốc — giữ toàn bộ màu sắc và chi tiết. Standard mode. | Cả 2 types |
| **Single Color** | Convert vector → silhouette 1 màu. Phù hợp laser cutting, engraving, monogram. Seller define màu hoặc cho buyer chọn từ color options. | Cả 2 types |

- **Dynamic Vector:** Single Color áp dụng cho **tất cả** vector options trong container — không thể set Single Color cho từng option.
- **Vector Placeholder:** Single Color áp dụng cho vector buyer upload.
- Color configuration: Color picker (Hex, RGB-A, CMYK-A) + Alpha slider. Nhiều color options qua "+ Add color option" hoặc "Color Library".

#### POL-05: ~~Vector Behavior — Allow Moving (Dynamic Vector)~~ [ĐÃ LOẠI KHỎI SCOPE]

> **Đã remove khỏi scope (D-DV-11, OQ-05).** "Allow moving" feature không trong MVP scope. Buyer không thể di chuyển vector trong Dynamic Vector element.

#### POL-06: Vector Behavior — Fit/Fill & Rotation Lock (Vector Placeholder)

| Property | Default | Mô tả |
|---|---|---|
| **Fit / Fill** | Fit | Fit: vector fit trong placeholder (có thể có blank space). Fill: vector cover toàn bộ placeholder (resize proportionally). |
| **90° Rotation Lock** | Free rotation | OFF: buyer xoay tự do. ON: buyer chỉ xoay theo increment 90°. |

- Buyer **luôn có thể move** vector trong placeholder (mặc định, không cần toggle).

#### POL-07: Test Tool (Vector Placeholder)

- "Try with a SVG, EPS, or PDF" button — seller upload file test để preview trải nghiệm buyer.
- File test là **temporary** — không save, không visible cho buyer.
- Trong test mode: double-click placeholder → boundary chuyển **đỏ**, vector highlight **xanh** → seller "act as customer" — move/resize vector trong placeholder.
- Thoát test mode: click anywhere outside placeholder.

#### POL-08: Vector Library Integration (Dynamic Vector)

> **Lưu ý (D-DV-10, OQ-02):** Clipart Library hiện tại không đủ metadata cho vector use case. Cần extend Clipart Library hoặc build separate **Vector Library**. Đây là dependency cần được built — là **cách duy nhất** thêm vector options vào Dynamic Vector.

- Dynamic Vector có 1 cách thêm vector options:
  1. **Pick Library:** chọn từ Vector Library (cần build — cấu trúc Library → Collections → Vectors). **Không có manual file upload.**
- Seller có thể: Delete (🗑 per option), Reorder (drag & drop).
- **Reorder ảnh hưởng buyer:** thứ tự vector options = thứ tự hiển thị trong Dropdown/Swatch trên storefront.

### 3.3. IA (Information Architecture)

#### Primary navigation

```text
[Artwork Editor]
│
├── [Left Tool Panel]
│    ├── Text                     (xem text/textbox/product-spec.md)
│    ├── Image                    (xem image/product-spec.md)
│    ├── Vector                  ← THIS SPEC — 1 button, click → sub-panel
│    │    ├── Dynamic Vector     ← option trong sub-panel
│    │    └── Vector Placeholder ← option trong sub-panel
│    ├── Element                  (xem elements/README.md)
│    ├── Character                (xem character/product-spec.md)
│    └── Layer                    (xem layer-panel-and-mask/product-spec.md)
│
└── [Properties Panel] (right sidebar — khi element được select)
     │
     ├── [Layer Name] (editable)        ← KHÔNG hiển thị layer ID (ẩn nội bộ)
     │
     ├── Tabs: [Design] | [Personalize]   (segmented control)
     │
     ├── ▸ DESIGN TAB (cả 2 types)
     │    ├── Transform section (CHUNG)
     │    │    ├── Position X, Y
     │    │    ├── Size W, H
     │    │    ├── Rotation (degrees)
     │    │    ├── Flip (H / V)
     │    │    └── Order (z-index)
     │    └── Appearances section (CHUNG — kế thừa MakeIt image placeholder)
     │         ├── Opacity (0–100%)
     │         └── Blending mode
     │
     ├── [Dynamic Vector — type-specific]
     │    ├── DESIGN TAB:
     │    │    ├── (Transform, Appearances — chung)
     │    │    └── Vector Mode (fixed visual color)
     │    │         ├── Mode: Full Color / Single Color (segment)
     │    │         └── (If Single Color và buyer color personalization OFF) Fixed color
     │    └── PERSONALIZE TAB:
     │         ├── Allow buyer choose vector (toggle)
     │         ├── Vector Options list (reorderable via drag)
     │         │    ├── Pick Library (Vector Library selector)
     │         │    └── Delete (🗑 per option)
     │         └── Buyer color personalization (if Single Color)
     │              ├── Allow buyer choose color (toggle)
     │              └── (If ON) Color swatches
     │                   ├── Color picker (Hex, RGB-A, CMYK-A + Alpha)
     │                   ├── + Add color option
     │                   └── Pick Color Library
     │
     ├── [Vector Placeholder — type-specific]
     │    ├── DESIGN TAB:
     │    │    ├── (Transform, Appearances — chung)
     │    │    └── Placeholder visual style / empty state
     │    └── PERSONALIZE TAB:
     │         ├── Allow buyer upload vector (toggle)
     │         ├── Accepted file format (helper: PDF/SVG/EPS)
     │         ├── Fit / Fill (segment)
     │         ├── 90° Rotation Lock (toggle)
     │         ├── Vector Mode / buyer color options
     │         │    ├── Mode: Full Color / Single Color (segment)
     │         │    └── (If Single Color) Allow buyer choose color (toggle) + Color swatches
     │         │         ├── Color picker (Hex, RGB-A, CMYK-A + Alpha)
     │         │         ├── + Add color option
     │         │         └── Pick Color Library
     │         └── Test Tool
     │              └── [Try with a SVG, EPS, or PDF] button
     │
     └── [Common] (panel-level, ngoài tabs)
          ├── Visibility toggle
          └── Lock toggle
```

#### Secondary entry points

- **Import flow (PSD/Canva):** Seller map layer → element type qua dropdown. Canva import hỗ trợ vector/shape layers → default [Select Element Type] (seller chọn manually — xem D-DV-13, OQ-09). Sau import, element xuất hiện trên canvas → seller chọn element → Properties Panel hiển thị type-specific toolboxes. *(chi tiết import flow: [`create-artwork/product-spec.md`](../../../create-artwork/product-spec.md)).*

#### IA recommendation

- 1 button "Vector" trong Left Tool Panel với sub-panel chứa 2 options ("Dynamic Vector", "Vector Placeholder") — kế thừa UX pattern từ Image button — **đã chốt**. Lý do: giảm clutter trong Left Tool Panel; seller chọn loại vector element trong sub-panel, pattern nhất quán với Image tool. 2 options có icon + mô tả ngắn giúp seller phân biệt nhanh.
- Properties Panel kế thừa cấu trúc từ Textbox: header chỉ có Layer Name (KHÔNG hiển thị layer ID — ID ẩn nội bộ), segmented tabs Design/Personalize, sections collapsible bên trong mỗi tab. Giữ consistency với pattern đã thiết lập.
- Transform section **đứng đầu Design tab** cho cả 2 types — đây là section dùng chung, seller cần access nhanh nhất. Appearances (Opacity, Blending mode) đứng ngay sau Transform trong Design tab (kế thừa MakeIt image placeholder pattern).

### 3.4. IA matching với JTBD và User Goal

| IA node | Phục vụ JTBD | User goal chính | User story liên quan |
|---------|--------------|-----------------|----------------------|
| **Left Tool Panel → "Vector" button → sub-panel → "Dynamic Vector" option** | JTBD-01 | Seller thêm Dynamic Vector element lên canvas | "thêm vector graphics vào Dynamic Vector element" |
| **Left Tool Panel → "Vector" button → sub-panel → "Vector Placeholder" option** | JTBD-02 | Seller thêm Vector Placeholder element lên canvas | "đặt Vector Placeholder lên canvas" |
| **Properties Panel → Design tab → Transform section** | JTBD-01, JTBD-02 | Seller kiểm soát vị trí/kích thước element | "cấu hình Fit/Fill và Rotation Lock" (VP), "định nghĩa kích thước vùng upload" (VP) |
| **Properties Panel → Design tab → Appearances section** (Opacity, Blending mode) | JTBD-01, JTBD-02 | Seller kiểm soát hiển thị trực quan element | — |
| **Properties Panel → Design tab → Vector Mode** (DV fixed visual color) | JTBD-01 | Seller kiểm soát color mode fixed rendering | "cấu hình color mode Full Color/Single Color" |
| **Properties Panel → Personalize tab → Vector Options** (DV only) | JTBD-01 | Seller định nghĩa danh sách vector options | "thêm vector graphics từ Vector Library" |
| **Properties Panel → Personalize tab → Buyer color personalization** (DV, if Single Color) | JTBD-01 | Seller cho buyer chọn màu vector | "tùy chọn color cho vector sinh ra Color Swatch" |
| **Properties Panel → Personalize tab → Fit/Fill + Rotation Lock** (VP) | JTBD-02 | Seller cấu hình behavior buyer upload | "cấu hình Fit/Fill và Rotation Lock" |
| **Properties Panel → Personalize tab → Vector Mode / buyer color** (VP) | JTBD-02 | Seller kiểm soát color mode vector buyer upload | "cấu hình Single Color mode cho Vector Placeholder" |
| **Properties Panel → Personalize tab → Test Tool** (VP only) | JTBD-02, JTBD-03 | Seller test placeholder trước publish | "test placeholder bằng Try with SVG/EPS/PDF" |
| **Save → Auto-generate Option Set** | JTBD-03 | Seller không cần manual tạo options | "Save → auto-generate Option Set" |

### 3.5. Dependencies

- **Vector Library (CẦN BUILD — CRITICAL):** Dynamic Vector "Pick Library" là **cách duy nhất** thêm vector options — Vector Library là dependency bắt buộc. Clipart Library hiện tại không đủ metadata cho vector use case (file format EPS/SVG, preview thumbnail). **Cần extend Clipart Library hoặc build separate Vector Library** — đây là dependency chưa sẵn sàng. *(xem D-DV-10, OQ-02).*
- **Option Set Engine:** Auto-generate Option Set từ Artwork elements. Cần support function types: Dynamic Vector, Dynamic Vector Color, Vector Upload. Cần support option types: Dropdown, Swatch, Vector Upload (File Upload). **Cần xác nhận:** engine đã implement các function/option type này chưa? — *(xem OQ-08).*
- **Render Pipeline:** Cần render vector (EPS/PDF/SVG) trong preview canvas (seller-side) và storefront preview (buyer-side). Cần support Single Color mode (convert vector → silhouette). **Cần xác nhận:** render pipeline capability cho vector + Single Color conversion? — *(xem OQ-04).*
- **Color Library:** Dùng cho color options trong Vector Mode (Single Color). Cần xác nhận Color Library đã shipped hay chưa (nếu chưa, dùng manual color picker).
- **Printfile Engine:** Cần render vector element + buyer customization data → printfile. Vector Mode (Full Color / Single Color) ảnh hưởng printfile output.

### 3.6. Product decisions đã chốt cho phase này

- **D-DV-01:** Left Tool Panel có 1 button "Vector" với sub-panel chứa 2 options ("Dynamic Vector", "Vector Placeholder") — kế thừa UX pattern từ Image button (KHÔNG dùng 2 button riêng biệt). *(Nguồn: confirmed decision from user).*
- **D-DV-02:** Scope full properties — tất cả properties từ Customily research đều được include. Team sẽ quyết định phase sau. *(Nguồn: confirmed decision from user).*
- **D-DV-03:** Scope chỉ Dynamic Vector & Vector Placeholder. Image types sẽ có spec riêng. *(Nguồn: confirmed decision from user).*
- **D-DV-04:** Transform section dùng chung, kế thừa pattern từ Textbox. *(giả định hợp lý — dựa trên research §11.1 toolbox matrix).*
- **D-DV-05:** Properties Panel cấu trúc 2 tabs (Design / Personalize) + sections collapsible, giống Textbox. **KHÔNG hiển thị layer ID** trong header — ID ẩn nội bộ. *(giả định hợp lý — consistency; layer ID ẩn theo MakeIt pattern).*
- **D-DV-06:** Dynamic Vector buyer interaction sinh Dropdown/Swatch; Vector Placeholder buyer interaction sinh File Upload — auto-generate, không manual. *(Nguồn: research §2.9, §3.9).*
- **D-DV-07:** Dynamic Vector 1 vector duy nhất = fixed graphic, không sinh buyer option. *(Nguồn: research §2.9).*
- **D-DV-08:** Vector Placeholder buyer mặc định có thể move vector trong placeholder (không cần toggle). ~~Dynamic Vector cần enable "Allow moving" toggle~~ — "Allow moving" đã được remove khỏi scope (xem D-DV-11). *(Nguồn: research §2.2, §3.2).*
- **D-DV-09:** Dynamic Vector file format = EPS + SVG (không chỉ EPS). **Lưu ý:** format constraint áp dụng cho Vector Library content (vector trong Library phải EPS/SVG), không phải seller upload — seller chỉ thêm vector qua Pick Library. *(Nguồn: confirmed decision from user — OQ-01 resolved).*
- **D-DV-10:** Cần separate Vector Library — Clipart Library hiện tại không đủ metadata cho vector use case. *(Nguồn: confirmed decision from user — OQ-02 resolved).*
- **D-DV-11:** "Allow moving" feature removed khỏi scope. Buyer không thể di chuyển vector trong Dynamic Vector. *(Nguồn: confirmed decision from user — OQ-05 resolved).*
- **D-DV-12:** Mask feature removed khỏi scope. *(Nguồn: confirmed decision from user — OQ-07 resolved).*
- **D-DV-13:** Canva vector/shape layers → manual selection (seller tự chọn element type), KHÔNG auto-detect Dynamic Vector. Canva vector layers default [Select Element Type]. *(Nguồn: confirmed decision from user — OQ-09 resolved).*

### 3.7. Open questions

> Nguồn: research §13 — lọc các câu hỏi relevant cho Dynamic Vector & Vector Placeholder scope. Đánh dấu **[Đã chốt]** nếu đã resolve, **[Còn mở]** nếu cần PO/Dev confirm.

| # | Question | Owner | Impact | Priority | Status |
|---|---|---|---|---|---|
| OQ-01 | **File format cho Dynamic Vector:** Customily chỉ EPS. MakeIt có hỗ trợ SVG? SVG phổ biến hơn trên web. | Dev / TL | Render pipeline, upload validation | High | **[Đã chốt]** — EPS + SVG (xem D-DV-09). |
| OQ-02 | **Clipart Library mapping:** Dynamic Vector dùng Clipart Library làm source. Cấu trúc Library đã shipped có đủ metadata cho vector (EPS file format, thumbnail preview)? | Dev / PO | UX flow "Pick from Library" | High | **[Đã chốt]** — Clipart Library không đủ, cần build Vector Library (xem D-DV-10). |
| OQ-03 | **Left Tool Panel navigation:** Click "Vector" → chọn Dynamic Vector hay Vector Placeholder? | UX / BA | UX flow design | High | **[Đã chốt]** — 1 button "Vector" với sub-panel (kế thừa Image pattern). |
| OQ-04 | **Vector Mode — Single Color:** Convert vector → silhouette. Dev confirm render pipeline capability? | Dev / TL | Render capability | Medium | **[Đã chốt]** — Single Color mode confirmed cần thiết. |
| OQ-05 | **"Allow moving" feature:** Buyer move/resize vector trong bounding box. Complex UX — trong MVP scope? | PO | Scope | Medium | **[Đã chốt]** — Removed khỏi scope (xem D-DV-11). |
| OQ-06 | **Test Tool cho Vector Placeholder:** "Try with..." cho seller preview. Cần cho MVP? | PO / UX | UX completeness | Low | **[Còn mở]** |
| OQ-07 | **Mask feature:** Text/Dynamic Vector/Image làm mask. MakeIt support mask rendering? | Dev / TL | Render pipeline | Medium | **[Đã chốt]** — Removed khỏi scope (xem D-DV-12). |
| OQ-08 | **Multiple functions per option:** 1 option control nhiều elements. MakeIt support? | Dev / PO | Option Set complexity | Medium | **[Đã chốt]** — Out of scope (thuộc Custom Options/Option Set scope, không thuộc Artwork Editor). |
| OQ-09 | **Canva import vector layers:** Canva có shape/vector layers → auto-detect Dynamic Vector. Customily PSD import không có case này. | Dev / BA | Import flow | Medium | **[Đã chốt]** — Manual selection, không auto-detect (xem D-DV-13). |

---

## 4. Breakdown details

### 4.1. Main screens / experience areas

#### 4.1.1. Left Tool Panel — Vector button (sub-panel: Dynamic Vector & Vector Placeholder)

**Mục tiêu**

- Cung cấp điểm chạm để seller thêm Dynamic Vector hoặc Vector Placeholder element lên canvas, thông qua 1 button "Vector" + sub-panel (kế thừa UX pattern từ Image button).

**Nội dung chính**

- 1 button "Vector" trong Left Tool Panel (vị trí giữa "Image" và "More").
- Click "Vector" → mở sub-panel (popover) chứa 2 options: "Dynamic Vector" và "Vector Placeholder".
- Mỗi option có icon đại diện + label + short description (clipart icon + "Seller pre-set vector options, buyer chọn" cho Dynamic Vector; upload/vector icon + "Buyer upload vector của họ vào vùng này" cho Vector Placeholder).
- Seller chọn option → element xuất hiện giữa canvas với dashed line border, sub-panel đóng.

**Actions**

- `Click "Vector"` → mở sub-panel (popover) với 2 options.
- `Chọn "Dynamic Vector" (trong sub-panel)` → tạo Dynamic Vector element ở giữa canvas, hiển thị dashed line border, auto-select element → đóng sub-panel → mở Properties Panel (Design/Personalize tabs).
- `Chọn "Vector Placeholder" (trong sub-panel)` → tạo Vector Placeholder element ở giữa canvas, hiển thị dashed line border (vùng trống), auto-select element → đóng sub-panel → mở Properties Panel (Design/Personalize tabs).

**States**

- **Vector button — Default:** Button hiển thị icon + label.
- **Vector button — Hover:** Button highlight, có thể hiển thị tooltip mô tả ngắn.
- **Vector button — Active (sub-panel open):** Button highlight khi sub-panel đang mở.
- **Sub-panel — Closed:** Sub-panel ẩn, chỉ thấy Vector button.
- **Sub-panel — Open:** Sub-panel popover với 2 options (icon + label + short description).
- **Sub-panel — Option hover:** Option highlight.
- **Sub-panel — After select:** Đóng sub-panel, element xuất hiện trên canvas, auto-select, Properties Panel mở.
- **Empty artwork (first-time):** Khi artwork trống và seller click "Vector" lần đầu → có thể hiển thị onboarding tooltip trong sub-panel (giả định hợp lý — kế thừa pattern từ Textbox).

#### 4.1.2. Properties Panel — Dynamic Vector

**Mục tiêu**

- Cung cấp giao diện cấu hình đầy đủ cho Dynamic Vector element: thêm/quản lý vector options, cấu hình color mode, cấu hình behavior.

**Nội dung chính**

```text
[Layer Name] (editable)        ← KHÔNG hiển thị layer ID (ẩn nội bộ)
 │
 ├── Tabs: [Design] | [Personalize]
 │
 ├── ▸ DESIGN TAB
 │    ├── Transform section
 │    │    ├── Position X, Y
 │    │    ├── Size W, H
 │    │    ├── Rotation (degrees)
 │    │    ├── Flip (H / V)
 │    │    └── Order (z-index)
 │    ├── Appearances section
 │    │    ├── Opacity (0–100%)
 │    │    └── Blending mode
 │    └── Vector Mode (fixed visual color)
 │         ├── Mode selector: [Full Color] | [Single Color] (segment control)
 │         └── (If Single Color và buyer color personalization OFF)
 │              └── Fixed color (color picker Hex, RGB-A, CMYK-A + Alpha)
 │
 └── ▸ PERSONALIZE TAB
      ├── Allow buyer choose vector (toggle)
      ├── Vector Options list (reorderable via drag-and-drop)
      │    └── Mỗi option: thumbnail preview + name + drag handle (left) + Delete (🗑)
      ├── [Pick Library] button → mở Vector Library selector modal
      └── Buyer color personalization (if Single Color)
           ├── Allow buyer choose color (toggle)
           └── (If ON) Color swatches list
                ├── Mỗi color: swatch preview + Hex value + Delete
                ├── [+ Add color option] button → mở color picker
                └── [Pick Color Library] button → mở Color Library selector (nếu có)
```

**Actions**

- `Edit Layer Name` → inline edit, Enter to save, Esc to cancel. (Header chỉ có Layer Name — không có layer ID.)
- **Design tab:**
  - `Configure Transform` (position, size, rotation, flip, order) — áp dụng cho toàn bộ container.
  - `Set Opacity / Blending mode` — controls visual rendering trên canvas.
  - `Select Mode: Full Color` → vector hiển thị nguyên gốc trên canvas.
  - `Select Mode: Single Color` → vector convert thành silhouette; nếu buyer color personalization OFF → seller chọn fixed color tại đây.
- **Personalize tab:**
  - `Toggle Allow buyer choose vector: ON` → buyer có thể chọn giữa vector options trên storefront.
  - `Toggle Allow buyer choose vector: OFF` (hoặc chỉ 1 option) → vector behaves as fixed graphic.
  - `Drag vector option` → reorder (thay đổi thứ tự hiển thị trên storefront Dropdown/Swatch).
  - `[Pick Library]` → mở Vector Library selector modal → chọn vector(s) → add vào vector options list (cách duy nhất).
  - `Delete (🗑 per option)` → xóa option khỏi list.
  - `Toggle Allow buyer choose color: ON` (if Single Color) → ẩn fixed color ở Design tab, hiển thị color swatches; buyer thấy Color Swatch trên storefront.
  - `[+ Add color option]` → mở color picker (Hex, RGB-A, CMYK-A + Alpha slider) → thêm color swatch.

**States**

- **Default (no vector options):** Vector Options section (Personalize tab) hiển thị empty state — "No vector options yet. Pick from Library." + 1 CTA button (Pick Library).
- **Has vector options:** List hiển thị thumbnails, reorderable, có Delete per option.
- **Vector Mode = Full Color:** Design tab chỉ hiển thị mode selector, ẩn fixed color.
- **Vector Mode = Single Color:** Design tab hiển thị mode selector + fixed color (nếu buyer color personalization OFF). Personalize tab hiển thị buyer color personalization toggle + swatches (nếu ON).
- **Allow buyer choose vector = OFF (hoặc chỉ 1 option):** Vector Options section ẩn hoặc disabled → vector behaves as fixed graphic.

#### 4.1.3. Properties Panel — Vector Placeholder

**Mục tiêu**

- Cung cấp giao diện cấu hình đầy đủ cho Vector Placeholder element: cấu hình behavior (Fit/Fill, Rotation Lock), color mode, và test tool để preview trải nghiệm buyer.

**Nội dung chính**

```text
[Layer Name] (editable)        ← KHÔNG hiển thị layer ID (ẩn nội bộ)
 │
 ├── Tabs: [Design] | [Personalize]
 │
 ├── ▸ DESIGN TAB
 │    ├── Transform section
 │    │    ├── Position X, Y
 │    │    ├── Size W, H (kích thước = giới hạn vùng upload)
 │    │    ├── Rotation (degrees)
 │    │    ├── Flip (H / V)
 │    │    └── Order (z-index)
 │    ├── Appearances section
 │    │    ├── Opacity (0–100%)
 │    │    └── Blending mode
 │    └── Placeholder visual style / empty state
 │         └── Dashed line border + placeholder text/icon (vd: "Vector Upload Area")
 │
 └── ▸ PERSONALIZE TAB
      ├── Allow buyer upload vector (toggle)
      ├── Accepted file format (helper text: PDF / SVG / EPS)
      ├── Fit / Fill (segment control)
      │    ├── Fit (default): vector fit trong placeholder (có thể có blank space)
      │    └── Fill: vector cover toàn bộ placeholder (resize proportionally)
      ├── 90° Rotation Lock (toggle)
      │    ├── OFF (default): buyer xoay tự do
      │    └── ON: buyer chỉ xoay 90° increment
      ├── Vector Mode / buyer color options
      │    ├── Mode selector: [Full Color] | [Single Color]
      │    └── (If Single Color)
      │         ├── Allow buyer choose color (toggle)
      │         └── (If ON) Color swatches list
      │              ├── Color picker (Hex, RGB-A, CMYK-A + Alpha)
      │              ├── [+ Add color option] button
      │              └── [Pick Color Library] button (nếu có)
      └── Test Tool
           └── [Try with a SVG, EPS, or PDF] button
                └── Click → mở file picker → chọn file test → preview trên canvas
                     └── Double-click placeholder → test mode (boundary đỏ, vector xanh)
                      └── Click outside → exit test mode
```

**Actions**

- `Edit Layer Name` → inline edit. (Header chỉ có Layer Name — không có layer ID.)
- **Design tab:**
  - `Configure Transform` (position, size, rotation, flip, order) — định nghĩa vùng placeholder (Size = giới hạn vùng upload).
  - `Set Opacity / Blending mode` — controls visual rendering vùng placeholder trên canvas.
- **Personalize tab:**
  - `Toggle Allow buyer upload vector: ON` → buyer có thể upload vector vào vùng này (sinh File Upload option trên storefront).
  - `Select Fit` → vector buyer upload sẽ fit trong placeholder (preview cập nhật nếu đang test mode).
  - `Select Fill` → vector buyer upload sẽ cover toàn bộ placeholder.
  - `Toggle 90° Rotation Lock: ON` → buyer chỉ xoay 90° increment.
  - `Toggle 90° Rotation Lock: OFF` → buyer xoay tự do.
  - `Select Mode: Full Color` → vector buyer upload hiển thị nguyên gốc.
  - `Select Mode: Single Color` → vector buyer upload convert thành silhouette; hiển thị color configuration.
  - `Toggle Allow buyer choose color: ON` → buyer chọn màu từ swatches trên storefront.
  - `[+ Add color option]` → thêm color swatch (buyer sẽ thấy Color Swatch trên storefront).
  - `[Try with a SVG, EPS, or PDF]` → mở file picker → chọn file → preview trên canvas (temporary, không save).
  - `Double-click placeholder (in test mode)` → enter "act as customer" mode: boundary đỏ, vector xanh, seller có thể move/resize vector.
  - `Click outside placeholder (in test mode)` → exit test mode.

**States**

- **Default (no test file):** Placeholder trống, hiển thị dashed line border. Test Tool section hiển thị button.
- **Test mode (file uploaded):** Vector hiển thị trong placeholder. Boundary bình thường.
- **Test mode — "act as customer" (double-click):** Boundary chuyển đỏ, vector highlight xanh. Seller có thể drag/resize vector.
- **Test mode — exit (click outside):** Quay về default state, test file bị discard (không save).
- **Vector Mode = Full Color:** Personalize tab chỉ hiển thị mode selector, ẩn color swatches.
- **Vector Mode = Single Color:** Personalize tab hiển thị mode selector + allow buyer choose color toggle + color swatches section (nếu ON).

#### 4.1.4. Canvas — Visual Representation

**Mục tiêu**

- Hiển thị element trên canvas với visual feedback rõ ràng cho seller.

**Nội dung chính**

- **Dynamic Vector:** Dashed line border, hiển thị 1 vector tại 1 thời điểm (vector đầu tiên hoặc vector đang được preview). Nếu nhiều vectors, seller có thể switch preview giữa options (trong editor) để kiểm tra.
- **Vector Placeholder:** Dashed line border, vùng trống cho đến khi seller test (Try with) hoặc buyer upload (storefront).
- **Bounding box đỏ:** Khi Vector Placeholder trong test mode "act as customer".
- **Layer Name label:** Hiển thị tên layer gần border (giả định hợp lý — kế thừa pattern từ layout/element display).

**Visual distinction concern (OQ từ research §14.2):**

- Cả 2 element type đều dùng dashed line → seller có thể nhầm. **Giả định hợp lý:** cần visual distinction — VD: icon badge trên border (clipart icon cho Dynamic Vector, upload icon cho Vector Placeholder), hoặc dash style khác (dashed vs dotted), hoặc label màu khác. **Cần Design confirm.**

### 4.2. User flows

#### Flow A — Thêm & cấu hình Dynamic Vector (seller → buyer)

**User goal liên quan**

- JTBD-01: Seller định nghĩa danh sách vector options cho buyer chọn.
- JTBD-03: Save → auto-generate Option Set.

1. **Seller click "Vector"** trên Left Tool Panel → sub-panel mở → **chọn "Dynamic Vector"** → Dynamic Vector element xuất hiện giữa canvas, dashed line border, auto-select → Properties Panel mở (mặc định Design tab).
2. **Seller đặt tên layer** (inline edit Layer Name ở header) — VD: "Pet Icon Selector".
3. **Seller cấu hình Design tab:**
   - Transform (position, size, rotation, flip, order) — áp dụng cho toàn bộ container.
   - Appearances (Opacity, Blending mode).
   - (Tùy chọn) Vector Mode (fixed visual color): Full Color (default) hoặc Single Color → nếu Single Color và buyer color personalization OFF → chọn fixed color tại đây.
4. **Seller chuyển sang Personalize tab:**
   - Bật "Allow buyer choose vector" (ON) để buyer chọn giữa các options.
   - `[Pick Library]` → mở Vector Library → chọn vector(s) → add vào list (cách duy nhất).
   - Seller reorder vector options (drag & drop) — thứ tự ảnh hưởng buyer Dropdown/Swatch.
   - (Tùy chọn, nếu Single Color) Bật buyer color personalization → thêm color swatches.
5. **Seller Save Artwork** → hệ thống auto-generate Option Set (xem §3.2 POL-01).

#### Flow B — Thêm & cấu hình Vector Placeholder (seller → buyer)

**User goal liên quan**

- JTBD-02: Seller định nghĩa vùng upload vector cho buyer.
- JTBD-03: Save → auto-generate Option Set.

1. **Seller click "Vector"** trên Left Tool Panel → sub-panel mở → **chọn "Vector Placeholder"** → Vector Placeholder element xuất hiện giữa canvas, dashed line border (vùng trống), auto-select → Properties Panel mở (mặc định Design tab).
2. **Seller đặt tên layer** (inline edit Layer Name ở header) — VD: "Upload Your Logo".
3. **Seller cấu hình Design tab:**
   - Transform (position, size, rotation, flip, order) — định nghĩa vùng placeholder (Size = giới hạn vùng upload).
   - Appearances (Opacity, Blending mode).
4. **Seller chuyển sang Personalize tab:**
   - Bật "Allow buyer upload vector" (ON) để buyer upload vector vào vùng này.
   - Cấu hình Fit (default) / Fill.
   - 90° Rotation Lock: ON hoặc OFF.
   - (Tùy chọn) Vector Mode: Full Color (default) hoặc Single Color → nếu Single Color, optionally bật buyer color personalization + thêm color swatches.
   - (Tùy chọn) Test Tool: `[Try with a SVG, EPS, or PDF]` → upload file test → preview trên canvas → double-click → "act as customer" → move/resize vector → click outside → exit.
5. **Seller Save Artwork** → hệ thống auto-generate Option Set (xem §3.2 POL-01).

#### Flow C — Import layer → cấu hình Dynamic Vector (từ Canva import)

**User goal liên quan**

- JTBD-01: Seller pre-set vector options (qua import thay vì manual add).

1. **Seller import Canva file** ([`create-artwork/product-spec.md`](../../../create-artwork/product-spec.md)) → hệ thống detect Canva vector/shape layer → default [Select Element Type] (seller chọn manually — xem D-DV-13).
2. **Seller chọn element type** (Dynamic Vector hoặc Vector Placeholder) qua dropdown trong import dialog.
3. **Layer xuất hiện trên canvas** → seller select → Properties Panel mở (mặc định Design tab).
4. **Seller cấu hình Design tab rồi Personalize tab** như Flow A hoặc Flow B (kết thúc bằng đặt tên layer).
5. **Save Artwork.**

> **Lưu ý:** PSD import không hỗ trợ vector layers — chỉ raster + text. Dynamic Vector / Vector Placeholder chỉ xuất hiện qua Canva import hoặc manual add từ Left Tool Panel. Canva vector/shape layers default [Select Element Type] (manual selection, không auto-detect — xem D-DV-13, OQ-09). *(Nguồn: research §9.6 MakeIt mapping — đã update theo OQ-09 resolution: Canva vector layers → manual selection).*

### 4.3. Edge cases & open points

**Đã chốt**

- Dynamic Vector 1 vector duy nhất = fixed graphic, không sinh buyer option. *(research §2.9)*
- Dynamic Vector Single Color áp dụng cho tất cả vector options trong container. *(research §2.5.4)*
- Transform Dynamic Vector áp dụng cho toàn bộ container, không cho từng option. *(research §2.5.2)*
- Vector Placeholder buyer mặc định có thể move vector (không cần toggle). *(research §3.2)*
- Vector Placeholder 1 vector per placeholder (buyer chỉ upload 1 file). *(research §3.2)*
- Test Tool file là temporary — không save, không visible cho buyer. *(research §3.5.5)*

**Giả định hợp lý (cần Design/Dev confirm)**

- Layer Name hiển thị gần border trên canvas (kế thừa pattern layout/element display).
- Properties Panel collapsible sections trong tabs, Transform section đứng đầu Design tab (kế thừa Textbox pattern). Header chỉ Layer Name — không hiển thị layer ID.
- Dynamic Vector: seller có thể switch preview giữa vector options trong editor (để kiểm tra từng option) — Customily hiển thị 1 vector tại 1 thời điểm. MakeIt cần xác nhận cơ chế preview switch.
- Vector Placeholder: empty state trên canvas cần design — dashed line + placeholder text (VD: "Upload area") hoặc icon. Empty state storefront cũng cần design (riêng spec Storefront Widget).
- Visual distinction giữa Dynamic Vector và Vector Placeholder trên canvas (cả 2 đều dashed line) — cần icon badge, dash style khác, hoặc label.

**Cần xác nhận thêm**

- **OQ-06 (Low):** Test Tool — cần cho MVP? Nếu không, seller không preview được trải nghiệm buyer. *(OQ còn mở duy nhất — các OQ khác đã chốt, xem §3.7).*

**Edge cases cụ thể**

| # | Scenario | Expected Behavior | Priority |
|---|---|---|---|
| 1 | **[Không còn áp dụng — seller không upload trực tiếp]** ~~Seller upload EPS/SVG có image elements~~ | Validation chuyển sang Vector Library: vector thêm vào Library phải chứa vector elements only (không image/text elements). | Low |
| 2 | **[Không còn áp dụng — seller không upload trực tiếp]** ~~Seller upload vector options với size khác nhau đáng kể~~ | Áp dụng cho Vector Library content: vector options nên có size gần giống nhau để tránh unwanted resize khi buyer switch. | Low |
| 3 | **Dynamic Vector: seller xóa tất cả vector options** | Vector Options Toolbox trở về empty state. Nếu Save ở trạng thái này → không sinh buyer option (fixed graphic với empty content — cần validate: cho phép hay block?). | Medium |
| 4 | **Vector Placeholder: seller Save mà chưa test** | Cho phép Save. Buyer sẽ thấy File Upload field trên storefront. Test là optional. | Low |
| 5 | **Seller reorder vector options** | Thứ tự cập nhật realtime trên canvas preview (nếu đang xem option bị move) và sẽ ảnh hưởng thứ tự Dropdown/Swatch trên storefront. | Important |
| 6 | **Vector Placeholder: buyer upload file sai format (PNG/JPG)** | Storefront hiển thị validation error: "Please upload a vector file (PDF, SVG, or EPS)." *(chi tiết thuộc Storefront Widget spec)* | High |
| 7 | **Seller enter Test Mode, upload file, navigate away (không exit explicitly)** | File test bị discard khi seller select element khác hoặc click outside. Không save. | Medium |
| 8 | **Dynamic Vector + Single Color: seller thêm color options sau khi đã upload vectors** | Single Color áp dụng cho tất cả vector options. Color options xuất hiện trên storefront as Color Swatch. | Medium |

---

## 5. Notes cho downstream teams

### 5.1. Design notes

- **Visual distinction (Priority High):** Cả Dynamic Vector và Vector Placeholder đều dùng dashed line border. Cần visual distinction rõ ràng để seller không nhầm — đề xuất: icon badge trên border (clipart icon cho DV, upload icon cho VP), hoặc dash style khác, hoặc label màu khác. Tham khảo research §14.2.
- **Empty state cho Vector Placeholder:** Placeholder trống trên canvas (chưa test, chưa buyer upload). Cần empty state design: dashed line + placeholder text/icon (VD: "Vector Upload Area"). Cần 2 variant: editor view (seller) và storefront view (buyer).
- **Properties Panel consistency:** Kế thừa cấu trúc từ Textbox — header chỉ có Layer Name (**KHÔNG hiển thị layer ID** — ID ẩn nội bộ), segmented tabs Design/Personalize, sections collapsible bên trong mỗi tab. Design tab = controls ảnh hưởng canvas (Transform, Appearances Opacity/Blending mode, fixed visual color). Personalize tab = controls ảnh hưởng buyer-facing customization. Giữ spacing, typography, icon style nhất quán.
- **Left Tool Panel:** 1 button "Vector" với sub-panel chứa 2 options ("Dynamic Vector", "Vector Placeholder") — kế thừa UX pattern từ Image button (sub-panel design nên follow Image button sub-panel pattern khi Image spec được viết). Thiết kế Vector button (icon + label) và sub-panel (mỗi option có icon + label + short description). Tham khảo [`overview.md`](../../overview.md) về Left Tool Panel structure: Text, Image, Vector, Element, Character, Layer — button "Vector" giữ vị trí giữa "Image" và "Element".
- **Bounding box đỏ (Test mode):** Cần design cho red bounding box state — seller biết đây là vùng buyer có thể drag. Visual feedback khi buyer drag (storefront) thuộc Storefront Widget spec.
- **Color picker UX:** Color picker (Hex, RGB-A, CMYK-A + Alpha) cho Vector Mode Single Color — reuse design từ Textbox Color Fill ([`text/textbox/product-spec.md`](../../text/textbox/product-spec.md)) nếu có. "+ Add color option" + Color Library — reuse pattern.
- **Vector Library selector modal:** Reuse UI pattern từ Library Management (Library → Collections → Vectors). Vector Library cần được build — Confirm modal structure support vector (EPS/SVG thumbnail preview). *(xem D-DV-10).*
- **Test Tool UX:** "Try with SVG/EPS/PDF" flow — temporary state, "act as customer" mode (double-click → boundary đỏ, vector xanh), exit (click outside). Cần visual feedback rõ: seller biết đang ở test mode, biết cách exit.
- **Figma reference:** Dùng cùng Figma project `Create-Artwork` (vcGwy2vzC6VpcVLoghRrOE) như Textbox. Các section Transform có thể tham chiếu từ Textbox design. Vector-specific sections cần thiết kế mới.

### 5.2. BA notes

- **Spec covers BOTH seller-side (Artwork Editor) và buyer-side (storefront) impact.** Buyer-side chỉ mô tả ngắn (Options sinh ra, buyer interaction type) — chi tiết đầy đủ thuộc Storefront Widget spec. Spec này tập trung vào seller configuration flow.
- **Open questions:** Chỉ còn OQ-06 (Test Tool — Low priority) chưa chốt. OQ-01 → OQ-05, OQ-07 → OQ-09 đã chốt (xem §3.7).
- **"Đã chốt" vs "giả định hợp lý" vs "còn mở" được đánh dấu rõ trong spec.** BA cần review các giả định hợp lý và confirm hoặc escalate.
- **Research source:** Tất cả factual claims trace về `RESEARCH-element-types-v2.md` (Customily Help Center, verified June 2026). Nếu Customily update behavior, cần re-verify.
- **Comparison table (research §4):** Dynamic Vector vs Vector Placeholder — seller cần hiểu phân biệt. Consider include comparison trong onboarding hoặc help tooltip.
- **Decision framework (research §4.1):** "Seller cần buyer CHỌN → Dynamic Vector. Seller cần buyer UPLOAD → Vector Placeholder. Seller cần fixed graphic → Dynamic Vector (1 option)." Có thể hiển thị sebagai tooltip/help trong Left Tool Panel.

### 5.3. Dev notes

- **Transform toolbox:** Kế thừa logic từ Textbox Transform ([`text/textbox/product-spec.md`](../../text/textbox/product-spec.md)) — W/H, Lock, Rotate, Flip, Align Canvas. Không reimplement.
- **Render pipeline (OQ-04 — đã chốt Single Color cần thiết):** Cần confirm capability:
  - Render EPS/PDF/SVG vector trong preview canvas (seller-side).
  - Render vector trong storefront preview (buyer-side, live preview realtime).
  - Single Color mode: convert vector → silhouette 1 màu (rasterize? vector trace?).
- **Option Set engine (OQ-08 — out of Artwork Editor scope):** Cần implement/support function types: Dynamic Vector, Dynamic Vector Color, Vector Upload. Cần support option types: Dropdown, Swatch, Vector Upload (File Upload). Multi-function per option (1 Dropdown control nhiều DV elements) — thuộc Custom Options/Option Set scope, không thuộc spec này.
- **Vector Library integration (OQ-02):** "Pick Library" cho Dynamic Vector — cần build Vector Library (Clipart Library hiện tại không đủ). Vector Library API cần field file_format (EPS/SVG), preview thumbnail. *(xem D-DV-10).*
- **Vector Library validation:** Vector thêm vào Vector Library phải là EPS/SVG (Dynamic Vector). Vector Placeholder buyer upload: validate PDF/SVG/EPS. Error messages rõ ràng.
- **Auto-fit behavior:** Dynamic Vector — vector upload luôn fit vùng element. Vector Placeholder — Fit (default) hoặc Fill (seller config). Implement proportionally resize logic.
- **Layer ID (ẩn với user):** Mỗi element có layer ID auto-generated, dùng để map Function ↔ Element trong Option Set (nội bộ). **ID KHÔNG hiển thị trong UI** — seller không thấy, không cần nhớ. Đảm bảo ID unique trong scope Artwork.
- **Save → Option Set auto-generation:** Logic ở §3.2 POL-01. Đảm bảo:
  - 1 vector DV → không sinh option.
  - N vectors DV → Dropdown/Swatch + Dynamic Vector function.
  - Single Color + colors → Color Swatch + Dynamic Vector Color function (secondary option).
  - VP → Vector Upload (File Upload) + Vector Upload function.
  - VP Single Color + colors → Color Swatch (secondary).
- **Test Tool (OQ-06):** Temporary file storage — không persist, không sync to buyer. Clean up khi exit test mode hoặc navigate away.