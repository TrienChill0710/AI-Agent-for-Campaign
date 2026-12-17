# Design Doc — Widget Appearance (Settings Preview)

> **Mục đích:** Tài liệu thiết kế cho trang Settings Preview (`/settings-preview`) nhằm mô phỏng trung hành vi của **Customily storefront widget** cho nhóm 5 setting thuộc **Widget Appearance**. Dùng để QA/fix preview canvas để seller thấy đúng ảnh hưởng của từng setting lên trải nghiệm buyer.
> **Ngôn ngữ:** Tiếng Việt.
> **Trạng thái:** Draft — sẵn sàng cho Dev/QA.
> **Nghiên cứu bởi:** Researcher (subagent) · **Ngày truy cập Customily Help Center:** 2026-07-16.
> **Phạm vi FE:** `FE-build/src/views/settings/` (canvas mô phỏng + panel + state).

---

## 0. Phạm vi & nguồn

### 0.1. 5 setting trong scope

| # | Setting (key trong `SettingsState`) | Loại | Preview-control |
|---|---|---|---|
| 1 | Enable accordions on options (`enableOptionAccordions`) | boolean | Toggle |
| 2 | Show scrollbar in options (`showScrollbar`) | boolean | Toggle (chỉ Modal) |
| 3 | Swatch styles (`swatchShape` / `swatchSize` / `swatchCustomSize` / `swatchSelectionColor`) | shape + size + color | Panel preview |
| 4 | Tooltip type (`tooltipType`) | `none` \| `custom` \| `value` | Radio |
| 5 | Move Customily options / Options placement (`optionsPlacement` + `optionsPlacementSelector`) | `auto` \| `inside` \| `before` \| `after` + CSS selector | Radio + text field |

### 0.2. Nguồn Customily Help Center (truy cập 2026-07-16, HTTP 200)

| Setting | URL | Tiêu đề bài |
|---|---|---|
| 1 + 2 (accordions, scrollbar) + 3 (swatch, tóm tắt) | https://help.customily.com/articles/8410011228-change-options-styles | "Change options styles" |
| 3 (swatch styles, chi tiết) | https://help.customily.com/articles/3833153153-swatch-styles-settings | "Swatch styles settings" |
| 4 (tooltip) | https://help.customily.com/articles/5396962073-tooltip-type | "Tooltip type" |
| 5 (move options) | https://help.customily.com/articles/6051090865-move-customily-options-setting | "Move Customily Options Setting" |

Nguồn nội bộ đối chiếu:
- `DISCOVERY/settings/research/SETTING.md` §4.1.6–§4.1.7 + Phụ lục A.
- `DISCOVERY/settings/research/RESEARCH-customily-personalize-option-settings.md` §5.4 (Swatch), §9 (chú giải mặc định).

> **Quy ước trích dẫn:** Mọi trích dẫn trong ngoặc kép `"` là nguyên văn bài Customily. Khi Customily **không** phát bố một giá trị mặc định/hành vi, ghi rõ **`Không công bố`** (không phỏng đoán).

### 0.3. Bảng tổng hợp mặc định

| Setting | Mặc định Customily (công bố?) | Mặc định MakeIt (`settings.fixture.ts:25–33`) | Scope (`settings.fixture.ts:108–116`) |
|---|---|---|---|
| Enable accordions | `Không công bố` | `false` | Store default |
| Show scrollbar | `Không công bố` | `true` | Campaign override allowed |
| Swatch shape | `Không công bố` | `'rounded'` | Store default |
| Swatch size | `Không công bố` | `'medium'` (32px) | Store default |
| Swatch custom size | `Không công bố` (Customily: "assign size in pixels") | `32` (clamp 16–64) | Store default |
| Swatch selection color | `Không công bố` | `'#171717'` (spec: "theme primary") | Store default |
| Tooltip type | **`Công bố` — Value Tooltip** ("This is the default setting.") | `'value'` | Store default |
| Options placement | `Không công bố` rõ; bài viết khuyến nghị "trước Add to Cart" = Auto | `'auto'` | Campaign override allowed |
| Options placement selector | `Không công bố` | `''` | Campaign override allowed |

---

## 1. Phát hiện chính cắt ngang (Cross-cutting gaps)

Hai phát hiện ảnh hưởng đến nhiều setting, cần xử lý trước khi đánh giá từng setting riêng:

### Gap 0-A — Swatch/Tooltip KHÔNG previewable ở demo state mặc định

- Các swatch (Number Of Kids) và tooltip chỉ render **sau khi** buyer-demo tiến tới: chọn Title → nhập Dad/Grandad name → mới xuất hiện hàng swatch (`StorefrontPreviewCanvas.options.tsx` — block `Number Of Kids` được gate bởi `titleComplete(demo) && dadNameComplete(demo)`).
- `createInitialBuyerDemoState()` (`StorefrontPreviewCanvas.interactions.ts:120–134`) khởi tạo `titleChoice: null`, `dadName: ''`, `numberOfKids: null` → **không có swatch nào hiển thị** ở `/settings-preview` khi mới load.
- Hệ quả: seller bật/tắt **Swatch styles** hoặc **Tooltip type** ở panel → **canvas không thay đổi gì** (không có swatch để áp style/tooltip). Preview "không hoạt động" với 2 setting này ở trạng thái mặc định.
- **Lưu ý quan trọng — đây là hành vi có chủ đích:** conditional reveal mô phỏng đúng sản phẩm CustomChic thật (memory M0054: lion-gang pillow, Number Of Kids 1–8 mới mở Kid #N fields). Vấn đề là **trade-off giữa trung thực với flow sản phẩm thật vs. khả năng preview ngay setting**.
- **Bộ test đã che lấp gap này:** `__tests__/StorefrontPreviewCanvas.test.tsx:30–58` (`renderCanvas`) tự drive buyer-demo ngay sau render (chọn Title `daddys-gang` → nhập Dad name `Alex` → chọn `2 kids` → điền Kid #1/#2). Do đó test luôn thấy swatch mặc định, khiến gap không bị phát hiện khi chỉ chạy test.

### Gap 0-B — "options-scroll-unavailable" là text buyer-visible trong canvas

- `StorefrontPreviewCanvas.options.tsx:316–318` render paragraph `data-testid='options-scroll-unavailable'` ("Scrollable options are demonstrated only when Modal preview and Show scrollbar are on.") **bên trong** `buyer-storefront-sample` mỗi khi không scrollable (bất kỳ non-Modal, hoặc Modal + scrollbar OFF).
- Đây là thông báo dành cho **seller/developer**, không phải nội dung storefront buyer → phá vỡ ảo giác "mô phỏng trung thành storefront".
- Bộ test đang **mã hoá** hành vi sai này là "đúng" (`test.tsx:258–259`, `:327–328`, `:342–343`, `options.test.tsx:157–158`). Cần cập nhật cả impl lẫn test.

### Gap 0-C — "Move options" chỉ là annotation text, không dịch chuyển vật lý

- `OptionsPlacement` (`options.tsx:338–352`) luôn render `OptionsSample` **cùng một vị trí DOM** bất kể `placement`. Chỉ thêm `data-placement` + 1 đoạn annotation.
- Canvas không có element thật với `id="product-title" / "product-form" / "add-to-cart"` (chỉ có `data-testid` anchor). Nên "Modeled target: #product-form" tham chiếu selector không khớp element nhìn thấy.
- Xem chi tiết tại setting #5.

---

## 2. Setting 1 — Enable accordions on options

### A. Kỳ vọng Customily (Expected behavior)

**Nguồn:** https://help.customily.com/articles/8410011228-change-options-styles (truy cập 2026-07-16).

> "Enable accordions on options — It will hide each option inside an expandable accordion."

- Khi **ON**: **mỗi option** (mỗi nhóm tùy chọn: Size, Type, Title, Name, Number Of Kids, Kid names…) bị ẩn trong một accordion riêng; buyer chỉ thấy header (label) + chevron, click để expand phần input.
- Khi **OFF**: các option hiển thị đầy đủ (như hiện tại).
- **Mặc định Customily:** `Không công bố`. MakeIt: OFF (`settings.fixture.ts:25`).
- **Edge case:**
  - Accordion chỉ thay đổi **presentation**; conditional logic (option xuất hiện khi option trước hoàn tất) vẫn áp dụng. Option chưa được "mở khoá" bởi conditional logic thì không nên render header accordion cả.
  - Customily không mô tả trạng thái expand mặc định (tất cả collapse / mở option đầu tiên) → `Không công bố`.

### B. Hiện trạng implementation

**File:** `FE-build/src/views/settings/StorefrontPreviewCanvas.options.tsx`
**Reducer:** `FE-build/src/views/settings/StorefrontPreviewCanvas.interactions.ts`

- `options.tsx:271–289` — render **một** accordion đơn `data-testid='option-details-accordion'` ở **cuối** panel, chứa:
  - Button "Option details" + `ChevronDown`, `aria-expanded={demo.accordionOpen}` (line 276 → `TOGGLE_ACCORDION`).
  - Section ẩn (`hidden={!demo.accordionOpen}`) chứa **text tĩnh**: "Accordions change presentation only; required fields remain conditionally gated above."
- `interactions.ts:170` `accordionEnabled = state.enableOptionAccordions`; `:280–281` `TOGGLE_ACCORDION` đảo **một** boolean `accordionOpen`; `:223–224` reconcile collapse khi OFF.
- Các option thật (Select Size, Select Type, Select Title, Enter Name, Number Of Kids, Kid #N Name) **không** bị bọc accordion — luôn fully expanded bất kể setting.

**SAI / THIẾU:**
1. Accordion **không** ẩn từng option. Nó chỉ là 1 accordion trang trí ở cuối với text tĩnh → setting gần như **không có hiệu ứng thị giác** trên các option thật.
2. Trái với Customily ("hide **each** option inside an expandable accordion"), hành vi hiện tại là "thêm 1 accordion rời chứa 1 câu giải thích".
3. Mã test mã hoá hành vi sai: `options.test.tsx` "uses an ARIA accordion without changing prerequisite gating" — khẳng định accordion không ẩn option (`queryByRole textbox 'Enter Name…'` vẫn `toBeInTheDocument`) và chỉ kiểm tra text "presentation only".

### C. Design đích (Target design)

**Khi ON — mỗi option thành accordion riêng:**
- Mỗi nhóm option (theo flow CustomChic) bọc trong 1 accordion: header = label option + chevron; body = control input; mặc định **collapsed** (trừ khuyến nghị mở option đầu tiên để dẫn dắt — **cần chốt product decision**).
- Danh sách nhóm option cần bọc (theo `options.tsx`):
  - `Select Size` (line ~102)
  - `Select Type` (fieldset ~111)
  - `Select Title` (select ~124)
  - `Enter Title` (chỉ khi `titleChoice==='enter-title'`)
  - `Enter Name For Dad/Grandad` (chỉ khi `titleComplete`)
  - `Number Of Kids` + swatch row (chỉ khi `titleComplete && dadNameComplete`)
  - `Kid #N Name` group (chỉ khi `numberOfKids !== null`)
- **Quy tắc conditional + accordion:** option bị ẩn bởi conditional logic → **không render** accordion header (giữ đúng flow thật); option đã "mở khoá" → render accordion header (collapsed). Accordion không thay thế conditional gating.

**Khi OFF:** giữ nguyên render đầy đủ (như hiện tại).

**State / actions mới:**
- Thay `accordionOpen: boolean` (interactions.ts:48) → `accordionOpen: Partial<Record<OptionAccordionId, boolean>>` (per-option).
- Thay `TOGGLE_ACCORDION` (interactions.ts:85, :280–281) → `TOGGLE_OPTION_ACCORDION { optionId }`.
- `reconcileApplicability` (interactions.ts:184, :223–224): khi OFF → collapse tất cả (set `{}`); khi option bị conditional-hide → xoá flag của option đó khỏi map.

**data-testid mới:**
- `option-accordion-{id}` (wrapper), `option-accordion-{id}-header` (button), `option-accordion-{id}-region` (body), `data-accordion-expanded` trên header.
- `{id}` gợi ý: `size`, `type`, `title`, `custom-title`, `dad-name`, `number-of-kids`, `kid-names`.
- **Loại bỏ** `option-details-accordion` (hoặc giữ làm anchor cũ cho backward-compat test → khuyến nghị xoá).

**Buyer-demo transitions:**
- Click header → toggle expand/collapse body tương ứng (chỉ option đã mở khoá).
- Khi setting ON → OFF: reconcile collapse tất cả.
- Khi conditional reveal mở khoá 1 option mới (vd nhập Dad name xong → Number Of Kids xuất hiện): option mới render ở trạng thái collapsed.

### D. Verification checklist

- [ ] Bật "Enable accordions" → mỗi option hiển thị thành accordion (header + chevron, body ẩn).
- [ ] Tắt → tất cả option hiển thị đầy đủ (như hiện tại).
- [ ] Click header của 1 option → expand/collapse **chỉ** body option đó.
- [ ] Option bị conditional-hide (vd trước khi chọn Title) → **không** render accordion header.
- [ ] Option mở khoá sau khi điền điều kiện → render accordion header collapsed.
- [ ] `aria-expanded`/`aria-controls` đúng **per-accordion**.
- [ ] Không còn accordion đơn "Option details" với text tĩnh "presentation only".
- [ ] Mặc định (setting OFF) → `option-details-accordion` không còn; các option đầy đủ.
- [ ] Test cập nhật: bỏ khẳng định "accordion không ẩn option"; thêm test per-option expand/collapse.

---

## 3. Setting 2 — Show scrollbar in options

### A. Kỳ vọng Customily (Expected behavior)

**Nguồn:** https://help.customily.com/articles/8410011228-change-options-styles (truy cập 2026-07-16).

> "Show scrollbar in options — Shows or hides the scrollbar when options are too long. This is only visible on the Modal preview style."

- Chỉ áp dụng khi **Preview style = Modal**.
- Khi **ON** + options **dài** (vượt vùng hiển thị): xuất hiện scrollbar giới hạn chiều cao vùng options.
- Khi **OFF**: không có scrollbar (options full-height; modal/page tự scroll).
- **Mặc định Customily:** `Không công bố`. MakeIt: ON (`settings.fixture.ts:26`).
- **Edge case:**
  - Khi options **ngắn**, dù ON cũng không có scrollbar (chỉ "when options are too long").
  - Non-Modal (Product Page / Show Preview Button): setting **không áp dụng** → buyer thấy options inline, không có thông báo "scroll unavailable" (đó là khái niệm seller, không phải storefront).

### B. Hiện trạng implementation

**File:** `FE-build/src/views/settings/StorefrontPreviewCanvas.options.tsx` · `interactions.ts` · `settings.state.ts`

- `interactions.ts:167–168` `optionsScrollAllowed = previewStyle === 'modal' && showScrollbar && availability.showScrollbar.enabled`. **Gating Modal-only đúng.**
- `settings.state.ts` `deriveAvailability` `showScrollbar.enabled` khi `previewStyle === 'modal'` (đúng).
- `options.tsx:294–297` `useLayoutEffect` khôi phục `scrollTop`.
- `options.tsx:302–305` scroll surface `data-testid='options-scroll-surface'`, `className='max-h-72 overflow-y-auto pr-1'` (cap 288px).
- `options.tsx:316–318` paragraph `options-scroll-unavailable` hiển thị **mọi khi không scrollable**.
- `options.tsx:82` `data-scrollable` trên `options-sample`.

**SAI / THIẾU:**
1. **`options-scroll-unavailable` là text buyer-visible** trong `buyer-storefront-sample` (Gap 0-B). Phá ảo giác storefront. Cần loại bỏ khỏi canvas (chuyển sang panel helper hoặc ẩn visually).
2. **Scrollbar không demo được ở demo state mặc định**: nội dung options ngắn (< 288px) khi `numberOfKids=null` → toggle scrollbar không thấy scrollbar. Seller thấy "setting không hoạt động". (Scrollbar chỉ hiện khi buyer-demo tiến tới nhiều Kid name field, vd 8 kids.)
3. Minor: cap `max-h-72` (288px) cố định — chấp nhận được, nhưng đảm bảo demo có đủ nội dung để tràn.

### C. Design đích (Target design)

- **Modal + scrollbar ON + options dài**: scroll surface với scrollbar (giữ `options-scroll-surface`, `max-h-* overflow-y-auto`).
- **Modal + scrollbar OFF**: options full-height, **không scrollbar**, **không** text "scroll unavailable".
- **Non-Modal**: options inline, **không** text "scroll unavailable" trong canvas. (Thông tin "setting chỉ áp dụng Modal" thuộc **panel settings**, không thuộc canvas buyer — đã có `SETTINGS_COPY.scrollbarUnavailable` ở panel.)
- **Để scrollbar previewable ngay**: chọn 1 trong:
  - (a) **Khuyến nghị:** đảm bảo demo options đủ dài để tràn `max-h` ở trạng thái gần-mặc định (vd render sẵn vài Kid name field, hoặc dùng product demo nhiều option), để seller bật ON là thấy scrollbar ngay; HOẶC
  - (b) Thêm buyer-demo affordance "thêm option / xem danh sách dài"; HOẶC
  - (c) Giữ conditional flow nhưng document rõ "để thấy scrollbar, chọn Number Of Kids = 8".
  - Khuyến nghị (a) để preview "hoạt động ngay" khi toggle.
- Giữ `data-scrollable` (true/false) để test; giữ `RECORD_OPTIONS_SCROLL`.
- **Loại bỏ/ẩn** `options-scroll-unavailable` khỏi canvas (chuyển thành anchor ẩn `aria` hoặc xoá hẳn; thông báo "không áp dụng" chỉ ở panel).

**data-testid:** giữ `options-scroll-surface`, `data-scrollable`. Bỏ/giữ-ẩn `options-scroll-unavailable`.

### D. Verification checklist

- [ ] Modal + scrollbar ON + options dài → scrollbar xuất hiện trong vùng options (scroll được).
- [ ] Modal + scrollbar OFF → không scrollbar; options full-height; **không** text "scroll unavailable" trong canvas.
- [ ] Product Page / Show Preview Button → options inline; **không** text "scroll unavailable" trong canvas.
- [ ] Toggle scrollbar ON ở Modal (demo đủ dài) → seller thấy scrollbar **ngay**.
- [ ] Thông báo "chỉ áp dụng Modal" chỉ ở panel settings, không lọt vào canvas buyer.
- [ ] Test cập nhật: bỏ khẳng định `options-scroll-unavailable` `toBeInTheDocument` trong canvas (`test.tsx:258–259,327–328,342–343`, `options.test.tsx:157–158`).

---

## 4. Setting 3 — Swatch styles

### A. Kỳ vọng Customily (Expected behavior)

**Nguồn:** https://help.customily.com/articles/3833153153-swatch-styles-settings + https://help.customily.com/articles/8410011228-change-options-styles (truy cập 2026-07-16).

> "Personalize how your swatch buttons will look like on your store front end."

| Sub-control | Trích dẫn Customily | Ý nghĩa |
|---|---|---|
| **Shape** | "Changes the shape for your swatches buttons." | Đổi hình dáng swatch (circle/square/rounded). |
| **Size** | "Changes the size of your swatches buttons. Choose 'Custom' to assign size in pixels." | Đổi kích thước; Custom = nhập px. |
| **Selection Color** | "Changes the color for the border when the option is selected. You can choose from the color picker or enter any HEX code of your preference." | **Màu border của swatch đang được chọn** (color picker hoặc HEX). |

- Lưu ý Customily: "If you want to change your swatches even more, you can always change them through CSS."
- **Mặc định Customily:** shape/size/selection color đều `Không công bố`. MakeIt: rounded / medium(32px) / `#171717` (`settings.fixture.ts:27–30`).
- **Edge case:**
  - Custom size: "assign size in pixels"; min/max **`Không công bố`**. MakeIt clamp 16–64 (`settings.state.ts:58–59`).
  - Selection color = **border của swatch được chọn** (không phải fill/background). Fill/ảnh của swatch do seller cấu hình **per-value** trong Option Set (ngoài scope setting này).
  - Setting chỉ áp dụng cho **swatch option type** (Swatch/Dropdown Swatch/Text Swatch).

### B. Hiện trạng implementation

**File:** `FE-build/src/views/settings/StorefrontPreviewCanvas.options.tsx` · `settings.state.ts`

- `options.tsx:35–39` `swatchDimensions`: small=24 / medium=32 / large=40 / custom=`swatchCustomSize`. **Đúng.**
- `options.tsx:41–45` `swatchRadius`: circle=`999px` / rounded=`8px` / square=`0px`. **Đúng.**
- `options.tsx:220–230` swatch được chọn: `data-selection-color`, `borderColor: selected ? swatchSelectionColor : '#e2e8f0'`, `borderWidth: 3`, `backgroundColor: '#e7d8c7'` (fill demo cố định). **Selection color = border — đúng Customily.**
- `options.tsx:183` `data-testid='swatch-row'`, `data-size`, `data-custom-size`.
- `settings.state.ts:58–59` clamp custom 16–64. **Đúng.**
- **Critical:** swatch row chỉ render khi `titleComplete && dadNameComplete` → **không previewable ở demo mặc định** (Gap 0-A).

**SAI / THIẾU:**
1. **Swatch không hiển thị mặc định** → seller đổi shape/size/color thấy **không thay đổi gì**. Helper panel ghi "Preview the selected shape, size, and selection color below" (`settings.fixture.ts` `swatchHelper`) nhưng "below" trống cho đến khi drive demo.
2. Fill swatch `#e7d8c7` cố định (đại diện swatch màu) — chấp nhận được cho demo (fill là per-value, không phải store setting). Không phải gap, nhưng cần ghi rõ selection color ≠ fill.
3. (Cơ chế shape/size/selection-color về mặt tính toán là **đúng** — không cần sửa logic, chỉ cần làm swatch previewable.)

### C. Design đích (Target design)

- **Giữ nguyên cơ chế** shape→border-radius, size→width/height, selection color→border của swatch chọn (đã đúng).
- **Làm swatch previewable ngay** — chọn 1 (cần chốt product decision):
  - (a) **Khuyến nghị:** thêm một **swatch preview sample luôn hiển thị** (vd 1 hàng swatch mẫu "Number Of Kids" độc lập, hoặc 1 block preview riêng `swatch-style-preview`) nằm ngoài conditional flow, để seller thấy shape/size/color thay đổi tức thì; KHOẮC flow thật vẫn giữ cho phần options chính; HOẶC
  - (b) Pre-fill buyer-demo mặc định để swatch xuất hiện (như `renderCanvas` test làm) — đơn giản nhưng làm mất "starting state" thật; HOẶC
  - (c) Giữ conditional + thêm nút "Preview swatches" nhanh.
  - Khuyến nghị (a) vì tách biệt "preview setting" khỏi "flow demo" → cả 2 setting swatch & tooltip previewable ngay mà không phá flow thật.
- **data-testid mới (nếu dùng (a)):** `swatch-style-preview` (block luôn hiển thị), `swatch-style-preview-selected` (swatch chọn trong preview sample). Giữ `swatch-row`, `selected-swatch`, `data-selection-color`, `data-size`, `data-custom-size`.
- Selection color: chỉ swatch được chọn có `data-selection-color` + border color = `swatchSelectionColor`; swatch không chọn border neutral `#e2e8f0` (giữ).
- Custom size: clamp 16–64 (giữ); `data-custom-size` chỉ khi `swatchSize==='custom'`.

### D. Verification checklist

- [ ] Seller đổi Shape → **tất cả** swatch đổi border-radius ngay (circle=`999px`/rounded=`8px`/square=`0px`).
- [ ] Seller đổi Size → swatch đổi width/height (small=24/medium=32/large=40/custom=px) ngay.
- [ ] Seller đổi Selection Color (HEX) → swatch **đang chọn** đổi border color; swatch không chọn giữ border neutral.
- [ ] Swatch **hiển thị mặc định** trong canvas — setting previewable **không cần** drive buyer-demo.
- [ ] `data-selection-color` chỉ xuất hiện trên swatch được chọn.
- [ ] Custom size clamp 16–64; `data-custom-size` chỉ khi `swatchSize==='custom'`.
- [ ] (Nếu dùng preview sample) flow options chính vẫn gate đúng (Number Of Kids chỉ sau Title + Dad name).

---

## 5. Setting 4 — Tooltip type

### A. Kỳ vọng Customily (Expected behavior)

**Nguồn:** https://help.customily.com/articles/5396962073-tooltip-type (truy cập 2026-07-16).

> "Tooltips are a blob of text that appear when you hover over swatch options."
> "By default, tooltips use the value of the option. The value of the option, is what appears as the customers choice in the cart."

3 kiểu:
- **No tooltip:** "Disables the tooltips everywhere on your store."
- **Custom tooltip:** "The value and tooltip of the option can be different from each other." (value và tooltip **khác nhau** — seller đặt tooltip text riêng per value).
- **Value Tooltip:** "Values and tooltips are the same thing. This is the default setting." (value = tooltip).

- **Mặc định Customily: `Công bố` — Value Tooltip.** MakeIt: `'value'` (`settings.fixture.ts:31`). **Khớp.**
- **Edge case (seller-side, KHÔNG thuộc canvas buyer):** Customily ghi — khi chuyển Custom → Value, seller "will be asked if you want to use the text on the value or the on on the tooltip as the text that will be used for both." (gõ đúng nguyên văn nguồn; "on on the" là lỗi đánh máy của bài Customily). Đây là prompt ở **panel settings**, không phải preview canvas.
- **Mobile hover:** Customily mô tả tooltip theo **hover** (desktop). Hành vi touch/mobile **`Không công bố`**. MakeIt thêm "touch help" trên mobile là **extension của MakeIt**, cần ghi rõ không phải spec Customily.

### B. Hiện trạng implementation

**File:** `FE-build/src/views/settings/StorefrontPreviewCanvas.options.tsx` · `interactions.ts`

- `interactions.ts:169` `tooltipAllowed = state.tooltipType !== 'none'`. **Đúng** (none → tắt).
- `options.tsx:69–70` `tooltipVisible = desktop && tooltipAllowed && demo.tooltipSwatch !== null` (trigger hover/focus). **Đúng.**
- `options.tsx:71–74` `tooltipText`: `value` → `Number of kids: ${demo.tooltipSwatch}`; `custom` → `'Number of kids'` (static).
- `options.tsx:88–100` tooltip render **ở đầu panel** (cạnh "Personalize your pillow"), **không** gần swatch đang hover.
- `options.tsx:201` `aria-describedby={tooltipVisible && focused ? TOOLTIP_ID : undefined}` — liên kết radio → tooltip (accessible).
- `options.tsx:75, 237–241` mobile `touchHelpVisible` → `swatch-touch-help` "Number of kids: {touchHelpSwatch}" (MakeIt extension).
- `interactions.ts:269–273` `FOCUS_SWATCH`/`BLUR_SWATCH` đặt/xoá `tooltipSwatch`; `:216–219` reconcile clear khi `none`.
- **Critical:** swatch chỉ render sau conditional reveal → tooltip cũng **không previewable** mặc định (Gap 0-A).

**SAI / THIẾU:**
1. **Custom tooltip hiển thị text tĩnh "Number of kids"** giống nhau cho mọi swatch → **không** thể hiện "value and tooltip can be different". Custom tooltip cần text **khác** value, **per-swatch** (seller định nghĩa riêng). Hiện không có fixture custom tooltip per-swatch.
2. **Tooltip đặt ở đầu panel**, xa swatch hover → trái Customily ("appear when you hover over swatch options" — gần swatch). Về accessibility OK (`aria-describedby`), nhưng **visual** không trung thành.
3. Swatch không hiển thị mặc định → tooltip không previewable.
4. (Minor) Value tooltip "Number of kids: 3" thêm label option; theo Customily "value" = giá trị xuất hiện trong cart. Cho demo, value = số kid. Có thể giữ "Number of kids: 3" hoặc tinh chỉnh chỉ value — chấp nhận được, ghi nhận.

### C. Design đích (Target design)

- **No tooltip:** không render tooltip. (giữ)
- **Value tooltip:** tooltip = **value** của swatch (giá trị xuất hiện trong cart). Demo: value = số kid. Giữ "Number of kids: N" hoặc hiển thị đúng "cart value".
- **Custom tooltip:** tooltip = **custom text per-swatch**, **khác** value. Cần fixture map mỗi swatch → custom tooltip text (vd: 1 → "1 child", 2 → "2 children", … hoặc mô tả). Mục tiêu: seller thấy rõ custom ≠ value.
- **Vị trí tooltip:** render **gần swatch đang hover/focus** (vd ngay dưới/above swatch row, anchored theo swatch) thay vì đầu panel. Giữ `aria-describedby`.
- **Mobile:** giữ touch-help nhưng **ghi nhãn** đây là extension MakeIt (Customily `Không công bố` mobile).
- **Edge case Custom→Value prompt:** thuộc **panel settings** (seller-side), **không** vẽ trong canvas buyer. Nếu panel chưa có, thêm prompt ở panel (ngoài scope canvas nhưng cần note).
- **Previewable:** dùng swatch preview sample (như setting 3 option (a)) để tooltip previewable ngay; HOẶC pre-fill demo.

**data-testid:** giữ `swatch-tooltip` + `data-tooltip={type}`. Thêm `data-swatch-value` và `data-swatch-custom-tooltip` per-swatch để test khẳng định value ≠ custom.

**Buyer-demo:** thêm fixture custom tooltip per-swatch (trong `SettingsState`? Không — tooltip text là per-value, nên đặt ở demo fixture hoặc map hằng số trong `options.tsx`). `FOCUS_SWATCH`/`BLUR_SWATCH` giữ.

### D. Verification checklist

- [ ] `tooltipType='none'` → không có tooltip.
- [ ] `tooltipType='value'` → tooltip hiển thị **value** của swatch khi hover/focus.
- [ ] `tooltipType='custom'` → tooltip hiển thị **custom text khác value**, **theo từng swatch** (không phải text tĩnh giống nhau).
- [ ] Tooltip xuất hiện **gần swatch đang hover**, không phải đầu panel.
- [ ] Tooltip previewable mặc định (không cần drive demo) — nhờ swatch preview sample.
- [ ] Mobile: touch-help hiển thị; ghi rõ là extension MakeIt (Customily `Không công bố` mobile).
- [ ] `aria-describedby` liên kết swatch ↔ tooltip đúng.
- [ ] (Panel) Chuyển Custom → Value có prompt chọn giữ text value hay tooltip — nếu panel chưa có, tạo task riêng.
- [ ] Test cập nhật: bỏ/đổi test "custom tooltip = 'Number of kids' tĩnh"; thêm test custom ≠ value per-swatch.

---

## 6. Setting 5 — Move Customily options / Options placement

### A. Kỳ vọng Customily (Expected behavior)

**Nguồn:** https://help.customily.com/articles/6051090865-move-customily-options-setting (truy cập 2026-07-16).

> "In general, Customily options should be positioned before the 'Add to Cart' button."
> "All you need is the selector of the element that will serve as a guide to position the options as you prefer (Auto, Inside, Before, After)."

- **Cách hoạt động:** seller chọn vị trí (`Auto` / `Inside` / `Before` / `After`) + nhập **CSS selector** của element "guide"; options được đặt **Inside/Before/After** element guide đó. `Auto` = vị trí mặc định (trước Add to Cart).
- Hướng dẫn inspect: class `.`prefix, id `#`prefix. Bước: chọn position → nhập selector → Save.
- **Mặc định Customily:** `Không công bố` rõ "Auto là default", nhưng khuyến nghị rõ "trước Add to Cart" (= Auto). MakeIt: `'auto'`, selector `''` (`settings.fixture.ts:32–33`).
- **Edge case:**
  - Selector không hợp lệ / element không tồn tại → Customily `Không công bố` fallback rõ ràng; MakeIt spec: fallback Auto (`settings.fixture.ts` `placementSelectorHelper`: "Invalid or missing elements fall back to Auto.").
  - Chỉ có ý nghĩa khi options render **trên product page** (Product Page Preview). Với Modal, options nằm trong modal — placement ít liên quan (canvas demo vẫn render options trong modal).

### B. Hiện trạng implementation

**File:** `FE-build/src/views/settings/StorefrontPreviewCanvas.options.tsx` (OptionsPlacement) · `StorefrontPreviewCanvas.tsx` (composition)

- `options.tsx:328` `knownTargets = ['#product-title', '#product-form', '#add-to-cart']` (list cứng).
- `options.tsx:330–331` `validTarget` / `effectivePlacement` — fallback Auto nếu selector không trong `knownTargets`.
- `options.tsx:332–337` `annotation`: "Modeled target: X" hoặc `Target "X" is unavailable; falling back to Auto.`
- `options.tsx:338–352` `OptionsPlacement` render annotation + `OptionsSample` **luôn cùng vị trí DOM**.
- `StorefrontPreviewCanvas.tsx:271` `optionsPlacement` const; `:341` `product-form-target`; `:343` `previewStyle !== 'modal' && optionsPlacement` (options inline sau `productDetails`, trước `ActionHandoffRegion`/Add to Cart cho non-Modal); `:312` `entry-product-form-target` (Modal).
- **Canvas KHÔNG có** element với `id="product-title"/"product-form"/"add-to-cart"` — chỉ có `data-testid` anchor (`product-form-target`, `preview-add-to-cart`). Selector "Modeled target: #product-form" không khớp element thật nhìn thấy.

**SAI / THIẾU:**
1. **Options KHÔNG dịch chuyển vật lý** — preview chỉ thêm text annotation. Seller thấy "Modeled target: #product-form" nhưng options vẫn ở đúng chỗ cũ → setting "không có hiệu ứng thị giác". Đây là gap lớn nhất của nhóm này.
2. `knownTargets` tham chiếu selector (`#product-title`, `#product-form`, `#add-to-cart`) **không tồn tại** dưới dạng element thật trong canvas → annotation trỏ vào hư không.
3. `Auto` hiện trùng với layout mặc định (options trước Add to Cart) → **đúng** vô tình. Nhưng `Before/After/Inside` không thay đổi gì.
4. Annotation "Target X is unavailable; falling back to Auto" là text **buyer-visible** trong canvas (tương tự Gap 0-B) — nên là notice seller-side.

### C. Design đích (Target design)

**Canvas cần render anchor thật** cho guide targets, và **reorder vật lý** options theo placement:
- Thêm 3 anchor element có `id` thật (hoặc map selector → anchor) trong canvas product page:
  - `id="product-title"` (heading sản phẩm),
  - `id="product-form"` (form chứa details/options),
  - `id="add-to-cart"` (button Add to Cart).
- **Auto:** options trước Add to Cart (layout hiện tại — đúng). Không annotation.
- **Before + selector:** options render **trước** element guide (vd `before #product-title` → options trên title).
- **After + selector:** options render **sau** element guide (vd `after #add-to-cart` → options dưới Add to Cart).
- **Inside + selector:** options render **bên trong** element guide (vd `inside #product-form`).
- Preview phải **reorder DOM** options tương ứng để seller thấy options "di chuyển".
- **Selector không hợp lệ/thiếu:** fallback Auto (options trước Add to Cart) + notice **seller-side** (panel hoặc overlay mảnh, không phải buyer storefront text).
- Giữ `data-placement`, `data-requested-placement` cho test. Annotation có thể giữ làm dev-overlay mảnh (badge "Modeled: #x") nhưng không được giống nội dung storefront.
- **Modal:** placement ít liên quan (options trong modal) — giữ options trong modal; không cần reorder. Ghi rõ placement áp dụng product-page layout.

**data-testid mới:** `guide-product-title`, `guide-product-form`, `guide-add-to-cart` (anchor). Giữ `options-placement`. Có thể thêm `data-options-position` mô tả vị trí tương đối để test.

**Buyer-demo:** không cần action mới (placement là quyết định layout, không phải buyer action). Composition trong `StorefrontPreviewCanvas.tsx:337–360` (`productContent`) phải reorder theo `optionsPlacement` + selector.

**Cần chốt:** giới hạn preview ở 3 anchor mô phỏng (product-title/product-form/add-to-cart) cho frontend-only demo; selector free-text map vào 3 anchor này, ngoài tập → fallback Auto.

### D. Verification checklist

- [ ] `Auto` → options nằm **trước** Add to Cart (mặc định).
- [ ] `Before #product-title` → options xuất hiện **trước** product title.
- [ ] `After #add-to-cart` → options xuất hiện **sau** Add to Cart button.
- [ ] `Inside #product-form` → options nằm **bên trong** product form.
- [ ] Canvas có anchor thật cho 3 selector (`product-title`/`product-form`/`add-to-cart`).
- [ ] Selector không hợp lệ/thiếu → fallback Auto + notice **seller-side** (không lọt canvas buyer).
- [ ] `data-placement`/`data-requested-placement` đúng; options "di chuyển" thị giác khi đổi placement.
- [ ] Modal: placement không reorder options trong modal (ghi rõ).
- [ ] Test cập nhật: thêm test assert **vị trí tương đối** options vs anchor; bỏ test chỉ kiểm annotation text (`test.tsx:991–1064`, `options.test.tsx:175–192`).

---

## 7. Bảng tổng hợp khoảng cách (Gaps summary)

| # | Setting | Gap chính | Mức | Hành động chính |
|---|---|---|---|---|
| 0-A | (cắt ngang) | Swatch/Tooltip không previewable mặc định (swatch gate sau Title+Dad name) | **Cao** | Thêm swatch preview sample luôn hiển thị HOẶC pre-fill demo |
| 0-B | (cắt ngang) | `options-scroll-unavailable` text buyer-visible trong canvas | Trung bình | Xoá/ẩn khỏi canvas; chuyển notice sang panel |
| 1 | Accordions | Accordion đơn trang trí, không ẩn từng option | **Cao** | Bọc mỗi option thành accordion riêng; per-option state |
| 2 | Scrollbar | Text buyer-visible + không demo được mặc định (options ngắn) | Trung bình | Bỏ text; đảm bảo demo đủ dài để tràn |
| 3 | Swatch styles | Không previewable mặc định (cơ chế shape/size/color đã đúng) | **Cao** (do 0-A) | Giữ cơ chế; thêm preview sample |
| 4 | Tooltip type | Custom tooltip text tĩnh (không ≠ value); tooltip xa swatch; không previewable | **Cao** | Custom tooltip per-swatch; tooltip gần swatch; preview sample |
| 5 | Move options | Chỉ annotation, không dịch chuyển vật lý; selector không khớp anchor | **Cao** | Thêm anchor thật; reorder DOM theo placement |

**Mức độ ưu tiên đề xuất:** 0-A → 1 (accordions) → 5 (move) → 4 (tooltip) → 2 (scrollbar) → 3 (swatch, phần lớn chỉ phụ thuộc 0-A). Test suite cần cập nhật song song (đang mã hoá nhiều hành vi sai).

---

## 8. Phụ lục nguồn

### 8.1. Nguồn Customily Help Center (truy cập 2026-07-16, HTTP 200, Pylon KB)

| # | Bài | URL | Trích dẫn chính |
|---|---|---|---|
| 1 | Change options styles | https://help.customily.com/articles/8410011228-change-options-styles | "Enable accordions on options — It will hide each option inside an expandable accordion." · "Show scrollbar in options — Shows or hides the scrollbar when options are too long. This is only visible on the Modal preview style." · "Swatch styles — Change the size and shape of the swatches, and the color of the selected swatch." |
| 2 | Swatch styles settings | https://help.customily.com/articles/3833153153-swatch-styles-settings | "Shape — Changes the shape for your swatches buttons." · "Size — Changes the size of your swatches buttons. Choose 'Custom' to assign size in pixels." · "Selection Color — Changes the color for the border when the option is selected." |
| 3 | Tooltip type | https://help.customily.com/articles/5396962073-tooltip-type | "Tooltips are a blob of text that appear when you hover over swatch options." · "Value Tooltip — Values and tooltips are the same thing. This is the default setting." · "Custom tooltip — The value and tooltip of the option can be different from each other." |
| 4 | Move Customily Options Setting | https://help.customily.com/articles/6051090865-move-customily-options-setting | "Customily options should be positioned before the 'Add to Cart' button." · "the selector of the element that will serve as a guide to position the options as you prefer (Auto, Inside, Before, After)." |

### 8.2. Nguồn nội bộ (code + spec)

| File | Vai trò |
|---|---|
| `DISCOVERY/settings/research/SETTING.md` §4.1.6–§4.1.7, Phụ lục A | Spec MakeIt + URL Customily |
| `DISCOVERY/settings/research/RESEARCH-customily-personalize-option-settings.md` §5.4, §9 | Research Option Type + chú giải mặc định |
| `FE-build/src/views/settings/settings.types.ts` | Type definitions (5 setting) |
| `FE-build/src/views/settings/settings.fixture.ts:25–33,108–116` | Mặc định + scope |
| `FE-build/src/views/settings/settings.state.ts:58–59` | Clamp swatch custom size |
| `FE-build/src/views/settings/StorefrontPreviewCanvas.options.tsx` | Options panel render (swatch/tooltip/accordion/scroll/placement) |
| `FE-build/src/views/settings/StorefrontPreviewCanvas.interactions.ts` | Buyer-demo reducer + applicability |
| `FE-build/src/views/settings/StorefrontPreviewCanvas.tsx:271–360` | Canvas composition (placement, product-form-target) |
| `FE-build/src/views/settings/__tests__/StorefrontPreviewCanvas.test.tsx` + `options.test.tsx` | Test đang mã hoá một số gap (cần cập nhật) |

### 8.3. Ghi chú mức độ tin cậy

- Trích dẫn Customily: **High** — nguyên văn từ bài Help Center chính thức, truy cập trực tiếp 2026-07-16.
- Mặc định: **High** khi Customily phát biểu rõ (Tooltip = Value); **`Không công bố`** cho phần còn lại (accordions/scrollbar/swatch defaults) — không phỏng đoán.
- Hành vi mobile tooltip: Customily `Không công bố`; phần touch-help là extension MakeIt.
- Mô tả "current implementation" + line numbers: **High** — đọc trực tiếp source + grep line-number chính xác (truy cập 2026-07-16). Nếu source đổi sau ngày này, re-verify line numbers.