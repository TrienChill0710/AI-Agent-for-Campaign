# Đặc tả tổng quan — Artwork Library & Editor

- **Phân hệ:** Artwork Library & Editor (`Module 3` trong [FEATURE-MAP.md](../../FEATURE-MAP.md))
- **Đối tượng sử dụng:** Seller (và chế độ kiểm thử `Buyer Preview`)
- **Trạng thái:** `production` (nền tảng quản lý Artwork, tạo/nhập Artwork, Page, Layout, Layer Panel, Mask, Character, Text, Image, Vector, Design v1 của Star Map & Crossword) · `ready-for-dev` (Design v2 & Personalize của Star Map & Crossword, QR Code, Word Search, Word Cloud, Calendar, Spotify, Moonphase, Map, Personalization Plugins, AI-Assisted Setup)
- **Cập nhật:** 2026-12-05

## 1. Overview

Artwork Library & Editor là không gian trung tâm để Seller tạo, tổ chức và thiết kế tệp **Artwork** cho sản phẩm cá nhân hóa. Một Artwork chứa cấu trúc nhiều mặt in (`Pages`), nhiều biến thể bố cục (`Layouts`) và các phần tử thiết kế (`Elements`) đã cấu hình sẵn quyền tùy chỉnh của Buyer để đưa sang bước tạo Campaign.

Hệ thống tổ chức dữ liệu Artwork theo **4 tầng**:

| Tầng | Vai trò nghiệp vụ | Giới hạn & Quan hệ |
|---|---|---|
| **1. Artwork** | Tệp thiết kế nguồn do Seller tạo và quản lý tại trang danh sách Artwork. Tên mặc định khi tạo mới từ đầu là `Untitled artwork`. | Một Artwork có thể dùng cho nhiều Campaign. |
| **2. Page** | Một bề mặt in hoặc một trang độc lập trong Artwork (tương ứng một Printfile), có kích thước, danh sách Layout và cây Layer riêng. | Tối đa `20` Pages trên mỗi Artwork (`1..20`). Trong Campaign, mỗi Print Area hiển thị `1` Page; cùng `1` Page có thể gắn lên Print Area của nhiều Mockup (`1:N`). |
| **3. Layout** | Một biến thể bố cục trong cùng một Page (ví dụ `Layout 1` cho 1 thú cưng, `Layout 2` cho 2 thú cưng). Khi Page có từ 2 Layout trở lên, hệ thống tự tạo tùy chọn chọn Layout cho Buyer trên Storefront. | Tối đa `30` Layouts trên mỗi Page (`1..30`). |
| **4. Element & Shared Layer** | **Element** là đơn vị thiết kế nhỏ nhất đặt trên Canvas (`Text`, `Image`, `Vector`, các phần tử chuyên biệt và nhóm `Character`). **Shared Layer** là trạng thái cấp Global của Layer, cho phép liên kết các Layer tương ứng giữa nhiều Layout trong cùng một Page để dùng chung thiết lập cá nhân hóa và giữ nguyên giá trị Buyer đã nhập khi đổi Layout. | Mọi loại Layer đều hỗ trợ `Shared Layer` không phụ thuộc vào loại Element. |

**Phạm vi triển khai:**
- [x] Quản lý thư viện Artwork và Folder 1 cấp: tìm kiếm, lọc, sắp xếp, đổi tên, di chuyển, nhân bản, xóa và chọn nhiều cho Artwork và Folder ([manage-artwork](manage-artwork/product-spec.md)).
- [x] Khởi tạo Artwork bằng 3 cách: tạo mới từ đầu (`Setup artwork`), nhập tệp `.psd` (`Import PSD`) và nhập từ tài khoản Canva (`Import Canva`) ([create-artwork](create-artwork/product-spec.md)).
- [x] Quản lý đa trang (`1..20` Pages) và đa bố cục (`1..30` Layouts/Page), sắp xếp Layout tự động và gắn Layout Mask ([pages](layout-and-page/pages/product-spec.md), [layout](layout-and-page/layout/product-spec.md)).
- [x] Quản lý cây Layer theo Layout, liên kết `Shared Layer` cấp Global và chỉnh sửa đồng thời nhiều Layer ([layer-panel-and-mask](layer-panel-and-mask/product-spec.md), [shared-layer](layer-panel-and-mask/shared-layer/product-spec.md), [multiple-layer-behavior](layer-panel-and-mask/multiple-layer-behavior/product-spec.md)).
- [x] Lưu và tái sử dụng nhóm nhiều Layer thành `Character` trong Artwork Editor và kho `Assets > Character` ([character](character/product-spec.md)).
- [x] Bộ công cụ thiết kế cốt lõi gồm `Textbox`, `Special Text`, `Image` (`Static Clipart`, `Image Placeholder`, `Dynamic Image`) và `Vector` (`Static Vector`, `Vector Placeholder`, `Dynamic Vector`).
- [x] Phần Design v1 của các phần tử cá nhân hóa `Star Map` và `Crossword`.
- [x] Phần Design v2 & Personalize của `Star Map` và `Crossword`, cùng 7 phần tử cá nhân hóa `QR Code`, `Word Search`, `Word Cloud`, `Calendar`, `Spotify`, `Moonphase` và `Map` ([elements/overview.md](elements/overview.md)).
- [x] Nền tảng mở rộng công cụ cá nhân hóa dưới dạng Plugin ([personalization-plugins](personalization-plugins/product-spec.md)) và trợ lý AI hỗ trợ dựng Artwork ([ai-assisted-setup](ai-assisted-setup/product-spec.md)).

## 2. Context & Usecases

Sản phẩm POD cá nhân hóa thường có nhiều mặt in (mặt trước, mặt sau, tay áo hoặc nhiều trang lịch), nhiều phiên bản bố cục theo số lượng nhân vật, và nhiều thành phần cho phép Buyer tự nhập chữ, đổi màu, chọn hình hoặc tải ảnh. Seller cần quản lý trọn vòng đời tệp Artwork (tạo, sửa tên, chỉnh sửa lại, tổ chức, xóa) và thiết kế tách bạch rõ giữa hình thức mặc định với phần cấu hình cá nhân hóa cho Buyer.

Các tình huống sử dụng chính:
- **Dựng thiết kế từ tệp có sẵn:** Seller nhập tệp `.psd` từ Designer hoặc thiết kế từ Canva rồi gán loại Element ngay lúc nhập để tiết kiệm thời gian xếp lại từng lớp.
- **Thiết kế sản phẩm đa mặt in và đa phiên bản:** Seller tạo 2 Pages (`Front`, `Back`) và nhiều Layouts cho từng số lượng thành viên gia đình, đồng thời bật `Shared Layer` cho các Layer lặp lại (như tiêu đề gia đình) để không phải cấu hình nhiều lần.
- **Tách riêng thiết kế và cá nhân hóa:** Seller chỉnh hình thức mặc định ở tab `Design`, bật quyền tùy chỉnh cho Buyer ở tab `Personalize` và bấm `Buyer Preview` để xem trước phản hồi ngay trên Canvas.
- **Chỉnh sửa lại Artwork đã có:** Khi cần cập nhật bố cục, thêm Layout mới, sửa vị trí hoặc điều chỉnh giới hạn cá nhân hóa, Seller mở lại Artwork từ danh sách vào Artwork Editor để chỉnh sửa và lưu lại.
- **Đổi tên và dọn dẹp Artwork:** Seller sửa tên Artwork hoặc Folder cho đúng quy ước theo mùa vụ (ngay trên danh sách hoặc trực tiếp trên Top Bar của Editor), và xóa vĩnh viễn các bản nháp hoặc Folder không còn sử dụng.

## 3. Expected Results

Sau khi sử dụng Artwork Library & Editor, Seller có được:
- Kho Artwork được tổ chức rõ ràng theo Folder, dễ tìm kiếm, đổi tên, chỉnh sửa, nhân bản và dọn dẹp.
- Tệp Artwork hoàn chỉnh với đầy đủ Pages, Layouts, Elements, Shared Layers và thiết lập cá nhân hóa đã kiểm thử qua `Buyer Preview`.
- Nguồn dữ liệu chuẩn sẵn sàng đưa vào Campaign để ghép từng Page lên Print Area của Mockup và tự động sinh bộ Customize Options cho Storefront.

## 4. Userflows

### 4.1 Luồng tổng thể từ Artwork Library đến Artwork Editor

| Bước 1: Quản lý & khởi tạo tại Artwork Library | Bước 2: Thiết lập cấu trúc & thiết kế trên Canvas | Bước 3: Cấu hình cá nhân hóa & lưu Artwork |
|---|---|---|
| ![Màn hình chính Artwork Library](manage-artwork/images/01-dashboard-overview.png) | ![Giao diện Artwork Editor với Layout và các thanh công cụ](create-artwork/images/14-editor-imported-layout-result.png) | ![Cấu hình Personalize và xem thử Buyer Preview](elements/text/textbox/images/35-text-personalize-overview.png) |
| Seller mở Artwork có sẵn hoặc tạo mới qua `New Artwork`, `Import PSD` hay `Import Canva`. Hệ thống khởi tạo Artwork với `Page 1` và `Layout 1` rồi mở thẳng vào Artwork Editor. | Trên Artwork Editor, Seller thêm `Pages` (tối đa 20), tạo các biến thể `Layouts` (tối đa 30/Page), thêm `Elements` từ Left Toolbar, tổ chức thứ tự lớp/Mask trong `Layer Panel` và liên kết `Shared Layer`. | Chọn từng Element để chỉnh hình thức ở tab `Design`, bật quyền cá nhân hóa ở tab `Personalize`, kiểm thử trực tiếp với `Buyer Preview` rồi bấm `Save` để dùng trong Campaign. |

### 4.2 Bố cục 4 vùng chuẩn của Artwork Editor

Giao diện Artwork Editor giữ cố định 4 vùng thao tác trên mọi loại Element:

| Vùng 1: Top Bar | Vùng 2: Left Toolbar & Left Panel |
|---|---|
| ![Top Bar gồm tên Artwork, Pages Menu, kích thước và nút Save](layout-and-page/pages/images/02-editor-main-screen-pages-button.png) | ![Left Toolbar và Left Panel mở Layer Panel](layer-panel-and-mask/images/05-single-layer-default-screen.png) |
| Điều hướng quay lại trang danh sách Artwork, đổi tên Artwork trực tiếp, mở **Pages Menu** (thêm, đổi tên, nhân bản, xóa, kéo thả thứ tự Pages), xem kích thước Canvas và bấm `Save`. | Chỉ dùng để **thêm mới Element hoặc chọn mẫu có sẵn đưa vào Canvas** (không đặt bảng cấu hình thuộc tính ở bên trái). Gồm 5 công cụ thêm đối tượng ở phía trên (`Text`, `Image`, `Vector`, `Element`, `Character`) và nút `Layer` ở đáy để mở `Layer Panel`. |

| Vùng 3: Center Canvas & Floating Toolbars | Vùng 4: Right Property Panel (`Design` & `Personalize`) |
|---|---|
| ![Center Canvas với Floating Toolbar theo ngữ cảnh và thanh điều hướng đáy](elements/qr-code/images/03-main-flow-qr-code-added-on-canvas.png) | ![Right Property Panel chia 2 tab Design và Personalize kèm Buyer Preview](elements/qr-code/images/27-personalize-settings-and-buyer-preview.png) |
| Không gian làm việc hiển thị các Layouts của Page đang chọn. Thanh công cụ nổi (`Floating Toolbar`) hiện ngay trên Layout hoặc Element đang chọn cho các thao tác nhanh theo ngữ cảnh; thanh điều hướng đáy chứa công cụ chọn, di chuyển khung nhìn (`Pan`), `Undo` / `Redo` và thu phóng (`Zoom`). | Nơi duy nhất hiển thị bảng cấu hình chi tiết của đối tượng đang chọn, luôn chia thành 2 tab nhất quán: **`Design`** (thuộc tính hiển thị mặc định) và **`Personalize`** (quyền cá nhân hóa của Buyer kèm `Buyer Preview`). |

## 5. Business Rules & Data

### 5.1 Quy tắc chuẩn hóa thuật ngữ
- Đơn vị thiết kế do Seller tạo luôn gọi là **`Artwork`**; tên mặc định khi tạo từ đầu là `Untitled artwork`. Không dùng các tên cũ như `Project`, `Template` (cho file Artwork) hay `Object` (đã thống nhất dùng **`Character`**).
- Danh sách công cụ trên Left Toolbar gồm đúng 5 công cụ thêm đối tượng (`Text`, `Image`, `Vector`, `Element`, `Character`) và nút `Layer` ở đáy. Công cụ `Element` chứa 9 phần tử cá nhân hóa gồm `Star Map`, `Crossword`, `QR Code`, `Word Search`, `Word Cloud`, `Calendar`, `Spotify`, `Moonphase` và `Map`.

### 5.2 Giới hạn cấu trúc và định dạng tệp đồng bộ với Assets
- **Giới hạn cấu trúc:** tối đa `20` Pages mỗi Artwork; tối đa `30` Layouts mỗi Page.
- **Đồng bộ định dạng & dung lượng tải lên với Asset Libraries:** mọi thao tác tải tệp trực tiếp trong Artwork Editor áp dụng cùng giới hạn đã thống nhất tại [SPEC/assets/overview.md](../assets/overview.md):
  - Clipart / Ảnh: `PNG`, `JPG`, `WebP`, `SVG`, tối đa `20 MB`/tệp.
  - Vector: `.svg`, `.eps`, tối đa `20 MB`/tệp.
  - Font: `.ttf`, `.otf`, tối đa `10 MB`/tệp.
  - Pattern: `PNG`, `JPG`, `WebP`, tối đa `20 MB`/tệp.
- **Nhập tệp thiết kế nguồn:** tệp `.psd` hỗ trợ dung lượng tối đa `50 MB`; độ phân giải Canvas khi tạo mới (`Setup artwork`) nằm trong khoảng `150–300 DPI` (mặc định `300 DPI`), đơn vị cố định `px`.

### 5.3 Quy tắc Shared Layer, Multi-select và tác động sang Campaign
- **Shared Layer (cấp Global của Layer):** mọi loại Layer đều hỗ trợ liên kết `Shared Layer` không phụ thuộc vào loại Element. Các Layer trong cùng nhóm `Shared Layer` đồng bộ thiết lập cá nhân hóa trên toàn bộ các Layout chứa nó trong cùng một Page và chỉ sinh `1` Customize Option dùng chung trong Campaign.
- **Chọn nhiều đối tượng (`Multi-select`):** khi chọn từ 2 Layer trở lên, tab `Personalize` tự động ẩn; tab `Design` chỉ hiển thị phần thuộc tính chung giữa các Layer đang chọn.
- **Đầu ra cho Campaign:** khi lưu Artwork, ảnh Thumbnail đại diện lấy theo `Layout 1` của `Page 1`. Khi đưa Artwork vào Campaign, từng Page được ánh xạ lên Print Area của Mockup (`1` Print Area hiển thị `1` Page; cùng `1` Page có thể gắn lên nhiều Mockup), còn các Layout và Element đã bật `Personalize` trở thành nguồn sinh Customize Options cho Option Set.

## 6. Decisions

| Chủ đề | Quyết định |
|---|---|
| Thuật ngữ cốt lõi | Dùng thống nhất `Artwork` (bỏ `Project`), dùng `Character` (loại bỏ hoàn toàn khái niệm cũ `Object`). |
| Quan hệ `Page` ↔ `Print Area` | Mỗi `Print Area` hiển thị `1` Page; cùng `1` Page có thể gắn lên Print Area của nhiều Mockup trong cùng Campaign (`1:N`). |
| Giới hạn Pages và Layouts | Tối đa `20` Pages mỗi Artwork và `30` Layouts mỗi Page. |
| Vai trò Left Panel và Right Panel | Left Panel chỉ dùng để thêm Element/mẫu vào Canvas (5 công cụ `Text`, `Image`, `Vector`, `Element`, `Character` + `Layer` ở đáy); Right Panel là nơi duy nhất cấu hình `Design` và `Personalize`. |
| Phạm vi `Shared Layer` | `Shared Layer` là tính năng cấp Global của Layer, áp dụng cho mọi loại Layer không phụ thuộc loại Element. |
| Giới hạn dung lượng tệp tải lên | Đồng bộ hoàn toàn với Asset Libraries (`Clipart 20 MB`, `Vector 20 MB`, `Font 10 MB`, `Pattern 20 MB`; riêng `Import PSD` tối đa `50 MB`). |
| Quy tắc hiệu ứng ảnh (`Image Placeholder`) | Khi bật `1` hiệu ứng thì tự áp dụng; khi bật từ `2` hiệu ứng trở lên mới sinh tùy chọn chọn hiệu ứng cho Buyer. |

## 7. References

### Danh mục tài liệu phân hệ Artwork

| Mã | Tính năng | Trạng thái | Tài liệu |
|---|---|---|---|
| 3.2 | Quản lý Thư viện Artwork & Folder | `production` | [manage-artwork/product-spec.md](manage-artwork/product-spec.md) |
| 3.3 | Tạo Artwork | `production` | [create-artwork/product-spec.md](create-artwork/product-spec.md) |
| 3.4 | Pages (Multi-Page) | `production` | [layout-and-page/pages/product-spec.md](layout-and-page/pages/product-spec.md) |
| 3.5 | Layouts & Layout Mask | `production` | [layout-and-page/layout/product-spec.md](layout-and-page/layout/product-spec.md) |
| 3.6 | Layer Panel | `production` | [layer-panel-and-mask/product-spec.md](layer-panel-and-mask/product-spec.md) |
| 3.6.1 | Shared Layer | `production` | [layer-panel-and-mask/shared-layer/product-spec.md](layer-panel-and-mask/shared-layer/product-spec.md) |
| 3.6.2 | Multiple Layer Behavior | `production` | [layer-panel-and-mask/multiple-layer-behavior/product-spec.md](layer-panel-and-mask/multiple-layer-behavior/product-spec.md) |
| 3.7 | Character Library trong Editor | `production` | [character/product-spec.md](character/product-spec.md) |
| 3.8 | Elements (Tổng quan toàn bộ phần tử) | `production` / `ready-for-dev` | [elements/overview.md](elements/overview.md) |
| 3.8.1.1 | Textbox | `production` | [elements/text/textbox/product-spec.md](elements/text/textbox/product-spec.md) |
| 3.8.1.2 | Special Text | `production` | [elements/text/special-text/product-spec.md](elements/text/special-text/product-spec.md) |
| 3.8.2.1 | Image Placeholder | `production` / `ready-for-dev` | [elements/image/image-placeholder/product-spec.md](elements/image/image-placeholder/product-spec.md) |
| 3.8.2.2 | Dynamic Image | `production` | [elements/image/dynamic-image/product-spec.md](elements/image/dynamic-image/product-spec.md) |
| 3.8.3.1 | Vector Placeholder | `production` / `ready-for-dev` | [elements/vector/vector-placeholder/product-spec.md](elements/vector/vector-placeholder/product-spec.md) |
| 3.8.3.2 | Dynamic Vector | `production` | [elements/vector/dynamic-vector/product-spec.md](elements/vector/dynamic-vector/product-spec.md) |
| 3.8.4 | Star Map | `production` / `ready-for-dev` | [elements/starmap/product-spec.md](elements/starmap/product-spec.md) |
| 3.8.5 | Crossword | `production` / `ready-for-dev` | [elements/crossword/product-spec.md](elements/crossword/product-spec.md) |
| 3.8.6 | QR Code | `ready-for-dev` | [elements/qr-code/product-spec.md](elements/qr-code/product-spec.md) |
| 3.8.7 | Word Search | `ready-for-dev` | [elements/word-search/product-spec.md](elements/word-search/product-spec.md) |
| 3.8.8 | Word Cloud | `ready-for-dev` | [elements/word-cloud/product-spec.md](elements/word-cloud/product-spec.md) |
| 3.8.9 | Calendar | `ready-for-dev` | [elements/calendar/product-spec.md](elements/calendar/product-spec.md) |
| 3.8.10 | Spotify | `ready-for-dev` | [elements/spotify/product-spec.md](elements/spotify/product-spec.md) |
| 3.8.11 | Moonphase | `ready-for-dev` | [elements/moonphase/product-spec.md](elements/moonphase/product-spec.md) |
| 3.8.12 | Map | `ready-for-dev` | [elements/map/product-spec.md](elements/map/product-spec.md) |
| 3.9 | Personalization Plugin Platform | `ready-for-dev` | [personalization-plugins/product-spec.md](personalization-plugins/product-spec.md) |
| 3.10 | AI-Assisted Artwork & Layout Setup | `ready-for-dev` | [ai-assisted-setup/product-spec.md](ai-assisted-setup/product-spec.md) |

### Tài liệu liên thông và nền tảng

- **Các phân hệ liên quan:** [SPEC/assets/overview.md](../assets/overview.md) · [SPEC/mockup/product-spec.md](../mockup/overview.md) · [SPEC/campaign/overview.md](../campaign/overview.md)
- **Tài liệu nền tảng:** [FEATURE-MAP.md](../../FEATURE-MAP.md) · [CONTEXT.md](../../CONTEXT.md) · [DOMAIN-MODEL.md](../../DOMAIN-MODEL.md) · [USER-JOURNEYS.md](../../USER-JOURNEYS.md)
