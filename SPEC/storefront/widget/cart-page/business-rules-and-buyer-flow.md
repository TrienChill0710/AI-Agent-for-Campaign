# Business Rules & Buyer Flow — Storefront Cart (`SPEC/storefront/cart-editing/`)

> **Status:** `ready-for-dev`
> **Phạm vi:** Shopify Online Store Cart Page (`/cart`)
> **Product Spec:** [product-spec.md](product-spec.md)
> **Feasibility input:** [shopify-cart-feasibility.md](research/shopify-cart-feasibility.md)

## 1. Mục tiêu và ranh giới

MakeIt cho phép buyer mở lại và sửa personalization của một sản phẩm MakeIt đã có trong Cart Page. Buyer sửa ngay trong **Modal** (Desktop & Mobile mặc định) hoặc **Bottom sheet** (tùy chọn trên Mobile — PO chốt 08/11/2026), xem Live Preview, rồi lưu vào cart item hiện có mà không phải quay lại Product Page để xoá và thêm lại sản phẩm.

Các nguyên tắc bắt buộc:

- Cart Page là bề mặt được hỗ trợ. Cart Drawer, Checkout Page và post-checkout editing nằm ngoài phạm vi.
- Settings là cấu hình cấp store; không có Campaign-level override trong Discovery này.
- Shopify Variant và Product Base không được chỉnh trong Cart editor.
- Cart item hiện tại không thay đổi cho đến khi Save thành công.
- Business identity của item là personalization/campaign reference của MakeIt; không giả định Shopify line key giữ nguyên sau khi properties đổi.

## 2. Actors và thuật ngữ

| Actor | Trách nhiệm trong flow |
|---|---|
| Seller | Bật/tắt tính năng cấp store, chọn format editor, cấu hình CTA và placement, sửa cấu hình khi validation hoặc theme change báo lỗi. |
| Buyer | Mở editor từ cart item đủ điều kiện, sửa Customize Options, xử lý cảnh báo, Save hoặc Cancel. Guest buyer cũng được hỗ trợ. |
| MakeIt | Lưu canonical personalization state, kiểm tra quyền, khôi phục state, chạy validation/Conditional Logic, tạo preview và đồng bộ revision. |
| Shopify theme/cart | Hiển thị Cart Page, duy trì cart session và áp dụng thay đổi properties cho cart line bằng cơ chế được Tech Lead chốt. |

Trong tài liệu này:

- **Eligible MakeIt cart item** là line có MakeIt customization reference hợp lệ, Campaign còn active và state có thể khôi phục an toàn.
- **Current Campaign** là cấu hình Campaign active mới nhất của seller, không phải snapshot cũ đã mở trong editor.
- **Draft** là thay đổi chưa Save của buyer; draft không phải cart state hiện hành.
- **CTA** là nút `Edit personalization` được đặt cạnh cart item.

## 3. Seller enablement và placement

### 3.1 Default và enablement gate (Cập nhật PO chốt 08/11/2026)

1. Tính năng Cart editor **tắt mặc định**.
2. Trên giao diện Settings (`Tab Cart page`), seller **bật công tắc `Show Edit Button` trước để mở rộng (expand) form cấu hình** (chọn layout `Modal` / `Bottom sheet`, cấu hình CTA, editor copy và placement).
3. Sau khi điền cấu hình hoặc CSS selector, seller nhấn nút **`Validate`** để kiểm tra vị trí gắn nút trên published theme trước khi lưu áp dụng ra Storefront.
4. Nếu automatic placement không đạt, seller được dùng manual placement bằng CSS selector và bấm `Validate`.
5. Tính năng ngoài Storefront chỉ chính thức hiển thị CTA cho buyer sau khi cấu hình đã được Validate hợp lệ và Save thành công.
6. Nếu Validation không đạt thì cấu hình nháp vẫn hiển thị lỗi cụ thể để seller sửa tiếp, nhưng CTA chưa được kích hoạt ngoài Storefront.
7. Seller-provided JavaScript không được nhập hoặc thực thi trong flow này.

Nếu seller tắt feature, MakeIt chặn mọi lượt mở editor mới. Một phiên đã mở trước thời điểm tắt được phép hoàn tất Save, miễn là cart item và Campaign vẫn hợp lệ tại lần kiểm tra cuối.

### 3.2 Automatic placement

MakeIt loader nhận diện cart item có MakeIt reference và tìm một anchor an toàn trong DOM của từng eligible item. CTA chỉ được chèn khi anchor map đúng một item; không chèn vào Cart total, Checkout control hoặc một item ordinary Shopify.

Theme re-render có thể thay DOM. Loader phải re-scan và re-bind CTA sau section update, trong phạm vi mà Engineering xác nhận là an toàn.

### 3.3 Manual placement

Seller nhập một **CSS selector**, sau đó chọn vị trí tương đối với element được chọn:

- `Above` — phía trên element;
- `Below` — phía dưới element;
- `Left` — bên trái element;
- `Right` — bên phải element.

Manual selector chỉ hợp lệ khi:

- selector tìm thấy đúng một anchor trong mỗi eligible cart item cần hỗ trợ;
- selector không trỏ vào Cart total, Checkout control hoặc vùng không thuộc cart item;
- MakeIt xác định được quan hệ anchor–cart item;
- preview trên published theme cho thấy CTA đúng vị trí;
- ordinary Shopify items không bị gắn CTA.

Không tự chọn match đầu tiên và không cho seller chấp nhận kết quả mơ hồ. Nếu selector không tìm thấy, tìm thấy nhiều match hoặc map sai item, validation thất bại và seller không thể Enable.

### 3.4 Theme thay đổi sau khi Enable

Nếu selector đã Enable mất hiệu lực hoặc không còn map được safe anchor:

- MakeIt tạm ngừng hiển thị CTA trên Cart Page;
- không tự chèn vào vị trí khác;
- Settings báo placement cần chú ý và yêu cầu seller sửa selector rồi validation lại;
- cart item hiện tại vẫn được giữ nguyên và buyer vẫn có thể xoá hoặc giữ item theo khả năng của theme.

MakeIt hướng tới mọi Shopify theme, nhưng không tuyên bố mọi custom DOM đều tương thích tự động. Theme compatibility, diagnostics và runtime detection phải được chứng minh trong Engineering Handoff.

## 4. Eligibility và editor entry

| Cart item | CTA | Lý do |
|---|---:|---|
| MakeIt item, Campaign active, reference hợp lệ, state restore an toàn | Có | Đủ điều kiện mở editor. |
| Ordinary Shopify product không có MakeIt reference | Không | Không thuộc MakeIt personalization flow. |
| Storefront Cart editor đang tắt | Không | Không cho mở phiên mới; phiên đã mở trước khi tắt được xử lý theo §3.1. |
| MakeIt item thiếu hoặc không xác thực được reference | Không | Không thể bảo vệ quyền và khôi phục state an toàn. |
| Campaign đã xoá hoặc unpublished | Không | Buyer vẫn giữ/xoá cart item nhưng không tạo revision mới. |
| Selector/automatic placement không hợp lệ | Không | Seller phải sửa placement trước khi bật/tiếp tục hiển thị CTA. |
| Asset bắt buộc bị thiếu nhưng core state còn an toàn | Có | Editor mở và yêu cầu buyer upload lại asset trước Save. |

Khi buyer bấm CTA:

1. MakeIt xác thực cart session, shop context, opaque customization reference và quyền sửa.
2. MakeIt đọc Campaign mới nhất và canonical personalization state.
3. Nếu Campaign không còn active, không mở editor và giữ CTA ẩn.
4. Nếu state core không thể khôi phục an toàn, không mở editor; buyer nhận thông báo rõ ràng và cart item không đổi.
5. Nếu state có thể khôi phục nhưng asset không truy cập được, mở editor với asset ở trạng thái thiếu và yêu cầu upload lại.

Guest buyer được dùng flow này. Không yêu cầu customer login; quyền phải gắn với cart session hiện tại và MakeIt authorization. Customization ID phải opaque/non-guessable và không tự cho phép đọc dữ liệu hoặc asset của buyer khác.

## 5. Restored state

Khi editor mở, MakeIt khôi phục bản personalization đang được cart item tham chiếu, gồm:

- Layout;
- tất cả text values và Customize Option values còn thuộc Campaign;
- clipart/library asset selections;
- image upload references;
- crop, move, scale/zoom, rotate và manipulation state được hỗ trợ;
- preview/render reference phù hợp;
- Campaign/Option Set schema revision cần để reconcile.

Shopify line item properties chỉ là reference/summary tối thiểu; canonical state và upload asset do MakeIt quản lý. Không lưu raw binary, full editor JSON, access token hoặc dữ liệu buyer nhạy cảm không cần thiết vào properties.

Nếu upload cũ mất hoặc hết quyền truy cập nhưng các phần còn lại có thể khôi phục:

- editor vẫn mở;
- vùng upload được đánh dấu thiếu;
- buyer phải upload lại trước Save;
- cart item và ảnh cũ đang hoạt động không đổi cho đến khi Save thành công.

Nếu buyer Cancel hoặc Save lỗi, ảnh cũ vẫn là bản đang hoạt động. Upload mới chưa Save được dọn theo chính sách kỹ thuật; không trở thành dữ liệu cart item.

## 6. Campaign reconciliation

Editor luôn đối chiếu với Campaign mới nhất tại lúc mở và ngay trước Save. Không Save theo cấu hình cũ nếu Campaign đã thay đổi.

### 6.1 Quy tắc reconcile

| Tình huống | Hành vi |
|---|---|
| Campaign không đổi | Giữ draft, tiếp tục validation bình thường. |
| Option/value cũ còn hợp lệ | Giữ nguyên giá trị buyer đã có; không thay bằng default mới. |
| Value/option cũ không còn hợp lệ | Giữ draft ở trạng thái cần xử lý, đánh dấu đúng field và khóa Save. |
| Campaign thêm required option | Hiển thị field mới, đánh dấu required và khóa Save cho đến khi buyer chọn/nhập hợp lệ. |
| Campaign đổi rule/Conditional Logic | Tải rule mới, đánh giá lại draft và cảnh báo nếu dữ liệu sẽ bị loại. |
| Campaign bị xoá/unpublish trước khi mở | Ẩn CTA, không mở editor. |
| Campaign bị unpublish trong khi editor mở | Chặn Save, giữ cart item cũ, giải thích rằng personalization không còn chỉnh được. |
| Campaign đổi trong khi editor mở | Dừng Save, tải Campaign mới nhất, cố giữ phần draft còn hợp lệ; buyer review rồi Save lại. |

Không tự thay buyer input bằng default mới. Save chỉ được thực hiện khi toàn bộ state cần thiết hợp lệ theo Campaign mới nhất.

## 7. Validation và Conditional Logic

Editor dùng cùng validation và Conditional Logic với Product Page. Đây là cùng business rule set, không phải một validation giản lược riêng cho Cart Page.

Validation phải:

- chạy khi state được restore;
- chạy lại sau mỗi thay đổi liên quan;
- chỉ rõ option/field đang invalid;
- khóa Save nếu có required value thiếu, value không hợp lệ hoặc asset bắt buộc thiếu;
- cho phép Save khi buyer đã có thay đổi hợp lệ và không còn lỗi.

Personalization Preview render failure không làm draft invalid. Khi Customize Option data hợp lệ, buyer vẫn được Save bằng Product Media fallback.

Save state:

| Draft state | Save |
|---|---:|
| Chưa có thay đổi | Disabled |
| Có thay đổi nhưng invalid | Disabled; hiển thị lỗi cụ thể |
| Có thay đổi, đang validate/render | Disabled; hiển thị loading |
| Có thay đổi và valid | Enabled |
| Đang offline hoặc đang kiểm tra timeout | Disabled |

Khi buyer đổi option A làm option B bị ẩn và B đang có dữ liệu (PO chốt 05/12/2026 — đồng bộ với Option Set và Buyer Widget):

1. Ẩn option B khỏi giao diện, bỏ qua kiểm tra `Required` của B và trả thuộc tính Artwork tương ứng về mặc định thiết kế (không bật popup cảnh báo xóa).
2. Giữ tạm giá trị của B trong phiên chỉnh sửa hiện tại để tự khôi phục và áp lại lên Preview nếu buyer đổi A làm B xuất hiện lại trước khi Save.
3. Khi buyer bấm Save changes, các giá trị của option đang ở trạng thái ẩn không được ghi nhận vào phiên bản mới của cart item.

## 8. Buyer happy path

1. Buyer ở `/cart` thấy CTA trên eligible MakeIt item.
2. Buyer bấm `Edit personalization`.
3. MakeIt kiểm tra session, authorization, Campaign active và state restore.
4. Modal hoặc Bottom sheet (trên Mobile) mở với tất cả state khôi phục được.
5. Preview hiển thị `Loading preview` trong khi render; Personalization Preview được đặt trước Shopify Product Media khi sẵn sàng.
6. Buyer đổi một hoặc nhiều Customize Options.
7. MakeIt áp dụng Conditional Logic (ẩn option phụ thuộc, bỏ qua kiểm tra bắt buộc và giữ tạm giá trị trong phiên nếu hiện lại), rồi validate draft.
8. Khi draft hợp lệ, Save được bật.
9. Buyer bấm Save; editor hiển thị trạng thái đang lưu và khóa thao tác gửi trùng.
10. MakeIt kiểm tra Campaign/cart mới nhất, lưu revision và cập nhật cart line properties theo ordered commit with recovery.
11. Sau khi xác nhận cart đã tham chiếu revision mới, MakeIt cập nhật thumbnail, summary, preview và Cart sections tại chỗ.
12. Editor đóng, buyer ở cùng Cart Page context; focus trở về CTA của item đã sửa nếu theme cho phép.

Nếu theme không thể áp dụng sections an toàn, full-page reload là fallback đã được phê duyệt.

## 9. Cancel, dirty state và navigation

- Khi không có thay đổi, Close/Cancel đóng editor ngay.
- Khi có thay đổi chưa Save, Close, Back, refresh hoặc đóng tab phải hiển thị cảnh báo rời đi nếu browser cho phép.
- Nếu buyer xác nhận rời đi, draft bị bỏ; cart item vẫn giữ state cũ.
- Nếu buyer chọn ở lại, editor và draft được giữ nguyên.
- Không tự Save draft khi buyer rời trang.

## 10. Save contract và consistency

Save không phải distributed atomic transaction giữa MakeIt và Shopify. Hành vi sản phẩm phải được mô tả là **ordered commit with recovery**:

1. Client chạy validation cuối cùng.
2. MakeIt tạo pending/immutable revision và các preview/upload references cần thiết.
3. MakeIt đọc cart snapshot mới nhất, tìm line bằng current Shopify key hoặc opaque MakeIt identity.
4. MakeIt merge full line item properties, chỉ thay keys thuộc namespace MakeIt và giữ keys khác cần bảo toàn.
5. Shopify cập nhật existing line bằng cơ chế Ajax Cart API phù hợp.
6. MakeIt đọc response/cart JSON để xác nhận revision mới đã được áp dụng.
7. MakeIt cập nhật Cart sections/UI và đánh dấu revision committed/active.
8. Pending/orphan revision được retry hoặc cleanup theo lifecycle do Tech Lead chốt.

Save phải giữ business identity của item, quantity, discount context và cart position trong phạm vi Shopify/theme hỗ trợ. Không remove/add line để giả lập Edit và không tự tạo duplicate item.

Sau khi properties đổi, Shopify line key có thể đổi. MakeIt phải dùng key hiện tại cho request kế tiếp và opaque customization identity để recovery; không coi line key là identity dài hạn.

## 11. Quantity và nhiều cart lines

- Nếu một line có quantity lớn hơn một, personalization mới áp dụng cho toàn bộ quantity của line đó.
- MakeIt gửi lại quantity từ cart snapshot ngay trước commit.
- Các personalization khác nhau phải tiếp tục được coi là các cart items riêng theo business identity.
- Hành vi Shopify khi properties mới trùng với line khác, discount làm thay đổi key hoặc theme reorder line là điểm cần Tech Lead prototype xác minh.
- Không tự gộp, tách, xoá hoặc tạo line để xử lý các edge case trên trong Business Rules này.

## 12. Concurrent changes và stale state

Trước Save, MakeIt phải kiểm tra cart item và Campaign mới nhất. Nếu cùng line bị sửa/xoá ở tab khác:

| Trạng thái khi Save | Hành vi |
|---|---|
| Line còn tồn tại, chưa có revision mới | Refresh snapshot, re-merge properties, cho buyer review và retry. |
| Line còn tồn tại, đã có revision mới | Không ghi đè; báo conflict, giữ draft và yêu cầu tải state mới. |
| Line đã bị xoá | Đóng editor/trở về Cart Page, báo item không còn tồn tại; không tự tạo lại item. |
| Campaign đã unpublish | Chặn Save và giữ cart item cũ. |

Không retry mù request cũ sau timeout hoặc section error. Trước Retry, MakeIt phải đọc lại cart/Campaign, xác định revision đã commit hay chưa, rồi chỉ gửi mutation nếu revision mới chưa tồn tại.

## 13. Preview, upload và failure behavior

| Failure/state | Buyer-visible behavior | Data invariant |
|---|---|---|
| Preview đang render | Hiển thị `Loading preview` và loading effect. | Draft vẫn được giữ. |
| Preview render thất bại | Hiển thị Shopify Product Media đầu tiên làm fallback, thông báo preview tạm thời unavailable và cho Retry preview. | Editor values không bị xoá; Save vẫn khả dụng khi Customize Option data hợp lệ. |
| Upload thiếu/mất quyền | Giữ editor mở, đánh dấu asset thiếu, yêu cầu upload lại. | Ảnh cũ và cart item cũ vẫn active. |
| Offline khi đang chỉnh | Giữ toàn bộ draft, chặn Save, cho Retry khi có mạng. | Cart item không đổi. |
| Save trả lỗi rõ ràng | Giữ editor mở, giải thích bằng plain language, cho Retry. | Draft và bản active trước Save được giữ. |
| Save timeout/response không rõ | Hiển thị đang kiểm tra, đọc lại cart trước khi kết luận. | Không gửi mutation trùng nếu revision đã commit. |
| Section response `null`/không render được | Đọc lại cart để xác định commit; cập nhật section lại hoặc full-page reload fallback. | Không coi lỗi hiển thị là mutation chưa thành công. |
| Cart item bị xoá trong lúc Save | Báo buyer và trở về Cart Page. | Không recreate item. |
| Campaign thay đổi | Reconcile theo §6, đánh dấu field và khóa Save nếu cần. | Không ghi theo schema cũ. |

Thông báo lỗi phải nói buyer cần làm gì tiếp theo, không đổ lỗi kỹ thuật mơ hồ. Trạng thái loading, validation và failure phải hỗ trợ screen reader; focus phải có recovery target sau DOM replacement.

## 14. Security và privacy cho guest buyer

- Mỗi read/write phải kiểm tra shop, browser cart session và customization reference tương ứng.
- Reference trong Shopify properties là opaque/non-guessable; dấu `_` chỉ là convention hiển thị, không phải secret.
- Không đặt access token, raw long-lived upload URL hoặc full personalization JSON vào line item properties.
- Upload phải dùng access control và signed/short-lived flow phù hợp; type/size/malware checks do Engineering/Security chốt.
- Không cho guest buyer đọc hoặc sửa customization thuộc cart session khác chỉ bằng cách thay ID trên client.
- Preserve unknown line item properties khi Save để không làm hỏng theme/app integration khác.

## 15. Input Requests cho Tech Lead

Các câu hỏi dưới đây là đầu vào bắt buộc cho Engineering Handoff; Business Rules không tự quyết định kiến trúc:

1. Model và lifecycle của `customization_id`, revision, pending revision và orphan cleanup là gì?
2. Cơ chế server xác thực shop/cart/customization ownership cho guest buyer là gì?
3. Namespace properties nào do MakeIt sở hữu; public summary nào cần hiển thị cho buyer?
4. Automatic placement nhận diện safe cart-item anchor và phát hiện selector invalid bằng cách nào?
5. Published-theme validation/preview thực hiện ở đâu và cách ngăn Enable khi fail là gì?
6. Runtime theo dõi theme DOM/section re-render và tạo lại CTA thế nào?
7. Cart section IDs được phát hiện runtime ra sao; xử lý `null` section và full reload fallback thế nào?
8. Shopify merge/order behavior khi properties mới trùng line khác hoặc discount thay đổi là gì?
9. Làm sao ngăn stale Save ghi đè revision đã được commit ở tab khác?
10. Order/printfile pipeline xác định revision chính xác khi checkout xảy ra gần Cart edit thế nào?
11. Upload asset retention, cleanup và retry policy nào bảo đảm ảnh cũ vẫn active đến Save thành công?
12. Preview failure diagnostics, Retry và Product Media fallback được kiểm chứng trên theme matrix nào?

## 16. Traceability với Acceptance Criteria

| Acceptance area | Section |
|---|---|
| Eligibility, CTA và Cart Page-only | §3, §4 |
| Restore state và upload manipulation | §5 |
| Campaign mới nhất và changed Campaign | §6 |
| Validation, Conditional Logic, dirty state | §7, §9 |
| Happy path, Save in-place và focus recovery | §8, §10 |
| Quantity, separate items, stale/concurrent cart | §11, §12 |
| Preview, loading, fallback và failure | §13 |
| Guest authorization, properties privacy | §4, §14 |
| Explicit technical unknowns | §11, §15 |
