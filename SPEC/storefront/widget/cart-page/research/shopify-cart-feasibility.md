# Shopify Feasibility Research — Storefront Cart Personalization Editing

> **Ngày kiểm chứng:** 2026-09-14
> **Trạng thái:** Research complete enough to begin Business Rules and Design Handoff. Price-affecting option editing đã được PO đưa ra khỏi scope; cross-theme per-line CTA compatibility được xử lý bằng automatic placement và validated CSS-selector fallback
> **Phạm vi:** Shopify Online Store Cart Page (`/cart`), không bao gồm Cart Drawer, Checkout hoặc post-checkout editing
> **Product Spec:** [`../product-spec.md`](../product-spec.md)
> **Nguồn chính:** Tài liệu chính thức tại `shopify.dev`; suy luận kiến trúc được đánh dấu riêng, không trình bày như hành vi Shopify đã công bố

## Executive conclusion

Flow cốt lõi **khả thi với ràng buộc**:

```text
Buyer mở Edit personalization trên Cart Page
        ↓
MakeIt khôi phục customization từ MakeIt backend
        ↓
Buyer sửa options và xem Live Preview
        ↓
MakeIt lưu một revision mới
        ↓
POST /{locale}/cart/change.js cập nhật toàn bộ line item properties
        ↓
Bundled Section Rendering trả Cart JSON + HTML sections mới
        ↓
MakeIt cập nhật Cart Page mà không full-page reload
```

Các kết luận quan trọng:

1. **Cập nhật personalization của một cart line là khả thi** bằng Shopify Ajax Cart API `change.js`.
2. **Buyer-visible “cập nhật tại chỗ” là khả thi**, nhưng Shopify `line item key` sẽ thay đổi khi properties thay đổi. Vì vậy “cùng cart item” là cùng sản phẩm theo business identity của MakeIt, không phải giữ nguyên Shopify key.
3. **Không được gửi riêng các MakeIt properties mới.** Khi request có `properties`, Shopify ghi đè toàn bộ object; MakeIt phải merge và gửi lại cả properties do theme/app khác tạo mà cần được bảo toàn.
4. **In-place update là mặc định:** Bundled Section Rendering có thể trả Cart JSON và HTML của tối đa năm theme sections trong cùng request. Full-page reload chỉ là fallback khi active theme không thể áp dụng updated sections an toàn.
5. **Theme App Extension App Embed** phù hợp để chứa Modal/Side drawer và được Shopify hỗ trợ trên cả vintage themes lẫn Online Store 2.0 themes. Tuy nhiên merchant phải activate App Embed; vị trí inject CTA vào từng cart line vẫn phụ thuộc DOM của theme và không được Shopify bảo đảm bằng một per-line extension target chuẩn.
6. **Không nên lưu full personalization JSON hoặc upload binary trong line item properties.** Nên lưu state đầy đủ tại MakeIt và chỉ đặt opaque reference, revision, preview reference và buyer-readable summary tối thiểu vào Shopify.
7. **Price-affecting option editing không thuộc scope Discovery này:** model hiện tại của MakeIt chưa có price-affecting Customize Option. Ajax Cart API không nhận giá và Cart Transform `lineUpdate` chỉ khả dụng cho Development store hoặc Shopify Plus. Các giới hạn này được giữ làm evidence lịch sử cho một Discovery pricing riêng; Business Rules hiện tại không định nghĩa behavior cho price-affecting options.
8. Save qua MakeIt backend rồi Shopify Cart **không phải atomic transaction thực sự**. Có thể thiết kế an toàn theo ordered commit + retry/cleanup, nhưng phải xử lý orphan revision và cart state thay đổi giữa hai bước.
9. MakeIt hướng tới mọi Shopify theme bằng automatic CTA placement và manual fallback do seller cấu hình trong Settings. Fallback chỉ nhận CSS selector và vị trí Above, Below, Left hoặc Right; không chạy seller-provided JavaScript. Cấu hình không được enable trước khi selector vượt validation. Nếu theme change làm selector mất hiệu lực, MakeIt tạm ẩn CTA và báo seller sửa cấu hình.

## Evidence convention

- **Published:** Shopify công bố trực tiếp trong tài liệu chính thức.
- **Derived:** kết luận trực tiếp từ nhiều hành vi Shopify đã công bố, nhưng Shopify không phát biểu nguyên văn.
- **Recommended design:** hướng kiến trúc MakeIt nên dùng; cần Developer/Tech Lead xác nhận.
- **Unverified:** phải chứng minh bằng prototype/theme matrix trước Engineering Handoff.

Trong phần thân, các động từ **“Shopify công bố”, “Shopify cho phép”, “Shopify hướng dẫn”** và **“Shopify khuyến nghị”** đánh dấu evidence loại **Published**.

## 1. Chọn Cart API phù hợp

### 1.1 Online Store Ajax Cart API

**Verdict: Recommended for this Cart Page flow.**

Shopify mô tả Ajax Cart API là API tương tác với cart trong customer session. Với Online Store theme hiện tại, đây là cơ chế phù hợp vì request sử dụng cart session của browser và thay đổi được áp dụng vào cart của session đó. Buyer chỉ thấy kết quả trên Cart Page sau khi theme được re-render như mô tả tại §3.

Official source:

- [Cart API reference](https://shopify.dev/docs/api/ajax/reference/cart)

### 1.2 Storefront API Cart

Shopify đặt hướng dẫn Storefront Cart API trong nhóm **headless storefront** và yêu cầu một Cart ID gồm token cùng secret key. Tài liệu cảnh báo không được đưa secret vào client-side code hoặc URL có thể chia sẻ.

Official source:

- [Create and update a cart with the Storefront API](https://shopify.dev/docs/storefronts/headless/building-with-the-storefront-api/cart/manage)

**Derived conclusion:** Không tạo một Storefront API Cart riêng cho flow chạy trong Shopify Liquid theme. Làm vậy tạo thêm một cart identity và không có bằng chứng chính thức trong các nguồn đã kiểm tra rằng cart headless này tự đồng bộ với Online Store Ajax cart session. MakeIt nên dùng Ajax Cart API cho `/cart` và chỉ đánh giá Storefront Cart API nếu sau này có headless storefront riêng.

## 2. Cập nhật một cart line

### 2.1 `POST /{locale}/cart/change.js`

Shopify công bố `change.js` có thể thay đổi `quantity`, `properties` và `selling_plan` của **một line item đã có trong cart**.

Định danh được hỗ trợ:

- `id`: `variant_id` hoặc line item `key`.
- `line`: vị trí 1-based của line trong cart.

Shopify khuyến nghị dùng **line item key** khi nhiều lines có cùng `variant_id`, vì properties hoặc discounts có thể làm chúng trở thành các lines khác nhau.

### 2.2 Line item key không ổn định

Shopify công bố line item key không tồn tại ổn định suốt vòng đời line; key thay đổi khi đặc tính line thay đổi, bao gồm properties và discount applications.

Implication cho MakeIt:

- Dùng current Shopify line key để gửi lần Save đầu tiên.
- Sau response thành công, thay toàn bộ reference cũ bằng key mới từ Cart JSON.
- Không lưu Shopify line key làm business identity dài hạn.
- Dùng `_makeit_customization_id` hoặc một opaque MakeIt line reference để tìm lại line sau cart refresh.

### 2.3 Properties bị ghi đè toàn bộ

Shopify công bố:

> Whenever a POST request includes `properties`, it overwrites the entire `properties` object.

Do đó Save phải:

1. Đọc current line properties từ cart snapshot mới nhất.
2. Giữ lại các properties hợp lệ không thuộc MakeIt.
3. Thay các MakeIt properties bằng revision mới.
4. Gửi **toàn bộ merged properties object** trong `change.js`.

Không thể set properties thành object rỗng sau khi line đã có properties. Muốn xóa toàn bộ properties, Shopify yêu cầu xóa cả line; flow Discovery này không cần và không nên làm thao tác đó.

### 2.4 Quantity và duplicate lines

`change.js` nhận một `quantity` mới. Để giữ quantity hiện tại, MakeIt phải gửi lại quantity từ cart snapshot ngay trước commit.

Shopify công bố trong ngữ cảnh `add.js` rằng cùng variant với properties, prices hoặc selling plans khác nhau được tách thành line items riêng. Tài liệu đã kiểm tra không phát biểu cùng một guarantee cho `change.js`. Vì vậy rule “personalization khác nhau là cart items khác nhau” là **Derived**, và hành vi khi properties mới trở nên trùng một line khác vẫn là **Unverified**.

**Unverified:** tài liệu đã kiểm tra không cam kết rằng thay properties luôn giữ nguyên visual order hoặc không merge với một line khác có cùng variant/properties. Engineering prototype phải kiểm tra:

- line mới có properties trùng một line đang có;
- discount application thay đổi key;
- quantity lớn hơn một;
- theme/app khác đồng thời cập nhật cart.

## 3. Cập nhật Cart Page: in-place trước, reload fallback

### 3.1 Bundled Section Rendering

Shopify cho phép request các HTML sections cần cập nhật trong cùng Cart API call thông qua `sections`. Tối đa năm sections được trả về trong `response.sections`.

Official sources:

- [Cart API — Bundled section rendering](https://shopify.dev/docs/api/ajax/reference/cart#bundled-section-rendering)
- [Section Rendering API](https://shopify.dev/docs/api/ajax/section-rendering)

Khuyến nghị request các section ID thực tế của published theme, ví dụ:

- Cart items section.
- Cart footer/totals section.
- Cart icon/count section.
- Một section liên quan khác nếu theme tách cart summary.

Section ID có thể là dynamic ID. Shopify hướng dẫn lấy ID qua Liquid `section.id` hoặc từ wrapper DOM có dạng `shopify-section-...`; ưu tiên `section.id` khi MakeIt có thể render Liquid trong theme và không hardcode `main-cart-items` cho mọi theme.

### 3.2 Failure surface quan trọng

**Recommended design, derived from the published failure surface:** Shopify công bố:

- Section render lỗi có thể trả `null` dù Cart mutation đã thành công.
- Invalid `sections` hoặc `sections_url` có thể trả HTTP 400, nhưng điều đó **không đồng nghĩa cart mutation chắc chắn chưa được áp dụng**.

Do đó client không được retry mù một mutation khi response section lỗi. Recovery flow phải:

1. Gọi lại `GET /{locale}/cart.js` để xác định authoritative cart state.
2. Nếu properties revision mới đã tồn tại, coi cart commit thành công và render lại sections bằng Section Rendering API hoặc cập nhật UI từ cart JSON.
3. Chỉ retry `change.js` khi cart snapshot chứng minh revision mới chưa được commit.

## 4. Inject Modal/Side drawer vào Cart Page

### 4.1 App Embed Block

Shopify công bố App Embed Blocks:

- Phù hợp với floating hoặc overlaid UI.
- Có thể inject trước `</head>` hoặc `</body>`.
- Được hỗ trợ trên vintage themes và Online Store 2.0 themes vì không phụ thuộc section hoặc JSON template.
- Có thể giới hạn script vào template/page phù hợp.
- Bị deactivate mặc định sau install; merchant phải activate trong Theme Editor. App có thể cung cấp deep link hỗ trợ activation.

Official source:

- [Configure theme app extensions](https://shopify.dev/docs/apps/build/online-store/theme-app-extensions/configuration)

**Verdict:** App Embed Block là host phù hợp cho Modal hoặc Side drawer của MakeIt.

### 4.2 App Block

App Blocks chỉ hoạt động trong JSON templates và sections hỗ trợ/render block type `@app`. App Block phù hợp cho content merchant muốn đặt/reorder, nhưng không tạo một hook chính thức bên trong từng cart line của mọi theme.

Official sources:

- [Configure theme app extensions — App blocks](https://shopify.dev/docs/apps/build/online-store/theme-app-extensions/configuration#app-blocks-for-themes)
- [App blocks for themes](https://shopify.dev/docs/storefronts/themes/architecture/blocks/app-blocks)

### 4.3 Edit CTA trên từng cart line

**Accepted Product direction, implementation still requires verification:**

- App Embed loader chạy trên Cart Page.
- Nhận diện MakeIt lines bằng opaque MakeIt property/reference.
- Tự động inject CTA vào line DOM tương ứng khi MakeIt nhận diện được anchor an toàn.
- Khi automatic placement không phù hợp, seller nhập CSS selector và chọn vị trí Above, Below, Left hoặc Right trong MakeIt Settings. MakeIt không thực thi JavaScript do seller nhập.
- Manual placement chỉ được enable sau khi selector tồn tại, map CTA vào đúng cart-item anchor và preview thành công trên published theme.
- Dùng event delegation và theo dõi DOM thay đổi để phục hồi CTA sau khi theme re-render sections.
- Nếu theme change làm selector đã enable không còn hợp lệ, ngừng hiển thị CTA và báo seller rằng placement cần được sửa.

Rủi ro:

- Shopify không cung cấp một cross-theme per-cart-line App Block target.
- Third-party themes có markup và JavaScript lifecycle khác nhau.
- Private line item properties vẫn có trong Liquid và Ajax API, nhưng theme phải filter keys bắt đầu `_` nếu không muốn storefront render chúng.

**Feasibility status: Supported with theme-compatibility constraints.** Engineering Handoff cần định nghĩa:

- automatic placement và CSS-selector fallback contract;
- selector validation và enablement gate;
- cách phát hiện install không tương thích;
- merchant diagnostic khi theme change làm placement mất hiệu lực.

Không ghi nhận tuyên bố “hoạt động trên 100% themes” vì tài liệu Shopify chỉ bảo đảm App Embed có thể được render trên vintage và Online Store 2.0; tài liệu không bảo đảm script có thể tìm đúng vị trí của từng cart line trong mọi custom DOM.

## 5. Personalization persistence và restoration

### 5.1 Line item properties phù hợp để làm reference, không phải full state store

Shopify hỗ trợ public và private line item properties:

- Private property có key bắt đầu `_`.
- Private properties vẫn tồn tại trong Liquid `line_item.properties` và Ajax API.
- Shopify ẩn private properties ở Checkout, nhưng để ẩn trên storefront theme phải filter chúng trong Liquid/theme code.
- Private properties vẫn xuất hiện trong Order details tại Shopify Admin.

Official source:

- [Cart API — Private properties and attributes](https://shopify.dev/docs/api/ajax/reference/cart#private-properties-and-attributes)

**Security implication:** dấu `_` là display convention, không phải secret storage. Không đưa access token, raw private upload URL, buyer PII không cần thiết hoặc full editor state vào line item properties.

### 5.2 Hybrid reference model

**Recommended design:** lưu canonical personalization state trong MakeIt backend và dùng Shopify properties làm references + summary.

Ví dụ conceptual properties:

- `_makeit_customization_id`: opaque, non-guessable reference.
- `_makeit_revision`: revision hiện đang được cart/order sử dụng.
- `_makeit_preview_ref`: opaque preview reference hoặc URL có privacy policy rõ ràng.
- Public buyer-readable summary: label/value tối thiểu để theme và checkout hiển thị.

Canonical MakeIt state cần chứa:

- Campaign/Option Set schema revision.
- Layout và mọi Customize Option values.
- Conditional Logic result hoặc đủ input để tính lại.
- Clipart/library asset IDs.
- Upload asset IDs.
- Crop, move, scale/zoom, rotate và manipulation state được hỗ trợ.
- Render/preview revision.
- Printfile inputs hoặc deterministic reference để tái tạo chúng.

### 5.3 Uploaded assets

**Recommended design:** upload file vào storage do MakeIt kiểm soát bằng authenticated hoặc short-lived signed upload flow; cart properties chỉ giữ opaque asset/customization references.

Tài liệu Shopify đã kiểm tra không công bố một line item property storage contract phù hợp để lưu binary upload hoặc full editor JSON. Vì vậy không đặt một giới hạn ký tự tự suy đoán vào spec; Engineering phải đo payload thực tế và vẫn giữ properties nhỏ để giảm rủi ro theme/integration.

### 5.4 Product Media và preview fallback

Shopify Cart JSON/Liquid line cung cấp merchandise/product image context, còn MakeIt quản lý Personalization Preview riêng. UI có thể:

1. Hiển thị **“Loading preview”** + loading effect.
2. Khi MakeIt render xong, đặt Personalization Preview đầu gallery.
3. Nếu render thất bại, dùng Shopify Product Media đầu tiên làm fallback và giữ editor values.

Đây là UI/application behavior; không phụ thuộc vào Cart API hỗ trợ ảnh personalization làm native line image.

## 6. Price-affecting Customize Options — Deferred from this Discovery

### 6.1 Ajax Cart API không cập nhật price

**Derived:** `change.js` chỉ nhận `quantity`, `properties` và `selling_plan`; không có input price. Vì vậy thay properties không tự thay đổi variant price.

### 6.2 Cart Transform `lineUpdate`

Shopify Cart Transform API có `lineUpdate` để override price/title/image của cart line. Shopify công bố chỉ Development stores hoặc Shopify Plus stores dùng được `update` operations.

Official source:

- [Cart Transform Function API — `lineUpdate`](https://shopify.dev/docs/api/functions/reference/cart-transform)

Ngoài ra:

- Cart Transform operations có collision rules khi nhiều functions/apps tác động cùng line.
- `lineExpand`, `linesMerge` và `lineUpdate` bị reject khi line có selling plan.
- Cart Transform image override yêu cầu ảnh trên Shopify CDN và có surface/persistence constraints riêng.

### 6.3 Product disposition

PO đã đưa việc thay đổi price-affecting Customize Options, tính lại Cart price/total và lựa chọn pricing mechanism cho store non-Plus ra khỏi scope Storefront Cart hiện tại. [Business Rules & Buyer Flow](../business-rules-and-buyer-flow.md) không định nghĩa behavior này. Các nội dung dưới đây chỉ là evidence lịch sử để dùng khi mở Discovery pricing riêng.

Các hướng dưới đây được giữ làm evidence cho một Discovery pricing riêng trong tương lai, không phải lựa chọn cần giải quyết trong Storefront Cart:

1. **Non-Plus không có behavior price-affecting trong Cart editor hiện tại.**
   - Đơn giản và ít rủi ro nhất.
   - Thu hẹp behavior đã được PO kỳ vọng.

2. **Model giá bằng merchandise/components thực.**
   - Có thể nghiên cứu Cart Transform `lineExpand`/`linesMerge`, nested cart lines hoặc fee/add-on merchandise.
   - Có khả năng làm thay đổi cấu trúc cart lines phía sau và cần xác minh discount, tax, refund, fulfillment, subscription và uninstall behavior.
   - Chưa đủ evidence để chốt trong nghiên cứu này.

3. **Plus-only enhanced behavior.**
   - Dùng Cart Transform `lineUpdate` cho Plus.
   - Tạo khác biệt tính năng theo seller plan và tăng độ phức tạp Product/Support.

**Current verdict:** Deferred by Product scope. Đây không còn là blocker của Business Rules, Design Handoff hoặc Engineering Handoff cho Storefront Cart. Các handoff không được ngụ ý rằng Cart editor hoặc reload Cart Page có thể tính lại giá.

## 7. Save consistency, stale cart và failure recovery

### 7.1 Không có transaction chung MakeIt + Shopify

MakeIt backend và Shopify Cart là hai systems khác nhau; không có distributed atomic transaction được Shopify công bố cho flow này.

**Recommended design:** Không gọi flow này là “two-phase commit” theo nghĩa database. Mô hình chính xác hơn là **ordered commit with recovery**:

1. Validate editor state.
2. Lưu một immutable/pending MakeIt revision và render references.
3. Refresh cart snapshot; tìm line bằng current key hoặc `_makeit_customization_id`.
4. Merge full properties và gọi `change.js`.
5. Đọc Cart JSON trả về để xác nhận revision mới.
6. Render sections/UI.
7. Mark revision active/committed hoặc để order pipeline sử dụng revision được cart reference.
8. Dọn pending/orphan revisions bằng TTL hoặc cleanup job.

Nếu Shopify update thất bại, cart vẫn reference revision cũ; revision mới phải retry được hoặc được garbage-collect sau.

### 7.2 Stale key recovery

Line key có thể thay đổi do properties hoặc discounts. Khi request thất bại hoặc cart thay đổi ở tab khác:

1. `GET /{locale}/cart.js`.
2. Tìm line theo opaque MakeIt customization identity.
3. Nếu line còn tồn tại và chưa có revision mới, retry một lần với current key sau khi re-merge properties.
4. Nếu line đã có revision mới, coi commit thành công/idempotent.
5. Nếu line không còn tồn tại, giữ đúng Task Specs: không tự tạo lại sản phẩm; thông báo và trở về Cart Page.

### 7.3 Third-party property collision

Vì `properties` bị overwrite toàn bộ, MakeIt phải có namespace ownership rõ ràng:

- Chỉ thay keys MakeIt sở hữu.
- Preserve unknown current keys mặc định.
- Detect nếu customization identity bị thay/xóa.
- Không dùng stale properties snapshot sau thời gian buyer chỉnh sửa dài.

## 8. Performance, privacy và accessibility constraints

### Performance

Recommended design:

- App Embed chỉ tải loader nhỏ trên Cart Page.
- Lazy-load editor, fonts, clipart assets và render dependencies sau khi buyer chọn Edit.
- Cache static schema/assets; không cache buyer-private personalization qua public shared URL.
- Abort hoặc supersede preview requests cũ khi buyer thay option liên tục.
- Section refresh phải xử lý `null` sections và rebind/reinject CTA.

Không ghi hard target bundle size hoặc asset TTL trong research vì chưa có performance budget được duyệt.

### Privacy and security

- Private line item property không phải secret.
- Dùng opaque IDs, signed access và shop/cart/customization authorization phù hợp.
- Không để một customization ID đoán được cho phép đọc ảnh hoặc data của buyer khác.
- Upload phải kiểm tra type/size/malware theo policy do Engineering và Security chốt.
- Preview URLs cần expiration/access model phù hợp với việc Cart Page và order pipeline phải truy cập được.

### Accessibility

Để đáp ứng flow đã chốt cho older buyers:

- Modal/Side drawer quản lý focus và trả focus về CTA sau Save/Close.
- Loading có visible text **“Loading preview”**, không chỉ animation.
- Validation và Save failure phải được screen reader announce.
- Section DOM replacement không được làm mất focus mà không có recovery target.

## 9. Acceptance Criteria feasibility matrix

| Task Specs area | Verdict | Evidence / constraint |
|---|---|---|
| Nhận diện eligible MakeIt line | **Supported** | Opaque MakeIt reference trong line properties + backend authorization. |
| Restore toàn bộ Customize Options và upload manipulation state | **Supported with MakeIt architecture** | Canonical state phải ở MakeIt backend; Shopify chỉ giữ reference. |
| Không đổi Variant/Product Base | **Supported** | `change.js` có thể chỉ update properties/quantity. |
| Dùng cùng validation và Conditional Logic | **Supported with application implementation** | Không phải giới hạn Shopify; cần shared rules/schema. |
| Dirty/valid Save states và unsaved-change confirmation | **Supported** | Client behavior. |
| Save ưu tiên in-place, không Product Page navigation | **Supported with constraints** | Ajax `change.js` + Bundled Section Rendering; phải xử lý dynamic IDs/null sections. Full-page reload chỉ là fallback khi theme không thể áp dụng updated sections an toàn. |
| Không tạo duplicate, giữ quantity | **Supported with verification required** | `change.js` nhắm một existing line; quantity gửi lại. Cần test merge/order edge cases. |
| Preserve discount và visual cart position | **Unclear / verification required** | Discounts có thể recalculate và key thay đổi; Shopify docs đã kiểm tra không bảo đảm visual order qua mọi theme. |
| Đồng bộ thumbnail, summary, customization revision và printfile reference | **Supported with ordered recovery** | Merge full properties; canonical revision ở MakeIt; không có cross-system atomic transaction. |
| Thay đổi price-affecting option hoặc tính Cart total mới | **Not applicable — deferred** | Ngoài scope hiện tại; không định nghĩa behavior trong Cart editor. Pricing non-Plus sẽ thuộc Discovery khác. |
| Quantity > 1 dùng cùng personalization | **Supported** | Update properties cho một line và gửi lại current quantity. |
| Reconcile Campaign schema changes | **Supported with application implementation** | MakeIt backend/editor responsibility. |
| Retry stale cart; không recreate deleted line | **Supported with recovery design** | Refresh `/cart.js`, match opaque identity, idempotent retry. |
| Store-level Modal/Side drawer settings | **Supported** | MakeIt settings + App Embed host; merchant activation required. |
| Cart Page only | **Supported** | App Embed có thể giới hạn page/template và loader tự gate `/cart`. |
| CTA trên từng line qua mọi theme | **Supported with compatibility controls** | Automatic placement khi có anchor an toàn; fallback bằng validated CSS selector + position. Không enable khi validation fail; theme change làm selector invalid thì tạm ẩn CTA và báo seller. |
| Live Preview + “Loading preview” + Product Media fallback | **Supported with MakeIt render service** | Application behavior; không phụ thuộc native line image override. |

## 10. Recommended Engineering direction

Giữ hướng sau làm **advisory**, chưa phải binding architecture:

1. Theme App Extension **App Embed Block** host loader + Modal/Side drawer.
2. Ajax Cart API là cart authority cho Shopify Online Store theme.
3. MakeIt backend giữ canonical versioned customization state và upload assets.
4. Shopify line properties giữ opaque identity, active revision, minimal preview reference và buyer-readable summary.
5. Save sử dụng ordered commit with recovery; không remove/add line.
6. Dùng Bundled Section Rendering để cập nhật theme-native Cart UI tại chỗ. Chỉ full-page reload khi active theme không thể áp dụng updated sections an toàn.
7. Dùng current line key cho request nhưng opaque MakeIt customization identity cho recovery.
8. Xây automatic placement cùng manual CSS-selector fallback. Gate Enable bằng validation; khi theme change làm selector mất hiệu lực, tạm ẩn CTA và báo seller.
9. Không định nghĩa behavior cho price-affecting options trong Cart editor; giữ research pricing này làm input cho một Discovery riêng.

## 11. Input Requests cho Developer / Tech Lead và PO

### Accepted Product disposition — Price adjustment

Price-affecting option editing, Cart price recalculation và lựa chọn pricing mechanism cho store non-Plus được đưa ra khỏi scope. Cart editor hiện tại không định nghĩa behavior cho các option hoặc giá trị này, và không được trình bày reload như một cơ chế tính giá. Một Discovery khác sẽ đánh giá chủ đề này.

### Engineering questions

1. Canonical `customization_id` và `revision` lifecycle sẽ được model thế nào?
2. Pending/orphan revision được cleanup sau bao lâu và dựa trên event nào?
3. API storefront xác thực quyền đọc/sửa customization theo shop, browser cart và buyer context ra sao?
4. Public summary properties nào phải xuất hiện cho buyer và properties nào là private MakeIt metadata?
5. Automatic placement nhận diện safe cart-item anchor như thế nào trước khi chuyển sang manual fallback?
6. CSS selector được validate và preview trên published theme như thế nào trước khi cho Enable?
7. Section IDs được phát hiện tại runtime và fallback khi section HTML là `null` thế nào?
8. Khi properties mới trùng một line khác, Shopify merge behavior và business rule mong muốn là gì?
9. Theme change được phát hiện thế nào để tạm ẩn CTA và thông báo seller khi selector mất hiệu lực?
10. Order webhook sẽ khóa đúng customization revision nào nếu cart edit và checkout xảy ra gần nhau?

## Official sources

1. Shopify — [Cart API reference](https://shopify.dev/docs/api/ajax/reference/cart)
2. Shopify — [Section Rendering API](https://shopify.dev/docs/api/ajax/section-rendering)
3. Shopify — [Configure theme app extensions](https://shopify.dev/docs/apps/build/online-store/theme-app-extensions/configuration)
4. Shopify — [App blocks for themes](https://shopify.dev/docs/storefronts/themes/architecture/blocks/app-blocks)
5. Shopify — [Create and update a cart with the Storefront API](https://shopify.dev/docs/storefronts/headless/building-with-the-storefront-api/cart/manage)
6. Shopify — [Cart Transform Function API](https://shopify.dev/docs/api/functions/reference/cart-transform)

## Research completion status

The Shopify feasibility deliverable is complete enough to begin Business Rules and Design Handoff work, with these explicit boundaries:

- **Price-affecting option editing and Cart price recalculation are deferred to a separate future Discovery and are no longer blockers here.**
- **Cross-theme support uses automatic placement plus a validated CSS-selector fallback; Engineering must still prove validation, runtime invalidation, diagnostics, and reload fallback behavior.**
