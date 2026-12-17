# Research — Cơ chế hoạt động bên dưới của tính năng Page (Multi-file Templates) trong Customily

**Ngày nghiên cứu:** 2026-10-18
**Phạm vi:** Định nghĩa và vị trí của Page trong kiến trúc 3 thực thể (`Design` / `Product Base` / `Template`), mô hình dữ liệu và cấu trúc cây layer, phân biệt `Page (Print File)` vs `Print Area` vs `Preview` vs `Layout`, cơ chế biên dịch tự động (`Product Base + Design → Template`), cách ánh xạ sang Preview và Option Set, quy trình xuất file in theo đơn hàng
**Nguồn ưu tiên:** Customily Help Center chính thức
**Trạng thái:** Research đối thủ (Customily). Tài liệu tham khảo kiến trúc, không phải đặc tả hành vi trực tiếp của MakeIt.
**Liên quan:**
- [RESEARCH-customily-layout-mechanism.md](./RESEARCH-customily-layout-mechanism.md) — cơ chế `Layout` (visibility container ở tầng Design) và mối quan hệ độc lập với `Page` (file container ở tầng Print File).
- [RESEARCH-customily-auto-option-generation.md](../../elements/vector/research/RESEARCH-customily-auto-option-generation.md) — cơ chế tự động sinh Option Set và giữ liên kết qua `Element ID`.
- [DOMAIN-MODEL.md](../../../../DOMAIN-MODEL.md) — mô hình miền hiện tại của MakeIt (`Artwork`, `Page`, `Product Base`, `Print Area`, `Mockup`, `Campaign`).

> [!IMPORTANT]
> **Quyết định nghiệp vụ của PO cho MakeIt (chốt ngày 08/11/2026):**
> Khác với Customily (nơi `Design` chỉ là single-canvas) và khác với đề xuất ban đầu ở mục §10.1 bên dưới, **PO đã quyết định MakeIt Artwork hỗ trợ trực tiếp kiến trúc Multi-Page (`1..20 Pages / Artwork`) ngay trong Artwork Editor**:
> - Phân cấp 4 tầng của MakeIt: `Artwork (1) → Page (1..20) → Layout (1..30/page) → Element & Shared Layer (1..N)`.
> - Mỗi `Page` là một bề mặt thiết kế độc lập quản lý qua **Pages Menu** trên Top Bar.
> - Khi đưa Artwork vào Campaign, mỗi `Print Area` hiển thị 1 `Page`, và cùng 1 `Page` có thể gắn lên Print Area của nhiều Mockup. Xem đặc tả chính thức tại [`SPEC/artwork/overview.md`](../../overview.md) và [`SPEC/artwork/layout-and-page/pages/product-spec.md`](../pages/product-spec.md).

---

## 1. Kết luận ngắn

Trong Customily, **Page** (trong UI và Layer Panel hiển thị mặc định là `File 1`, `File 2`,…; thao tác tạo là **Add file** / **Add page**; URL tài liệu là `multi-file-templates` với tiêu đề *"Templates with multiple pages"*) **không phải** là trang thiết kế của Artwork/Design và cũng **không phải** là màn hình chuyển bước cho người mua trên storefront.

Bản chất của **Page** là **đơn vị xuất file sản xuất (Production Print File Container)**: **1 Page = 1 file in độc lập được xuất ra trên mỗi đơn hàng** (ví dụ: 1 file mặt trước + 1 file mặt sau của áo thun, hoặc bộ thiệp gồm nhiều tờ rời).

Bốn quy tắc cốt lõi quyết định toàn bộ cơ chế hoạt động bên dưới của Page:

1. **Design (`My Designs`) không có nhiều Page — chỉ `Product Base` và `Template` mới có Page:** Một `Design` luôn chỉ là một canvas đơn lẻ (mặc định `1000 × 1000 mm`) chứa cây layer và sinh ra 1 Option Set. Khái niệm nhiều Page chỉ xuất hiện ở bước **Print File Setup** của `Template` (hoặc được định nghĩa trước dưới dạng các Print File trong `Product Base`).
2. **Page (`File`) khác hoàn toàn với `Print Area`:**
   - **Nhiều Page (`File 1`, `File 2`)** = xuất ra **nhiều file in riêng biệt** cho mỗi đơn hàng (ví dụ: áo 2 mặt → 2 file PNG/PDF).
   - **Nhiều Print Area trong cùng 1 Page** = nhiều vùng đặt thiết kế khác nhau nhưng xuất ra **chung 1 file in duy nhất** (ví dụ: mặt trái và mặt phải của cốc in tràn vòng quanh thân, hoặc các mặt của hộp giấy trải phẳng).
3. **Độc lập kích thước & Base File theo từng Page, nhưng dùng chung định dạng xuất (Export Format) ở cấp Template:** Mỗi Page có kích thước (`width`, `height`), tệp nền sản xuất (`Base file` — EPS/PNG/JPG) và nhánh layer riêng, nhưng toàn bộ các Page trong một Template dùng chung cấu hình xuất file (`PNG`, `JPG`, `PDF`, `EPS`, `AI`, `DXF`, `OFM/EMB`).
4. **Chiếu phẳng sang Preview nhưng vẫn giữ gom nhóm theo Page trong Layer Panel:** Khi chuyển từ **Print File Setup** sang **Preview Setup**, mặc định **tất cả element của mọi Page cùng đổ lên một Preview duy nhất**. Trong Layer Panel của bước Preview, các element vẫn được gom dưới node cha là tên Page (`File 1` / `Front`, `File 2` / `Back`) để seller dễ dàng di chuyển, co giãn hoặc ẩn/hiện (`Hide`) từng Page trên một hoặc nhiều Preview (`Multiple Previews`). Bản thân Page **không sinh ra bất kỳ Option nào** cho người mua.

| Tầng | Cơ chế của Page | Hệ quả kỹ thuật |
|---|---|---|
| **Cấu trúc (`Template / Print File`)** | Mỗi Page là một root container (`File 1`, `File 2`, đổi tên được) ở tầng cao nhất của cây layer trong Print File | Một Template quản lý được `1..N` canvas sản xuất có kích thước và hệ tọa độ độc lập |
| **Tác giả (`My Designs` vs `Product Base`)** | `Design` là single-canvas; `Product Base` khai báo danh sách Print Files (Pages) và các `Print Area` nằm trong từng Page | Khi ghép `Product Base + Design(s) → Template`, Customily đặt từng Design vào từng Print Area trên đúng Page tương ứng |
| **Hiển thị (`Preview Setup`)** | Mọi Page chiếu (project) toàn bộ layer của mình sang không gian Preview; mỗi Preview giữ transform và trạng thái ẩn/hiện riêng cho từng layer/Page | Có thể hiển thị 2 Page trên **cùng 1 ảnh mockup** (ghép mặt trước & sau cạnh nhau) hoặc tách thành **2 Preview riêng** bằng cách ẩn chéo Page |
| **Cá nhân hóa & Đơn hàng (`Option Set & Order`)** | Option liên kết trực tiếp với `Element ID` xuyên qua biên giới Page; khi có đơn hàng, bộ render chạy qua từng Page của Template | Người mua nhập liệu trên một form liền mạch; hệ thống render và trả về `N` đường link tải file in tương ứng với `N` Page |

> Cách hiểu gọn: **Design = Artwork 1 canvas; Print Area = vùng gắn Design; Page (`File`) = đơn vị đóng gói file in đầu ra; Preview = góc nhìn thương mại cho người mua.**

---

## 2. Định vị Page trong kiến trúc 3 thực thể của Customily

Để hiểu tại sao Customily thiết kế Page như vậy, cần đặt nó vào kiến trúc 3 thực thể chuẩn của Customily (`Product Base`, `Design`, `Template`):

```mermaid
flowchart TD
    subgraph PB["1. Product Base (My Product Bases / POD)"]
        PBF1["Print File 1 (Page 1: width, height)\n├─ Print Area A (x, y, w, h)\n└─ Print Area B (x, y, w, h)"]
        PBF2["Print File 2 (Page 2: width, height)\n└─ Print Area C (x, y, w, h)"]
        PBM["Product Images / Mockups\n+ Variants (Color, Size)"]
    end

    subgraph D["2. Design (My Designs)"]
        DC["Single Canvas (1000×1000mm hoặc khớp Print Area)\n├─ Layer Tree + Layouts\n└─ Auto-generated Option Set"]
    end

    PB -->|"Chọn Print Area & Gán Design\n(Auto-create Template)"| T
    D -->|"Copy/place vào từng Print Area"| T

    subgraph T["3. Template (Cấu hình sản xuất & hiển thị)"]
        direction LR
        subgraph PF["Bước 1: Print File Setup"]
            TP1["Page 1 ('Front' / File 1)\n├─ Base File (optional)\n└─ Các Layer thuộc Page 1"]
            TP2["Page 2 ('Back' / File 2)\n├─ Base File (optional)\n└─ Các Layer thuộc Page 2"]
            T Global["Global Export Settings:\nFormat (PNG/PDF/EPS...), PPI, CMYK/RGB"]
        end
        subgraph PR["Bước 2: Preview Setup"]
            PR1["Preview 1 (Default hoặc 'Front')\n├─ Background / Mockup\n├─ Group 'Front' (Visible)\n└─ Group 'Back' (Visible hoặc Hidden)"]
            PR2["Preview 2 ('Back' - tùy chọn)\n├─ Background / Mockup\n├─ Group 'Front' (Hidden)\n└─ Group 'Back' (Visible)"]
        end
    end
```

### Bảng đối chiếu sự hiện diện của Page ở từng thực thể

| Thực thể | Bản chất trong Customily | Có khái niệm `Page` không? | Cơ chế chi tiết (Documented) |
|---|---|---|---|
| **Design (`My Designs`)** | Artwork tái sử dụng (chứa text, image placeholder, dynamic vector, clipart, layout) + Option Set đi kèm | **Không** | Khi tạo mới trong `My Designs`, canvas luôn là **1 trang duy nhất** (mặc định `1000 × 1000 mm`, có thể đổi kích thước hoặc bấm icon cái thẻ 🏷 **Match print area size** để lấy kích thước từ 1 print area của sản phẩm mẫu). Không có nút Add Page/Add File trong `My Designs`. |
| **Product Base (`My Product Bases` / `POD`)** | Khuôn mẫu sản phẩm vật lý (variants, thông số file in, vùng in, ảnh mockup) | **Có** *(gọi là Print File / Page)* | Khi tạo Product Base, nhập kích thước file in đầu tiên sẽ tạo ra **Page 1 (`File 1`)** và 1 `Print Area` mặc định phủ kín Page đó. Seller có thể bấm thêm file in mới (**Add another print file / page**) để tạo `File 2`, `File 3`… Mỗi Page trong Product Base chứa `1..M` `Print Area`. |
| **Template (`Templates`)** | Bản ghép hoàn chỉnh dùng để chạy thực tế trên sản phẩm (gồm 2 bước: **Print File Setup** và **Preview Setup**) | **Có** *(trung tâm của Page)* | Trong bước **Print File Setup**, Template quản lý danh sách các Page (`File 1`, `File 2`,…). Nếu tạo Template thủ công, seller bấm **Add file** để thêm Page. Nếu tạo tự động từ `Product Base + Design`, các Page của Product Base trở thành các Page của Template. |
| **Preview (`Preview Setup`)** | Ảnh mockup trực quan hiển thị trên storefront cho người mua | **Không trực tiếp** *(chỉ giữ group tham chiếu)* | Preview không chia theo Page sản xuất mà chia theo **Preview视图 (`Preview 1`, `Preview 2`)**. Tuy nhiên trong Layer Panel của mỗi Preview, các layer vẫn được **gom nhóm theo tên Page nguồn** (`File 1`, `File 2`) để seller ẩn/hiện hoặc căn chỉnh hàng loạt. |
| **Option Set (`Option Sets`)** | Bộ câu hỏi/trường nhập liệu hiển thị cho người mua ngoài storefront | **Không** | Option Set hoàn toàn phẳng đối với Page: không có "Page Option" hay bước chuyển trang bắt buộc theo Page. Các Option điều khiển layer thông qua `Element ID` bất kể layer đó nằm ở Page nào. |

---

## 3. Phân biệt rạch ròi: `Page (File)` vs `Print Area` vs `Preview` vs `Layout`

Đây là điểm dễ gây nhầm lẫn nhất khi thiết kế kiến trúc hệ thống POD Personalizer. Bốn khái niệm này giải quyết **bốn bài toán hoàn toàn khác nhau**:

| Tiêu chí | `Page` (`File 1`, `File 2`) | `Print Area` (Vùng in) | `Preview` (`Multiple Previews`) | `Layout` (`Working with Layouts`) |
|---|---|---|---|---|
| **Bài toán giải quyết** | Một đơn hàng cần xuất ra **bao nhiêu tệp (file) in độc lập** cho xưởng/nhà in? | Trong **một tệp in**, có **bao nhiêu vùng thiết kế riêng biệt** để gắn Artwork/Design? | Người mua ngoài storefront nhìn thấy **bao nhiêu góc chụp mockup** (tab/nút chuyển góc nhìn)? | Người mua được **chọn biến thể bố cục nào** (1 người, 2 người, 3 người)? |
| **Đầu ra khi có đơn hàng** | `N` Pages = **`N` file xuất riêng biệt** (cùng định dạng, ví dụ 2 file PNG) | Nhiều Print Area thuộc cùng 1 Page = **gộp chung vào 1 file xuất duy nhất** của Page đó | Ảnh preview lưu kèm đơn hàng (không phải file đưa vào máy in) | Chỉ các layer thuộc `Layout` đang active mới được vẽ lên Page và Preview |
| **Ví dụ thực tế (Documented)** | Áo thun in Mặt trước (`File 1`) và Mặt sau (`File 2`); bộ thiệp nhiều tờ | Cốc sứ (Mug) có vùng in Trái và Phải nằm trên cùng 1 tờ giấy chuyển nhiệt; hộp giấy trải phẳng (unfolded box) có nhiều mặt nắp/thân trên 1 bản bế | Ảnh chụp mặt trước áo (`Preview 1`) và ảnh chụp mặt sau áo (`Preview 2`) | Bố cục "1 Pet", "2 Pets", "3 Pets" |
| **Có tạo UI điều khiển cho người mua trên Storefront không?** | **Không.** Người mua không biết bên dưới có bao nhiêu Page/File in. | **Không.** Người mua chỉ điền các Option của các Design đã gắn vào từng Print Area. | **Có.** Storefront hiện nút/tab chuyển giữa các Preview (và tự động nhảy sang Preview chứa element đang được người mua chỉnh sửa). *(Chỉ hỗ trợ Shopify)* | **Có.** Tự động sinh Option (kèm hàm `Layout Visibility`) và Conditional Logic ẩn/hiện các option con. |
| **Nền tảng TMĐT hỗ trợ** | **Shopify, Etsy, WooCommerce** | **Shopify, Etsy, WooCommerce** | **Chỉ hỗ trợ trên Shopify** (Documented) | **Mọi nền tảng** |

### Sơ đồ minh họa sự khác biệt giữa `Multiple Pages` và `Multiple Print Areas`

```text
TRƯỜNG HỢP A: 2 PAGES, MỖI PAGE 1 PRINT AREA (Ví dụ: Áo thun Mặt trước & Mặt sau)
┌───────────────────────────┐   ┌───────────────────────────┐
│ Page 1 ("Front" - File 1) │   │ Page 2 ("Back" - File 2)  │
│  ┌─────────────────────┐  │   │  ┌─────────────────────┐  │
│  │   Print Area 1      │  │   │  │   Print Area 2      │  │
│  │  (Gắn Design A)     │  │   │  │  (Gắn Design B)     │  │
│  └─────────────────────┘  │   │  └─────────────────────┘  │
└───────────────────────────┘   └───────────────────────────┘
              │                               │
              ▼                               ▼
   [Xuất File 1: front.png]        [Xuất File 2: back.png]   ==> 2 FILE IN RIÊNG BIỆT


TRƯỜNG HỢP B: 1 PAGE CÓ 2 PRINT AREAS (Ví dụ: Cốc Mug in 2 bên trên cùng 1 tờ giấy in nhiệt)
┌───────────────────────────────────────────────────────────┐
│ Page 1 ("Mug Wrap" - File 1)                              │
│  ┌─────────────────────────┐   ┌───────────────────────┐  │
│  │     Print Area 1        │   │     Print Area 2      │  │
│  │   "Left Side"           │   │   "Right Side"        │  │
│  │   (Gắn Design A)        │   │   (Gắn Design B)      │  │
│  └─────────────────────────┘   └───────────────────────┘  │
└───────────────────────────────────────────────────────────┘
                              │
                              ▼
                  [Xuất File 1: mug_wrap.png]                ==> CHỈ 1 FILE IN DUY NHẤT
```

> [!IMPORTANT]
> Customily cho phép **kết hợp cả hai**: một Product Base / Template có thể có **nhiều Page (`File 1`, `File 2`)**, và bên trong mỗi Page lại có thể chia thành **nhiều Print Area**.

---

## 4. Mô hình dữ liệu của Page (Working Model)

Mô hình dưới đây được suy luận trực tiếp từ các hành vi đã được tài liệu hóa trên Customily Help Center (không phải tên bảng/trường nội bộ trong database của Customily):

```text
Template
 ├─ printSettings (Template-Global — áp dụng chung cho mọi Page)
 │   ├─ exportFormat: "PNG" | "JPG" | "PDF" | "EPS" | "AI" | "DXF" | "OFM_EMB"
 │   ├─ resolutionPpi: number              (áp dụng cho PNG, JPG, PDF, EPS, AI)
 │   ├─ vectorColorMode: "RGB" | "CMYK"    (áp dụng cho PDF, EPS, AI)
 │   ├─ dxfMergeMultipleCurves: boolean    (chỉ DXF)
 │   ├─ embroideryMachineFormat: string    (chỉ OFM/EMB — Melco, Tajima, Barudan, Brother, ZSK...)
 │   └─ mirrorPrint: boolean               (lật gương ngang toàn bộ file xuất cho in chuyển nhiệt)
 │
 ├─ pages: Page[] (Ordered list: mặc định ["File 1"], có thể thêm "File 2", "File 3"...)
 │   ├─ Page[0]
 │   │   ├─ id: PageId
 │   │   ├─ name: string                   (mặc định "File 1", seller có thể đổi tên thành "Front")
 │   │   ├─ unit: "mm" | "inch" | "px"
 │   │   ├─ width: number                  (độc lập từng Page)
 │   │   ├─ height: number                 (độc lập từng Page)
 │   │   ├─ baseFile?: {                   (tùy chọn, độc lập từng Page)
 │   │   │     url: string,
 │   │   │     format: "EPS" | "PNG" | "JPG",
 │   │   │     colorMode: "RGB",           (bắt buộc RGB khi upload để preview chuẩn màu)
 │   │   │     includedInPrintExport: true,
 │   │   │     includedInStorefrontPreview: false
 │   │   │  }
 │   │   └─ children: (Layer | Layout)[]   (cây layer của riêng Page này; tọa độ print-space)
 │   │       ├─ Layer (elementId = 1, printTransform = {x, y, w, h, rot})
 │   │       └─ Layout (id = L1, name = "Layout A")
 │   │           └─ Layer (elementId = 2, printTransform = {x, y, w, h, rot})
 │   │
 │   └─ Page[1]
 │       ├─ id: PageId
 │       ├─ name: "Back"                   (mặc định "File 2")
 │       ├─ width: number, height: number  (có thể khác kích thước với Page[0])
 │       ├─ baseFile?: ...
 │       └─ children: (Layer | Layout)[]
 │           └─ Layer (elementId = 3, printTransform = {x, y, w, h, rot})
 │
 └─ previews: Preview[] (1..K — Multiple Previews chỉ có trên Shopify)
     ├─ Preview[0] (Default Preview)
     │   ├─ id: PreviewId, name: "Front"
     │   ├─ backgroundMockup?: ImageAsset
     │   ├─ previewOnlyDynamicImages?: Layer[] (ví dụ: phủ vân gỗ/màu vải chỉ hiện ở preview)
     │   └─ pageProjections: {             (trong Layer Panel của Preview, các layer vẫn gom theo Page)
     │         [pageId]: {
     │            visibleOnThisPreview: boolean,
     │            elementOverrides: {
     │               [elementId]: { previewTransform: {x, y, w, h, rot, skew}, hiddenOnPreview: boolean }
     │            }
     │         }
     │      }
     └─ Preview[1] ("Back")
         └─ ...
```

### Bảng phân loại thuộc tính: Cấp Page (Per-Page) vs Cấp Template (Global)

| Thuộc tính | Phạm vi (Scope) | Hành vi chi tiết | Mức bằng chứng |
|---|---|---|---|
| **Tên Page (`File 1`, `Front`…)** | **Per-Page** | Mặc định khi tạo là `File 1`, `File 2`… Seller có thể đổi tên trực tiếp trong Layer Panel (ví dụ `Front`, `Back`) để dễ phân biệt khi làm việc ở cả Print File và Preview. | **Documented** (S1, S2) |
| **Kích thước (`Width`, `Height`, `Unit`)** | **Per-Page** | Mỗi Page có kích thước riêng (tính bằng `mm`, `inches`, hoặc `pixels`). `Page 1` có thể là `300 × 400 mm` trong khi `Page 2` là `100 × 100 mm`. Khi đổi kích thước một Page, Customily tự động co giãn (resize) các element trên Page đó để giữ bố cục tương đối, sau đó seller có thể tinh chỉnh lại. | **Documented** (S1, S2, S19) |
| **Base File (`EPS`, `PNG`, `JPG`)** | **Per-Page** | Khi tạo mới hoặc chỉnh sửa một Page, seller có thể upload `Base file` thay vì nhập kích thước tay. Base file lập tức ấn định kích thước của Page đó và đóng vai trò lớp nền cố định chứa đường bế (cut lines), tràn lề (bleed), ốc màu (registration marks). Không thể chọn hay sửa element bên trong Base file trên studio; xuất hiện trong file in nhưng **không bao giờ xuất hiện trên Preview**. | **Documented** (S2, S12) |
| **Cây Layer & Tọa độ in (`Print Placement`)** | **Per-Page** | Trong Layer Panel của bước Print File Setup, mỗi Page là một container gốc (`File 1`, `File 2`). Các element nằm trong Page nào sẽ được xuất ra ở file in của Page đó. Seller có thể **kéo-thả (drag and drop) element từ Page này sang Page khác** ngay trong Layer Panel. | **Documented** (S2, S10) |
| **Canvas hiển thị trong Studio** | **Per-Page (Active Page)** | Khung nhìn (viewport) của bước Print File Setup **chỉ hiển thị 1 Page tại một thời điểm**. Seller bấm chọn tên Page (`File 1` hoặc `File 2`) trong Layer Panel để chuyển canvas đang làm việc. | **Documented** (S2) |
| **Định dạng xuất (`Export Format`)** | **Template-Global** | Toàn bộ các Page trong cùng một Template **bắt buộc dùng chung một định dạng xuất** (`PNG`, `JPG`, `PDF`, `EPS`, `AI`, `DXF`, hoặc `OFM/EMB`). Tài liệu ghi rõ: *"Each page will be exported as a separate file using the same format — e.g., all PNG or all PDF"*. Không thể cấu hình Page 1 xuất PNG còn Page 2 xuất PDF trong cùng một Template. | **Documented** (S1, S2, S11) |
| **Thông số xuất (`PPI`, `CMYK/RGB`, `Mirror`, `Merge DXF`)** | **Template-Global** | Thiết lập chung ở bảng Print File Settings của Template và áp dụng đồng nhất khi xuất mọi Page. | **Documented** (S1, S11) |

---

## 5. Hai con đường hình thành Multi-page Template

Customily cung cấp 2 luồng tạo Template có nhiều Page, phản ánh hai cách tiếp cận khác nhau của seller:

### 5.1 Luồng Thủ công (Manual Template Creation — trực tiếp trong `Templates`)

Dành cho seller tự thiết kế trực tiếp trên Template mà không đi qua bước ghép `Product Base + Design`:

1. Vào **Templates → Create template**, đặt tên và chọn kích thước trang đầu tiên (hoặc upload `Base file`) → hệ thống khởi tạo `File 1` (Page 1).
2. Ở bước **Print File Setup**, bấm nút **Add file** (trong bảng Print File Settings).
3. Nhập kích thước (`width`, `height`) cho Page mới hoặc bấm **Upload a file** để tải lên một `Base file` cho Page đó.
4. Một Page mới (`File 2`) xuất hiện trên canvas và hiển thị như một container gốc thứ hai trong **Layer Panel**.
5. Seller chọn từng Page trong Layer Panel để thêm các element (Text, Image Placeholder, Dynamic Vector, Clipart, Star Map…), hoặc kéo-thả layer qua lại giữa `File 1` và `File 2`.
6. Đổi tên `File 1`, `File 2` thành tên có nghĩa (ví dụ `Front`, `Back`).

### 5.2 Luồng Tự động (Automatic Template Compilation — ghép `Product Base + Design`)

Đây là luồng phổ biến nhất khi tạo sản phẩm mới hoặc gắn cá nhân hóa vào sản phẩm có sẵn (từ **My Product Bases** hoặc **POD Product Bases**):

```mermaid
sequenceDiagram
    participant Seller
    participant PB as Product Base (My / POD)
    participant D as My Designs (Single-Canvas)
    participant Compiler as Customily Auto-Generator
    participant T as Generated Template + Option Set

    Seller->>PB: 1. Cấu hình Product Base:<br/>- Tạo Page 1 ("Front") có Print Area 1<br/>- Tạo Page 2 ("Back") có Print Area 2<br/>- Tạo Mockup Preview (gắn vị trí preview cho Print Area 1 & 2)
    Seller->>D: 2. Tạo Design A (ví dụ: Hình gia đình)<br/>và Design B (ví dụ: Câu trích dẫn)
    Seller->>Compiler: 3. Chạy luồng Create/Personalize Product:<br/>- Chọn Variants<br/>- Tích chọn Print Area 1 → Gán Design A<br/>- Tích chọn Print Area 2 → Gán Design B<br/>- Bấm Next
    Compiler->>T: 4. Tự động biên dịch (Compile):<br/>- Sinh Template có Page 1 & Page 2 theo Product Base<br/>- Đặt cây layer của Design A vào Print Area 1 (Page 1)<br/>- Đặt cây layer của Design B vào Print Area 2 (Page 2)<br/>- Ánh xạ sang Preview theo cấu hình Mockup của Product Base<br/>- Gộp/sinh Option Set điều khiển cả Design A và Design B
```

**Cơ chế bên dưới khi ghép `Product Base + Design` (Documented + Inferred):**

1. **Ở bước tạo Product Base (`My Product Bases`):**
   - Seller định nghĩa `Print Files (Pages)` và các `Print Areas` bên trong từng Page (S7, S15).
   - Ở bước thiết lập **Product Images (Mockups)** của Product Base, với mỗi ảnh mockup (ví dụ: ảnh mặt trước, ảnh mặt sau), seller tải ảnh nền/mask và định nghĩa **vị trí hiển thị trên Preview của từng Print Area** (kéo khung biểu diễn Print Area khớp lên bề mặt sản phẩm trên ảnh mockup) (S15, S24).
2. **Ở bước tạo Product (`Create New Product` / `Add Personalization to Existing Product`):**
   - Seller chọn các **Print Areas** muốn sử dụng (ví dụ chọn cả `Front` và `Back`) (S24, S25, S28).
   - Với **từng Print Area đã chọn**, seller bấm **Add a design to the print area**, chọn một `Design` (từ `My Designs` hoặc `Customily Designs`), rồi căn chỉnh vị trí/kích thước của Design đó nằm gọn trong đường viền nét đứt của Print Area (S24, S28).
   - Khi bấm **Next**, Customily tự động sinh ra **1 Template** và **1 Option Set** gắn với sản phẩm:
     - Các Page của Product Base trở thành các Page (`File 1`, `File 2`) trong bước Print File Setup của Template.
     - Cây layer của mỗi Design được đặt vào đúng tọa độ Print Area trên Page tương ứng (cho file in) và đồng thời được đặt vào đúng vùng Preview của Print Area đó trên ảnh Mockup (cho storefront preview).

---

## 6. Cơ chế tương tác giữa `Page` và `Preview`

Sự tách biệt giữa **Print File (`Pages`)** và **Storefront (`Previews`)** là một trong những thiết kế kiến trúc quan trọng nhất của Customily.

### 6.1 Chuyện gì xảy ra khi bấm `Next` từ Print File Setup sang Preview Setup?

Theo tài liệu chính thức (S2, S5, S6):

1. **Mặc định gom chung lên 1 Preview:** Khi chuyển sang bước **Preview Setup**, Customily tạo **1 Preview mặc định** và **đưa toàn bộ các personalizable elements từ TẤT CẢ các Page sang cùng Preview đó**.
2. **Bảo toàn cấu trúc thư mục Page trong Layer Panel của Preview:** Trong bảng Layer Panel ở bước Preview, các element **vẫn được gom nhóm dưới các node cha mang tên Page của chúng** (`File 1` / `Front`, `File 2` / `Back`).
3. **Transform & Visibility độc lập hoàn toàn với Print File:** Mọi thao tác di chuyển, phóng to/thu nhỏ, xoay, làm nghiêng (skew), hoặc **ẩn (`Hide` — icon con mắt)** một element hay cả một cụm Page ở bước Preview **chỉ ảnh hưởng đến Preview hiện tại**, tuyệt đối không làm thay đổi vị trí hay trạng thái xuất in của chúng trong bước Print File Setup (S5, S6, S18).
4. **Loại bỏ Base File:** Nếu Page có dùng `Base file` (chứa đường cắt, bleed…), Base file đó **không được chuyển sang Preview** (S6, S12). Seller phải dùng ảnh sản phẩm/mockup làm Background Image ở bước Preview.

### 6.2 Hai mô hình hiển thị Multi-page Template trên Storefront

Tùy vào ảnh mockup của sản phẩm và nền tảng bán hàng, seller cấu hình mối quan hệ `M Pages ↔ K Previews` theo một trong hai mẫu sau (S2, S5):

```text
MẪU 1: NHIỀU PAGE → 1 PREVIEW DUY NHẤT (Dùng được trên mọi nền tảng: Shopify, Etsy, Woo)
┌──────────────────────────────────────────────────────────┐
│ Preview 1 (Ảnh nền ghép cả Mặt trước & Mặt sau cạnh nhau)│
│  ┌────────────────────────┐  ┌────────────────────────┐  │
│  │ Nhóm layer 'File 1'    │  │ Nhóm layer 'File 2'    │  │
│  │ (Visible = true)       │  │ (Visible = true)       │  │
│  │ Đặt lên áo mặt trước   │  │ Đặt lên áo mặt sau     │  │
│  └────────────────────────┘  └────────────────────────┘  │
└──────────────────────────────────────────────────────────┘

MẪU 2: NHIỀU PAGE → NHIỀU PREVIEW RIÊNG BIỆT (Chỉ hỗ trợ trên Shopify)
┌────────────────────────────┐  ┌────────────────────────────┐
│ Preview 1 ("Front View")   │  │ Preview 2 ("Back View")    │
│ Ảnh nền: Áo mặt trước      │  │ Ảnh nền: Áo mặt sau        │
│                            │  │                            │
│ ├─ Nhóm 'Front': VISIBLE   │  │ ├─ Nhóm 'Front': HIDDEN 🚫 │
│ └─ Nhóm 'Back':  HIDDEN 🚫 │  │ └─ Nhóm 'Back':  VISIBLE   │
└────────────────────────────┘  └────────────────────────────┘
```

### 6.3 Hành vi Runtime trên Storefront khi dùng Multiple Previews (Documented — S5)

Khi một Multi-page Template sử dụng Mẫu 2 (`Multiple Previews` trên Shopify):

- **Thanh chuyển góc nhìn:** Người mua thấy các nút/tab chuyển đổi giữa các Preview (ví dụ: `Front`, `Back`) ngay dưới hoặc cạnh ảnh sản phẩm.
- **Tự động chuyển góc nhìn (Auto-Switch Preview on Interaction):** Khi người mua bấm vào một Option trên form (ví dụ: ô nhập chữ của mặt sau) mà element được điều khiển bởi Option đó đang **ẩn (`Hidden`) trên Preview 1 (`Front`) nhưng hiển thị (`Visible`) trên Preview 2 (`Back`)**, trình hiển thị của Customily ngoài storefront sẽ **tự động chuyển khung nhìn sang Preview 2 (`Back`)** để người mua thấy ngay thay đổi theo thời gian thực.
- **Cảnh báo kiến trúc từ Customily:** Seller **chỉ được ẩn element trong Layer Panel của từng Preview**, tuyệt đối **không được dùng Conditional Logic để ẩn Option theo Preview** — vì Option luôn phải hiển thị thì người mua mới bấm vào để kích hoạt cơ chế tự chuyển Preview được (S5).

---

## 7. Quan hệ giữa `Page` với `Element ID`, `Option Set` và `Layout`

### 7.1 `Element ID` xuyên qua các Page như thế nào?

Trong Customily, mỗi Option Function (như `Text`, `Font Type`, `Text Color`, `Dynamic Image`, `Dynamic Vector`…) liên kết với các layer trên canvas thông qua **`Element ID` (Unique ID)** (S3, S4, S5 trong tài liệu Layout).

Khi một Template có nhiều Page (`File 1`, `File 2`):

1. **Kéo-thả element giữa các Page giữ nguyên `Element ID` (Inferred từ S2, S10):** Vì thao tác chuyển một layer từ `File 1` sang `File 2` chỉ là kéo-thả node đó giữa hai container trong cùng một Layer Panel của Template, layer giữ nguyên `Element ID` và các Option trong Option Set đang trỏ tới `Element ID` đó vẫn hoạt động bình thường mà không cần cấu hình lại.
2. **Hai kịch bản liên kết dữ liệu giữa các Page:**
   - **Nội dung độc lập giữa các Page (khác `Element ID`):** Text ở `File 1` có `ID = 1`, Text ở `File 2` có `ID = 2` → Người mua thấy 2 ô nhập liệu riêng (ví dụ: *"Front Text"* và *"Back Text"*).
   - **Cùng một nội dung lặp lại trên nhiều Page (trùng `Element ID`):** Nếu seller muốn người mua chỉ nhập tên **1 lần** nhưng tên đó xuất hiện ở cả `File 1` (Mặt trước) và `File 2` (Mặt sau), hai Text layer trên hai Page được cấu hình dùng chung `Element ID` (hoặc hai Option Function trong cùng 1 Option cùng trỏ tới 2 `Element ID`).

> [!NOTE]
> Khi ghép **2 Design khác nhau** vào **2 Print Area** (trên 1 hoặc 2 Page) thông qua luồng tự động (`Product Base + Design`), mỗi Design vốn được tạo độc lập trong `My Designs` nên các layer đầu tiên của cả hai Design đều bắt đầu từ `Element ID = 1, 2, 3...`. Do đó, trình biên dịch `Product Base + Design → Template + Option Set` của Customily **bắt buộc phải đánh lại (remap/offset) `Element ID`** của Design thứ hai trở đi và cập nhật lại `targetElementId` trong các Option được gộp vào Option Set chung để tránh đụng độ ID (Inferred — cần xác thực trên tenant thực tế).

### 7.2 `Page` và `Layout` kết hợp với nhau như thế nào?

Như đã phân tích tại [RESEARCH-customily-layout-mechanism.md](./RESEARCH-customily-layout-mechanism.md), `Layout` là container điều khiển **ẩn/hiện theo lựa chọn của người mua (`Layout Visibility`)**, còn `Page` là container định nghĩa **tệp in đầu ra (`File 1`, `File 2`)**.

Trong cây Layer của bước Print File Setup:
- **Page (`File 1`, `File 2`) là các root container ở cấp cao nhất** (vì mỗi Page là một canvas vật lý riêng) (S2, S10).
- Các element và `Layout` nằm **bên trong** từng Page.

---

## 8. Quy trình xuất File In (Order Fulfillment & Export)

Khi có đơn hàng phát sinh từ một sản phẩm gắn Multi-page Template (S1, S2, S11, S21, S22):

1. **Lưu trạng thái đơn hàng:** Đơn hàng lưu thông tin cá nhân hóa của người mua và kích hoạt tiến trình tạo file in (`Preparing` → `Ready`).
2. **Số lượng file sinh ra:** Với mỗi line item cá nhân hóa trong đơn hàng, nếu Template có `N` Pages (`File 1` .. `File N`), Customily xuất ra **`N` tệp in riêng biệt**, tất cả đều có cùng định dạng đã chọn ở cấp Template (ví dụ: tất cả là `.png` hoặc tất cả là `.pdf`).
3. **Truy cập và tải xuống:**
   - Trong trang chi tiết đơn hàng của Customily (**Orders → View details**), mỗi sản phẩm hiển thị ảnh Preview kèm danh sách các link tải **Print file(s)** cho từng Page (và có nút **Download All Print Files** để tải hàng loạt).
   - Trên Shopify Admin, thông tin cá nhân hóa và các đường dẫn đến preview/print file được đính kèm vào thuộc tính của line item trong đơn hàng.
   - Nếu sản phẩm được liên kết với nhà cung cấp **POD tích hợp sẵn**, Customily tự động đẩy từng file in của từng Page/Print Area sang đúng slot sản xuất tương ứng của nhà cung cấp POD đó.

---

## 9. Những gì chưa được công bố (Unknowns cần xác thực)

| # | Câu hỏi chưa rõ từ tài liệu công khai | Vì sao quan trọng với MakeIt |
|---|---|---|
| 1 | Khi ghép 2 `Design` (hoặc cùng 1 `Design` 2 lần) vào 2 `Print Area` / 2 `Page` trong luồng tự động, Customily **remap `Element ID`** và **gộp `Option Set`** theo quy tắc đặt tên/thứ tự nào? Có tạo prefix theo tên Print Area/Page (ví dụ *"Front - Enter Name"*, *"Back - Enter Name"*) không? | Quyết định thuật toán merge Option Set khi một Product có nhiều Print Area / nhiều Page |
| 2 | Khi một `Page` hoàn toàn trống (hoặc mọi layer trên Page đó đều thuộc một `Layout` đang không được người mua chọn — inactive), Customily xuất ra **file in rỗng (blank file)** hay **bỏ qua không xuất file của Page đó**? | Quyết định hành vi của print renderer khi kết hợp `Layout` + `Multi-page` |
| 3 | Khi chọn định dạng xuất là **`PDF`** trên một Template có nhiều Page, Customily xuất ra **nhiều file `.pdf` đơn trang** hay có tùy chọn gộp thành **1 file `.pdf` nhiều trang (multi-page PDF)**? *(Tài liệu S2 và S11 viết: "Each page will be exported as a separate file using the same format — e.g., all PNG or all PDF")* | Quyết định cấu trúc đầu ra của PDF exporter |
| 4 | Có giới hạn tối đa số lượng `Page` (`File`) trong một `Template` hoặc `Product Base` không? | Quyết định giới hạn (guardrail) cho hệ thống render và queue xử lý đơn hàng |
| 5 | Trong cây Layer của Template, một `Layout` có thể chứa các layer nằm ở 2 `Page` khác nhau không, hay mỗi `Page` là một root độc lập nên seller phải tạo 2 `Layout` ở 2 `Page` rồi dùng chung `Layout ID` / điều kiện? | Quyết định quan hệ cha-con giữa `Page` và `Layout` trong schema cây layer |
| 6 | Quy tắc đặt tên tệp (filename convention) khi tải nhiều file in của một đơn hàng là gì (ví dụ: `<orderId>_<lineItemId>_<pageName>.png` hay `<fileIndex>.png`)? | Quyết định chuẩn đặt tên file cho xưởng in khi tải ZIP / nhiều file |

---

## 10. Hàm ý kiến trúc cho MakeIt

> [!IMPORTANT]
> **Cập nhật Quyết định PO (08/11/2026) — Override mục §10.1:**
> Ngày 08/11/2026, PO đã chốt kiến trúc chính thức cho MakeIt: **Artwork hỗ trợ Multi-Page (`1..20 Pages`, mỗi Page chứa `1..30 Layouts`) ngay trong Artwork Editor, và mỗi `Page` của Artwork map `1:1` với 1 `Print Area` trong Campaign** (thay vì giữ Artwork là single-canvas như gợi ý nghiên cứu ban đầu ở mục 1 dưới đây). Nội dung bên dưới được giữ lại để lưu vết phân tích so sánh với Customily.

Đối chiếu với [`DOMAIN-MODEL.md`](../../../../DOMAIN-MODEL.md) hiện tại của MakeIt (`Artwork`, `Page`, `Product Base`, `Print Area`, `Mockup`, `Campaign`), cơ chế Page của Customily mang lại các góc nhìn so sánh kiến trúc sau:

1. **[Đã được PO override ngày 08/11/2026 — MakeIt chọn Multi-Page Artwork `1..20 Pages` map `1:1` với `Print Area`] Giữ `Artwork` (`Design`) là Single-Canvas — không đưa `Multi-page` vào `Artwork` (góc nhìn Customily):**
   - Trong MakeIt, `Artwork` tương đương với `Design` của Customily (`1 Artwork ↔ 1 Option Set`). Việc giữ `Artwork` chỉ có **1 canvas duy nhất** giúp Artwork hoàn toàn độc lập với cấu trúc vật lý của phôi sản phẩm: cùng một Artwork có thể đem gắn lên Áo thun (1 mặt hoặc 2 mặt), Cốc sứ, hay Tranh canvas.
2. **Đặt `Page (Print File)` và `Print Area` ở tầng `Product Base` (và bản kết xuất `Product`):**
   - Trong `DOMAIN-MODEL.md` hiện tại của MakeIt, `Product Base` mới chỉ định nghĩa danh sách `Print Areas`.
   - Để hỗ trợ đầy đủ cả 2 kịch bản sản xuất thực tế (**nhiều file in riêng biệt** như áo 2 mặt vs. **nhiều vùng in trên cùng 1 file in** như cốc sứ / hộp giấy), mô hình chuẩn nên là:
     - `Product Base` sở hữu `1..N` **`Print Files (Pages)`** (mỗi Page có `width`, `height`, `unit`, `baseFile` tùy chọn).
     - Mỗi `Print File (Page)` sở hữu `1..M` **`Print Areas`** (`x, y, width, height` nằm trong hệ tọa độ của Page đó).
     - Ở trường hợp phổ biến nhất (1 vùng in = 1 file in, như mặt trước và mặt sau áo), mỗi Page chứa đúng 1 Print Area phủ kín Page — UI có thể ẩn lớp trung gian để seller thao tác cực gọn, chỉ lộ ra khi seller chọn *"Thêm vùng in thứ 2 vào cùng 1 file in"*.
3. **Khi tạo `Product` từ `Product Base + Artwork(s)`, hỗ trợ gắn `Artwork` theo từng `Print Area` và tự động gộp Option Set:**
   - Khi một `Product Base` có 2 Print Area (ví dụ `Front` trên Page 1 và `Back` trên Page 2), seller có thể gắn `Artwork A` vào `Front` và `Artwork B` vào `Back`.
   - Hệ thống cần cơ chế **namespace / remap `Element ID`** (ví dụ gắn prefix `printAreaId:elementId` hoặc cấp lại ID khi clone vào Product) để các Option của `Artwork A` và `Artwork B` khi gộp chung vào 1 form ngoài storefront không bị đụng độ dữ liệu.
4. **Tách biệt hoàn toàn `Print File Pages` và `Storefront Mockups (Previews)`:**
   - Không được đồng nhất `1 Page = 1 Mockup`. Một sản phẩm có 2 Pages (`Front`, `Back`) có thể có **3 hoặc 4 Mockups** (ảnh mặt trước, ảnh mặt sau, ảnh gấp đôi, ảnh người mẫu mặc), hoặc ngược lại 2 Pages cùng hiển thị trên **1 Mockup ghép đôi**.
   - Mỗi `Mockup` chỉ cần biết nó đang chiếu (project) những `Print Area` / `Page` nào lên bề mặt ảnh nền với ma trận biến đổi (`transform`) và `mask` nào.
5. **Tự động chuyển Mockup (Auto-Switch Preview) khi người mua tương tác với Option:**
   - Khi người mua đang xem Mockup "Mặt trước" nhưng bấm vào ô nhập chữ của "Mặt sau" (thuộc Print Area / Page chỉ hiển thị trên Mockup "Mặt sau"), khung Preview trên storefront phải **tự động chuyển sang Mockup "Mặt sau"** để người mua thấy ngay kết quả mình vừa gõ. Đây là chi tiết UX cực kỳ quan trọng giúp người mua không tưởng nhầm ứng dụng bị lỗi không cập nhật hình.
6. **Chuẩn hóa đầu ra đơn hàng là mảng `Print Files` (`1..N` files theo `Pages`):**
   - Pipeline xuất file đơn hàng ở Backend không nên giả định `1 Order Line Item = 1 Print File URL`, mà phải thiết kế dạng mảng `printFiles: Array<{ pageId, pageName, format, fileUrl }>` ngay từ đầu để hỗ trợ tự nhiên sản phẩm nhiều mặt in.

---

## 11. Checklist xác thực thực nghiệm trên Tenant Customily

Khi cần kiểm chứng các chi tiết `Unknown` (ở §9) trước khi viết đặc tả kỹ thuật chi tiết cho MakeIt:

1. **Tạo Product Base có 2 Pages (`Front`, `Back`) và gắn 2 Designs khác nhau:**
   - Kiểm tra `Template` và `Option Set` được Customily sinh tự động: `Element ID` của Design thứ 2 được đổi thành số mấy? Tên các Option trong Option Set có được thêm tiền tố `Front` / `Back` không?
2. **Tạo Product Base có 1 Page chứa 2 Print Areas (`Left`, `Right`) và gắn cùng 1 Design vào cả 2 Print Area:**
   - Kiểm tra xem Option Set sinh ra **2 bộ câu hỏi riêng** (cho Left và Right) hay dùng chung 1 bộ câu hỏi?
3. **Kiểm tra tương tác giữa `Layout` và `Page` trong một Template thủ công:**
   - Thử kéo một `Layout` chứa các layer ở cả `File 1` và `File 2` xem Layer Panel có cho phép không, hay mỗi `Layout` bắt buộc phải nằm gọn bên trong 1 `File` (Page).
4. **Kiểm tra xuất file PDF với Multi-page Template:**
   - Đặt Export Format = `PDF` cho Template có `File 1` và `File 2`, tạo đơn hàng thử nghiệm và kiểm tra xem đầu ra là 2 file `.pdf` rời hay 1 file `.pdf` 2 trang.

---

## 12. Nguồn tham khảo chính (Primary Sources)

Tất cả các nguồn dưới đây đều thuộc **Customily Help Center chính thức** (`https://help.customily.com`), truy cập và trích xuất ngày `2026-10-18`:

**Print File Setup, Pages (Multi-file Templates), Base Files & Export Formats**
- **S1.** [Print File Setup](https://help.customily.com/articles/8710037056-print-file-setup) — định nghĩa cấu hình Print File, kích thước trang, thêm nhiều trang (multiple pages), định dạng xuất, mirror print, base file.
- **S2.** [Templates with multiple pages (Multi-file Templates)](https://help.customily.com/articles/5419388498-multi-file-templates) — nguồn chính mô tả cơ chế `Add file`, `File 1` / `File 2`, kích thước/base file độc lập từng trang, dùng chung export format, kéo-thả layer giữa các trang, và cách ánh xạ sang Preview.
- **S3.** [Choosing your export format](https://help.customily.com/articles/7586807006-choosing-your-export-format) — chi tiết 7 định dạng xuất (PNG, JPG, PDF, EPS, AI, DXF, OFM/EMB) và các thông số đi kèm (PPI, RGB/CMYK, Merge curves).
- **S4.** [Using base files in templates](https://help.customily.com/articles/6443272067-what-is-a-base-file) — cơ chế hoạt động của Base file trên từng trang in và lý do Base file không hiện trên Preview.
- **S5.** [Changing the canvas size](https://help.customily.com/articles/1830056059-changing-the-canvas-size) — hành vi tự động co giãn (resize) toàn bộ element trên trang khi đổi kích thước canvas của trang.

**Preview Setup & Multiple Previews**
- **S6.** [Templates with multiple previews](https://help.customily.com/articles/9278953739-multiple-previews) — cơ chế `Multiple Previews` (chỉ có trên Shopify), sự khác biệt với `Multiple Pages`, cách ẩn/hiện nhóm layer của từng Page trên từng Preview, và cơ chế tự động chuyển Preview khi người mua tương tác với Option.
- **S7.** [Preview Setup](https://help.customily.com/articles/2701184772-preview-setup) — tổng quan bước Preview Setup và tính độc lập với Print File.
- **S8.** [Adjusting your design to match the preview](https://help.customily.com/articles/2840535877-adjusting-the-personalizable-elements-to-match-the-preview) — cách các element từ các Page (`File 1`, `File 2`) hiển thị trong Layer Panel của bước Preview và cách tinh chỉnh vị trí/ẩn hiện độc lập.

**Kiến trúc Design vs Product Base vs Template & Print Areas**
- **S9.** [Template vs Design vs Product Base](https://help.customily.com/articles/2212614193-template-vs-design-vs-product-base) — bảng phân định vai trò giữa 3 thực thể cốt lõi.
- **S10.** [Working with the Layer Panel](https://help.customily.com/articles/2247772245-working-with-the-layer-panel) — cấu trúc phân cấp của Layer Panel (trong Print File có thêm cấp `Files/Pages` ở trên cùng so với `My Designs`).
- **S11.** [Adding multiple print areas to your product base](https://help.customily.com/articles/5065686359-adding-multiple-print-areas-to-your-product-base) — phân biệt rạch ròi giữa **Multiple Print Areas trong cùng 1 Print File (Page)** và **Multiple Print Files (Pages)** trong một Product Base.
- **S12.** [How to create a Product Base](https://help.customily.com/articles/8796195814-how-to-create-a-my-product-base) — quy trình tạo Product Base, tạo Page 1 mặc định và thêm các Print Area / Print File.
- **S13.** [Setting up product images in your product base](https://help.customily.com/articles/9628015600-setting-up-product-images-in-your-product-base) — cách ánh xạ từng Print Area lên từng ảnh Mockup của Product Base.
- **S14.** [What is a Design?](https://help.customily.com/articles/6596114283-what-is-a-design) & [My Designs panel overview](https://help.customily.com/articles/8036464890-my-designs-panel-overview) — xác nhận `Design` là single-canvas (1000×1000mm hoặc khớp 1 Print Area qua nút Tag 🏷).
- **S15.** [Understanding Templates](https://help.customily.com/articles/7630599580-understanding-templates), [Creating templates automatically](https://help.customily.com/articles/1711383434-creating-templates-automatically) & [Creating templates manually](https://help.customily.com/articles/6435157444-creating-templates-manually) — hai con đường tạo Template (tự động từ `Product Base + Design` và thủ công).
- **S16.** [Create a new personalized product using your own product](https://help.customily.com/articles/2704778488-create-a-new-personalized-product-using-your-own-product) & [Create a new personalized product with a POD provider](https://help.customily.com/articles/9694446939-create-a-new-personalized-product-with-a-pod-provider) — quy trình chọn nhiều Print Area, gắn từng Design vào từng Print Area và tự động biên dịch ra Template + Option Set.

**Orders & Fulfillment**
- **S17.** [Understanding Orders](https://help.customily.com/articles/8710000614-understanding-orders) & [Viewing Orders in Customily](https://help.customily.com/articles/7888376979-viewing-orders) — vòng đời tạo file in (`Preparing` → `Ready`) và cách tải xuống nhiều file in theo từng đơn hàng.

### Mức độ chắc chắn (Confidence Summary)

- **Cao (Documented):** `Page` (`File 1`, `File 2`) là đơn vị xuất file in ở tầng `Template` / `Product Base` (`1 Page = 1 Print File`); `My Designs` chỉ có 1 canvas và không có nhiều Page; sự khác biệt giữa `Multiple Pages` (nhiều file xuất) và `Multiple Print Areas` (nhiều vùng thiết kế gộp trong cùng 1 file xuất); mỗi Page có kích thước và Base file độc lập nhưng dùng chung Export Format ở cấp Template; kéo-thả layer giữa các Page trong Layer Panel; mặc định mọi Page chiếu chung lên 1 Preview và vẫn gom nhóm theo tên Page trong Layer Panel của Preview; cơ chế ẩn chéo Page khi dùng `Multiple Previews` (chỉ có trên Shopify) và tự động chuyển Preview khi người mua tương tác với Option.
- **Trung bình (Inferred):** Kéo-thả element giữa các Page giữ nguyên `Element ID`; trình biên dịch `Product Base + Design(s) → Template + Option Set` tự động remap/offset `Element ID` khi ghép nhiều Design vào nhiều Print Area/Page để tránh trùng ID.
- **Thấp / Unknown:** Các câu hỏi tại §9 (quy tắc đặt tên Option khi merge nhiều Design, hành vi xuất file khi một Page không có layer nào hiển thị do Layout, PDF đơn trang vs đa trang, giới hạn số lượng Page).
