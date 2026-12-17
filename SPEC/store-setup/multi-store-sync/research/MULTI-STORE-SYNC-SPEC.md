# Product Spec: Multi-Store Sync & Management

> **Feature:** Kết nối và đồng bộ dữ liệu sản phẩm trên nhiều Shopify stores từ 1 MakeIt account
> **Status:** Draft
> **Owner:** PO / MakeIt Team
> **Last updated:** 2025-03-19
> **Related domains:** Campaign Management, Storefront Widget, Order Management, Store Setting, Pricing & Subscription

---

## 1. Tổng quan tính năng

### 1.1. Tính năng này là gì?

Multi-Store Sync cho phép một seller team **kết nối nhiều Shopify stores vào 1 MakeIt account** duy nhất. Các campaigns, artworks, option sets, clipart, và fonts được **share tự động** giữa các stores, giúp seller không phải tạo lại tài nguyên khi mở rộng sang store mới.

Tính năng này gồm 3 nhóm trải nghiệm chính:

| Nhóm | Mô tả | Giống Customily? | MakeIt khác biệt |
|------|-------|:----------------:|:----------------:|
| **Store Connection** | Cài đặt app trên nhiều Shopify stores, link vào 1 MakeIt account | ✅ Cơ chế tương tự | Config 1 lần, auto-detect store mới |
| **Cross-Store Asset Sync** | Campaigns, artworks, option sets tự động share giữa các stores | ✅ Tương tự | Sync tự động real-time, không cần re-publish |
| **Cross-Store Campaign → Product Link** | Link Campaign (Design + Option Set) với **Shopify product có sẵn** trên từng store. Không quản lý Product trong MakeIt. | ✅ Tương tự | — mỗi Campaign có thể link với nhiều Products per-store |

### 1.2. Tính năng này giúp ai, trong bối cảnh nào?

**Người dùng chính**

| Persona | Vai trò | Họ gặp vấn đề gì |
|---------|---------|-----------------|
| **Multi-store Seller** | Chủ shop có 2+ Shopify stores (VD: store Mỹ, store EU, store Canada) | Tạo lại designs từ đầu cho mỗi store → tốn thời gian, dễ sai, khó maintain đồng bộ |
| **Fulfillment Ops** | Nhân sự vận hành quản lý đơn hàng + printfiles | Phải check từng store riêng để lấy order data → mất thời gian, dễ miss order |
| **Designer** | Nhà thiết kế artwork cho các stores | Phải duplicate designs cho từng store → workload tăng tuyến tính theo số stores |

**Bối cảnh sử dụng**

- Seller đã có 1 Shopify store active với MakeIt, muốn mở rộng sang store thứ 2 (VD: store cho thị trường EU, brand mới, hoặc niche khác)
- Seller team có nhiều stores theo chiến lược multi-brand / multi-region
- Designer muốn tạo 1 design và link lên tất cả stores cùng lúc
- Fulfillment ops muốn xem tất cả orders từ mọi stores trong 1 dashboard

### 1.3. Giá trị tính năng mang lại

**Đối với người dùng**

| Giá trị | Mô tả | Đo lường |
|---------|-------|:--------:|
| 🎨 **Design once, use everywhere** | Tạo design 1 lần, link với products trên tất cả stores | Giảm thời gian setup store mới từ ~2h → ~15ph |
| 🔄 **Tự động đồng bộ campaign** | Edit design → tự động cập nhật trên mọi stores đã link | Không cần re-publish thủ công |
| 💰 **1 subscription cho nhiều stores** | Cơ chế pricing tối ưu hơn Customily | Customily charge per-platform, MakeIt có thể linh hoạt hơn |

**Đối với business**

| Giá trị | Mô tả |
|---------|-------|
| 📈 **Tăng TAM** | Mở rộng target từ single-store sellers → multi-store merchants (phân khúc lớn, sẵn sàng trả tiền) |
| 🔒 **Tăng switching cost** | 1 account chứa nhiều stores → khó rời bỏ MakeIt hơn |

### 1.4. Scope của phase / v1

**Trong phạm vi**

- Kết nối nhiều Shopify stores vào 1 MakeIt account
- Shared assets: campaigns, artworks, option sets, libraries giữa các stores
- **Per-store product linking:** link Campaign (Design + Option Set) với **Shopify product có sẵn** — mỗi Campaign có thể link với nhiều Products
  - Cross-store link flow: link Campaign → chọn store(s) đích → chọn Shopify product(s) trong store đó
- Unified Orders management (tất cả orders từ mọi stores)
- 1 subscription $49/mo cover unlimited Shopify stores

**Ngoài phạm vi**

| Item | Lý do | Dự kiến |
|------|-------|:-------:|
| Product management trong MakeIt (CRUD Product Base, catalog) | Phase này chỉ link product có sẵn, không tạo/quản lý product | Phase 2+ |
| Cross-platform support (Etsy, WooCommerce, Amazon) | MVP focus Shopify | Phase 2+ |
| 1-click publish lên tất cả stores (bulk store publish) | Cần validate demand trước | Phase 2 |
| Cross-store analytics / so sánh performance | Nên làm sau khi có core multi-store | Phase 2 |
| Auto-detect product delisting + re-link | Nên làm sau core sync | Phase 2 |

---

## 2. Problem space

### 2.1. Vấn đề hiện tại

**MakeIt hiện tại:** Chỉ support 1 store / 1 account. Nếu seller có 2 Shopify stores, họ phải:

1. Tạo 2 MakeIt accounts riêng (tốn $49 x 2 = $98/tháng)
2. Tạo lại campaigns, artworks, option sets từ đầu cho store thứ 2
3. Cập nhật designs thủ công trên cả 2 stores khi có thay đổi
4. Check orders từ 2 dashboard khác nhau

Vấn đề này xuất phát từ thực tế: **Shopify merchants thường có nhiều stores** vì:

- **Multi-region:** store .com (US) + store .eu (EU) + .ca (Canada) — variant, pricing khác nhau theo thị trường
- **Multi-brand:** store chính (flagship) + store outlet/discount + store niche (VD: pet-only, sports-only)
- **Multi-niche:** cùng 1 brand nhưng tách theo dòng sản phẩm (VD: áo thun vs đồ decor)
- **Testing:** store staging/test riêng trước khi publish lên store chính

**Dẫn chứng từ thị trường:**

- Customily support "unlimited stores, 1 subscription" — đây là feature được đánh giá cao trên pricing page và platforms page
- Teeinblue có multi-store sync — là 1 trong những điểm mạnh được review nhắc đến nhiều
- Shopify community có rất nhiều thread về cách manage multiple stores — demand thật

**Nếu không giải quyết:**

- Mất deals với multi-store merchants (phân khúc trả tiền cao hơn single-store)
- Bị Customily/Teeinblue chiếm segment này
- Seller buộc phải dùng nhiều accounts → UX tồi → churn

### 2.2. Personas liên quan

**Persona 1 — Sarah, Multi-store Owner**

| Attribute | Detail |
|-----------|--------|
| Vai trò | Chủ 3 Shopify stores: "GiftLab US" (.com), "GiftLab EU" (.eu), "PetGifts" (niche) |
| Pain point chính | Hiện tại dùng 3 Customily accounts riêng → phải tạo designs 3 lần, quên update store nào đó → order sai printfile |
| Điều cần đạt được | "Tôi muốn tạo design 1 lần, publish lên cả 3 stores, và xem tất cả orders từ 1 chỗ. Nếu thay đổi design, tự động update everywhere." |
| Hành vi | Bán chạy nhất vào dịp lễ (Christmas, Mother's Day), cần launch campaign nhanh đồng loạt |
| Tech level | Trung bình — quen Shopify admin, biết dùng app, không phải developer |

**Persona 2 — Mark, Designer trong team multi-store**

| Attribute | Detail |
|-----------|--------|
| Vai trò | Designer cho 2 stores của công ty, tạo artwork và option sets |
| Pain point chính | Mất ~2h/store để setup designs, options, conditional logic. Khi edit design, phải nhớ update từng store |
| Điều cần đạt được | "Tôi muốn tạo 1 artwork, config options 1 lần, và nó available trên tất cả stores." |
| Hành vi | Dùng MakeIt Design Studio để tạo artwork. Làm việc với nhiều layouts cho 1 design |
| Tech level | Cao — biết design principles, quen tool |

**Persona 3 — Lisa, Fulfillment Ops**

| Attribute | Detail |
|-----------|--------|
| Vai trò | Xử lý đơn hàng cho 2 stores, download printfiles, gửi POD partners |
| Pain point chính | Phải login/logout giữa 2 MakeIt accounts để check orders. Dễ miss order từ store phụ |
| Điều cần đạt được | "Tôi muốn 1 dashboard thấy tất cả orders từ mọi stores, filter theo store, download printfiles không cần switch account." |
| Hành vi | Check orders đầu ngày + cuối ngày. Peak season có thể check nhiều lần |

### 2.3. JTBD, User Goal và User Story

#### JTBD-01 — Kết nối store mới vào account hiện tại

> "Khi tôi mở Shopify store mới và muốn dùng MakeIt, tôi cần kết nối store đó vào account MakeIt hiện tại một cách nhanh chóng, để tôi không phải tạo lại campaigns, artworks, và settings từ đầu."

**User goals**

- [G1] Mở rộng kinh doanh sang store Shopify mới mà không bị gián đoạn workflow thiết kế hiện tại
- [G2] Tận dụng lại toàn bộ tài nguyên thiết kế đã có ngay lập tức khi store mới được kết nối
- [G3] Kiểm soát được trạng thái toàn bộ stores trong account, không bỏ sót store nào chưa được thiết lập

**User stories**

- Là multi-store seller, tôi muốn **install MakeIt app trên Shopify store mới và link vào account hiện tại**, để tôi không phải tạo account mới.
- Là multi-store seller, tôi muốn **biết store nào đã connected và store nào chưa**, để tôi không bỏ sót store nào khi setup.
- Là designer, tôi muốn **designs tôi tạo ra available ngay trên tất cả stores**, để tôi không phải duplicate work.

#### JTBD-02 — Link Campaign với Shopify products

> "Khi tôi có campaign mới (artwork + option set), tôi cần link nó với product(s) trên store mà tôi muốn — có thể 1 store hoặc nhiều stores — để buyer trên các stores đó có thể mua sản phẩm cá nhân hóa."

**User goals**

- [G4] Kích hoạt personalization cho product(s) trên đúng store mong muốn mà không ảnh hưởng đến các stores khác
- [G5] Triển khai personalization đồng loạt trên nhiều products và nhiều stores để tiết kiệm thời gian setup
- [G6] Kiểm soát variant mapping (variant nào được personalization) riêng cho từng product mà không cần tạo campaign mới

**User stories**

- Là multi-store seller, tôi muốn **chọn store đích và product(s) cụ thể để link campaign**, để tôi kiểm soát product nào có personalization.
- Là multi-store seller, tôi muốn **link cùng 1 campaign lên nhiều products trên nhiều stores**, để tiết kiệm thời gian setup.
- Là multi-store seller, tôi muốn **variant mapping riêng cho từng product khi link**, vì mỗi product có thể có variants khác nhau.

#### JTBD-03 — Quản lý và đồng bộ sản phẩm cross-store

> "Khi tôi đã có campaigns live trên nhiều stores, tôi cần quản lý chúng từ 1 nơi — xem product nào đang live trên store nào, cập nhật design khi cần — để đảm bảo tất cả stores luôn đồng bộ và không có lỗi."

**User goals**

- [G7] Có cái nhìn tổng quan toàn bộ catalog (campaigns) trên mọi stores từ một nơi duy nhất
- [G8] Nắm được chính xác sản phẩm nào đang bán ở store nào, tránh duplicate hoặc thiếu sót
- [G9] Đảm bảo mọi stores luôn có thiết kế mới nhất ngay sau khi chỉnh sửa, không cần thao tác thủ công trên từng store
- [G10] Chủ động phát hiện và xử lý các lỗi đồng bộ trước khi ảnh hưởng đến trải nghiệm mua hàng hoặc fulfillment

**User stories**

- Là multi-store seller, tôi muốn **xem 1 danh sách tất cả products của tôi trên mọi stores**, để tôi biết tổng quan catalog.
- Là multi-store seller, tôi muốn **filter products theo store**, để tôi tập trung vào store cụ thể.
- Là multi-store seller, tôi muốn **khi tôi edit design, nó tự động update trên tất cả stores đã link**, để tôi không phải re-publish từng store.
- Là fulfillment ops, tôi muốn **thấy orders từ tất cả stores trong 1 dashboard**, để tôi không miss đơn hàng từ store nào.
- Là fulfillment ops, tôi muốn **filter orders theo store**, để tôi biết order thuộc store nào để xử lý fulfillment đúng.

### 2.4. Các lo lắng chính của user

| Anxiety | Tác động nếu không giải quyết |
|---------|------------------------------|
| **"Sợ link nhầm product"** — Link campaign nhầm sang product khác → personalization sai | Cần confirmation step rõ ràng khi link, preview product trước khi confirm |
| **"Sợ mất dữ liệu khi chuyển store"** — Khi switch store trong dropdown, lo lắng settings bị thay đổi | Store switcher chỉ chuyển view context, không thay đổi settings tự động |
| **"Sợ sync lỗi âm thầm"** — Product bị xóa trên store nhưng MakeIt vẫn hiển thị là đang connected, gây ra đơn hàng lỗi | Cần active monitoring + notification khi sync fail |
| **"Không biết product nào đang live ở store nào"** — Mất tracking khi có nhiều stores, dễ publish duplicate hoặc miss | Cross-store product list view là must-have |
| **"Pricing confusion"** — Nếu charge per-store, chi phí tăng vọt khi mở rộng | Pricing model cần rõ ràng: 1 subscription cho unlimited stores (cùng platform) |

---

## 3. Solution space

### 3.1. Solution concept

MakeIT multi-store hoạt động theo mô hình **1 Account — Shared Assets — Per-Store Context**:

```
┌─────────────────────────────────────────────────────────────────────┐
│                      MAKEIT ACCOUNT                                  │
│  (1 login, 1 subscription)                                           │
│                                                                      │
│  ┌───────────────────────────────────────────────────────┐          │
│  │  GLOBAL SHARED LAYER (accessible from all stores)    │          │
│  │                                                       │          │
│  │  ┌──────────┐  ┌──────────────┐  ┌────────────────┐  │          │
│  │  │ Artworks │  │  Campaigns   │  │  Option Sets   │  │          │
│  │  │ +Layouts │  │  (Design +   │  │  (text, image, │  │          │
│  │  │          │  │  Product     │  │  dropdown,...)  │  │          │
│  │  │          │  │  Base)       │  │                │  │          │
│  │  └──────────┘  └──────────────┘  └────────────────┘  │          │
│  │                                                       │          │
│  │  ┌──────────┐  ┌──────────────┐                      │          │
│  │  │ Clipart  │  │  Fonts       │                      │          │
│  │  │ Libraries│  │              │                      │          │
│  │  └──────────┘  └──────────────┘                      │          │
│  └───────────────────────────────────────────────────────┘          │
│                              │                                       │
│              ┌───────────────┴───────────────┐                       │
│              ▼                               ▼                       │
│  ┌─────────────────────┐    ┌─────────────────────┐                  │
│  │  STORE A CONTEXT    │    │  STORE B CONTEXT    │                  │
│  │                     │    │                     │                  │
│  │  Per-store:         │    │  Per-store:         │                  │
│  │  - Campaign→Product │    │  - Campaign→Product │                  │
│  │    mapping          │    │    mapping          │                  │
│  │  - Orders (filtered)│    │  - Orders (filtered)│                  │
│  │  - Widget config    │    │  - Widget config    │                  │
│  │  - Fulfillment      │    │  - Fulfillment      │                  │
│  │    routing          │    │    routing          │                  │
│  │  - Settings         │    │  - Settings         │                  │
│  │                     │    │                     │                  │
│  │  ┌─────────────────┐│    │  ┌─────────────────┐│                  │
│  │  │ Store A →       ││    │  │ Store B →       ││                  │
│  │  │  Product 1 (C1) ││    │  │  Product 1 (C1) ││                  │
│  │  │  Product 2 (C2) ││    │  │  Product 3 (C2) ││                  │
│  │  └─────────────────┘│    │  └─────────────────┘│                  │
│  └─────────────────────┘    └─────────────────────┘                  │
└─────────────────────────────────────────────────────────────────────┘
```

**Cơ chế hoạt động:**

1. **Shared Layer** — Campaigns (Design + Option Set), Artworks, Option Sets, Clipart, Fonts được lưu ở cấp account, share cho tất cả stores
2. **Store Context** — Mỗi store có context riêng: products linked, orders (vẫn unified view), fulfillment routing, settings, widget config
3. **Link Layer** — Campaign → Product mapping là per-store (Store A có product X link với Campaign C1, Store B có product Y link với Campaign C1)
4. **Sync tự động** — Edit Campaign → tự động cập nhật live preview trên tất cả products đã link ở mọi stores
5. **Store Switcher + Single Pane** — Hybrid UX: mặc định là single-pane (global operations không cần switch), store switcher top-left chỉ dùng khi cần làm per-store actions

### 3.2. Logic nghiệp vụ & policy

#### Policy 1: Tài sản shared vs per-store

| Tài nguyên | Scope | Lý do | Tham khảo |
|-----------|:-----:|-------|:----------:|
| Designs (Artwork) | 🌐 **Global** | Seller tạo 1 lần, dùng cho tất cả stores | Customily, Teeinblue, Customall |
| Campaigns | 🌐 **Global** | Campaign là đơn vị personalizable product có thể tái sử dụng cross-store | Customily, Teeinblue, Customall |
| Option Sets | 🌐 **Global** | Personalization parameters không thay đổi theo store | Customily, Teeinblue, Customall |
| Clipart Libraries | 🌐 **Global** | Assets shared | Customily, Teeinblue, Customall |
| Fonts | 🌐 **Global** | Fonts shared | Customily, Teeinblue, Customall |
| Product Bases | 🌐 **Global** | Mockup + print area = reusable | Customall, Teeinblue |
| **Campaign → Product mapping** | 🔲 **Per-store** | Mỗi store có catalog riêng, product IDs khác nhau | Cả 3 |
| **Orders** | 🌐 **Unified + per-store filter** | Tất cả orders trong 1 view, filter theo store | Customily ✅, Customall ✅ — Teeinblue ❌ (đã remove, gây pain) |
| **Widget enable / theme** | 🔲 **Per-store** | Shopify bắt buộc install app + enable theme per store | Cả 3 |
| **Widget config (CSS, colors, language, preview behavior)** | Mặc định Global nhưng có thể Override **Per-store** | Theme, preview behavior có thể khác nhau per store | Cả 3 |
| **POD API keys (Printify, Printful...)** | 🌐 **Global** | 1 bộ API keys cho tất cả stores, đơn giản hóa | Teeinblue, Customall |
| **Fulfillment routing** (chọn Printify store để route orders) | 🔲 **Per-store** | Mỗi store có thể route orders đến fulfillment khác nhau | Customall |
| **General settings (notification email, print file config)** | 🔲 **Per-store** | Mỗi store có email riêng, config riêng | Cả 3 |
| **Billing / Subscription** | 🌐 **Global (account-level)** | 1 subscription cho tất cả stores. **Tránh** model Teeinblue: billing gắn với 1 store → single point of failure | Cả 3 |
| **Transaction fees** | 🌐 **Gộp tất cả stores** | Volume gộp để đạt lower tier nhanh hơn | Customily, Teeinblue |
| **Team members** | 🌐 **Global (account-level)** | Role-based, không per-store (phase 1) | Cả 3

#### Policy 2: Sync tự động khi edit Campaign

- **Design / Campaign edit** → tự động update live preview trên **tất cả products đã link** ở mọi stores
- **Không cần re-publish** — vì widget load campaign data từ server MakeIT, không hardcode vào store product
- Exception: nếu thay đổi **print area dimensions** hoặc **export format**, cần confirm vì có thể break production

#### Policy 3: Link Campaign với Shopify Products (thay thế "Publish")

- Campaign được tạo trong MakeIt với Design + Option Set, **không bao gồm Product Base**
- Seller **link** Campaign với 1 hoặc nhiều **Shopify product có sẵn** trong store — không tạo product mới
- Mỗi lần link = widget personalization active trên product page đó
- Khi link, seller chọn:
  - Product variant nào được personalization
  - Option set override (nếu muốn dùng option set khác cho product cụ thể)
- Một Campaign có thể link với:
  - Nhiều products trong cùng 1 store
  - Nhiều products cross-store (per-store mapping)
- **Không có "auto-link all products"** trong v1 — seller chọn product cụ thể

#### Policy 4: Pricing model

- **$49/tháng** — cover **unlimited Shopify stores** (cùng platform)
- Transaction fees: gộp tất cả stores để đạt lower tier nhanh hơn
- Cross-platform (khi support Etsy/Woo trong tương lai): sẽ charge riêng per platform như Customily

### 3.3. IA (Information Architecture)

#### Primary navigation (cập nhật từ MakeIt hiện tại)

```
├─ Artworks          ← shared global
├─ Campaigns            ← shared global
│   └─ Link to Products            ← link campaign với Shopify product(s)
├─ Libraries            ← clipart / fonts / colors
├─ Stores               ← list danh sách store đã kết nối
├─ Orders               ← unified: tất cả orders từ mọi stores
├─ Account              ← billing, team, integrations
```

#### Secondary entry points

| Entry point | Context | Dẫn tới |
|-------------|---------|---------|
| `Campaigns → Link to Products` | Store đang active | Product picker → chọn Shopify product(s) để link |
| `Orders` page | Unified (tất cả stores) | Order list với store filter |
| `Account` page | Global | Quản lý stores, billing |

#### IA recommendation

Multi-store không phải là 1 section riêng — nó là 1 chế độ xuyên suốt toàn bộ MakeIt dashboard. Các nguyên tắc:

- **Linked Products, Settings, Widget config** — scoped theo store đang chọn
- **Orders** — unified view (mặc định), có thể filter theo store
- **Campaigns, Artworks, Option Sets, Libraries** — global, không bị ảnh hưởng bởi store switcher
- **Store Manager** — Hiển thị thông tin danh sách stores

### 3.4. IA matching với JTBD và User Goal

| IA node | Phục vụ JTBD | User goal chính | User story liên quan |
|---------|-------------|-----------------|----------------------|
| **Store Manager** | JTBD-01 — Kết nối store mới | G1 | "Install app và link vào account" |
| **Campaigns → Link to Products** | JTBD-02 — Link Campaign lên store | G4, G5, G6 | "Chọn product(s) để link với Campaign" |
| **Orders (unified)** | JTBD-03 — Quản lý cross-store | G10 | "Thấy orders từ tất cả stores" |
| **Campaigns (global)** | JTBD-03 — Đồng bộ sản phẩm | G9 | "Edit campaign → auto update everywhere" |

### 3.5. Dependencies

| Dependency | Type | Ghi chú |
|------------|:----:|---------|
| **Shopify App installation flow** (OAuth per store) | External | Mỗi Shopify store là 1 OAuth install riêng — Shopify bắt buộc |
| **MakeIT Account system** (multi-tenant) | Internal | Cần support 1 account chứa nhiều store connections |
| **Database schema update** — store_id trên tất cả entities | Internal | Products, orders, integrations cần store_id để phân tách |
| **Campaign/Artwork storage** — global scope | Internal | Hiện tại đang single-store, cần migrate lên global scope |
| **Order aggregation** — unified query | Internal | Query orders từ nhiều stores, merge vào 1 view |
| **Shopify API scopes** | External | Cần đúng scopes (read/write products, orders) cho mỗi store install |

### 3.6. Product decisions đã chốt cho phase này

| # | Decision | Rationale |
|---|----------|-----------|
| D1 | **1 subscription $49/tháng cho unlimited Shopify stores** | Cạnh tranh trực tiếp với Customily, loại bỏ rào cản mở rộng cho seller |
| D2 | **1 account, shared assets** (Campaigns, Artworks, Option Sets, Clipart, Fonts) | Giảm duplicate work, unified experience |
| D3 | **Store switcher dropdown top-left** | Pattern quen thuộc (Customily dùng), user đã quen |
| D4 | **Orders unified view (mặc định) + filter theo store** | Phục vụ fulfillment ops, tránh miss order |
| D5 | **Per-store product linking** — link Campaign với Shopify product có sẵn, riêng cho từng store | Mỗi store có catalog riêng, product IDs khác nhau. Phase này không tạo/quản lý product trong MakeIt |
| D6 | **Sync tự động khi edit Campaign** — không cần re-link | Khác biệt so với Customily (Customily yêu cầu re-publish khi edit design) |
| D7 | **Product picker step trong link flow** — store + product selection | Seller kiểm soát product nào được link, tránh link nhầm |
| D8 | **Không có Product Base management trong phase này** | Phase này chỉ link Campaign vs Shopify product có sẵn. Product Base (mockup, print areas) là phase sau |

### 3.7. Open questions

| # | Câu hỏi | Impact nếu không chốt | Đề xuất |
|---|---------|-----------------------|---------|
| Q1 | **Store switcher hiển thị "All Stores" mode hay bắt buộc chọn store cụ thể?** | UX của toàn bộ dashboard | "All Stores" mode cho Orders và dashboard numbers; Products bắt buộc chọn store cụ thể |
| Q2 | **Transaction fee: gộp tất cả stores để tính tier hay tính riêng?** | Pricing model | Gộp — giống Customily, khuyến khích mở rộng |
| Q3 | **Có cần tính năng "disconnect store" không? Nếu disconnect, dữ liệu designs còn không?** | Data lifecycle | Disconnect store → data orders của store đó vẫn còn (read-only), campaigns/artworks vẫn ở global |
| Q4 | **Có cần hỗ trợ staging/dev store riêng không?** | Workflow | Có — nhiều seller có store test trước khi link campaign lên store chính. Có thể đánh dấu store là "development" |
| Q5 | **Bulk link campaign lên tất cả stores: v1 hay phase 2?** | Scope | Phase 2 — v1 làm per-store link trước |

---

## 4. Breakdown details

### 4.1. Main screens / experience areas

#### 4.1.1. Connect Store Flow

**Mục tiêu**

- Cho phép user kết nối Shopify store mới vào account hiện tại

**Nội dung chính**

1. Install MakeIt app trên Shopify store (Shopify App Store)
2. Sau khi install, MakeIt detect account hiện tại → hỏi "Link this store to your existing MakeIt account?"
3. User confirm → store được thêm vào account
4. Campaigns, artworks, option sets có sẵn ngay lập tức

**Cơ chế:**

```
User click "Connect New Store"
  → Copy install link (hoặc QR) cho Shopify store mới
  → Mở Shopify App Store / link trực tiếp
  → Install app → Shopify OAuth
  → MakeIt nhận được install request từ store mới
  → Nếu user đã login MakeIt: "Link to existing account [email]?" → Yes → connected
  → Nếu user chưa login: redirect login → sau đó link
```

**Actions**

- `Connect New Store` → initiate flow
- `Copy Install Link` → copy link để gửi cho team
- `Done` → quay lại dashboard, store mới đã trong switcher

**States**

| State | Mô tả |
|-------|-------|
| Init | Hướng dẫn step-by-step |
| Installing | Chờ Shopify OAuth hoàn tất (spinner) |
| Success | "Store connected!" + chuyển context sang store mới |
| Error | "Connection failed" + lý do + retry |
| Already linked | Nếu store đã được link với account khác → error message |

#### 4.1.2. Orders Management

**Mục tiêu**

- Hiển thị tất cả orders từ mọi stores trong 1 view
- Cho phép filter theo store, download printfiles

**Nội dung chính**

- Table: Order ID, Store (badge), Product, Customization Summary, Printfile Status, Order Date
- Filter: by store (dropdown, multi-select), by date range, by printfile status
- Search: by Order ID, by customer name
- Bulk action: download printfiles (zip)

**Actions**

- `Filter by Store` → show orders từ store(s) được chọn
- `Download Printfile` → download file cho 1 order
- `Bulk Download` → download tất cả printfiles của orders đã chọn (zip)

**States**

| State | Mô tả |
|-------|-------|
| Empty | "No orders yet. Orders will appear here when buyers purchase personalized products." |
| Has orders | Table với store badges |
| Loading | Skeleton table |
| Error (sync) | ⚠️ "Order from [Store] has sync error" → details |

#### 4.1.3. Link Campaign Flow — Product Picker Step

**Mục tiêu**

- Cho phép seller chọn **Shopify product(s) có sẵn** để link với Campaign
- Mỗi Campaign có thể link với 1 hoặc nhiều products

**Nội dung chính**

- Step trong Campaign detail: "Link to Products"
- Store selector (nếu campaign chưa được link với store nào)
- Product browser: tìm kiếm + browse Shopify products của store đó
- Mỗi product có checkbox + variant selector (variant nào được personalization)
- Option set override (optional)

**Actions**

- `Select Product(s)` → checkbox per product
- `Select Variants` → chọn variant cụ thể cho personalization
- `Link to N products` → button, N = số products đã chọn

**States**

| State | Mô tả |
|-------|-------|
| 1 store | Dùng store hiện tại, ẩn store selector |
| 2+ stores | Show store selector trước, sau đó show products của store đó |
| Linking | Progress bar: "Linking to Product A... ✓", "Linking to Product B...", error nếu có |
| Linked | Product list refresh với status "Live" |

### 4.2. User flows

#### Flow A — Kết nối Shopify store mới vào account hiện tại

**User goal liên quan**

- G1: Add store mới trong < 5 phút
- G2: Assets có sẵn ngay sau khi kết nối

```
[MakeIT Dashboard] 
  1. User click store switcher "All Stores ▼"
  2. User click "Connect New Store"
  3. Mở modal/step: "Connect a new Shopify store"
     - Step 1: "Install the MakeIt app on your new store"
     - CTA: "Open Shopify App Store" (mở tab mới)
  4. [Shopify App Store] User install MakeIt app
  5. [Shopify OAuth] User approve permissions
  6. [MakeIT] Detect install từ store mới
     → Nếu user đã login: "Link [newstore.myshopify.com] to [email]? 
        Yes, link to existing account / No, create new account"
     → Nếu Yes:
        ∙ Store được thêm vào account
        ∙ Campaigns, artworks có sẵn ngay
        ∙ Chuyển context sang store mới
  7. [MakeIT Dashboard] Store mới trong switcher
     → "🎉 Store connected! Your campaigns and artworks are ready."
```

#### Flow B — Link Campaign với Shopify products (1 store)

**User goal liên quan**

- G4: Link campaign lên 1 store cụ thể

> **Lưu ý:** Phase này **không tạo product mới** trên Shopify. Campaign được link với Shopify product có sẵn.

```
[MakeIT Dashboard — Campaign Detail]
  1. User mở Campaign "Family Portrait Mug"
  2. Click "Link to Products"
  3. [Store Selector] Nếu có nhiều stores, chọn store đích (VD: "GiftLab US")
  4. [Product Browser] Shopify products của store đó:
     ☐ Personalized Mug           ← chưa link
     ☐ Coffee Cup Set 12oz        ← chưa link
     ☑ Family Portrait Mug (12oz) ← đã link (disabled)
     Search: ___________
  5. Chọn 1 hoặc nhiều products → "Next"
  6. [Variant Mapping] Với mỗi product, chọn variant nào được personalization:
     - Personalized Mug → All variants
     - Coffee Cup Set 12oz → Variant: White
  7. [Confirm] "Link Family Portrait Mug to 2 products on GiftLab US?"
  8. → "Linking..." ✓
  9. [Success] "✅ Campaign linked to 2 products on GiftLab US!"
     → Widget personalization active trên product pages
     → Product xuất hiện trong Store → Linked Products
```

#### Flow C — Link Campaign với products trên nhiều stores

**User goal liên quan**

- G5: Link campaign lên nhiều stores
- G6: Variant mapping riêng cho từng store

```
[MakeIT Dashboard — Campaign Detail]
  1. User mở Campaign "Family Portrait Mug"
  2. Click "Link to Products"
  3. [Store Selector] "Select stores to link:"
     ☑ GiftLab US .com     → pick products + variants
     ☑ GiftLab EU .eu      → pick products + variants
     ☐ PetGifts .com
  4. Với mỗi store được chọn, user browse products của store đó
     và chọn product(s) + variant mapping
  5. [Confirm] "Link Family Portrait Mug to [N] products across [M] stores?"
  6. → "Linking to GiftLab US..." ✓
     → "Linking to GiftLab EU..." ✓
  7. [Result] "✅ Campaign linked to 4 products across 2 stores:
     - GiftLab US: 2 products
     - GiftLab EU: 2 products"
```

> **Flow D không còn tồn tại** — trong phase này, "Link Campaign" là cách duy nhất để active widget. Không có "Publish" (tạo product mới). Xem Flow B là primary path.

#### Flow E — Edit Campaign → tự động update cross-store

**User goal liên quan**

- G9: Edit design → tự động update everywhere

```
[MakeIT Dashboard]
  1. User vào Campaigns → chọn campaign "Family Portrait Mug"
  2. Edit design (VD: thay đổi font, thêm clipart)
  3. Save → "Campaign updated"
  4. [Auto-sync] Hệ thống tự động update trên tất cả products đã link:
     - "GiftLab US: Product 'Personalized Mug'" ✓
     - "GiftLab EU: Product 'Personalized Mug'" ✓
     - "PetGifts: Product 'Custom Pet Mug'" ✓
  5. [Notification] (optional) "Campaign updated on 3 products across 3 stores"
  6. Buyer trên bất kỳ store nào cũng thấy design mới ngay lập tức
```

#### Flow F — Xem và xử lý orders từ nhiều stores

**User goal liên quan**

- G10: Thấy orders từ tất cả stores trong 1 dashboard

```
[MakeIT Dashboard]
  1. Orders → Mặc định "All Stores"
  2. [Unified list] Thấy orders từ GiftLab US, GiftLab EU, PetGifts
     - Store badge trên mỗi order row
     - Filter: "Store: All | US | EU | Pet"
  3. [Filter] Chọn "GiftLab EU" → chỉ thấy orders từ EU store
  4. Click order → xem chi tiết: customization summary + printfiles
  5. Download printfile → file đính kèm
```

### 4.3. Edge cases & open points

**Đã chốt**

| Edge case | Giải pháp |
|-----------|-----------|
| Store switcher đang ở "Store A", user tạo Design mới → Design có available ở Store B không? | **Có.** Designs luôn global. Store switcher chỉ filter Linked Products, Orders, Settings |
| Link Campaign với product trên Store A nhưng product đã bị xóa khỏi Shopify | Shopify webhook `product/unlink` → MakeIT đánh dấu link "broken", seller thấy status Error trong Linked Products list |
| Seller install app trên store mới nhưng chưa login MakeIT | Flow: install → redirect login → sau đó link vào account |
| Store bị xóa khỏi Shopify | Shopify webhook `shop/redact` → MakeIT đánh dấu store "disconnected", products link bị broken, orders vẫn giữ read-only |
| Seller uninstall MakeIT app trên 1 store nhưng vẫn dùng store khác | Chỉ disconnect store đó, các stores khác không bị ảnh hưởng |
| Edit Campaign → ảnh hưởng đến orders đã placed? | **Không.** Orders đã placed giữ nguyên printfile cũ. Chỉ ảnh hưởng tới future previews |
| Campaign được link với product nhưng Option Set có variants không khớp với Shopify variants | Validation: khi link, kiểm tra variant mapping có khớp không. Nếu không, show warning + cho phép remap |

**Cần xác nhận thêm**

| # | Điểm cần xác nhận | Đề xuất |
|---|-------------------|---------|
| P1 | **Store switcher "All Stores" mode có cần hiển thị trong v1 không?** | Có thể bắt đầu với "All Stores" chỉ cho Orders, Linked Products bắt buộc chọn store cụ thể |
| P2 | **Có cần phân quyền team member per-store không?** (VD: Designer A chỉ được edit store US, không được edit store EU) | Phase 2 — v1 global permission trước |
| P3 | **Khi link campaign với products trên nhiều stores, có cần preview riêng cho từng store không?** (VD: mockup khác nhau do variant khác) | Phase 2 — v1 dùng chung mockup |
| P4 | **Có cần bulk unlink products không?** (VD: xóa campaign → hỏi "unlink từ 12 products trên 3 stores?") | Có — cần confirm dialog với danh sách affected stores/products |
| P5 | **Store connection limit?** Customily nói "unlimited" — MakeIT có giới hạn không? | Kỹ thuật: không giới hạn trong database, nhưng monitoring để phát hiện abuse |
| P6 | **Có cần support relink khi Shopify product thay đổi variant?** (VD: variant bị xóa) | Phase 2 — v1 chỉ hiển thị warning |
