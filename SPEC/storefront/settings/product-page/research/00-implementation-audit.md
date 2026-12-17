# Audit: Settings Preview — Implementation gaps

> **Scope:** `FE-build/src/views/settings/*` + `DISCOVERY/settings/research/SETTING.md` section 4.1
> **Goal:** trace every Storefront Appearance setting from panel control → reducer → availability → canvas preview, and flag bugs/gaps. Printfile / Integrations / Developer settings are also audited for completeness even though they have no live storefront preview.

---

## 1. Tổng quan kiến trúc

Trang Settings Preview render `SettingsView` với một `settingsReducer` toàn cục (`settings.state.ts`). State merchant được truyền xuống `StorefrontSettingsPanel` (panel điều khiển bên trái) và `StorefrontPreviewCanvas` (canvas preview bên phải).

Flow cơ bản:

1. **Panel control** (`StorefrontSettingsPanel.tsx`): seller tương tác → gọi `dispatch(...)` một `SettingsAction`.
2. **Reducer** (`settings.state.ts`): `settingsReducer` cập nhật state; `deriveAvailability` tính toán điều kiện kích hoạt cho `stickyPreview`, `showScrollbar`, `cmyk`.
3. **Canvas** (`StorefrontPreviewCanvas.tsx`): mỗi lần `state` hoặc `device` thay đổi, `deriveDemoApplicability` được gọi (`StorefrontPreviewCanvas.interactions.ts:151`) để tính các cổng (entryKind, zoomAllowed, hoverLensAllowed, pageScrollAllowed, optionsScrollAllowed, tooltipAllowed, accordionEnabled). Một effect dispatch `RECONCILE_APPLICABILITY` để dọn dẹp demo state không còn hợp lệ (đóng entry sai mode, tắt zoom lens, reset scroll, collapse accordion, v.v.).
4. **Buyer-demo state** (`buyerDemoReducer`) quản lý trạng thái mua hàng giả lập (lựa chọn option, upload, zoom, giỏ hàng, v.v.) và không bao giờ dispatch `SettingsAction`.
5. **Canvas children**:
   - `StorefrontPreviewCanvas.visual.tsx` — ảnh sản phẩm, zoom, sticky, upload.
   - `StorefrontPreviewCanvas.options.tsx` — options, swatch, tooltip, accordion, scrollbar, placement.
   - `StorefrontPreviewCanvas.actions.tsx` — CTA (Personalize / Show Preview / Share), entry dialog, Add to cart, Reset demo.
   - `StorefrontPreviewCanvas.cart.tsx` — cart drawer / page.

Nhìn chung, hầu hết các setting Storefront đều có preview tương ứng. Các setting Printfile / Developer / Integrations không có preview theo thiết kế (copy trong panel đã cảnh báo đây là demo, không áp dụng thực tế). Tuy nhiên vẫn còn một số bug và khoảng trống đáng chú ý.

---

## 2. Bảng tổng hợp issues

| Setting | File:Line | Issue type | Mô tả | Mức độ |
|---|---|---|---|---|
| **Cart preview** | `StorefrontPreviewCanvas.cart.tsx:364` | Bug | Khi `cartPreview = false`, thumbnail trở về màu chuẩn nhưng nút **“View personalization”** vẫn hiển thị, vi phạm trạng thái OFF theo spec (chỉ text options). | **Major** |
| **Move personalization options** | `StorefrontPreviewCanvas.options.tsx:327-345` | Missing | `optionsPlacement` chỉ thay đổi `data-placement` và chú thích văn bản; không thực sự di chuyển vị trí card options trong preview (Auto/Inside/Before/After đều render cùng một vị trí). | **Major** |
| **Printfile format** | `PrintfileSettingsPanel.tsx:63-76` | Missing | Dropdown chỉ có `PNG` / `EPS`; spec 4.2.1 yêu cầu JPG, PDF, AI, DXF, OFM, EMB. | **Major** |
| **Sticky preview** | `StorefrontPreviewCanvas.visual.tsx:82`, `StorefrontPreviewCanvas.interactions.ts:166` | Incorrect | Trên mobile Product Page (`device === 'mobile'`) vẫn render nhãn/ring **Sticky preview** dù spec 4.1.3 yêu cầu fallback non-sticky khi viewport nhỏ. | **Minor** |
| **Tooltip type** | `StorefrontPreviewCanvas.options.tsx:71-72` | Missing / Incorrect | Chế độ **Custom tooltip** không có nội dung custom thực; fallback chung `“Number of kids”` gần như giống value tooltip, không minh họa được sự khác biệt Custom vs Value. | **Minor** |
| **Printfile DPI** | `PrintfileSettingsPanel.tsx:80-95` | Missing | Chỉ có preset 150 / 300; spec 4.2.2 đề cập tùy chọn **Custom** (nếu hỗ trợ). | **Minor** |
| **Custom CSS / JavaScript / Load theme scripts** | `DeveloperSettingsPanel.tsx:50-99` | Missing (documented) | Các giá trị được lưu state nhưng không áp dụng vào canvas preview; copy trong panel đã cảnh báo điều này, nhưng về mặt preview vẫn là một khoảng trống. | **Minor** |
| **Scope badge** | `StorefrontSettingsPanel.tsx:186-250` (InspectorRow) | Missing | Trong tab Storefront, `scope` được truyền vào `InspectorRow` nhưng không render badge `Store default` / `Campaign override allowed` / `Store guardrail` như spec 5.1 yêu cầu. | **Minor** |

**Tổng kết severity:**
- Critical: **0**
- Major: **3**
- Minor: **5**

---

## 3. Chi tiết từng setting

### 3.1. Cart preview

**Flow trace:**
- Panel: toggle trong `StorefrontSettingsPanel.tsx:484` dispatch `{ type: 'setCartPreview', value }`.
- Reducer: `settings.state.ts:38` cập nhật `cartPreview`.
- Availability: không có dependency trong `deriveAvailability`.
- Canvas: `StorefrontPreviewCanvas.tsx:448,474` truyền `cartPreview={state.cartPreview}` xuống `CartDrawer` / `CartPage`. `StorefrontPreviewCanvas.cart.tsx:326` tính `showPreview = cartPreview && item.hasPreview && previewImage`; dùng để ẩn/hiện thumbnail.

**Issue found:** `StorefrontPreviewCanvas.cart.tsx:364` render nút **“View personalization”** chỉ dựa trên `item.hasPreview === true && item.previewImage`, không kiểm tra `cartPreview`. Khi `cartPreview = false`, thumbnail bị ẩn đúng nhưng link preview vẫn còn, nghĩa là cart item không “chỉ hiển thị text options” như spec 4.1.1.

**Expected:** Nút `View personalization` cũng phải bị ẩn khi `cartPreview = false`.

**Suggested fix:** Thêm `cartPreview` vào điều kiện render `cart-view-personalization` trong `CartLineRow`.

---

### 3.2. Preview style

**Flow trace:**
- Panel: `StorefrontSettingsPanel.tsx:397` dispatch `{ type: 'setPreviewStyle', value }`; radio card render tại `StorefrontSettingsPanel.tsx:399-430`.
- Reducer: `settings.state.ts:40` cập nhật `previewStyle`.
- Availability: `deriveAvailability` (`settings.state.ts:105`) gating `stickyPreview` và `showScrollbar`.
- Canvas: `StorefrontPreviewCanvas.tsx:47-50` chọn `previewStyleTestId`; `StorefrontPreviewCanvas.tsx:309-326` phân nhánh layout (`modal` / `preview-button` / `product-page`); `StorefrontPreviewCanvas.interactions.ts:157-161` tính `entryKind`.

**Issue found:** Không phát hiện bug lớn. Các mode render đúng topology: modal mở entry dialog chứa preview+options; preview-button giữ options inline và mở dialog chỉ preview; product-page inline cả hai.

**Stale-state reconciliation:** Khi đổi mode, `RECONCILE_APPLICABILITY` đóng entry panel sai mode (`StorefrontPreviewCanvas.interactions.ts:191`), clear zoom/scroll/accordion không hợp lệ — hoạt động đúng.

**Expected:** Như hiện tại.

**Suggested fix:** Không có.

---

### 3.3. Sticky preview

**Flow trace:**
- Panel: `StorefrontSettingsPanel.tsx:515` dispatch `{ type: 'setStickyPreview', value }`; toggle bị disabled khi `availability.stickyPreview.enabled === false` (product-page ngoại trừ).
- Reducer: `settings.state.ts:42`.
- Availability: `settings.state.ts:109-112` chỉ bật khi `previewStyle === 'product-page'`.
- Canvas: `StorefrontPreviewCanvas.visual.tsx:82` tính `stickyActive = state.stickyPreview && availability.stickyPreview.enabled`; hiển thị nhãn/ring. `StorefrontPreviewCanvas.interactions.ts:166` tính `pageScrollAllowed = device === 'desktop' && previewStyle === 'product-page'`.

**Issue found:** `stickyActive` không tính đến `device`. Trên mobile Product Page, spec 4.1.3 yêu cầu fallback non-sticky khi viewport nhỏ; implementation vẫn render **“Sticky preview”** nhãn và ring.

**Expected:** Khi `device === 'mobile'`, preview nên fallback về non-sticky (không nhãn, không ring).

**Suggested fix:** Trong `ProductVisualStage`, `stickyActive` nên là `state.stickyPreview && availability.stickyPreview.enabled && device === 'desktop'`.

---

### 3.4. Zoom mode & Zoom on mobile

**Flow trace:**
- Panel: `StorefrontSettingsPanel.tsx:535` dispatch `setZoomMode`; `StorefrontSettingsPanel.tsx:554` dispatch `setZoomOnMobile`. Toggle mobile bị disable khi `zoomMode === 'none'`.
- Reducer: `settings.state.ts:44,46`.
- Availability: không có.
- Canvas: `StorefrontPreviewCanvas.interactions.ts:164` `zoomAllowed = zoomMode !== 'none' && (desktop || zoomOnMobile)`; `hoverLensAllowed` desktop + hover. `StorefrontPreviewCanvas.visual.tsx:162-170` hiển thị zoom cue; `StorefrontPreviewCanvas.visual.tsx:367` render Inspect button hoặc reason text.

**Issue found:** Không phát hiện bug. Mobile/desktop gating đúng, hover lens chỉ desktop, click detail mở trên cả hai khi được phép.

**Expected:** Như hiện tại.

**Suggested fix:** Không có.

---

### 3.5. Image upload conflict resolution

**Flow trace:**
- Panel: `StorefrontSettingsPanel.tsx:578` dispatch `setImageUploadConflictResolution`.
- Reducer: `settings.state.ts:48`.
- Canvas: `StorefrontPreviewCanvas.visual.tsx:85` tính `isComposite`; `baseVisible = !uploadAttempted || isComposite`; overlay màu và chữ `Composite artwork` / `Replacement artwork` thay đổi.

**Issue found:** Không phát hiện bug lớn. Chuyển đổi giữa Replace/Composite phản ánh đúng trên visual stage.

**Expected:** Như hiện tại.

**Suggested fix:** Không có.

---

### 3.6. Enable accordions on options

**Flow trace:**
- Panel: `StorefrontSettingsPanel.tsx:609` dispatch `setEnableOptionAccordions`.
- Reducer: `settings.state.ts:50`.
- Canvas: `StorefrontPreviewCanvas.interactions.ts:170` `accordionEnabled = state.enableOptionAccordions`; `StorefrontPreviewCanvas.options.tsx:270` render accordion.
- Reconciliation: `StorefrontPreviewCanvas.interactions.ts:223` collapse khi tắt.

**Issue found:** Không phát hiện bug. Accordion xuất hiện/ẩn đúng.

**Expected:** Như hiện tại.

**Suggested fix:** Không có.

---

### 3.7. Show scrollbar in options

**Flow trace:**
- Panel: `StorefrontSettingsPanel.tsx:640` dispatch `setShowScrollbar`; toggle bị disable khi không phải Modal.
- Reducer: `settings.state.ts:52`.
- Availability: `settings.state.ts:113-116` chỉ bật khi `previewStyle === 'modal'`.
- Canvas: `StorefrontPreviewCanvas.interactions.ts:167-168` `optionsScrollAllowed = modal && showScrollbar && availability...`; `StorefrontPreviewCanvas.options.tsx:66,299-307` bọc options trong scroll surface hoặc hiển thị chú thích “Scrollable options are demonstrated only when Modal preview and Show scrollbar are on.”

**Issue found:** Không phát hiện bug. Scroll surface chỉ xuất hiện khi đủ điều kiện; khi chuyển sang mode khác, reconcile reset `optionsScrollTop`.

**Expected:** Như hiện tại.

**Suggested fix:** Không có.

---

### 3.8. Swatch styles (shape / size / custom size / selection color)

**Flow trace:**
- Panel: `StorefrontSettingsPanel.tsx:666` swatch shape; `:686` swatch size; `:706` custom size; `:721` selection color. Custom size input chỉ hiện khi `swatchSize === 'custom'`.
- Reducer: `settings.state.ts:54-60`. `setSwatchCustomSize` clamp 16–64.
- Canvas: `StorefrontPreviewCanvas.options.tsx:35-44` `swatchDimensions` / `swatchRadius`; `:184-230` áp dụng `width/height`, `borderRadius`, `borderColor = swatchSelectionColor`.

**Issue found:**
- **Minor UI:** `ColorControl` (`StorefrontPreviewPanel.tsx:253-275`) dùng regex `/^#[\da-f]{6}$/i` cho color picker; nếu nhập mã không hợp lệ (ví dụ `red`, `#abc`), picker fallback về `#000000` nhưng text input vẫn giữ giá trị lỗi và state lưu giá trị lỗi. `borderColor` CSS bất hợp lệ nên selection color có thể không hiển thị.
- **Minor:** custom size clamped trong reducer nhưng panel không phản hồi khi giá trị bị cắt; người dùng có thể nhập `100` và thấy `64` mà không rõ lý do.

**Expected:** Lỗi mã màu nên được phản hồi trực quan (ví dụ picker hiển thị trạng thái lỗi hoặc validation từ chối). Custom size nên hiển thị giá trị thực tế sau clamp hoặc thông báo giới hạn.

**Suggested fix:** Thêm validation cho `ColorControl`; đồng bộ text input với giá trị hợp lệ hoặc hiển thị lỗi. Với custom swatch size, cập nhật input về giá trị đã clamp.

---

### 3.9. Tooltip type

**Flow trace:**
- Panel: `StorefrontSettingsPanel.tsx:741` dispatch `setTooltipType`.
- Reducer: `settings.state.ts:62`.
- Canvas: `StorefrontPreviewCanvas.interactions.ts:169` `tooltipAllowed = tooltipType !== 'none'`; `StorefrontPreviewCanvas.options.tsx:69-96` hiển thị tooltip trên desktop.

**Issue found:** Chế độ `custom` chỉ hiển thị chữ `“Number of kids”`, gần giống generic label, không phản ánh nội dung custom tooltip từ Option Set như spec 4.1.7.1 mô tả. Trong demo thiếu Option Set nên đây là hạn chế có thể chấp nhận, nhưng vẫn là khoảng trống so với spec.

**Expected:** `custom` nên minh họa một nội dung tooltip khác biệt rõ ràng (ví dụ `“Custom: Number of kids”` hoặc hard-code sample text).

**Suggested fix:** Thay đổi `tooltipText` cho `custom` thành một chuỗi khác biệt, hoặc thêm trường sample custom tooltip trong fixture.

---

### 3.10. Move personalization options (optionsPlacement + optionsPlacementSelector)

**Flow trace:**
- Panel: `StorefrontSettingsPanel.tsx:772` dispatch `setOptionsPlacement`; `:790` dispatch `setOptionsPlacementSelector`.
- Reducer: `settings.state.ts:64-66`.
- Canvas: `StorefrontPreviewCanvas.tsx:271-279` truyền xuống `OptionsPlacement`; `StorefrontPreviewCanvas.options.tsx:327-345` tính `effectivePlacement` dựa trên `knownTargets = ['#product-title','#product-form','#add-to-cart']`, render chú thích và `data-placement`.

**Issue found:** `OptionsPlacement` chỉ là một wrapper hiển thị chú thích và data attribute; card options **luôn** nằm trong `product-form-target` cho dù chọn `before`, `after`, hay `inside`. Spec 4.1.7.2 yêu cầu preview thể hiện vị trí options thay đổi theo placement; invalid/missing selector mới fallback Auto.

**Expected:** Preview nên di chuyển card options: `before` đặt trước product details, `after` đặt sau, `inside` đặt trong một target có selector khớp.

**Suggested fix:** Thêm logic render thực sự: ví dụ trong `StorefrontPreviewCanvas.tsx`, render `optionsPlacement` ở vị trí khác nhau dựa trên `effectivePlacement` (trước/sau/sau product image). Với `inside`, có thể dùng một container mẫu có `data-testid` khớp với `knownTargets`.

---

### 3.11. Personalize button style

**Flow trace:**
- Panel: `StorefrontSettingsPanel.tsx:800-810` chỉ hiển thị khi `previewStyle === 'modal'`; `ButtonStyleControl` dispatch `setButtonStyle` target `personalize` (`StorefrontSettingsPanel.tsx:276,291,306`).
- Reducer: `settings.state.ts:68-78` merge partial style.
- Canvas: `StorefrontPreviewCanvas.actions.tsx:336-347` áp dụng `projectButtonStyle(state.personalizeButtonStyle)` lên nút `Personalize`.

**Issue found:** Không phát hiện bug lớn. Khi `enabled = true`, 6 thuộc tính style được inline; khi `false`, nút kế thừa theme class.

**Expected:** Như hiện tại.

**Suggested fix:** Không có.

---

### 3.12. Preview your personalization button style

**Flow trace:**
- Panel: `StorefrontSettingsPanel.tsx:812-822` chỉ hiển thị khi `previewStyle === 'preview-button'`; dispatch target `previewPersonalization`.
- Reducer: `settings.state.ts:68-78`.
- Canvas: `StorefrontPreviewCanvas.actions.tsx:349-359` áp dụng style lên nút `Show Preview`.

**Issue found:** Không phát hiện bug lớn.

**Expected:** Như hiện tại.

**Suggested fix:** Không có.

---

### 3.13. Share button style

**Flow trace:**
- Panel: `StorefrontSettingsPanel.tsx:824-834` luôn hiển thị; dispatch target `share`.
- Reducer: `settings.state.ts:68-78`.
- Canvas: `StorefrontPreviewCanvas.actions.tsx:382-389` áp dụng style lên nút `Preview share`.

**Issue found:** Không phát hiện bug lớn.

**Expected:** Như hiện tại.

**Suggested fix:** Không có.

---

### 3.14. Printfile format

**Flow trace:**
- Panel: `PrintfileSettingsPanel.tsx:32` dispatch `setPrintFormat`; dropdown render tại `PrintfileSettingsPanel.tsx:63-76`.
- Reducer: `settings.state.ts:70-73`. Khi chọn PNG, reset `colorProfile` về `srgb`; khi chọn EPS giữ nguyên.
- Availability: `settings.state.ts:117-120` bật CMYK chỉ khi `printFormat === 'eps'`.
- Canvas: không có preview.

**Issue found:** Dropdown chỉ cung cấp `PNG` / `EPS`. Spec 4.2.1 liệt kê JPG, PDF, AI, DXF, OFM, EMB. Đây là khoảng trống chức năng so với spec, mặc dù tab này không preview.

**Expected:** Danh sách format phải phản ánh các lựa chọn trong spec (hoặc ít nhất là các format được hỗ trợ ở phase này).

**Suggested fix:** Thêm các `SelectItem` còn thiếu hoặc cập nhật spec nếu phạm vi phase này chỉ PNG/EPS.

---

### 3.15. Printfile DPI

**Flow trace:**
- Panel: `PrintfileSettingsPanel.tsx:80-95` radio 150 / 300.
- Reducer: `settings.state.ts:74`.
- Canvas: không có.

**Issue found:** Spec 4.2.2 đề cập tùy chọn **Custom** DPI. Implementation chưa có input custom.

**Expected:** Cung cấp radio `Custom` + input số khi chọn.

**Suggested fix:** Thêm giá trị `custom` vào type `PrintDpi` và render input có validation.

---

### 3.16. Bleed & Trim marks

**Flow trace:**
- Panel: `PrintfileSettingsPanel.tsx:99-125` toggles.
- Reducer: `settings.state.ts:76-78`.
- Availability: copy cảnh báo demo không validate format compatibility (`SETTINGS_COPY.bleedTrimCompatibility`).
- Canvas: không có.

**Issue found:** Không phát hiện bug. Các toggle hoạt động và reducer cập nhật đúng.

**Expected:** Như hiện tại.

**Suggested fix:** Không có.

---

### 3.17. Color profile

**Flow trace:**
- Panel: `PrintfileSettingsPanel.tsx:129-154` radio sRGB / CMYK; CMYK disabled khi `cmykAvailability.enabled === false`.
- Reducer: `settings.state.ts:80-83` từ chối `cmyk` nếu `printFormat !== 'eps'`.
- Availability: `settings.state.ts:117-120`.

**Issue found:** Không phát hiện bug. Dependency vector-format-only cho CMYK được thực hiện đúng.

**Expected:** Như hiện tại.

**Suggested fix:** Không có.

---

### 3.18. Custom CSS

**Flow trace:**
- Panel: `DeveloperSettingsPanel.tsx:50-64` textarea.
- Reducer: `settings.state.ts:84`.
- Canvas: không áp dụng.

**Issue found:** Không có preview effect. Panel copy đã cảnh báo rõ: *“This demo does not validate, sandbox, save, or run code.”* Đây là hạn chế có tính chất intentional.

**Expected:** Theo spec, đây là một escape hatch nâng cao; preview không cần thiết phải chạy CSS tùy ý vì rủi ro bảo mật. Tuy nhiên vẫn ghi nhận là khoảng trống preview.

**Suggested fix:** Nếu muốn demo, có thể sandbox áp dụng CSS vào một container scoped, nhưng đòi hỏi thiết kế bảo mật riêng.

---

### 3.19. Custom JavaScript

**Flow trace:**
- Panel: `DeveloperSettingsPanel.tsx:69-82` textarea.
- Reducer: `settings.state.ts:86`.
- Canvas: không áp dụng.

**Issue found:** Tương tự Custom CSS — không áp dụng vào preview, đã có cảnh báo.

**Expected:** Như hiện tại.

**Suggested fix:** Không khuyến nghị chạy JS trong preview vì rủi ro; giữ như documented limitation.

---

### 3.20. Load scripts from store’s theme

**Flow trace:**
- Panel: `DeveloperSettingsPanel.tsx:87-99` toggle.
- Reducer: `settings.state.ts:88`.
- Canvas: không áp dụng.

**Issue found:** Không có preview effect; copy cảnh báo demo không inspect theme.

**Expected:** Như hiện tại.

**Suggested fix:** Không có.

---

### 3.21. Integrations (POD providers + E-commerce platforms)

**Flow trace:**
- Panel: `IntegrationsSettingsPanel.tsx` hiển thị danh sách tĩnh, không dispatch setting nào.
- Reducer / Canvas: không liên quan.

**Issue found:** Không có tương tác kết nối (connect / disconnect / status). Copy đã nói đây là demo frontend không yêu cầu credentials. Đây là hạn chế documented.

**Expected:** Như hiện tại cho phase demo.

**Suggested fix:** Không có.

---

## 4. Cross-cutting issues

### 4.1. Reconciliation khi chuyển preview style hoạt động đúng

`RECONCILE_APPLICABILITY` (`StorefrontPreviewCanvas.interactions.ts:367` → `reconcileApplicability:188-227`) đóng entry panel sai mode, xóa zoom lens/detail, reset scroll, collapse accordion, clear tooltip khi setting upstream thay đổi. Đây là điểm mạnh, không phải bug.

### 4.2. Thiếu scope badge trong Storefront tab

`SettingsField` (dùng ở Printfile / Developer) render `scope` dưới dạng badge text, nhưng `InspectorRow` trong `StorefrontSettingsPanel.tsx:186-250` nhận prop `scope` nhưng không sử dụng. Theo spec 5.1, mỗi setting card nên hiển thị `Store default` / `Campaign override allowed` / `Store guardrail`. Đây là khoảng trống UI đồng nhất giữa các tab.

### 4.3. Device switch không được lưu khi rời tab

`device` là state local trong `StorefrontSettingsPanel.tsx:268`. Nếu seller chuyển sang tab khác rồi quay lại Storefront, preview trở về desktop. Không ảnh hưởng chức năng cốt lõi nhưng là UX gap nhỏ.

### 4.4. Không có “Reset all to defaults”

Spec phần 3.7 để open question. Hiện tại chỉ reset từng setting. Không phải bug nhưng nên ghi nhận nếu BA muốn.

### 4.5. Tab state chưa lưu vào URL hash

Spec 5.3 Dev notes: *“Tab state: Lưu vào URL hash để support deep linking và browser back/forward.”* Hiện tại `selectedTab` là state React thuần túy trong `SettingsView.tsx:19`.

---

## 5. Test coverage gaps

### 5.1. Có test cho setting/preview

| Setting / behavior | Test file(s) |
|---|---|
| Reducer & availability | `settings.state.test.ts` |
| SettingsView / tabs | `SettingsView.test.tsx` |
| Storefront panel controls + status | `StorefrontSettingsPanel.test.tsx` |
| Cart preview ON/OFF | `StorefrontPreviewCanvas.cart.test.tsx`, `StorefrontPreviewCanvas.test.tsx`, `StorefrontPreviewCanvas.handoffs.test.tsx` |
| Preview style layout | `StorefrontPreviewCanvas.test.tsx`, `StorefrontPreviewCanvas.e2e.test.tsx`, `StorefrontPreviewCanvas.handoffs.test.tsx` |
| Sticky preview | `StorefrontPreviewCanvas.test.tsx`, `StorefrontPreviewCanvas.visual.test.tsx` |
| Zoom mode / zoomOnMobile | `StorefrontPreviewCanvas.test.tsx`, `StorefrontPreviewCanvas.visual.test.tsx`, `StorefrontPreviewCanvas.interactions.test.ts` |
| Image upload conflict | `StorefrontPreviewCanvas.test.tsx`, `StorefrontPreviewCanvas.visual.test.tsx` |
| Enable accordions | `StorefrontPreviewCanvas.test.tsx`, `StorefrontPreviewCanvas.options.test.tsx` |
| Show scrollbar | `StorefrontPreviewCanvas.test.tsx`, `StorefrontPreviewCanvas.options.test.tsx` |
| Swatch styles | `StorefrontPreviewCanvas.test.tsx`, `StorefrontPreviewCanvas.options.test.tsx` |
| Tooltip type | `StorefrontPreviewCanvas.test.tsx` |
| Options placement annotation | `StorefrontPreviewCanvas.test.tsx` |
| Button styles | `StorefrontPreviewCanvas.test.tsx`, `StorefrontPreviewCanvas.handoffs.test.tsx` |
| Printfile panel (no preview) | `PrintfileSettingsPanel.test.tsx`, `settings.state.test.ts` |
| Developer panel (no preview) | `DeveloperSettingsPanel.test.tsx`, `settings.state.test.ts` |
| Integrations panel | `IntegrationsSettingsPanel.test.tsx` |

### 5.2. Chưa có test hoặc coverage chưa đủ

| Setting / behavior | Ghi chú |
|---|---|
| **Cart preview OFF ẩn “View personalization”** | `StorefrontPreviewCanvas.cart.test.tsx` test cartPreview OFF nhưng không assert absence của `cart-view-personalization`. |
| **Options placement thực sự di chuyển DOM** | Test hiện tại chỉ kiểm tra `data-placement` và cardinality (một card). Cần test vị trí DOM cho `before` / `after` / `inside`. |
| **Sticky preview fallback mobile** | Chưa có test cho `previewStyle='product-page', device='mobile', stickyPreview=true` để verify không render `sticky-preview`. |
| **Custom tooltip content** | Test `tooltipType='custom'` chỉ kiểm tra text `“Number of kids”`; không cover nội dung custom khác biệt. |
| **Printfile format / DPI missing values** | `PrintfileSettingsPanel.test.tsx` test PNG/EPS và 150/300 nhưng không cover các format/DPI còn thiếu so với spec. |
| **Scope badge in Storefront tab** | `StorefrontSettingsPanel.test.tsx` không assert hiển thị scope badge. |
| **Color input validation / custom swatch clamp feedback** | Chưa có test cho giá trị màu lỗi hoặc custom size ngoài 16–64. |

---

## Appendix — Audit metadata

- **Files read:** all 14 files requested plus spec `DISCOVERY/settings/research/SETTING.md`.
- **Issue count:** 8 issues (0 Critical, 3 Major, 5 Minor).
- **Most impacted area:** cart preview, options placement, printfile format completeness.
