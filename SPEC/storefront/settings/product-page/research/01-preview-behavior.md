# Design Doc — Settings Preview: Preview Behavior

> **Ngày:** 2026-07-16
> **Trạng thái:** Research-backed design — sẵn sàng cho Dev/QA
> **Phạm vi:** 5 setting thuộc nhóm **Preview Behavior** trong trang Settings Preview (`/settings-preview`)
> **Mục tiêu:** Mô tả chính xác hành vi Customily mong đợi, đối chiếu với hiện trạng implementation, và chốt thiết kế đích để engineer sửa/verify preview canvas.
> **Nguồn chính:** Customily Help Center (live pages, truy cập 2026-07-16). Mọi đặc tính Customily không phát biểu rõ đều ghi `Không công bố`.
> **Maintained by:** Researcher (external evidence) + handed off to Dev

---

## Cách đọc tài liệu này

Preview canvas là **mô phỏng trung thực** của buyer storefront — không kết nối storefront thật, nhưng phải *trông và hành xử* giống Customily production. Mỗi setting có 4 phần:

- **A. Kỳ vọng Customily** — hành vi thực tế Customily tài liệu hóa (kèm URL + ngày).
- **B. Hiện trạng implementation** — vị trí trong code + hành vi hiện tại + **cái gì SAI/THIẾU**.
- **C. Design đích** — preview canvas phải làm gì khi setting thay đổi.
- **D. Verification checklist** — checklist kiểm thử cho Dev/QA.

Quy ước ghi nguồn: `Công bố` = Customily phát biểu rõ; `Ngụ ý` = suy từ diễn đạt; `Không công bố` = Customily không phát biểu.

File & anchor tham chiếu chính:
- Canvas chính: `FE-build/src/views/settings/StorefrontPreviewCanvas.tsx`
- Product visual + zoom + sticky: `FE-build/src/views/settings/StorefrontPreviewCanvas.visual.tsx`
- Buyer-demo reducer + applicability: `FE-build/src/views/settings/StorefrontPreviewCanvas.interactions.ts`
- Cart preview: `FE-build/src/views/settings/StorefrontPreviewCanvas.cart.tsx`
- Entry panel/CTA: `FE-build/src/views/settings/StorefrontPreviewCanvas.actions.tsx`
- Availability + defaults: `FE-build/src/views/settings/settings.state.ts`, `settings.fixture.ts`
- Settings panel host: `FE-build/src/views/settings/StorefrontSettingsPanel.tsx`

---

## 1. Preview style (`modal` | `product-page` | `preview-button`)

### A. Kỳ vọng Customily

Nguồn: [Preview styles](https://help.customily.com/articles/9728198879-preview-styles) (truy cập 2026-07-16).

Customily có **3 preview styles**. Đặc tính quan trọng nhất — **bạn phải chọn MỘT style cho desktop VÀ MỘT style cho mobile; có thể chọn giống hoặc khác nhau cho từng thiết bị** (`Công bố`: "You must select one preview style for desktop and one preview style for mobile. You can choose the same style for both, or a different style for each.").

| Style | Hành vi buyer (theo Customily) | Default |
|---|---|---|
| **Modal Preview** | Thêm nút **Personalize** lên product page. Buyer click Personalize → mở **modal** hiển thị **preview + personalization options**. Khi buyer tương tác options, preview **cập nhật real-time**. | **`Công bố` — Modal Preview** ("This is the default preview style when you install the Customily Options App.") |
| **Product Page Preview** | Options + preview được thêm **trực tiếp lên product page**. Options nằm trong product form (thường giữa product title và Add to cart). Preview hiển thị **đè lên product image**, **thay thế product image** và cập nhật real-time. | Không phải default |
| **Show Preview Button** | Options + nút **Show Preview** thêm lên product page. Options nằm trong product form (giữa title và Add to cart); nút Show Preview nằm **cuối danh sách options**. Khi buyer tương tác options, **KHÔNG hiển thị preview**. Preview chỉ xuất hiện trong **modal** khi buyer click Show Preview. | Không phải default |

**Edge case / lưu ý Customily công bố:**
- Product Page Preview "may not work as expected" trên theme quá nhiều modify → liên hệ support.
- **TIP (quan trọng):** "The Product Page Preview style **can be combined** with the Show Preview Button option. When enabled, a Show Preview button is added to the product page, allowing customers to open the preview in a modal window." → Product Page và Show Preview Button **không loại trừ nhau**; có thể kết hợp.

### B. Hiện trạng implementation

**Mô hình dữ liệu:** `previewStyle: PreviewStyle` là **một giá trị đơn** áp dụng cho cả desktop lẫn mobile (`settings.types.ts: PreviewStyle = 'modal' | 'product-page' | 'preview-button'`). Không tồn tại field per-device (grep `desktopPreviewStyle|mobilePreviewStyle` → 0 match).

**Topology logic** (`StorefrontPreviewCanvas.tsx`):
- `applicability.entryKind` = `modal` | `preview-button` | `null` (product-page) — `StorefrontPreviewCanvas.interactions.ts:158-164`.
- Modal / preview-button → options chỉ render **trong entry dialog** khi mở; Product Page → options render inline (`StorefrontPreviewCanvas.tsx: ~196` `state.previewStyle !== 'modal' && optionsPlacement`).
- Modal: nút **Personalize** (`actions.tsx: ~290` `personalize-cta`), mở dialog chứa preview + options (`entryPreview` ~175).
- Preview-button: nút **Show Preview** (`actions.tsx: ~305` `preview-personalization-cta`), mở dialog chứa **chỉ preview** (`entryPreview` ~192 `entry-preview-visual`).
- Product Page: `ProductImageRegion` overlay preview lên base image (`visual.tsx: ProductImageRegion`, base ở z-0, preview ở z-10).

**Cái gì ĐÚNG:** topology 3 mode đã đúng — Modal/Preview-button gói preview trong dialog, Product Page inline; nút Personalize/Show Preview xuất hiện đúng mode; Product Page overlay preview lên product image.

**Cái gì SAI / THIẾU:**
1. **KHÔNG hỗ trợ preview style per-device.** Customily cho chọn khác nhau desktop/mobile; ta chỉ có 1 `previewStyle` chung. Khi toggle device (desktop↔mobile) canvas dùng cùng `previewStyle`. → Không thể mô phỏng "desktop=Modal, mobile=Product Page". *(Khoảng cách cấp data-model.)*
2. **KHÔNG hỗ trợ kết hợp Product Page + Show Preview Button.** `previewStyle` là enum đơn loại trừ nhau. Customily TIP cho phép Product Page kèm thêm nút Show Preview mở modal. → Không thể mô phỏng tổ hợp này. *(Khoảng cách cấp data-model; có thể do spec MakeIt cố ý rút gọn — cần PO xác nhận.)*
3. **Product Page: Customily nói preview "thay thế" (replaces) product image**, ta overlay (base image vẫn nằm phía sau z-0, preview z-10 đè lên). Thị giác gần tương đương vì preview che kín base, nhưng semantically base image vẫn render. Thiếu nhỏ.
4. Modal entry heading = "Personalize your item"; Preview-button heading = "Your personalization preview" (`actions.tsx: ENTRY_HEADING`). Đúng ngữ nghĩa Customily. Không sai.

### C. Design đích

**Mức ưu tiên sửa:**

**P0 — Faithful per không cần đổi data-model (giữ enum đơn nếu PO chốt rút gọn):**
- Giữ topology 3 mode hiện tại (đã đúng). Đảm bảo khi đổi `previewStyle`, các setting phụ thuộc (sticky, scrollbar, button visibility) reconcile đúng — đã làm qua `deriveAvailability` + `reconcileApplicability`. Verify thêm: chuyển sang Modal → ẩn sticky badge, ẩn scroll-sim; chuyển sang Preview-button → entry chỉ chứa preview (không options).

**P1 — Nếu PO muốn faithful 100% Customily:**
- Thêm `previewStyleDesktop` / `previewStyleMobile` (hoặc map per-device) để canvas nhận style riêng theo `device`. Panel cần 2 selector theo thiết bị. Khi `device='mobile'`, canvas dùng `previewStyleMobile`.
- Thêm flag `productPageShowPreviewButton` (boolean, chỉ enable khi `previewStyle==='product-page'`) để render thêm nút "Show Preview" trên product page, mở modal chứa preview (áp dụng TIP Customily). Thêm `data-testid="product-page-show-preview-cta"`.

**Anchor test-id mới (nếu P1):** `product-page-show-preview-cta`.

**Buyer-demo transitions:** không cần action reducer mới cho P0. Cho P1: thêm `OPEN_ENTRY` kind `'product-page-preview'` (hoặc tái dùng `preview-button`) khi click nút Show Preview trên Product Page.

### D. Verification checklist

- [ ] Modal: product page hiển thị nút "Personalize" (`personalize-cta`); click → mở dialog (`entry-panel`) chứa preview + options; preview cập nhật khi đổi option.
- [ ] Product Page: KHÔNG có nút Personalize; options inline trong product form; preview hiển thị đè product image (`product-image-region`); preview cập nhật real-time.
- [ ] Preview-button: product page hiển thị options inline + nút "Show Preview" (`preview-personalization-cta`) cuối options; KHÔNG có preview trên page; click Show Preview → modal chứa CHỈ preview (`entry-preview-visual`), không options.
- [ ] Đổi previewStyle → sticky preview badge chỉ hiện ở Product Page; scrollbar cue chỉ hiện ở Modal.
- [ ] (P1, nếu làm) Desktop chọn Modal, Mobile chọn Product Page → canvas mobile render Product Page topology đúng.
- [ ] (P1, nếu làm) Product Page + Show Preview Button ON → product page có thêm nút Show Preview; click mở modal preview.

---

## 2. Cart preview (boolean)

### A. Kỳ vọng Customily

Nguồn: [How to add the customized product image to the cart](https://help.customily.com/articles/7619702157) + [How to add a link so customers can view the personalization on their cart](https://help.customily.com/articles/3673618539) (truy cập 2026-07-16).

Customily lưu customization vào **line item properties** của Shopify cart:
- `item.properties['_customily-thumb']` — **thumbnail ảnh customize** để hiển thị trong cart (bài 7619702157).
- `item.properties['_customily-preview']` — để render link **"View Personalization"** trong cart (bài 3673618539).

Cả hai đều **yêu cầu seller edit Shopify theme code** (không tự động): tìm file cart (`cart-template.liquid` / `cart.liquid` / `template--cart.liquid`) và pop-up cart (`header.liquid` / `ajax-cart-template.liquid` / `mini-cart.liquid`), thêm điều kiện kiểm tra property.

**Hành vi (theo bài):**
- Khi `_customily-thumb` tồn tại → cart item hiển thị **ảnh customize** thay cho ảnh gốc; ngược lại → hiển thị **ảnh gốc** của theme.
- Khi `_customily-preview` tồn tại → hiển thị link **"View Personalization"** (text có thể đổi); ngược lại → không có link.
- Text của link có thể chỉnh ("View personalization" → tuỳ ý).

**Default:** `Không công bố` trực tiếp cho toggle "Cart preview" (Customily không mô tả một toggle ON/OFF cho feature này — nó là kết quả của việc có preview data + theme code edit). Spec MakeIt (`DISCOVERY/settings/research/SETTING.md 4.1.1`) đặt default **ON**.

**Edge case (theo bài):** feature phụ thuộc preview data có thể render lại ở cart context; preview unavailable → fallback title + option summary (theo spec).

### B. Hiện trạng implementation

**Cart line render** (`StorefrontPreviewCanvas.cart.tsx`, `CartLineRow`):
- `showPreview = cartPreview && item.hasPreview === true && Boolean(item.previewImage)` (~line 378).
- Thumbnail: `showPreview` → `<img src={item.previewImage}>` (ảnh customize); `!showPreview` → **ô xám neutral** (`STANDARD_THUMBNAIL_COLOR = '#94a3b8'`, line ~110) KHÔNG có ảnh.
- "View personalization" button (~line 412): điều kiện `item.hasPreview === true && item.previewImage && onViewPersonalization` — **KHÔNG kiểm tra `cartPreview`**.
- Thumbnail size `h-10 w-8` (40×32px).
- `data-testid`: `cart-line`, `cart-line-thumbnail` (`data-cart-preview` true/false), `cart-view-personalization`.
- Default: `cartPreview: true` (`settings.fixture.ts`).

**Cái gì ĐÚNG:** toggle ON → thumbnail customize + summary; có "View personalization" button; có data-testid cho verify.

**Cái gì SAI / THIẾU:**
1. **"View personalization" button KHÔNG bị gate bởi `cartPreview`.** Khi `cartPreview=false`, thumbnail đổi sang ô xám nhưng **link "View personalization" vẫn hiện** (chỉ phụ thuộc `hasPreview`). Theo Customily, cả thumbnail custom VÀ link View Personalization đều đến từ cùng `_customily-*` properties → bật/tắt đồng bộ. → **Bug: tắt Cart preview nhưng link vẫn hiện.**
2. **OFF state hiển thị ô xám thay vì ảnh gốc.** Customily luôn hiển thị ảnh trong cart (custom thumb NẾU có, ngược lại **ảnh gốc** của theme). Ta render ô xám trống → không trung thực. Khi OFF (hoặc không có custom thumb) nên hiển thị **ảnh sản phẩm gốc** (base product image, vd `/images/storefront/lion-gang/daddy.jpg`).
3. Spec nói "OFF: cart item chỉ hiển thị text options" — nhưng Customily thực tế luôn có ảnh sản phẩm. Đây là **khoảng cách giữa spec MakeIt và Customily**. Nên chốt với PO: faithful Customily = luôn có ảnh (custom hoặc gốc); toggle chỉ điều khiển custom thumb + link.

### C. Design đích

1. **Gate "View personalization" bởi `cartPreview`** — đổi điều kiện thành `cartPreview && item.hasPreview && item.previewImage && onViewPersonalization`. Khi OFF, ẩn link.
2. **Khi OFF (hoặc không có custom thumb), hiển thị ảnh gốc sản phẩm** trong thumbnail thay vì ô xám. Dùng ảnh base product (cùng `previewImage` fallback hoặc một `baseProductImage` cố định). Giữ `data-cart-preview="false"` để verify.
3. Khi ON: thumbnail = ảnh customize (`item.previewImage`), có link "View personalization" (`data-testid="cart-view-personalization"`), `data-cart-preview="true"`.
4. Tùy chọn: thêm badge/note "Customized" trên line khi `showPreview` để rõ hơn (Customily không yêu cầu, chỉ gợi ý UX).

**Anchor test-id:** giữ `cart-line-thumbnail` (`data-cart-preview`), `cart-view-personalization`. Không cần thêm.

**Reducer:** không cần action mới — `cartPreview` chỉ là prop read-only truyền vào `CartDrawer`/`CartPage`/`CartLineRow`.

### D. Verification checklist

- [ ] Cart preview ON + có customize → thumbnail là ảnh customize; `data-cart-preview="true"`; có link "View personalization".
- [ ] Cart preview OFF → thumbnail là **ảnh sản phẩm gốc** (KHÔNG phải ô xám); `data-cart-preview="false"`; **KHÔNG có link "View personalization"**.
- [ ] Tắt Cart preview → link "View personalization" biến mất ngay (reconcile), không còn `cart-view-personalization`.
- [ ] Bật lại Cart preview → link + custom thumb quay lại.
- [ ] Cart Drawer và Cart Page đều tuân theo cùng `cartPreview` (cả hai surface).
- [ ] Empty cart → "Your cart is empty" (không lệch do cartPreview).

---

## 3. Sticky preview (boolean, chỉ Product Page)

### A. Kỳ vọng Customily

Nguồn: [Add Sticky Preview](https://help.customily.com/articles/1192282012-add-sticky-preview) (truy cập 2026-07-16).

- "Sticky Preview keeps the preview visible at the top of the page while customers scroll through the personalization options. When enabled, the preview remains fixed on the screen as the user scrolls up or down the page."
- **`Công bố`:** "Sticky preview is only available when the preview style **Product Page Preview** is set." → chỉ Product Page.
- **Edge case `Công bố`:** "Sticky Preview is not compatible with all Shopify themes. Some themes may not work correctly... test your product page after enabling it. If issues, disable and contact support."

**Default:** `Không công bố` trực tiếp (bài nói "When enabled"). Spec MakeIt đặt default **ON** (`DISCOVERY/settings/research/SETTING.md 4.1.3`, `settings.fixture.ts`).

### B. Hiện trạng implementation

**Availability gate** (`settings.state.ts: deriveAvailability` ~line 140): `stickyPreview.enabled` chỉ true khi `previewStyle === 'product-page'`, ngược lại reason = "Sticky preview is only available with Product Page Preview...". Panel disable toggle khi không hợp lệ (`StorefrontSettingsPanel.tsx` sticky row).

**Visual** (`StorefrontPreviewCanvas.visual.tsx`):
- `stickyActive = state.stickyPreview && availability.stickyPreview.enabled` (~line 73).
- Badge `data-testid="sticky-preview"` hiện khi stickyActive (~line 150).
- `ring-2 ring-primary` quanh `product-image-stage` khi stickyActive.
- **Scroll simulation** (`ProductInteractionRegion` ~line 336): `scrollTransform = demo.scrollSimulated ? (state.stickyPreview ? 'translate-y-0' : 'translate-y-12 opacity-80') : 'translate-y-0'`. Nút "Simulate page scroll" (`simulate-page-scroll`) chỉ ở desktop Product Page (`applicability.pageScrollAllowed = device==='desktop' && previewStyle==='product-page'`, interactions.ts:166).
- `data-scroll-state` = `pinned` | `moving` | `idle` trên `product-interaction-region`.
- Text `scroll-simulation-result`: "Page scroll demonstrated with preview pinned..." (sticky ON) / "...preview moving down..." (sticky OFF).

**Cái gì ĐÚNG:** gate Product-page-only đúng; badge sticky đúng; nút simulate chỉ desktop Product Page; reconcile clear `scrollSimulated` khi rời Product Page.

**Cái gì SAI / THIẾU:**
1. **Mô phỏng scroll chỉ dịch chuyển vùng ảnh (product-interaction-region), KHÔNG dịch chuyển cột options/form.** Customily: preview **cố định** trong khi **options cuộn**. Ta: khi sticky ON preview đứng yên (translate-y-0), khi OFF preview trượt xuống — nhưng **cột form/options không bao giờ cuộn**. → Không mô tả được chuyển động tương đối "form cuộn qua preview pinned" — bản chất của sticky. Mô phỏng hiện tại chỉ cho thấy "preview đứng/trượt", thiếu "options cuộn".
2. **Mobile bị loại trừ hoàn toàn** khỏi scroll simulation (`pageScrollAllowed` desktop-only). Customily không nói sticky chỉ desktop; spec MakeIt ghi "viewport quá nhỏ (mobile) → fallback non-sticky" (`DISCOVERY/settings/research/SETTING.md 4.1.3` edge case). Hiện trạng: mobile Product Page không có nút simulate → không thể demo sticky trên mobile (và cũng không có fallback indicator). Thiếu nhất quán với spec edge case mobile.
3. Badge "Sticky preview" là nhãn trạng thái; hợp lý nhưng Customily thực tế là preview **pin trên cùng page**, không phải badge. OK cho mô phỏng.

### C. Design đích

1. **Mở rộng scroll simulation để minh hoạ chuyển động tương đối:** khi `scrollSimulated`:
   - Sticky ON → preview **pinned** (translate-y-0) VÀ cột options **trượt lên/xuống** (vd `translate-y` ngược chiều hoặc một "page content" overlay cuộn). Thêm `data-testid="sticky-pinned-content"` cho vùng pinned và `data-testid="scrolling-options"` cho vùng cuộn.
   - Sticky OFF → cả preview VÀ options cùng trượt (page scroll bình thường, preview không pinned).
2. **Mobile Product Page:** thêm indicator/nút simulate hoặc fallback note. Theo spec edge case, mobile có thể fallback non-sticky → hiển thị reason text (vd `data-testid="sticky-mobile-unavailable-reason"`: "Sticky preview falls back to non-sticky on mobile."). Quyết định: hoặc cho simulate trên mobile, hoặc hiển thị fallback note rõ. (Customily `Không công bố` mobile-specific; theo spec MakeIt thì fallback.)
3. Giữ badge `sticky-preview` + ring khi stickyActive.
4. Khi sticky ON nhưng previewStyle ≠ product-page → `stickyActive=false` (đã đúng, verify).

**Anchor test-id mới:** `sticky-pinned-content`, `scrolling-options`, `sticky-mobile-unavailable-reason` (nếu chọn fallback mobile).

**Reducer:** tái dùng `TOGGLE_PAGE_SCROLL`; có thể thêm field `optionsScrollOffset` trong `BuyerDemoState` để track vị trí cuộn form nếu muốn minh hoạ chi tiết hơn.

### D. Verification checklist

- [ ] Sticky toggle disable + reason khi previewStyle ≠ Product Page.
- [ ] Product Page + Sticky ON → badge `sticky-preview` hiện; ring quanh `product-image-stage`.
- [ ] Product Page + Sticky ON + "Simulate page scroll" → preview **pinned**, options **cuộn**; `data-scroll-state="pinned"`; text "preview pinned".
- [ ] Product Page + Sticky OFF + "Simulate page scroll" → preview + options cùng trượt; `data-scroll-state="moving"`; text "preview moving".
- [ ] Rời Product Page (sang Modal/Preview-button) → `scrollSimulated` clear, badge ẩn, nút simulate biến mất.
- [ ] (Theo spec) Mobile Product Page → có fallback indicator hoặc simulate; không crash.

---

## 4. Zoom mode (`none` | `hover` | `click`) + Zoom on mobile (boolean)

### A. Kỳ vọng Customily

Nguồn: [Preview zoom style settings](https://help.customily.com/articles/6022650578-preview-zoom-style-settings) (truy cập 2026-07-16).

- 3 chế độ: **No Zoom** / **Zoom on hover** / **Zoom on click**. Cấu hình **riêng cho desktop và mobile**.
- **`Công bố`:** "The selected zoom setting will be applied to all products using Customily."
- **No zoom:** buyer không thể zoom.
- **Zoom on hover (`Công bố`):** "hovering over the canvas **scales it to 2×**, providing a magnified view of the personalization details." → hover trực tiếp phóng to **chính canvas** lên 2×.
- **Zoom on Click (`Công bố`):** "clicking the preview opens a **secondary dialog** displaying the canvas at **2× zoom**, **positioned next to the original preview**." Tip: khuyến nghị khi buyer cần tương tác preview (reposition/resize uploaded images).
- **Mobile (`Công bố`):** "When enabled, a **Click to Zoom** button will appear on the preview on mobile devices." → mobile dùng nút "Click to Zoom".

**Default:** `Không công bố` trực tiếp (bài mô tả từng option, không nêu default). Spec MakeIt đặt default **No Zoom** (`zoomMode:'none'`).

### B. Hiện trạng implementation

**Applicability** (`interactions.ts: deriveDemoApplicability` ~line 160):
- `zoomAllowed = state.zoomMode !== 'none' && (device === 'desktop' || state.zoomOnMobile)`.
- `hoverLensAllowed = device === 'desktop' && zoomAllowed && state.zoomMode === 'hover'`.

**Visual** (`visual.tsx`):
- Zoom cue: `data-testid="zoom-cue"` (desktop) / `"mobile-zoom-cue"` (mobile), `data-mode`, label "2× on hover"/"2× on click", icon ZoomIn/MousePointer2 (~line 140-156). Hiện khi `zoomAllowed`.
- **Hover** (`ProductInteractionRegion` ~line 365-390): nút **"Inspect 2× product detail"** (`inspect-product-detail`) thêm `onMouseEnter/onMouseLeave/onFocus/onBlur` → dispatch `SHOW_LENS`/`HIDE_LENS`. Click → `OPEN_DETAIL`.
- **Click:** nút "Inspect 2× product detail" → click `OPEN_DETAIL` → mở `ProductDetailDialog` (~line 190) — overlay `absolute inset-0` che stage, nội dung **"2× illustrative detail"** (placeholder box), nút "Close product detail".
- None / mobile-off → `zoom-unavailable-reason` text.

**Reducer** (`interactions.ts`): `SHOW_LENS`/`HIDE_LENS` set `zoomLensVisible` (line 302-306). `OPEN_DETAIL`/`CLOSE_DETAIL` set `detailPanelOpen`.

**Cái gì ĐÚNG:** gate zoom (none/mobile-off đúng); zoom cue hiển thị đúng mode; click mở dialog; reconcile clear lens/detail khi zoom invalid.

**Cái gì SAI / THIẾU (quan trọng):**
1. **🔴 CRITICAL — Hover zoom KHÔNG tạo hiệu ứng phóng to nào.** `zoomLensVisible` được set qua `SHOW_LENS`/`HIDE_LENS` nhưng **không bao giờ được tầng render消费**. `ProductVisualStage` không nhận `zoomLensVisible` (props chỉ có `zoomAllowed`, không có `zoomLensVisible`); grep `zoomLensVisible` chỉ match trong `interactions.ts` + test, **không match trong bất kỳ `.tsx` render nào**. → Hover vào preview ở mode "Zoom on hover" **không có gì thay đổi thị giác** — buyer không thấy 2×. Đây là hành vi **broken** so với Customily ("scales it to 2×").
2. **Click zoom mở overlay che kín stage** (`absolute inset-0`), không "positioned next to the original preview" như Customily. Và nội dung là placeholder "2× illustrative detail" (box gradient), **không phải preview thật phóng to**. Khoảng cách thị giác + ngữ nghĩa.
3. **Mobile: nút tên "Inspect 2× product detail"**, Customily gọi là **"Click to Zoom" button**. Sai nhãn.
4. **Hover mode vẫn hiện nút "Inspect" (click mở detail)** — Customily hover là **chỉ hover** (không nút click). Code comment nói đây là "keyboard equivalent" cho a11y (cố ý). Đây là **độ lệch có chủ ý** — nên ghi rõ/verify với PO; nếu faithful 100% thì hover mode ẩn nút click.
5. **Zoom cấu hình riêng desktop/mobile** theo Customily; ta có `zoomMode` chung + `zoomOnMobile` boolean (mobile bật/tắt zoom, không chọn mode riêng). Khoảng cách nhỏ (mobile luôn dùng click semantics).
6. Click dialog: Customily khuyến nghị click zoom cho reposition/resize ảnh upload — ta không mô phỏng tương tác reposition trong dialog.

### C. Design đích

1. **🔴 P0 — Sửa hover zoom render.** Truyền `zoomLensVisible` (hoặc `demo.zoomLensVisible`) vào `ProductVisualStage`. Khi `zoomLensVisible===true`, áp dụng transform phóng to 2× lên vùng preview (vd `scale-[2]` trên image, hoặc một lens overlay hiển thị vùng bị phóng to). Thêm `data-testid="zoom-lens"` (hoặc `data-zoom-active="true"` trên `product-image-stage`) để verify. Mục tiêu: hover → preview phóng to 2× (theo Customily "scales it to 2×"); rời chuột/blur → trở về thường.
2. **P1 — Click zoom dialog:** thay "2× illustrative detail" placeholder bằng **preview thật phóng to 2×** (dùng cùng ảnh preview). Vị trí: giữ overlay cho đơn giản HOẶC đặt **bên cạnh** preview gốc (Customily "positioned next to"). Khuyến nghị: overlay inset-0 cho mobile; bên cạnh cho desktop nếu layout cho phép. Thêm `data-testid="zoom-detail-preview"` chứa ảnh phóng to.
3. **P1 — Mobile label:** đổi "Inspect 2× product detail" → **"Click to Zoom"** trên mobile (giữ "Inspect..." cho desktop click nếu muốn, hoặc thống nhất "Click to Zoom"). Ưu tiên khớp Customily mobile.
4. **P2 — Hover mode a11y:** quyết định với PO — giữ nút click cho keyboard (ghi rõ deviation) hay ẩn nút click trong hover mode. Nếu giữ, verify keyboard (focus+Enter) vẫn mở detail.
5. **P2 — Reposition in click dialog:** nếu mô phỏng image-upload, thêm drag sample trong click-zoom dialog (nâng cao, optional).

**Anchor test-id mới:** `zoom-lens` (hoặc `product-image-stage` thêm `data-zoom-active`), `zoom-detail-preview`.

**Reducer:** giữ `SHOW_LENS`/`HIDE_LENS`/`OPEN_DETAIL`/`CLOSE_DETAIL`; đảm bảo `zoomLensVisible` thật sự dẫn tới render (P0).

### D. Verification checklist

- [ ] No Zoom (desktop & mobile) → KHÔNG có cue, KHÔNG có nút zoom; `zoom-unavailable-reason` = "zoom is set to None".
- [ ] Zoom on hover (desktop): hover `inspect-product-detail`/preview → **preview phóng to 2×** (`data-zoom-active="true"` / `zoom-lens` hiện); rời chuột → trở về thường.
- [ ] Zoom on hover: `SHOW_LENS`/`HIDE_LENS` dispatch VÀ render phản ánh (test hiện tại chỉ check dispatch — cần thêm assert render).
- [ ] Zoom on click (desktop): click → mở dialog 2× chứa **preview phóng to** (không chỉ placeholder); close → ẩn.
- [ ] Mobile + zoomOnMobile ON (click mode): có nút **"Click to Zoom"**; click mở detail 2×.
- [ ] Mobile + zoomOnMobile OFF: KHÔNG có nút/cue; `zoom-unavailable-reason` = "mobile zoom is off".
- [ ] zoomMode='none' → zoomOnMobile toggle disable trong panel.
- [ ] Đổi zoomMode sang none → lens/detail clear (reconcile).

---

## 5. Image upload conflict resolution (`replace` | `composite`)

### A. Kỳ vọng Customily

Nguồn: [Image Upload Manipulation Options](https://help.customily.com/articles/7332928465-image-upload-manipulation-options) (truy cập 2026-07-16).

> **⚠️ Phát hiện quan trọng (độ tin cậy: CAO):** Bài Customily được trích dẫn (7332928465) là **"Image Upload Manipulation Options"** — mô tả các **nút điều khiển thao tác ảnh** dưới preview, **KHÔNG mô tả một toggle "replace vs composite"**. Bài nói:

- Trên preview có image-upload option, buyer có thể điều chỉnh ảnh trong placeholder bằng **tập nút điều khiển** xuất hiện **tự động dưới preview**:
  - **Zoom in / zoom out**
  - **Rotate**
  - **Move** (các hướng khác nhau)
- Ngoài nút, buyer có thể **di chuyển ảnh trực tiếp trên preview** (desktop) hoặc **touch controls** (mobile). Mobile touch controls: bật → ảnh/vector upload có thể move/rotate/resize bằng **touch gestures** + nút.
- **"Resize preview to fit image control buttons"** toggle:
  - Disabled → nút điều khiển cố định vị trí, preview **không đổi size**.
  - Enabled → preview **tự thu nhỏ** khi nút điều khiển xuất hiện (sau khi upload), phóng to lại khi không có nút. Tip: "recommended if your products don't have photo upload."
- Nút điều khiển **chỉ xuất hiện sau khi buyer upload ảnh**.

**Replace vs Composite:** **`Không công bố`** trong bài được trích dẫn. Khái niệm "ảnh upload thay thế preview (Replace)" vs "ghép vào artwork (Composite)" **không có** trong Customily Help Center article 7332928465.

**Default:** `Không công bố` (bài không nêu default cho manipulation hay resize-preview). Spec MakeIt đặt default **Composite** (`DISCOVERY/settings/research/SETTING.md 4.1.5`, `settings.fixture.ts`).

> **Hệ quả:** Nếu spec MakeIt định nghĩa "Image upload conflict resolution (replace/composite)" dựa trên Customily, thì **mapping đang sai** — bài Customily thực sự là về **manipulation controls + resize-preview**, không phải replace/composite. Cần PO/BA làm rõ: (a) replace/composite là khái niệm MakeIt riêng (không claim từ Customily), hoặc (b) setting nên được đổi tên/thêm để khớp Customily ("Image upload manipulation": control buttons + mobile touch + resize-preview). Đánh giá độ tin cậy: CAO (đọc trực tiếp bài live).

### B. Hiện trạng implementation

**Setting & helper** (`settings.fixture.ts`): `imageUploadConflictResolution: 'composite'` default; `imageUploadHelper` = "Choose whether buyer uploads replace the preview or are composed with the artwork."

**Visual** (`visual.tsx`):
- `isComposite = state.imageUploadConflictResolution === 'composite'`.
- `baseVisible = !uploadAttempted || isComposite` (~line 92) → composite: base artwork **vẫn hiện** + overlay cam "Composite artwork"; replace: base **ẩn**, overlay xanh "Replacement artwork" (~line 95-110).
- `upload-resolution` badge `data-resolution={state.imageUploadConflictResolution}` (~line 130).
- Nút "Try sample upload" (`try-sample-upload`) → `TRY_SAMPLE_UPLOAD` với resolution → `uploadAttempted=true`. Text `sample-upload-result` (~line 410). Nút "Reset sample upload".

**Cái gì ĐÚNG (cho khái niệm replace/composite):** toggle composite/replace thay đổi base-artwork visibility + label; có sample upload demo; reconcile giữ trạng thái.

**Cái gì SAI / THIẾU:**
1. **KHÔNG mô phỏng "Image Upload Manipulation" thực sự của Customily** — KHÔNG có nút điều khiển (zoom in/out, rotate, move) dưới preview sau upload; KHÔNG có mobile touch controls; KHÔNG có "resize preview to fit image control buttons". Đây mới là nội dung Customily tài liệu hóa.
2. **Replace/composite không có nguồn Customily** (xem A) → preview hiện tại mô phỏng một khái niệm MakeIt riêng. Nếu giữ, cần dán nhãn rõ "MakeIt concept, không từ Customily". Nếu faithful Customily, cần thay/bổ sung bằng manipulation controls.
3. `upload-resolution` badge label = "Artwork upload" (chung cho cả 2 mode) — chỉ phân biệt qua overlay color/text + `data-resolution`. OK để verify nhưng text label không nói rõ mode.

### C. Design đích

**Cần PO chốt hướng trước khi code.** 2 lựa chọn:

**Lựa chọn 1 — Giữ khái niệm MakeIt "replace/composite" (không claim Customily):**
- Cập nhật helper text/copy: bỏ ngôn từ "theo Customily"; ghi rõ đây là hành vi MakeIt.
- Giữ demo composite/replace hiện tại nhưng làm rõ thị giác: composite = base + overlay ghép; replace = ảnh upload đứng riêng (base ẩn). Thêm `data-testid="upload-mode-indicator"` text rõ "Composite" / "Replace" thay vì chỉ overlay.
- Verify: đổi replace→composite → base artwork hiện lại; đổi composite→replace → base ẩn.

**Lựa chọn 2 — Faithful Customily "Image Upload Manipulation" (khuyến nghị nếu mục tiêu là clone Customily):**
- Thêm mô phỏng **nút điều khiển** dưới preview (chỉ sau upload): zoom in/out, rotate, move (4 hướng). `data-testid="image-control-zoom-in"`, `"image-control-rotate"`, `"image-control-move-*"`.
- Thêm toggle **"Mobile touch controls"** → trên mobile preview, hiện indicator touch (move/rotate/resize gesture).
- Thêm toggle **"Resize preview to fit image control buttons"** → khi ON + đã upload, preview thu nhỏ để chừa chỗ nút; khi OFF, nút cố định vị trí, preview không đổi size. `data-testid="resize-preview-fit-toggle"` + `data-testid="preview-resized"` khi thu nhỏ.
- (Tùy chọn) giữ replace/composite như một setting MakeIt bổ sung, nhưng tách bạch khỏi "manipulation" Customily.

**Anchor test-id mới (Lựa chọn 2):** `image-control-zoom-in`, `image-control-rotate`, `image-control-move-up/down/left/right`, `mobile-touch-controls-indicator`, `resize-preview-fit-toggle`, `preview-resized`.

**Reducer (Lựa chọn 2):** thêm `IMAGE_CONTROL_ZOOM_IN/OUT`, `IMAGE_CONTROL_ROTATE`, `IMAGE_CONTROL_MOVE`, `TOGGLE_MOBILE_TOUCH`, `TOGGLE_RESIZE_FIT` + state `imageZoomLevel`, `imageRotation`, `imageOffset`, `mobileTouchEnabled`, `resizeFitEnabled`.

### D. Verification checklist

**Lựa chọn 1 (giữ replace/composite):**
- [ ] Composite + Try sample upload → base artwork vẫn hiện + overlay "Composite artwork"; `data-resolution="composite"`.
- [ ] Replace + Try sample upload → base artwork ẩn + overlay "Replacement artwork"; `data-resolution="replace"`.
- [ ] Đổi replace↔composite khi đã upload → base artwork ẩn/hiện tương ứng ngay.
- [ ] Reset sample upload → trở về base sample (uploadAttempted=false).
- [ ] Copy/helper KHÔNG claim "theo Customily" cho replace/composite.

**Lựa chọn 2 (faithful Customily manipulation) — nếu PO chốt:**
- [ ] Sau upload, xuất hiện nút zoom in/out, rotate, move dưới preview (desktop).
- [ ] Mobile touch controls ON → indicator touch hiện trên mobile preview.
- [ ] Resize-preview-fit ON → preview thu nhỏ khi nút xuất hiện; OFF → preview không đổi size.
- [ ] Nút điều khiển KHÔNG xuất hiện trước khi upload.

---

## Tóm tắt các gap lớn nhất (priority)

| # | Setting | Gap | Mức độ | Loại |
|---|---|---|---|---|
| 1 | Zoom mode | **Hover zoom không render phóng to** (`zoomLensVisible` dead state, không消费 ở render) | 🔴 P0 | Bug |
| 2 | Cart preview | **"View personalization" link không bị gate bởi `cartPreview`** — tắt vẫn hiện | 🔴 P0 | Bug |
| 3 | Image upload | **Replace/composite KHÔNG có nguồn Customily**; Customily thực là "manipulation controls" (zoom/rotate/move + resize-preview) — chưa được mô phỏng | 🟠 P1 | Spec/Mapping mismatch |
| 4 | Preview style | **Không hỗ trợ preview style per-device** (Customily cho khác desktop/mobile) | 🟠 P1 | Data-model gap |
| 5 | Cart preview | **OFF hiển thị ô xám** thay vì ảnh sản phẩm gốc (Customily luôn có ảnh) | 🟡 P2 | Visual fidelity |
| 6 | Zoom mode | **Click zoom overlay che kín + placeholder**, không "next to" + không preview thật phóng to | 🟡 P2 | Visual fidelity |
| 7 | Sticky | **Scroll sim chỉ dịch ảnh, không dịch options** → thiếu "form cuộn qua preview pinned" | 🟡 P2 | Sim fidelity |
| 8 | Zoom mode | **Mobile label "Inspect 2× product detail"** vs Customily "Click to Zoom" | 🟡 P2 | Label |
| 9 | Preview style | **Không hỗ trợ Product Page + Show Preview Button** kết hợp (Customily TIP) | 🟢 P3 | Data-model (cần PO) |
| 10 | Zoom mode | Hover mode vẫn có nút click (deviation có chủ ý a11y) | 🟢 P3 | PO decision |

> **Ghi chú độ tin cậy:** Các tuyên bố về hành vi Customily (gap 1,2,5,6,7,8,10) dựa trên đọc trực tiếp Customily Help Center live (2026-07-16) — CAO. Gap 3 (replace/composite không có nguồn Customily) — CAO (đọc trực tiếp bài 7332928465). Gap 4, 9 (per-device, kết hợp mode) — CAO (Customily phát biểu rõ) nhưng việc "MakeIt có chủ ý rút gọn" là SUY ĐOÁN cần PO xác nhận.

---

## Phụ lục — Nguồn Customily (truy cập 2026-07-16)

| Setting | URL | Trích yếu |
|---|---|---|
| Preview style | https://help.customily.com/articles/9728198879-preview-styles | 3 style; per-device; Modal default; Product Page+Show Preview combinable |
| Sticky preview | https://help.customily.com/articles/1192282012-add-sticky-preview | Chỉ Product Page; fixed khi scroll; không tương thích mọi theme |
| Zoom mode | https://help.customily.com/articles/6022650578-preview-zoom-style-settings | No/hover(2× scale)/click(2× dialog bên cạnh); mobile "Click to Zoom" |
| Image upload | https://help.customily.com/articles/7332928465-image-upload-manipulation-options | Manipulation controls (zoom/rotate/move) + mobile touch + resize-preview; KHÔNG có replace/composite |
| Cart preview (image) | https://help.customily.com/articles/7619702157 | `_customily-thumb` → custom thumb trong cart, cần theme edit |
| Cart preview (link) | https://help.customily.com/articles/3673618539 | `_customily-preview` → link "View Personalization" trong cart, cần theme edit |