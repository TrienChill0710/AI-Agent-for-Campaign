# Design Doc — Settings Preview: Button Styles & Cart Preview Interaction

> **Ngày:** 2026-07-16
> **Trạng thái:** Research-backed design — sẵn sàng cho Dev/QA/PO review
> **Phạm vi:** Nhóm **Button Styles** (3 nút: Personalize, Preview your personalization, Share) và **Cart preview interaction** (thumbnail + summary + link "View personalization") trong trang Settings Preview (`/settings-preview`).
> **Mục tiêu:** Mô tả chính xác hành vi Customily mong đợi, đối chiếu hiện trạng implementation, chốt thiết kế đích để engineer sửa/verify preview canvas — vì preview phải **mô phỏng trung thực** Customily production.
> **Nguồn chính:** Customily Help Center (live pages, truy cập 2026-07-16). Mọi đặc tính Customily không phát biểu rõ đều ghi `Không công bố`.
> **Maintained by:** Researcher (external evidence) + handed off to Dev
> **Tham chiếu chéo:** `01-preview-behavior.md` đã cover Cart preview (gating + thumbnail xám) ở §2 — doc này **không lặp lại** mà đi sâu phần **interaction** (View vs Edit, buyer journey) và bổ sung nhóm Button Styles.

---

## Cách đọc tài liệu này

Mỗi nút/cart-interaction có 4 phần:
- **A. Kỳ vọng Customily** — hànhvi thực tế Customily tài liệu hóa (kèm URL + ngày).
- **B. Hiện trạng implementation** — vị trí code (file:line) + hành vi hiện tại + **cái gì SAI/THIẆU**.
- **C. Design đích** — preview canvas phải làm gì khi setting thay đổi, kèm `data-testid` anchor.
- **D. Verification checklist** — cho Dev/QA.

Quy ước ghi nguồn: `Công bố` = Customily phát biểu rõ; `Ngụ ý` = suy từ diễn đạt; `Không công bố` = Customily không phát biểu.
Mức ưu tiên sửa: **P0** = sửa được không đổi data-model (faithful tối thiểu); **P1** = cần thêm field/decision PO để faithful 100% Customily.

File & anchor tham chiếu chính:
- Entry CTA + style projection + entry panel: `FE-build/src/views/settings/StorefrontPreviewCanvas.actions.tsx`
- Cart drawer/page + line row: `FE-build/src/views/settings/StorefrontPreviewCanvas.cart.tsx`
- Canvas orchestration (cart handlers, surface switch): `FE-build/src/views/settings/StorefrontPreviewCanvas.tsx`
- Applicability / entryKind derivation: `FE-build/src/views/settings/StorefrontPreviewCanvas.interactions.ts`
- Button style model + defaults: `settings.types.ts`, `settings.fixture.ts`
- Settings panel control: `StorefrontSettingsPanel.tsx`
- Theme tokens: `FE-build/src/styles/tokens.css`

---

## Tóm tắt khoảng cách (executive summary)

| # | Chủ đề | Khoảng cách | Mức | Loại |
|---|---|---|---|---|
| G1 | 3 nút (chung) | Bật "Custom styles" với **giá trị mặc định không đổi** cho ra **thay đổi thị giác gần như không thấy** (vì default custom ≈ theme token). Seller dễ tưởng "toggle không hoạt động". | P0 | Fidelity/UX |
| G2 | 3 nút (chung) | Trạng thái "inherit theme" (OFF) dùng **token theme cố định của MakeIt**, không phản ánh store theme thật của seller. | P1 | Simulation limit |
| G3 | Preview your personalization button | **Thiếu tổ hợp "Product Page + Show Preview Button"** mà Customily công bố (TIP). Không có field `addShowPreviewButton` → không mô phỏng được. | P1 | Spec/data-model gap |
| G4 | Share button | Share button **luôn hiện** (`sharingEnabled` hardcoded `true`). Customily gate bằng setting "allow personalization sharing". | P1 | Spec/data-model gap |
| G5 | Share button | Nhãn nút "Preview share" thay vì "Share" (Customily). | P0 | Naming minor |
| G6 | Cart — View link behavior | Nút "View personalization" **chuyển về product page** (= hành vi "Edit Personalization" của Customily) thay vì **mở ảnh preview** (= "View Personalization" thật). Sai ngữ nghĩa. | P0 | Behavior bug |
| G7 | Cart — View link gating | Link "View personalization" **không bị gate bởi `cartPreview`** (vẫn hiện khi OFF). *(Đã ghi trong `01-preview-behavior.md` §2.)* | P0 | Behavior bug |
| G8 | Cart — OFF thumbnail | Khi OFF hiển thị **ô xám** thay vì **ảnh sản phẩm gốc**. *(Đã ghi trong `01-preview-behavior.md` §2.)* | P0 | Fidelity bug |
| G9 | Cart — preview render | Thumbnail là **ảnh artwork tĩnh**, không phải render preview đúng personalization của buyer (giới hạn frontend-only). | P2 | Simulation limit |

> **Khoảng cách lớn nhất (blocker cảm nhận):** G1 + G6 + G7/G8. G1 khiến seller nghĩ toggle button style "không làm gì"; G6/G7/G8 khiến cart preview sai ngữ nghĩa lẫn gating. G3/G4 là spec gap cần PO chốt.

---

# Part 1 — Button Styles

## 0. Pattern chung cho cả 3 nút

### A. Kỳ vọng Customily

Cả 3 bài button-styles của Customily dùng **cùng một flow cấu hình** và **cùng 6 control**:

> Nguồn:
> - [Personalize button styles](https://help.customily.com/articles/9039918686-how-to-change-the-personalize-button-styles)
> - [Preview your personalization button styles](https://help.customily.com/articles/2703445820-how-to-change-the-preview-your-personalization-button-styles)
> - [Share button styles](https://help.customily.com/articles/5699995177-how-to-change-the-share-button-styles)
> (truy cập 2026-07-16)

**Flow (`Công bố`):**
1. Mở tab **Store** trong menu trái.
2. Vào **Settings** ở top bar.
3. Vào **Styles**.
4. Vào phần **"Buttons styles"** bên phải.
5. **Enable Custom styles** cho nút tương ứng.
6. Style nút.
7. **Save**.

**6 control style (`Công bố`, giống nhau cho 3 nút):**

| # | Control | Loại UI Customily | Ánh xạ CSS |
|---|---|---|---|
| 1 | Background color | Swatch + nhập HEX | `background-color` |
| 2 | Border color | Swatch + nhập HEX | `border-color` |
| 3 | Border width | Range bar ("Border Width") | `border-width` |
| 4 | Border radius | Range bar ("Border Radius") | `border-radius` |
| 5 | Text color | Swatch + nhập HEX | `color` |
| 6 | Font Size | Range bar ("Font Size") | `font-size` |

**Toggle semantics:** "Enable Custom styles" = bật thì 6 control override; tắt thì nút dùng style mặc định. Customily **không phát biểu rõ** cụm "inherit from store theme" trong 3 bài này (`Ngụ ý` từ cơ chế toggle "Enable Custom styles"; spec MakeIt `DISCOVERY/settings/research/SETTING.md 4.1.8` chốt "Khi toggle OFF → inherit từ theme").

**Giá trị mặc định của 6 control:** `Không công bố` — Customily chỉ mô tả cách đặt giá trị, không nêu default (giống quy ước `DISCOVERY/settings/research/RESEARCH-customily-personalize-option-settings.md` §9).

### B. Hiện trạng implementation (chung)

**Data model** — `settings.types.ts:13` (`ButtonStyleSettings`):
```ts
interface ButtonStyleSettings {
  enabled: boolean;
  backgroundColor: string;
  borderColor: string;
  borderWidth: number;
  borderRadius: number;
  textColor: string;
  fontSize: number;
}
```
→ Đúng 6 control + toggle `enabled`. Khớp Customily.

**Defaults** — `settings.fixture.ts:8` (`DEFAULT_BUTTON_STYLE`), áp cho cả 3 nút (`settings.fixture.ts:34-36`):
```
enabled: false, backgroundColor: '#171717', borderColor: '#171717',
borderWidth: 1, borderRadius: 6, textColor: '#ffffff', fontSize: 14
```

**Style projection** — `StorefrontPreviewCanvas.actions.tsx` hàm `projectButtonStyle` (~line 51-63):
```ts
return style.enabled
  ? { backgroundColor, borderColor, borderWidth, borderRadius, color: textColor, fontSize }
  : undefined;   // OFF → không inline style → inherit (dùng className theme)
```
→ Cơ chế đúng: ON trả 6 prop inline, OFF trả `undefined` để nút giữ className theme. Khớp toggle semantics Customily.

**Panel control** — `StorefrontSettingsPanel.tsx`:
- `ButtonStyleControl` (`:257`): toggle "Custom styles" (`:274` `aria-label='Custom styles'`, dispatch `setButtonStyle { enabled }`), và 6 field (color swatch `:289-291`, number range `:304-308`).
- 3 `InspectorRow`: Personalize (`:812`), Preview your personalization (`:827`), Share (`:841`); mỗi row bind `value={state.<button>Style}` + `dispatch={dispatchButtonStyle}` (`:400-403`).
→ Panel wiring đầy đủ; dispatch `setButtonStyle` cập nhật `state` → canvas re-render. **Truyền dọc từ panel → preview hoạt động.**

**Cái gì SAI / THIẾU (chung — G1, G2):**

- **G1 — Toggle ON với default không thấy thay đổi (Personalize & Preview nút).** So sánh default custom với token theme (light theme, `tokens.css`):
  - `backgroundColor #171717` ≈ `--background-neutral-strong #18181b` (`tokens.css:230`) → gần như giống.
  - `textColor #ffffff` = `--content-others-inverse #ffffff` (`tokens.css:227`) → giống.
  - `borderRadius 6px` = `--radius-6 6px` (`tokens.css:444`) → giống.
  - `fontSize 14px` = `t14-semibold 14px` (`tokens.css:370`) → giống.
  - `borderWidth 1px` = utility `border` (1px) → giống.
  - `borderColor #171717` ≠ border-color mặc định của className `border` → **đây là thay đổi thị giác duy nhất** (viền từ màu mặc định sang gần đen), rất khó thấy.
  → Seller bật "Custom styles" mà không đổi giá trị nào → nút trông **gần như y hệt** trạng thái OFF. Dễ kết luận "preview không phản ánh setting". *(Lưu ý: với nút Share, base là nút light/outline (`bg #ffffff`, text `#18181b`), nên bật default (bg `#171717` tối) lại tạo thay đổi rõ → G1 chủ yếu ảnh hưởng Personalize & Preview.)*
- **G2 — "Inherit theme" là token cố định, không phải store theme thật.** Khi OFF, Personalize/Preview dùng `bg-(--background-neutral-strong)` + `text-(--content-others-inverse)` (nút tối); Share dùng `bg-(--background-common-surface)` + `border-neutral-light` (nút light/outline). Đây là mô phỏng theme bằng design system của MakeIt, **không phản ánh theme Shopify thật** của seller. Giới hạn của frontend-only demo — cần ghi rõ cho seller để không hiểu nhầm "inherit" = đúng theme họ.

### C. Design đích (chung)

- **Giữ cơ chế projection** (`projectButtonStyle`): ON → 6 inline override; OFF → `undefined` (className theme). Đã đúng, không đổi logic.
- **P0 — G1 fix:** làm toggle **trực quan xác minh được** mà không phá fidelity "inherit". Hai lựa chọn (khuyến nghị b):
  - (a) Đổi `DEFAULT_BUTTON_STYLE` sang giá trị khác rõ rệt theme (vd background `#2563eb`). ⚠️ Phá ngữ nghĩa "default ≈ theme" — không khuyến nghị.
  - (b) **Thêm indicator nhẹ** trên nút khi `data-custom-styles='true'`: ví dụ một viền chấm/dashed nhạt hoặc badge "Custom" nhỏ (chỉ trong preview canvas, không ảnh hưởng projection). Giữ default ≈ theme nhưng seller thấy rõ toggle đã bật.
- **G2 — Ghi chú simulation:** trong preview, thêm helper/tooltip trạng thái: "Custom styles OFF → nút dùng store theme (mô phỏng bằng theme demo)." Không cần render theme thật.
- **`data-custom-styles`** đã có trên 3 nút (`actions.tsx:341/354/383`) — giữ làm anchor verify; bổ sung indicator thị giác ở (b).

---

## 1. Personalize button

### A. Kỳ vọng Customily

Nguồn: [Personalize button styles](https://help.customily.com/articles/9039918686-how-to-change-the-personalize-button-styles) (truy cập 2026-07-16).

- **`Công bố`:** "The personalize button is **only visible if you use the modal preview style**." → chỉ xuất hiện ở **Modal Preview**.
- Vị trí: trên product page; buyer click → mở modal chứa preview + personalization options (xác nhận bởi [Preview styles](https://help.customily.com/articles/9728198879-preview-styles): "A Personalize button is added to the product page. When customers click the Personalize button, a modal opens").
- 6 control + toggle "Enable Custom styles for personalize button" (xem §0).
- Khi OFF → inherit theme (`Ngụ ý`); giá trị 6 control default = `Không công bố`.

### B. Hiện trạng implementation

- **Render:** `StorefrontPreviewCanvas.actions.tsx:336-347` — nút `data-testid='personalize-cta'`, nhãn "Personalize" (`:346`), `data-custom-styles` (`:341`), `style={projectButtonStyle(state.personalizeButtonStyle)}` (`:342`), className dark (`:344`).
- **Visibility gate:** chỉ render khi `entryKind === 'modal'` (`actions.tsx:336`). `entryKind` được dẫn xuất trong `StorefrontPreviewCanvas.interactions.ts:157-162`: `previewStyle === 'modal' → 'modal'`, `'preview-button' → 'preview-button'`, else (product-page) → `null`.
- Click → `dispatch({ type: 'OPEN_ENTRY', kind: 'modal' })` → mở `LocalEntryPanel` (modal) chứa preview + options.

**Cái gì ĐÚNG:**
- Visibility đúng: Personalize chỉ ở Modal; ẩn ở Product Page và Show Preview Button. Khớp Customily `Công bố`.
- Projection đúng (xem §0). Click mở modal đúng ngữ nghĩa.

**Cái gì SAI / THIẆU:**
- G1 (toggle default không thấy đổi — ảnh hưởng nút này vì base dark ≈ default custom dark).
- G2 (inherit = token demo, không phải theme thật).
- Không có indicator thị giác khi custom styles đang ON (chỉ có `data-custom-styles` attribute — machine-visible, không user-visible).

### C. Design đích

- **Visibility:** giữ — chỉ hiện trong Modal Preview (`personalize-cta`). Không đổi.
- **OFF:** nút dùng theme demo (dark). Giữ; thêm helper note (G2).
- **ON:** áp 6 inline override; **thêm indicator "Custom" thị giác** (G1, cách b ở §0). Khi seller đổi từng control (vd background sang đỏ) → nút cập nhật realtime (đã hoạt động, verify lại).
- **Anchor:** giữ `personalize-cta`, `data-custom-styles`. Thêm `data-testid='personalize-cta-custom-indicator'` nếu dùng indicator (b).

### D. Verification checklist

- [ ] Modal Preview → `personalize-cta` hiện; Product Page & Show Preview Button → `personalize-cta` **không** xuất hiện.
- [ ] OFF (`enabled:false`) → nút dùng theme demo (dark bg, white text); `data-custom-styles='false'`; **không** có inline `backgroundColor`/`color`.
- [ ] ON + đổi background color → inline `background-color` cập nhật, nút đổi màu realtime; `data-custom-styles='true'`.
- [ ] ON + đổi text color / border color / border width / border radius / font size → tương ứng cập nhật inline (`color`, `border-color`, `border-width` px, `border-radius` px, `font-size` px).
- [ ] ON với default không đổi → có indicator thị giác "Custom" (G1 fix) để seller nhận biết toggle đã bật.
- [ ] Toggle OFF → quay lại theme demo (inline style biến mất, không còn stale custom declaration).

---

## 2. Preview your personalization button

### A. Kỳ vọng Customily

Nguồn: [Preview your personalization button styles](https://help.customily.com/articles/2703445820-how-to-change-the-preview-your-personalization-button-styles) (truy cập 2026-07-16).

- **`Công bố` — điều kiện hiển thị (QUAN TRỌNG, 2 trường hợp):** "The Preview button is only visible if you use the **Show Preview button** preview style **or if you have the add 'Show Preview' button option enabled**."
- Trường hợp 2 được [Preview styles](https://help.customily.com/articles/9728198879-preview-styles) xác nhận bằng TIP: "The **Product Page Preview** style can be combined with the **Show Preview Button** option. When enabled, a Show Preview button is added to the product page, allowing customers to open the preview in a modal window."
  → **Preview button hiện khi: (a) preview style = Show Preview Button, HOẶC (b) preview style = Product Page + option "Show Preview Button" bật.**
- Vị trí: Show Preview Button style → nút "Show Preview" nằm **cuối danh sách options**; Product Page + option → nút "Show Preview" thêm trên product page, mở modal preview.
- 6 control + toggle "Enable Custom styles for preview button" (xem §0). Default 6 control = `Không công bố`.
- Lưu ý đặt tên: Customily gọi *setting* là "Preview your personalization button" / "Preview button", nhưng *nhãn nút trên storefront* là **"Show Preview"** (`Công bố` qua bài Preview styles).

### B. Hiện trạng implementation

- **Render:** `actions.tsx:349-360` — nút `data-testid='preview-personalization-cta'`, nhãn "Show Preview" (`:359`), `data-custom-styles` (`:354`), `style={projectButtonStyle(state.previewPersonalizationButtonStyle)}` (`:355`), className dark (`:357`).
- **Visibility gate:** chỉ render khi `entryKind === 'preview-button'` (`actions.tsx:349`). `entryKind` = `'preview-button'` **chỉ** khi `previewStyle === 'preview-button'` (`interactions.ts:157-162`); với `previewStyle === 'product-page'` → `entryKind = null` → **không có nút Show Preview**.
- Click → `OPEN_ENTRY kind:'preview-button'` → mở `LocalEntryPanel` chứa **chỉ preview** (`entryPreview` → `entry-preview-visual`, `StorefrontPreviewCanvas.tsx`).
- `SettingsState` **không có** field kiểu `addShowPreviewButton` (kiểm `settings.types.ts` — không tồn tại).

**Cái gì ĐÚNG:**
- Trường hợp (a) đúng: Show Preview Button style → có nút "Show Preview" cuối options, mở modal chỉ preview. Khớp Customily.
- Nhãn "Show Preview" đúng theo Customily. Projection đúng (§0).

**Cái gì SAI / THIẆU:**
- **G3 — Thiếu trường hợp (b): Product Page + Show Preview Button option.** Không có setting `addShowPreviewButton` → `entryKind` luôn `null` ở Product Page → không bao giờ render nút Show Preview trong Product Page. **Không thể mô phỏng tổ hợp Customily công bố.** (Khoảng cách cấp spec/data-model — có thể MakeIt cố ý rút gọn; cần PO xác nhận.)
- G1 (toggle default không thấy đổi — base dark ≈ default custom).
- G2 (inherit = token demo).

### C. Design đích

- **P0 (không đổi data-model):** giữ — nút Show Preview chỉ hiện ở Show Preview Button style. **Ghi rõ** trong helper panel rằng tổ hợp "Product Page + Show Preview Button" chưa hỗ trợ (spec gap), flag PO.
- **P1 (faithful Customily — khuyến nghị nếu PO duyệt):**
  - Thêm `addShowPreviewButton: boolean` (scope `Store default`, default `false`) vào `SettingsState`; chỉ enable (availability) khi `previewStyle === 'product-page'`.
  - Khi `previewStyle === 'product-page' && addShowPreviewButton` → render thêm nút "Show Preview" trên product page, click mở modal chứa preview (tái dùng entry kind `'preview-button'`/`LocalEntryPanel`). Nút này áp dụng `previewPersonalizationButtonStyle` (đúng control group).
  - Anchor mới: `data-testid='product-page-show-preview-cta'`.
  - Reducer: tái dùng `OPEN_ENTRY kind:'preview-button'`; mở rộng `deriveDemoApplicability` để `entryKind` (hoặc một derived flag riêng) xét thêm `addShowPreviewButton`.
- **G1 fix:** indicator "Custom" (như §0 cách b). **G2:** helper note inherit.

### D. Verification checklist

- [ ] Show Preview Button style → `preview-personalization-cta` hiện (nhãn "Show Preview"); Modal & Product Page (mặc định) → không hiện.
- [ ] OFF → theme demo; ON + đổi 6 control → cập nhật inline realtime; `data-custom-styles` đúng trạng thái.
- [ ] ON default không đổi → có indicator "Custom" (G1).
- [ ] (P1) `addShowPreviewButton` chỉ enable khi `previewStyle === 'product-page'`; khi ON → `product-page-show-preview-cta` hiện trên product page, click mở modal preview; nút áp dụng `previewPersonalizationButtonStyle`.
- [ ] (P1) Tắt `addShowPreviewButton` (hoặc đổi sang style khác) → `product-page-show-preview-cta` biến mất (reconcile).

---

## 3. Share button

### A. Kỳ vọng Customily

Nguồn: [Share button styles](https://help.customily.com/articles/5699995177-how-to-change-the-share-button-styles) (truy cập 2026-07-16).

- **`Công bố` — điều kiện hiển thị:** "The Share button is **only visible if you allow personalization sharing**." → bị gate bởi một **setting riêng** "allow personalization sharing" (tham chiếu [Let customers share their personalization](https://help.customily.com/en/article/let-customers-share-their-personalization)).
  → **Share button KHÔNG "always visible"** — chỉ hiện khi sharing được cho phép.
- 6 control + toggle "Enable Custom styles for share button" (xem §0). Default 6 control = `Không công bố`.
- Khi OFF (custom styles) → inherit theme; khi sharing không cho phép → **nút biến mất hoàn toàn** (không chỉ mất style).

### B. Hiện trạng implementation

- **Render:** `actions.tsx:378-389` — nút `data-testid='share-button'`, nhãn "Preview share" (`:388`), `data-custom-styles` (`:383`), `style={projectButtonStyle(state.shareButtonStyle)}` (`:384`), className light/outline (`:386`).
- **Visibility gate:** chỉ render khi `sharingEnabled` (`actions.tsx:378`). **`sharingEnabled` được truyền hardcode `true`** tại `StorefrontPreviewCanvas.tsx:361` (`sharingEnabled` shorthand = `={true}`). Test hiện hành (`__tests__/StorefrontPreviewCanvas.test.tsx` field 18) cố ý assert "persistent across all three modes" → share button **luôn hiện ở cả 3 preview styles**.
- `SettingsState` **không có** field `allowPersonalizationSharing`/`sharingEnabled` (kiểm `settings.types.ts`).
- Spec MakeIt (`DISCOVERY/settings/research/SETTING.md 4.1.8.3`) ghi Share button "Độc lập — style setting cho share button" (ngụ ý luôn hiện, không gate).

**Cái gì ĐÚNG (theo spec MakeIt hiện hành):**
- Share button hiện ở cả 3 preview styles — khớp intent spec MakeIt "độc lập". Projection đúng (§0).
- Vì base share là light/outline (`bg #ffffff`, text `#18181b`), bật default custom (`bg #171717` tối) tạo **thay đổi thị giác rõ** → G1 ít ảnh hưởng nút này.

**Cái gì SAI / THIẆU:**
- **G4 — Share button luôn hiện, không gate bằng "allow personalization sharing".** Mất fidelity với Customily. Preview **không thể mô phỏng** "Share button ẩn khi sharing disabled". (Theo spec MakeIt thì đây là by-design; nhưng vì MakeIt clone/replace Customily, cần PO chốt: có thêm gate sharing hay không.)
- **G5 — Nhãn "Preview share"** thay vì "Share" (Customily). Minor.
- G2 (inherit = token demo).

### C. Design đích

- **P0 (theo spec hiện hành — không thêm gate):**
  - Giữ share button luôn hiện ở 3 mode. **Ghi rõ divergence** so với Customily trong helper/tooltip: "Customily chỉ hiện Share button khi bật 'allow personalization sharing'; MakeIt hiện hành luôn hiện."
  - Đổi nhãn "Preview share" → "Share" (G5) để khớp Customily (hoặc giữ nếu PO muốn nhấn mạnh đây là demo — nhưng "Share" rõ hơn).
- **P1 (faithful Customily — khuyến nghị nếu PO duyệt):**
  - Thêm `allowPersonalizationSharing: boolean` (scope `Store default`, default `false`/theo PO) vào `SettingsState`.
  - Truyền `sharingEnabled={state.allowPersonalizationSharing}` thay vì hardcode `true` (`StorefrontPreviewCanvas.tsx:361`).
  - Khi sharing OFF → **ẩn `share-button` hoàn toàn** (không render) ở cả 3 mode; khi ON → hiện + áp `shareButtonStyle`. Panel: thêm toggle sharing ở nhóm Button Styles (hoặc Widget Appearance).
  - Anchor: giữ `share-button`; thêm `data-testid='allow-personalization-sharing-toggle'` ở panel nếu cần.
- **G1/G2:** indicator "Custom" + helper note inherit (như §0).

### D. Verification checklist

- [ ] Share button hiện ở cả 3 preview styles (theo spec hiện hành) hoặc chỉ hiện khi sharing ON (nếu P1).
- [ ] OFF (custom styles) → nút light/outline theme demo; ON + đổi 6 control → cập nhật inline realtime; `data-custom-styles` đúng.
- [ ] Nhãn "Share" (G5 fix) — hoặc "Preview share" nếu PO giữ.
- [ ] (P1) sharing OFF → `share-button` không render; sharing ON → render + áp style.
- [ ] (P1) Toggle sharing không ảnh hưởng Personalize/Preview button.

---

# Part 2 — Cart Preview Interaction

> Phần này **bổ sung** `01-preview-behavior.md` §2 (đã cover G7 gating + G8 thumbnail xám). Tập trung vào: (1) hành vi link "View personalization" thật sự, (2) phân biệt View vs Edit, (3) buyer journey qua 3 preview styles.

## A. Kỳ vọng Customily

Nguồn (truy cập 2026-07-16):
- [How to add the customized product image to the cart](https://help.customily.com/articles/7619702157) — thumbnail.
- [How to add a link so customers can view the personalization on their cart](https://help.customily.com/articles/3673618539) — link **View**.
- [How to add a link so customers can edit the personalization on their cart](https://help.customily.com/articles/7297697290-how-to-add-a-link-so-customers-can-edit-the-personalization-on-their-cart) — link **Edit**.

Customily lưu customization vào **Shopify line item properties**; cả thumbnail và link đều **yêu cầu seller edit theme code** (không tự động):

| Mục | Line item property | Hành vi (`Công bố`) |
|---|---|---|
| **Thumbnail customize** | `item.properties['_customily-thumb']` (7619702157) | Nếu có → cart item hiển thị **ảnh customize** thay ảnh gốc; nếu không → **ảnh gốc** của theme. |
| **Link "View Personalization"** | `item.properties['_customily-preview']` (3673618539) | Nếu có → link `View Personalization`, `href="{{ item.properties['_customily-preview'] }}"` → **mở/xem ảnh preview** (URL preview image). Text link có thể đổi. |
| **Link "Edit Personalization"** | `item.properties['_customily-customization-url']` (7297697290) | Nếu có → link `Edit Personalization`, `href="{{ item.properties['_customily-customization-url'] }}"` → **redirect về product page** để buyer personalize lại + add lại; item cũ phải **remove thủ công**. Yêu cầu bật "Save personalization data on Customily". |

**Phân biệt then chốt — View vs Edit:**
- **View Personalization** = xem lại **ảnh preview** đã render (read-only, không rời cart theo nghĩa re-personalize).
- **Edit Personalization** = quay về **product page** để sửa personalization (re-open entry flow).

**Default:** `Không công bố` cho toggle "Cart preview" (Customily không mô tả toggle ON/OFF cho feature này — nó là kết quả của preview data + theme edit). Spec MakeIt (`DISCOVERY/settings/research/SETTING.md 4.1.1`) đặt default **ON**; OFF → "cart item chỉ hiển thị text options".

**Buyer journey qua 3 preview styles:**
- **Modal / Show Preview Button:** personalization diễn ra trong **dialog** (entry panel). Khi add to cart, preview đã render được lưu vào `_customily-thumb` + `_customily-preview`. Trong cart, **View Personalization** cho buyer xem lại ảnh preview đó **mở ảnh**; **Edit Personalization** đưa buyer về product page → click Personalize/Show Preview lại → mở dialog theo preview style đang cấu hình.
- **Product Page:** personalization diễn ra **inline** trên product page (preview overlay). Cart View/Edit cùng cơ chế — Edit đưa về product page (preview inline ngay, không cần mở dialog).

## B. Hiện trạng implementation

- **Cart line render** — `StorefrontPreviewCanvas.cart.tsx`, `CartLineRow`:
  - `showPreview = cartPreview && item.hasPreview === true && Boolean(item.previewImage)` (`:326`).
  - Thumbnail (`:338-346`): `showPreview` → `<img src={item.previewImage}>`; `!showPreview` → **ô xám** `STANDARD_THUMBNAIL_COLOR='#94a3b8'` (`:85`, style `:342`), không ảnh.
  - Link "View personalization" (`:361-368`): điều kiện `item.hasPreview === true && item.previewImage && onViewPersonalization` — **KHÔNG kiểm tra `cartPreview`**.
  - `data-testid`: `cart-line`, `cart-line-thumbnail` (`data-cart-preview` true/false), `cart-view-personalization`.
- **Link handler** — `StorefrontPreviewCanvas.tsx:249-252`:
  ```ts
  const handleViewPersonalization = () => {
    dispatchCart({ type: 'CONTINUE_SHOPPING' });  // → surface 'product', rời cart
    setCartAnnouncement('Personalization preview opened on the product page.');
  };
  ```
  → Click "View personalization" **chuyển về product page**.
- **cartPreview truyền cho cả 2 surface** — `StorefrontPreviewCanvas.tsx:448` (CartPage) & `:474` (CartDrawer).
- **Thumbnail data** — `handleAddToCart` (`StorefrontPreviewCanvas.tsx` ~line 209-232): `previewImage` là **ảnh artwork tĩnh** theo `titleChoice` (`grandad.jpg`/`daddy.jpg`), `hasPreview:true`.

**Cái gì ĐÚNG:**
- Toggle `cartPreview` truyền xuống cả Drawer lẫn Page. ON → thumbnail customize + summary. Có `data-cart-preview` + `cart-view-personalization` anchor.

**Cái gì SAI / THIẆU:**
- **G6 — "View personalization" hành xử như "Edit Personalization".** Handler `CONTINUE_SHOPPING` → về product page + announce "preview opened on the product page". Theo Customily, View Personalization phải **mở/xem ảnh preview** (`_customily-preview`), KHÔNG rời cart để re-personalize. Hành vi "về product page" mới đúng là **Edit Personalization** (7297697290). → **Sai ngữ nghĩa + nhãn.**
- **G7 — Link "View personalization" không gate bởi `cartPreview`** (xem `01-preview-behavior.md` §2). Khi OFF, thumbnail đổi sang xám nhưng link vẫn hiện.
- **G8 — OFF hiển thị ô xám thay vì ảnh gốc** (xem `01-preview-behavior.md` §2). Customily luôn có ảnh (custom hoặc gốc).
- **G9 — Thumbnail là artwork tĩnh, không render preview đúng personalization** của buyer (tên, số con...). `_customily-thumb` production là render preview thực. Giới hạn frontend-only — không thể render preview thật, nhưng nên ghi rõ.
- **Thiếu link "Edit Personalization"** riêng (Customily có cả 2). Hiện chỉ có 1 link đang làm nhầm vai trò Edit. Nếu MakeIt muốn faithful, nên tách 2 link (View mở ảnh; Edit về product page) — cần PO chốt scope.

## C. Design đích

**P0 — Sửa ngữ nghĩa View + gating + thumbnail (không đổi data-model):**
1. **Sửa G6 — "View personalization" mở ảnh preview, không rời cart:**
   - Đổi `handleViewPersonalization` để **surface ảnh preview** thay vì `CONTINUE_SHOPPING`. Cách thực hiện đơn giản trong canvas: mở một **lightbox/dialog nhỏ** (panel-local, tái dùng pattern `LocalEntryPanel` hoặc một overlay gọn) hiển thị `<img src={item.previewImage}>` của line đang xem; hoặc expand thumbnail inline. **Không** dispatch `CONTINUE_SHOPPING`.
   - Anchor mới: `data-testid='cart-preview-lightbox'` (overlay) + `data-testid='cart-preview-image'` (img bên trong). Giữ `cart-view-personalization` làm trigger.
   - Announcement đổi thành: "Personalization preview shown." (không nói "on the product page").
2. **Sửa G7 — gate link bởi `cartPreview`:** đổi điều kiện `cart.tsx:361` thành `cartPreview && item.hasPreview === true && item.previewImage && onViewPersonalization`. Khi OFF → ẩn link.
3. **Sửa G8 — OFF hiển thị ảnh gốc:** khi `!showPreview`, thumbnail render ảnh base product (vd `/images/storefront/lion-gang/daddy.jpg` hoặc một `baseProductImage` cố định) thay vì ô xám `STANDARD_THUMBNAIL_COLOR`. Giữ `data-cart-preview="false"`.

**P1 — Tách View vs Edit (faithful Customily, cần PO chốt):**
4. Thêm link **"Edit personalization"** (`data-testid='cart-edit-personalization'`): hành vi = current `handleViewPersonalization` cũ (`CONTINUE_SHOPPING` → về product page, announce "Edit personalization — return to product page."). Đặt cạnh link View. Gate: theo Customily cần "Save personalization data" enabled — nếu chưa model setting này, có thể luôn hiện hoặc flag PO.
5. **Buyer journey minh hoạ:** trong preview, khi buyer click Edit → quay product page; với Modal/Show Preview → buyer phải click Personalize/Show Preview để mở dialog lại (theo preview style); với Product Page → preview inline hiện ngay. Verify luồng này trên cả 3 styles.

**Ghi chú simulation (G9):** thêm helper note trong preview: "Cart thumbnail dùng ảnh artwork đại diện; production Customily render preview đúng personalization của buyer." Không cần fix code (giới hạn platform).

**Reducer:** P0 không cần action mới (lightbox state có thể thêm field `cartPreviewLightboxId: string | null` vào `CartState` + action `OPEN_PREVIEW_LIGHTBOX`/`CLOSE_PREVIEW_LIGHTBOX`, hoặc tái dùng surface). P1 có thể tái dùng `CONTINUE_SHOPPING` cho Edit.

## D. Verification checklist

- [ ] Cart preview ON + có customize → thumbnail = ảnh customize; `data-cart-preview="true"`; có link "View personalization".
- [ ] Click "View personalization" → **mở lightbox/overlay chứa ảnh preview** (`cart-preview-lightbox` + `cart-preview-image`); **KHÔNG** rời cart (surface vẫn drawer/page).
- [ ] Cart preview OFF → thumbnail = **ảnh sản phẩm gốc** (không ô xám); `data-cart-preview="false"`; **KHÔNG có** link "View personalization".
- [ ] Bật/tắt `cartPreview` → link + custom thumbnail đồng bộ xuất hiện/biến mất ngay (reconcile) trên cả Drawer và Page.
- [ ] Empty cart → "Your cart is empty" (không lệch do cartPreview).
- [ ] (P1) Có link "Edit personalization" riêng → click → về product page (`CONTINUE_SHOPPING`); verify trên Modal (mở dialog lại), Show Preview (mở dialog lại), Product Page (preview inline).
- [ ] (P1) View vs Edit anchor tách biệt: `cart-view-personalization` (mở ảnh) ≠ `cart-edit-personalization` (về product page).

---

## Phụ lục — Nguồn & khoảng thông tin

### Nguồn Customily (truy cập 2026-07-16, domain `help.customily.com`)
| Chủ đề | URL |
|---|---|
| Personalize button styles | https://help.customily.com/articles/9039918686-how-to-change-the-personalize-button-styles |
| Preview your personalization button styles | https://help.customily.com/articles/2703445820-how-to-change-the-preview-your-personalization-button-styles |
| Share button styles | https://help.customily.com/articles/5699995177-how-to-change-the-share-button-styles |
| Preview styles (3 mode + TIP Product Page + Show Preview) | https://help.customily.com/articles/9728198879-preview-styles |
| Cart image (thumbnail `_customily-thumb`) | https://help.customily.com/articles/7619702157 |
| View personalization link (`_customily-preview`) | https://help.customily.com/articles/3673618539 |
| Edit personalization link (`_customily-customization-url`) | https://help.customily.com/articles/7297697290-how-to-add-a-link-so-customers-can-edit-the-personalization-on-their-cart |
| Let customers share their personalization (cross-ref) | https://help.customily.com/en/article/let-customers-share-their-personalization |

### Khoảng thông tin / quyết định cần PO
| Mục | Trạng thái | Hành động |
|---|---|---|
| Giá trị default 6 control (cả 3 nút) | `Không công bố` | MakeIt tự chốt default (hiện `DEFAULT_BUTTON_STYLE`); không copy Customily vì không có. |
| Toggle "Custom styles" OFF = inherit theme | `Ngụ ý` (Customily không nói rõ "inherit") | Spec MakeIt chốt inherit — giữ. |
| Tổ hợp Product Page + Show Preview Button (G3) | `Công bố` Customily; MakeIt chưa model | PO chốt: thêm `addShowPreviewButton` (P1) hay chấp nhận rút gọn. |
| Share button gate "allow personalization sharing" (G4) | `Công bố` Customily; MakeIt luôn hiện | PO chốt: thêm `allowPersonalizationSharing` (P1) hay giữ always-on. |
| Toggle "Cart preview" default | `Không công bố` Customily; spec MakeIt = ON | Giữ ON. |
| Link "Edit personalization" (P1) | `Công bố` Customily (cần "Save personalization data") | PO chốt scope: tách View/Edit hay giữ 1 link. |
| Cart thumbnail = render preview thật (G9) | `Không công bố` chi tiết render | Giới hạn frontend-only — ghi note, không fix. |

<!--
  RESEARCH STATUS
  ✅ Part 1 — Button Styles: 3 nút (Personalize, Preview your personalization, Share) — kỳ vọng Customily + hiện trạng + design đích + checklist
  ✅ Part 2 — Cart Preview Interaction: View vs Edit, gating, thumbnail, buyer journey
  ✅ Nguồn: 8 bài Customily Help Center fetch trực tiếp 2026-07-16
  ✅ Hiện trạng: cite file:line (actions.tsx, cart.tsx, canvas.tsx, interactions.ts, types.ts, fixture.ts, tokens.css, StorefrontSettingsPanel.tsx)
  ✅ Tóm tắt khoảng cách G1–G9 kèm mức ưu tiên

  CAVEATS
  - Default 6 control = Không công bố; toggle OFF = inherit là Ngụ ý.
  - G3/G4 là spec/data-model gap cần PO — không tự ý thêm field.
  - G9 là giới hạn frontend-only — ghi note, không fix code.
  - G7/G8 đã cover trong 01-preview-behavior.md §2 — doc này tham chiếu chéo, không lặp toàn bộ.
-->