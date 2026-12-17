# MakeIt — Setting Specs

> **Last updated:** 2026-06-05 | **Version:** 2.1
> **Status:** Draft — sẵn sàng cho Design / BA / Dev review
> **Maintained by:** PO

---

## 1. Tổng quan tính năng

### 1.1. Setting là gì?

`Setting` là khu vực quản lý tập trung các cấu hình cấp **store-level** cho storefront widget, hệ thống sinh printfiles, giao diện người dùng, tích hợp, và các hành vi nâng cao của MakeIt app.

Tính năng này giúp seller:

- Kiểm soát Preview Behavior (cách buyer tương tác với preview: cart preview, style, sticky, zoom, upload ảnh) và Widget Appearance (swatch, tooltip, button styles) để khớp với thương hiệu store.
- Cấu hình format, DPI, bleed, màu sắc cho printfiles — Printfile Output
- Kết nối POD providers và nền tảng thương mại điện tử.
- Tùy chỉnh nâng cao bằng CSS, JavaScript và cấu hình theme.

### 1.2. Tính năng này giúp ai, trong bối cảnh nào?

**Người dùng chính**

- **Seller / Store Owner** — Thiết lập trải nghiệm personalization cho buyer và output vận hành.
- **Fulfillment / Operations staff** — Cấu hình thông số printfile để khớp với yêu cầu đối tác in.
- **Developer / Power-user Seller** — Inject CSS, JS, hoặc tối ưu performance load script.
- **Support team** — Hỗ trợ seller troubleshooting dựa vào cấu hình settings.

**Bối cảnh sử dụng**

Sau khi cài đặt MakeIt app và tạo campaign, seller cần thiết lập các hành vi mặc định cấp store:

- Widget hiển thị preview như thế nào, có cho zoom không, có sticky không.
- File in xuất ra format gì, DPI bao nhiêu, có bleed không.
- Giao diện button và swatch có khớp với brand theme không.
- App kết nối với POD provider nào, platform nào.
- Developer có muốn inject CSS/JS hoặc optimize load không.

Các setting này có giá trị mặc định hợp lý, seller chỉ cần vào chỉnh khi cần khác biệt.

### 1.3. Giá trị tính năng mang lại

**Đối với seller**

- Một nơi duy nhất để kiểm soát toàn bộ hành vi widget và output vận hành.
- Giảm thao tác lặp: setting cấp store làm default cho mọi campaign.
- Chủ động tinh chỉnh trải nghiệm buyer mà không cần sửa theme code.
- Printfile output đúng chuẩn fulfillment, giảm lỗi và support.

**Đối với business**

- Tăng tỉ lệ cài đặt hoàn chỉnh (seller có đủ config để campaign chạy tốt).
- Giảm support tickets liên quan đến cấu hình widget/output.
- Tạo differentiation: so với đối thủ, MakeIt có settings chi tiết và linh hoạt hơn.
- Enable power-user features (CSS, JS, performance) mà không ảnh hưởng mass users.

### 1.4. Scope triển khai

**Trong phạm vi**

- 4 nhóm settings: Storefront Appearance, Printfile Output, Integrations, Developer Settings.
- Mỗi setting có giá trị mặc định hợp lý, hoạt động ngay khi app installed.
- Scope policy: `Store default`, `Campaign override allowed`, `Store guardrail`.
- Dependency map rõ ràng giữa các settings.
- UI Settings dashboard trong MakeIt app.
- Lưu và áp dụng settings vào storefront widget và backend pipeline.

**Ngoài phạm vi**

- Theme code injection tự động — một số settings yêu cầu seller thêm theme code thủ công.
- A/B testing settings.
- Permission matrix cho multiple staff accounts (v1: store owner là người duy nhất config).
- Analytics dashboard về hiệu suất settings (ví dụ: preview style nào có conversion cao hơn).
- Migration tool từ Customily settings sang MakeIt settings.

---

## 2. Problem space

### 2.1. Vấn đề hiện tại

**Bối cảnh:**
MakeIt hoạt động trong hệ sinh thái Print-On-Demand trên Shopify. Khi seller tạo campaign với artwork, họ cần kiểm soát cách widget hiển thị trên storefront, cách printfiles được xuất ra, và cách tích hợp với hệ thống fulfillment.

**Các vấn đề chính:**

1. **Thiếu kiểm soát tập trung:** Nếu không có store-level settings, mỗi campaign phải tự cấu hình riêng — dẫn đến không nhất quán, mất thời gian, khó maintain.

2. **Output printfile không linh hoạt:** Fulfillment partners khác nhau yêu cầu format (PNG/JPG/PDF), DPI, bleed, color profile khác nhau. Nếu output cứng, seller phải convert thủ công hoặc fail production.

3. **Trải nghiệm widget tĩnh:** Seller không thể chỉnh preview style, zoom, sticky behavior, swatch styles, button colors — dẫn đến widget trông "lạc quẻ" so với brand theme, giảm trust.

4. **Rào cản kỹ thuật:** Power-user cần inject CSS/JS nhưng không có escape hatch an toàn. Performance optimization cần can thiệp theme code.

**Rủi ro nếu không giải quyết:**

- Seller bỏ app vì không đáp ứng được yêu cầu fulfillment partner.
- Buyer drop-off vì preview không đủ tốt hoặc widget không khớp theme.
- Support team quá tải vì seller không tự config được output.
- Không thu hút được power-user segment.

### 2.2. Personas liên quan

**Seller / Store Owner**

- **Vai trò / trách nhiệm:** Quản lý store Shopify, tạo campaign, đảm bảo buyer có trải nghiệm tốt và fulfillment chạy trơn tru.
- **Pain point chính:** Không có nhiều thời gian config từng campaign; cần settings mặc định thông minh; dễ bối rối với thuật ngữ kỹ thuật (DPI, color profile, bleed).
- **Điều cần đạt được:** Thiết lập app nhanh, campaign chạy ngay, buyer hài lòng, không phát sinh lỗi vận hành.

**Fulfillment / Operations Staff**

- **Vai trò / trách nhiệm:** Đảm bảo printfiles đúng chuẩn đối tác in.
- **Pain point chính:** Printfile sai format/DPI/dung lượng → reject từ POD provider → delay đơn hàng.
- **Điều cần đạt được:** Kiểm soát chính xác output printfile, bleed, trim marks, color profile.

**Developer / Power-user Seller**

- **Vai trò / trách nhiệm:** Tinh chỉnh storefront để đạt hiệu suất và thẩm mỹ tối ưu.
- **Pain point chính:** Preset settings không đủ; cần CSS/JS injection và performance tuning.
- **Điều cần đạt được:** Escape hatch an toàn để custom widget behavior và style.

**Support Team**

- **Vai trò / trách nhiệm:** Hỗ trợ seller troubleshooting.
- **Pain point chính:** Seller không biết setting nào đang bật/tắt → khó debug.
- **Điều cần đạt được:** Visibility vào trạng thái settings của store để hỗ trợ nhanh.

### 2.3. JTBD, User Goal và User Story

#### JTBD-01 — "Customize cách buyer tương tác với widget personalization và giao diện widget để khớp với thương hiệu store"

> Khi tôi đang thiết lập campaign personalization, tôi muốn kiểm soát cách buyer nhìn thấy và tương tác với preview trên storefront cũng như giao diện widget (swatch, tooltip, buttons), để buyer tự tin tùy chỉnh và đặt hàng mà không cần hỗ trợ thêm.

**User goals**

- Buyer thấy preview sản phẩm customize trong cart trước khi checkout.
- Buyer chọn được chế độ xem preview phù hợp với sản phẩm (modal, inline, button).
- Preview luôn visible khi buyer scroll trên form dài.
- Buyer có thể zoom vào chi tiết sản phẩm để kiểm tra chất lượng.
- Upload ảnh hoạt động predictably — không gây nhầm lẫn replace vs composite.
- Swatch hiển thị đúng hình dạng, kích thước, màu sắc theo brand.
- Tooltip giúp buyer hiểu value của swatch khi hover.
- Widget options hiển thị gọn gàng, có accordion khi cần.
- Các button (Personalize, Preview, Share) có style khớp với theme.

**User stories**

- Là seller, tôi muốn buyers thấy preview sản phẩm customize trong cart, để họ tự tin trước khi checkout.
- Là seller, tôi muốn chọn kiểu preview phù hợp với sản phẩm và layout storefront (modal, inline, hoặc button), để tối ưu trải nghiệm.
- Là seller, tôi muốn preview luôn hiển thị khi buyer scroll xuống form dài, để buyer không mất ngữ cảnh.
- Là seller, tôi muốn buyer có thể zoom vào chi tiết preview, để họ kiểm tra kỹ trước khi mua.
- Là seller, tôi muốn ảnh upload của buyer xử lý nhất quán (thay thế hoặc ghép), để tránh nhầm lẫn.
- Là seller, tôi muốn control hình dạng, kích thước, màu chọn của swatch, để khớp với brand presentation.
- Là seller, tôi muốn tooltip hiển thị đúng nội dung (value hoặc custom), để buyer biết họ đang chọn gì.
- Là seller, tôi muốn gom options dài thành accordion, để widget không bị quá tải trên mobile.
- Là seller, tôi muốn style Personalize/Preview/Share buttons, để widget trông seamless với theme.

#### JTBD-02 — "Cấu hình output file in cho fulfillment"

> Khi tôi chuẩn bị sản xuất, tôi muốn chọn đúng định dạng và thông số printfile phù hợp với fulfillment partner, để file in không bị reject và quy trình sản xuất diễn ra trơn tru.

**User goals**

- Chọn format printfile phù hợp yêu cầu POD provider (PNG, PDF, EPS, AI, etc.).
- Đặt DPI baseline đảm bảo chất lượng in.
- Thêm bleed và trim marks khi cần.
- Chọn color profile phù hợp (sRGB cho web, CMYK cho in).

**User stories**

- Là seller, tôi muốn chọn định dạng file in phù hợp với fulfillment partner, để không cần convert thủ công.
- Là seller, tôi muốn đặt DPI mặc định cho printfile, để output có chất lượng ổn định giữa các campaign.
- Là seller, tôi muốn thêm bleed và trim marks khi POD provider yêu cầu, để file in đúng chuẩn sản xuất.
- Là seller, tôi muốn chọn color profile cho output in, để tránh chênh lệch màu giữa preview và sản phẩm thực tế.

#### JTBD-03 — "Kết nối POD providers và nền tảng thương mại điện tử"

> Khi tôi muốn tự động hóa fulfillment, tôi muốn kết nối MakeIt với POD provider và nền tảng e-commerce của tôi, để đơn hàng được xử lý tự động từ A đến Z.

**User goals**

- Kết nối và cấu hình POD provider.
- Kết nối nền tảng thương mại điện tử.
- Tích hợp tự động cho các platform được hỗ trợ.

**User stories**

- Là seller, tôi muốn kết nối MakeIt với POD provider của tôi, để printfiles được gửi thẳng cho họ.
- Là seller, tôi muốn biết platform nào được hỗ trợ tích hợp tự động, để chọn đúng nền tảng.

#### JTBD-04 — "Tùy chỉnh nâng cao bằng CSS, JavaScript và cấu hình theme"

> Khi preset settings không đáp ứng nhu cầu, tôi muốn inject CSS/JS hoặc tối ưu cách load script, để custom widget behavior và performance mà không cần modify theme code phức tạp.

**User goals**

- Inject custom CSS để override widget styles.
- Inject custom JavaScript để thêm behavior mới.
- Load scripts từ theme để cải thiện performance.

**User stories**

- Là developer/power-user, tôi muốn inject CSS để kiểm soát chính xác giao diện widget ngoài preset styles.
- Là developer/power-user, tôi muốn inject JavaScript để thêm interaction không có sẵn.
- Là seller, tôi muốn script load từ theme để widget render nhanh hơn.

### 2.4. Các lo lắng chính của user

- **"Tôi sợ làm sai setting sẽ làm hỏng storefront của tôi."** — Đặc biệt với CSS/JS và Move Customily Options. Cần preview/sandbox và fallback an toàn.
- **"Tôi không hiểu thuật ngữ kỹ thuật (DPI, bleed, color profile, composite)."** — Cần helper text rõ ràng, context-aware, không dùng jargon không cần thiết.
- **"Tôi không biết setting nào ảnh hưởng đến cái gì."** — Cần dependency map trực quan và biểu thị rõ setting A ảnh hưởng B.
- **"Tôi không biết mặc định của setting là gì."** — Mỗi setting cần hiển thị default value rõ ràng.

---

## 3. Solution space

### 3.1. Solution concept

**Setting** là một **Settings Dashboard** trong MakeIt app (Shopify Embedded), tổ chức thành 4 tab tương ứng với 4 nhóm chức năng.

Cơ chế hoạt động:

1. **Store-level defaults:** Mỗi setting có giá trị mặc định hợp lý, active ngay khi app installed. Seller chỉ cần vào chỉnh nếu muốn thay đổi.
2. **Scope policy:** Ba mức áp dụng — `Store default` (campaign override được), `Campaign override allowed` (campaign có thể ghi đè), `Store guardrail` (chỉ store set, campaign không override).
3. **Dependency management:** Setting A vô hiệu hoá hoặc ẩn nếu setting B chưa bật hoặc không ở đúng mode — giảm config sai.
4. **Real-time apply:** Settings được áp dụng ngay lên storefront widget (phía buyer) và backend pipeline (phía printfiles) mà không cần redeploy.
5. **Safe escape hatches:** Custom CSS/JS có sandbox, warning, và syntax validation để power-user có thể custom an toàn.

### 3.2. Logic nghiệp vụ & policy

#### Scope Policy

| Scope | Ý nghĩa | Store ảnh hưởng | Campaign override |
|-------|---------|:----------------:|:-----------------:|
| **Store default** | Giá trị mặc định ở store level, campaign có thể override | ✅ Set default | ✅ Override allowed |
| **Campaign override allowed** | Store set default, campaign có thể ghi đè giá trị | ✅ Set default | ✅ Override allowed, trong guardrail bounds |
| **Store guardrail** | Chỉ store mới set được, campaign không override. Thường là policy/giới hạn cứng | ✅ Set value | ❌ Cannot override |

#### Dependency Rules

- Nếu setting A depends on setting B, thì khi B ở trạng thái không hỗ trợ, A sẽ bị disable hoặc ẩn.
- Khi A bị disable do dependency, UI hiển thị lý do rõ ràng (ví dụ: "Show scrollbar chỉ áp dụng cho Modal Preview — hãy chọn Preview Style là Modal Preview trước").
- Khi seller thay đổi B (upstream), A có thể bị ảnh hưởng — cần cảnh báo trước khi apply.

#### Default Value Behavior

- Nếu seller không cấu hình setting (lần đầu vào settings), hệ thống dùng giá trị mặc định.
- Mỗi setting hiển thị giá trị hiện tại và có badge "Default" nếu đang dùng default.
- Khi seller reset setting, trở về default.

### 3.3. IA (Information Architecture)

```
SETTING
│
├── 1. STOREFRONT APPEARANCE
│   JTBD: "Customize cách buyer tương tác với widget personalization và giao diện widget để khớp với thương hiệu store"
│   │
│   ├── Preview Behavior
│   │   ├── Cart preview
│   │   ├── Preview style
│   │   ├── Sticky preview
│   │   ├── Zoom mode
│   │   └── Image upload conflict resolution
│   │
│   └── Widget Appearance
│       ├── Option Display
│       │   ├── Enable accordions on options
│       │   ├── Show scrollbar in options
│       │   └── Swatch styles
│       ├── Tooltip & Placement
│       │   ├── Tooltip type
│       │   └── Move Customily options
│       └── Button Styles
│           ├── Personalize button
│           ├── Preview your personalization button
│           └── Share button
│
├── 2. PRINTFILE OUTPUT
│   JTBD: "Cấu hình output printfile cho fulfillment"
│   ├── Printfile format
│   ├── Printfile DPI
│   ├── Bleed & Trim marks
│   └── Color profile
│
├── 3. INTEGRATIONS
│   JTBD: "Kết nối POD providers và nền tảng thương mại điện tử"
│   ├── POD Providers (21 providers)
│   └── E-commerce Platforms (9 platforms)
│
└── 4. DEVELOPER
    JTBD: "Tùy chỉnh nâng cao bằng CSS, JavaScript và cấu hình theme"
    ├── Custom CSS
    ├── Custom JavaScript
    └── Load scripts from store's theme
```

#### Secondary entry points

- **Campaign Editor:** Một số settings có campaign override — seller thấy scope badge và có thể override trong campaign detail.
- **Widget trực tiếp:** CSS/JS settings ảnh hưởng trực tiếp storefront widget rendering.

### 3.4. IA matching với JTBD và User Goal

| IA node | Phục vụ JTBD | User goal chính | User story liên quan |
|---------|--------------|-----------------|----------------------|
| **Storefront Appearance** | JTBD-01 | Buyer thấy preview; chọn chế độ xem; sticky khi scroll; zoom; upload nhất quán; swatch theo brand; tooltip rõ ràng; accordion gọn; buttons seamless | Buyer thấy preview trong cart; chọn preview style; sticky; zoom; upload xử lý predictably; swatch shape/size/color; tooltip đúng nội dung; accordion; style buttons |
| **Printfile Output** | JTBD-02 | Chọn format; set DPI; bleed/trim; color profile | Chọn format; set DPI; bleed/trim; color profile |
| **Integrations** | JTBD-03 | Kết nối POD provider; kết nối e-commerce platform | Kết nối POD provider; biết platform nào supported |
| **Developer** | JTBD-04 | Inject CSS; inject JS; load từ theme | Inject CSS; inject JS; load script từ theme |

### 3.5. Dependencies

- **Shopify platform features:** Cart attributes (line item properties), order metafields, theme app blocks.
- **MakeIt core services:** Preview rendering engine, printfile generation pipeline, widget runtime.
- **POD provider APIs:** 21 provider integrations (mỗi provider có API key riêng).
- **E-commerce platform APIs:** Shopify, Etsy, WooCommerce, BigCommerce, v.v.
- **Storefront theme:** Một số settings yêu cầu theme code edit hoặc app block.

### 3.6. Product decisions đã chốt cho phase này

1. **4-module layout:** Chia settings thành 4 module theo chức năng, không gộp.
2. **Scope policy 3 mức:** `Store default`, `Campaign override allowed`, `Store guardrail` — minh bạch về phạm vi ảnh hưởng.
3. **Default values hợp lý:** Mỗi setting có giá trị mặc định phù hợp đa số use case (ví dụ: Preview = Modal, Printfile = PNG 300 DPI, Zoom = No Zoom).
4. **Dependency enforcement:** Setting bị ảnh hưởng bởi setting khác sẽ tự động disable với helper text rõ ràng.
5. **Toggle pattern cho button styles:** Dùng "toggle + expand" — tắt thì inherit theme, bật thì custom 6 controls.
6. **Campaign override visible:** Settings cho phép override hiển thị scope badge trong campaign editor.

### 3.7. Open questions

- **Data migration từ Customily:** Seller từ Customily có settings cũ — có cần migration tool để import sang MakeIt không?
- **Permission model:** V1 chỉ store owner config. V2 có cần phân quyền cho staff account không?
- **Analytics:** Có cần tracking setting usage để biết setting nào ít dùng (có thể ẩn hoặc merge)?
- **Testing / Preview mode:** Seller có cần preview widget với setting mới trước khi apply không?
- **Reset to defaults:** Có cần nút "Reset all to defaults" không?

---

## 4. Breakdown details

### 4.1. Storefront Appearance

**Mục tiêu:** Nhóm settings này kiểm soát Preview Behavior (cách buyer nhìn thấy và tương tác với preview) và Widget Appearance (giao diện swatch, tooltip, button styles) — tất cả gói gọn trong Storefront Appearance.

#### 4.1.1. Cart preview

| Thuộc tính | Mô tả |
|------------|-------|
| **User goal** | Buyer thấy preview sản phẩm customize trong cart |
| **Chức năng** | Hiển thị thumbnail preview và summary các customization chính trong cart item |
| **Scope** | `Store default` |
| **UI control** | Toggle ON/OFF |
| **Default** | ON |
| **Dependencies** | Phụ thuộc preview data từ widget, có thể render lại ở cart context |
| **States** | ON: cart item hiển thị thumbnail + summary. OFF: cart item chỉ hiển thị text options |
| **Edge case** | Preview unavailable → fallback về title + option summary |

#### 4.1.2. Preview style

| Thuộc tính | Mô tả |
|------------|-------|
| **User goal** | Chọn cách buyer thấy preview trong quá trình personalize |
| **Chức năng** | 3 mode: `Modal Preview` (default), `Product Page Preview`, `Show Preview Button` |
| **Scope** | `Store default` |
| **UI control** | Radio cards với illustration |
| **Default** | Modal Preview |
| **Dependencies** | Engine preview/rendering. Ảnh hưởng Sticky preview, Zoom mode, Show scrollbar, button visibility |
| **States** | Modal: preview trong popup/modal. Product Page: preview inline trên product page. Show Preview Button: ẩn preview, hiện button để xem |
| **Edge case** | Chuyển đổi mode → cần cảnh báo nếu settings phụ thuộc bị mất hiệu lực |

#### 4.1.3. Sticky preview

| Thuộc tính | Mô tả |
|------------|-------|
| **User goal** | Preview luôn visible khi buyer scroll |
| **Chức năng** | Khi ON, preview sticky theo scroll. Khi OFF, preview theo layout tĩnh |
| **Scope** | `Campaign override allowed` |
| **UI control** | Toggle |
| **Default** | ON |
| **Dependencies** | Chỉ hoạt động với `Product Page Preview` |
| **Edge case** | Nếu viewport quá nhỏ (mobile), fallback non-sticky |

#### 4.1.4. Zoom mode

| Thuộc tính | Mô tả |
|------------|-------|
| **User goal** | Buyer muốn xem chi tiết sản phẩm trước khi mua |
| **Chức năng** | 3 options: `No Zoom` (default), `Zoom on hover` (2x), `Zoom on Click` (2x dialog). Có mobile toggle riêng |
| **Scope** | `Store default` |
| **UI control** | Radio cards |
| **Default** | No Zoom |
| **Dependencies** | Preview đang bật |
| **Edge case** | Nếu preview không hiển thị, zoom bị vô hiệu hoá |

#### 4.1.5. Image upload conflict resolution

| Thuộc tính | Mô tả |
|------------|-------|
| **User goal** | Kiểm soát cách preview xử lý khi buyer upload ảnh |
| **Chức năng** | `Replace`: ảnh upload thay thế preview. `Composite` (default): ảnh upload ghép vào artwork |
| **Scope** | `Campaign override allowed` |
| **UI control** | Radio 2 lựa chọn |
| **Default** | Composite |
| **Dependencies** | Image upload feature trong campaign/widget |
| **Edge case** | Nếu campaign không hỗ trợ composite → fallback Replace |

#### 4.1.6. Option Display

##### 4.1.6.1. Enable accordions on options

| Thuộc tính | Mô tả |
|------------|-------|
| **User goal** | Giảm chiều cao widget khi có nhiều options |
| **Chức năng** | Khi ON, mỗi option ẩn trong accordion; click expand. Khi OFF, options hiển thị thông thường |
| **Scope** | `Store default` |
| **UI control** | Toggle |
| **Default** | OFF |
| **Recommendation** | "Recommended for 5+ options" |

##### 4.1.6.2. Show scrollbar in options

| Thuộc tính | Mô tả |
|------------|-------|
| **User goal** | Kiểm soát scrollbar khi danh sách options dài |
| **Chức năng** | Ẩn/hiện scrollbar trong option list |
| **Scope** | `Campaign override allowed` |
| **UI control** | Toggle |
| **Default** | ON |
| **Dependencies** | Chỉ áp dụng trên Modal preview style |
| **Edge case** | Nếu preview style không phải Modal → setting bị disable |

##### 4.1.6.3. Swatch styles

| Thuộc tính | Mô tả |
|------------|-------|
| **User goal** | Tùy chỉnh hình dạng, kích thước, màu chọn swatch |
| **Chức năng** | 3 sub-controls: Shape (circle, square, rounded), Size (dropdown + custom), Selection Color (picker + HEX) |
| **Scope** | `Store default` |
| **UI control** | Panel với preview trực tiếp |
| **Default** | Shape: Rounded, Size: Medium, Selection Color: theme primary |
| **Dependencies** | Chỉ áp dụng cho swatch option type |
| **Edge case** | Custom size → validate integer, cap max value |

#### 4.1.7. Tooltip & Placement

##### 4.1.7.1. Tooltip type

| Thuộc tính | Mô tả |
|------------|-------|
| **User goal** | Kiểm soát tooltip hiển thị khi buyer hover/click swatch |
| **Chức năng** | 3 options: `No tooltip`, `Custom tooltip` (nhập trong Option Set), `Value Tooltip` (default) |
| **Scope** | `Store default` |
| **UI control** | Radio buttons |
| **Default** | Value Tooltip |
| **Dependencies** | Liên quan Swatch styles (swatch shape nhỏ → tooltip quan trọng) |
| **Edge case** | Chuyển từ Custom → Value: hỏi user muốn giữ tooltip text cũ hay dùng value |

##### 4.1.7.2. Move Customily options

| Thuộc tính | Mô tả |
|------------|-------|
| **User goal** | Thay đổi vị trí options trên product page |
| **Chức năng** | 4 pos: `Auto` (default), `Inside`, `Before`, `After` + CSS selector |
| **Scope** | `Campaign override allowed` |
| **UI control** | Radio + conditional text field |
| **Default** | Auto |
| **Dependencies** | Theme layout, storefront DOM structure |
| **Edge case** | Selector không hợp lệ hoặc element không tồn tại → fallback Auto |

#### 4.1.8. Button Styles

Cả 3 buttons có chung pattern:
- Toggle "Custom styles" → bật thì hiện 6 controls: Background color, Border color, Border width, Border radius, Text color, Font size.
- Khi toggle OFF → inherit từ theme.
- Scope: `Store default`.

##### 4.1.8.1. Personalize button

| Thuộc tính | Mô tả |
|------------|-------|
| **Dependencies** | Chỉ hiển thị khi dùng Modal preview |

##### 4.1.8.2. Preview your personalization button

| Thuộc tính | Mô tả |
|------------|-------|
| **Dependencies** | Chỉ hiển thị khi dùng Show Preview Button |

##### 4.1.8.3. Share button

| Thuộc tính | Mô tả |
|------------|-------|
| **Dependencies** | Độc lập — style setting cho share button |

---

### 4.2. Printfile Output

**Mục tiêu:** Cấu hình thông số Printfile Output — đảm bảo file in đúng chuẩn fulfillment partner.

#### 4.2.1. Printfile format

| Thuộc tính | Mô tả |
|------------|-------|
| **User goal** | Chọn định dạng file in phù hợp fulfillment partner |
| **Chức năng** | Chọn format output: PNG, JPG, PDF, EPS, AI, DXF, OFM, EMB |
| **Scope** | `Store default` (config per-template trong pipeline) |
| **UI control** | Dropdown với mô tả format |
| **Default** | PNG |
| **Dependencies** | Ảnh hưởng Bleed & Trim marks (một số format không hỗ trợ) |
| **Edge case** | Format không được pipeline hỗ trợ ổn định → không hiển thị |

#### 4.2.2. Printfile DPI

| Thuộc tính | Mô tả |
|------------|-------|
| **User goal** | Chọn độ phân giải file in phù hợp |
| **Chức năng** | `150 DPI`, `300 DPI` (default), `Custom` (nếu hỗ trợ) |
| **Scope** | `Store default` |
| **UI control** | Radio cards presets + optional custom input |
| **Default** | 300 DPI |
| **Dependencies** | Liên quan Printfile format và Color profile |

#### 4.2.3. Bleed & Trim marks

| Thuộc tính | Mô tả |
|------------|-------|
| **User goal** | Thêm bleed và trim marks khi cần cho sản xuất |
| **Chức năng** | Toggle cho bleed, toggle cho trim marks |
| **Scope** | `Store default` |
| **UI control** | 2 toggles riêng hoặc gộp |
| **Default** | Bleed ON, Trim marks OFF |
| **Dependencies** | Phụ thuộc Printfile format support |
| **Edge case** | Format không hỗ trợ bleed/trim → disable setting |

#### 4.2.4. Color profile

| Thuộc tính | Mô tả |
|------------|-------|
| **User goal** | Chọn profile màu cho output in |
| **Chức năng** | `sRGB` (default), `CMYK` |
| **Scope** | `Store default` |
| **UI control** | Radio cards |
| **Default** | sRGB |
| **Dependencies** | Pipeline xuất file hỗ trợ (vector formats only cho CMYK) |
| **Edge case** | Chỉ hỗ trợ RGB/CMYK cho vector formats |

---

### 4.3. Integrations

**Mục tiêu:** Kết nối MakeIt với POD providers và nền tảng thương mại điện tử.

#### 4.3.1. POD Provider Integrations

| Thuộc tính | Mô tả |
|------------|-------|
| **Mô tả** | Danh sách 21 POD providers có sẵn, mỗi provider cần cấu hình API key |
| **Danh sách** | BurgerPrints, Casestry, Completeful, CustomCat, Digital on Demand, Gearment, Gelato, Gooten, JetPrint, Merchize, MerchOne, Monjo, PixPOD, Posterflow, Printbelle, Printed Simply, Printful, Printify, ShineOn, Teelaunch, The Full Color Company |
| **Integrations tự động** | Shopify, Etsy, WooCommerce |

#### 4.3.2. E-commerce Platform Integrations

| Thuộc tính | Mô tả |
|------------|-------|
| **Mô tả** | Danh sách 9 platforms hỗ trợ |
| **Danh sách** | Shopify, Etsy, WooCommerce, BigCommerce, Magento 2, Walmart DSV, Wix, Amazon (app), Custom/Others API |
| **Tích hợp POD tự động** | Chỉ Shopify, Etsy, WooCommerce |

---

### 4.4. Developer Settings

**Mục tiêu:** Escape hatch cho power-user — CSS, JS, performance optimization.

#### 4.4.1. Custom CSS

| Thuộc tính | Mô tả |
|------------|-------|
| **User goal** | Tùy chỉnh giao diện widget nâng cao bằng CSS |
| **Chức năng** | Textarea inject CSS rules vào widget container |
| **Scope** | `Store guardrail` — chỉ store owner |
| **UI control** | Code editor textarea (monospace, syntax highlighting) |
| **Default** | Trống |
| **Dependencies** | Độc lập. CSS có thể override mọi style setting |
| **Edge case** | CSS sai → sandbox để không break toàn bộ widget |
| **Warning** | "Get help before using" |

#### 4.4.2. Custom JavaScript

| Thuộc tính | Mô tả |
|------------|-------|
| **User goal** | Thêm behavior tùy chỉnh vào personalization page |
| **Chức năng** | Textarea inject JS vào personalization page |
| **Scope** | `Store guardrail` — chỉ store owner |
| **UI control** | Code editor textarea |
| **Default** | Trống |
| **Recommendation** | Dùng Conditional Logic trước, JS là giải pháp cuối |
| **Edge case** | JS lỗi → sandbox/isolated context |

#### 4.4.3. Load scripts from store's theme

| Thuộc tính | Mô tả |
|------------|-------|
| **User goal** | Cải thiện performance bằng cách load script từ theme |
| **Chức năng** | Khi ON, scripts load từ theme files/app block. Khi OFF, dynamic injection |
| **Scope** | `Store default` |
| **UI control** | Toggle |
| **Default** | OFF |
| **Dependencies** | Theme/app block setup |
| **Edge case** | Theme không hỗ trợ → script vẫn dùng dynamic injection |

---

## 5. Notes cho downstream teams

### 5.1. Design notes

- **Layout:** 4-module layout, tab label ngắn gọn. Mỗi tab là một scrollable page với các settings cards.
- **Scope badge:** Hiển thị badge `Store default` / `Campaign override allowed` / `Store guardrail` trên mỗi setting card.
- **Dependency hint:** Khi setting bị disable do dependency, hiển thị inline message với lý do và link đến setting upstream.
- **Default indicator:** Hiển thị "Default" badge khi setting đang dùng giá trị mặc định.
- **Button styles:** Dùng "toggle + expand" pattern — collapse state mặc định để tiết kiệm vertical space.
- **Preview cho swatch styles:** Panel với preview trực tiếp — seller thấy swatch thay đổi realtime.
- **Mobile admin:** Ưu tiên toggle và radio buttons hơn dropdown. Helper text tối đa 2 dòng.

### 5.2. BA notes

- Mỗi setting cần xác định rõ: `setting_key`, `type`, `default_value`, `scope_policy`, `dependency`, `allowed_values`.
- Scope policy ảnh hưởng đến data model: `StoreSetting` riêng, `CampaignOverride` riêng.
- Dependency enforcement có thể implement ở cả UI (disable) và backend (reject nếu upstream chưa đúng).
- Custom CSS/JS cần được sanitize và sandbox — BA cần xác định mức độ isolation.
- Settings có campaign override: BA cần define behavior khi override bị xoá (fallback về store default).

### 5.3. Dev notes

- **Data model:** Tham khảo `DOMAIN-MODEL.md` cho domain concepts.
- **Scope policy:** Implement với 3 enums. Campaign override cần validation theo guardrail bounds.
- **Dependency graph:** Có thể implement như một config map: `{ setting: { dependsOn: { setting, values[] }, disables: [settings] } }`.
- **Tab state:** Lưu vào URL hash để support deep linking và browser back/forward.
- **Preview rendering:** Một số settings (sticky, zoom, swatch styles) ảnh hưởng storefront widget realtime — cần co-channel update qua Shopify App Bridge.
- **Async apply:** Printfile settings (format, DPI, bleed, color profile) ảnh hưởng background job pipeline — không realtime.
- **Migration:** Có thể cần migration script từ Customily settings format sang MakeIt format (nếu seller chuyển từ Customily).
- **Performance:** Load scripts from theme toggle liên quan đến Shopify theme app blocks — cần kiểm tra compatibility.

---

## 6. Phụ lục

### A. Customily References

Đây là tài liệu tham khảo từ Customily (đối thủ tham chiếu) để đối chiếu khi thiết kế MakeIt Settings.

| Setting | Customily URL | Ghi chú |
|---------|---------------|---------|
| Cart preview | [articles/7619702157](https://help.customily.com/articles/7619702157) + [articles/3673618539](https://help.customily.com/articles/3673618539) | Cart image + view personalization link; cần Shopify theme code edit |
| Preview style | [articles/9728198879](https://help.customily.com/articles/9728198879-preview-styles) | 3 options: Modal Preview, Product Page Preview, Show Preview Button |
| Sticky preview | [articles/1192282012](https://help.customily.com/articles/1192282012-add-sticky-preview) | Chỉ hoạt động với Product Page Preview |
| Zoom mode | [articles/6022650578](https://help.customily.com/articles/6022650578-preview-zoom-style-settings) | 3 options: No Zoom, Zoom on hover (2x), Zoom on Click (2x dialog) + mobile toggle riêng |
| Image upload conflict resolution | [articles/7332928465](https://help.customily.com/articles/7332928465-image-upload-manipulation-options) | Nằm trong Preview Behavior tab > Settings section |
| Printfile format | [articles/8710037056](https://help.customily.com/articles/8710037056-print-file-setup) | Config per-template trong Template's Print File Setup |
| Printfile DPI | [articles/8710037056](https://help.customily.com/articles/8710037056-print-file-setup) | Per-export-format; default 300 PPI cho images, 150 PPI cho large prints |
| Bleed & Trim marks | [articles/8710037056](https://help.customily.com/articles/8710037056-print-file-setup) | Bleed/margins/crop marks là design elements trong print file canvas |
| Color profile | [articles/7586807006](https://help.customily.com/articles/7586807006-choosing-your-export-format) | RGB/CMYK cho vector formats only |
| Enable accordions on options | [articles/8410011228](https://help.customily.com/articles/8410011228-change-options-styles) | Toggle ẩn mỗi option trong accordion |
| Show scrollbar in options | [articles/8410011228](https://help.customily.com/articles/8410011228-change-options-styles) | Chỉ áp dụng cho Modal preview style |
| Swatch styles | [articles/3833153153](https://help.customily.com/articles/3833153153-swatch-styles-settings) | Shape, Size, Selection Color |
| Tooltip type | [articles/5396962073](https://help.customily.com/articles/5396962073-tooltip-type) | No tooltip, Custom tooltip, Value Tooltip |
| Move Customily options | [articles/6051090865](https://help.customily.com/articles/6051090865-move-customily-options-setting) | 4 positions: Auto, Inside, Before, After |
| Personalize button styles | [articles/9039918686](https://help.customily.com/articles/9039918686-how-to-change-the-personalize-button-styles) | 6 controls, chỉ hiển thị khi dùng Modal preview |
| Preview your personalization button styles | [articles/2703445820](https://help.customily.com/articles/2703445820-how-to-change-the-preview-your-personalization-button-styles) | 6 controls, phụ thuộc Show Preview Button |
| Share button styles | [articles/5699995177](https://help.customily.com/articles/5699995177-how-to-change-the-share-button-styles) | 6 controls |
| POD Integrations | [articles/6292240187](https://help.customily.com/articles/6292240187-how-does-print-on-demand-integrations-work-with-customily) | 21 POD providers; auto integration cho Shopify, Etsy, WooCommerce |
| Custom CSS | [articles/1024193598](https://help.customily.com/articles/1024193598-change-options-styles-with-css) | Free-form CSS textarea + official class table |
| Custom JavaScript | [articles/2314017017](https://help.customily.com/articles/2314017017-add-your-own-javascript-code-to-the-product-personalization-page) | Free-form JS textarea trong Developer Settings |
| Load scripts from theme | [articles/5943496222](https://help.customily.com/articles/5943496222) | Performance toggle cho Store Theme section |

### B. Settings Dependency Map

| Setting | Depends on | Required by | Conflict with |
|---------|------------|-------------|---------------|
| Cart preview | Preview/cart integration | — | — |
| Preview style | Preview rendering engine | Sticky preview, Zoom mode, Show scrollbar, button visibility | — |
| Sticky preview | Product Page Preview mode | — | — |
| Zoom mode | Preview style đang bật | — | — |
| Image upload conflict resolution | Image upload feature | — | — |
| Printfile format | Printfile pipeline | Bleed & Trim marks, DPI, Color profile | — |
| Printfile DPI | Printfile pipeline | — | — |
| Bleed & Trim marks | Printfile format support | — | — |
| Color profile | Printfile pipeline support | — | — |
| Enable accordions on options | Option list length | — | — |
| Show scrollbar in options | Modal Preview style | — | Product Page Preview, Show Preview Button |
| Swatch styles | Swatch option type | Tooltip type | — |
| Tooltip type | Swatch option type | — | — |
| Move Customily options | Storefront DOM structure, theme layout | — | — |
| Personalize button | Modal Preview style | — | — |
| Preview your personalization button | Show Preview Button preview style | — | — |
| Share button | — | — | — |
| POD Integrations | Provider API credentials | Automated fulfillment flow | — |
| E-commerce Platforms | Platform connection/app install | POD auto-fulfillment | — |
| Custom CSS | Widget DOM + CSS cascade | — | — |
| Custom JavaScript | Personalization page runtime | — | — |
| Load scripts from theme | Theme/app block setup | — | Duplicate loading risk |

---

<!-- 
  REVIEW CHECKLIST

  ☐ Section 1 — Tổng quan đã cover đúng 4 modules, scope v1 rõ ràng?
  ☐ Section 2 — Problem space có đủ personas, JTBD, user goals/stories cho từng nhóm?
  ☐ Section 3 — IA mapping rõ ràng, product decisions đã chốt, open questions trung thực?
  ☐ Section 4 — Breakdown đủ chi tiết cho Design/BA/Dev: states, edge cases, dependencies?
  ☐ Section 5 — Notes cho downstream teams đủ actionable?
  ☐ Phụ lục — Settings Dependency Map có đầy đủ 4 modules?
-->
