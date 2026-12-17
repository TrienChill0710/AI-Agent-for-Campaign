# Đặc tả sản phẩm — Storefront Settings: Product Page

- **Tính năng:** Thiết lập Product Page trên Admin MakeIt (`6.1.1` trong [FEATURE-MAP.md](../../../../FEATURE-MAP.md))
- **Đối tượng sử dụng:** Seller (tùy biến visual và trải nghiệm Widget trên trang sản phẩm cho từng cửa hàng)
- **Trạng thái:** `production` (nền tảng Preview, Option Styles, CTA Buttons và lưu cấu hình theo cửa hàng) · `ready-for-dev` (nâng cấp `Global Settings`, `Pages behavior`, `Option style` 2 tab `Box` & `Swatch`, `CTA button styles` mới có `Show icon` / `Show border` và bộ công cụ Template/Sync)
- **Cập nhật:** 2026-12-05
- **Thiết kế Figma:** [Storefront Settings — Product Page](https://www.figma.com/design/3XuvY9tydmlYj0jpKh8x1n/Storefront-Settings?node-id=1445-129016&m=dev)

## 1. Overview

Product Page Settings là điểm chạm cấu hình cốt lõi trong Storefront Settings, cho phép Seller kiểm soát trọn vẹn UIUX của MakeIt Widget trên trang sản phẩm Shopify cho từng cửa hàng. Thay vì phải chỉnh lẻ từng ô chọn hay từng nút bấm, Seller thiết lập một nền tảng Design System dùng chung rồi tinh chỉnh sâu cho từng thành phần cụ thể và quan sát ngay trên khung xem trước trực tiếp.

4 nhóm thiết lập trên tab Trang sản phẩm được sắp xếp từ tổng quát đến chi tiết:
- **Global Settings (Thiết lập toàn cục):** định nghĩa phông chữ, cỡ chữ, bảng màu chủ đạo (chọn preset hoặc chỉnh từng token màu) và bộ phong cách giao diện dùng chung để đồng bộ nhanh cho toàn bộ nút, ô nhập, ô mẫu và khung cá nhân hóa.
- **Preview Behavior (Cách Buyer xem preview):** kiểm soát cách Buyer mở và quan sát bản xem trước (giữ ảnh cố định khi cuộn, phóng to soi chi tiết), các quyền căn chỉnh ảnh tải lên và điều hướng cho sản phẩm nhiều trang in.
- **Option Styles (UI cho list option và cho từng option):** tùy biến sâu phần vỏ khung chứa danh sách tùy chọn (tiêu đề, nền, viền, bo góc, hiệu ứng nền) lẫn hình thức, dấu hiệu đang chọn, chú giải, hành vi cuộn/thu gọn và vị trí chèn của các ô tùy chọn.
- **CTA Button Styles (UI cho các CTA buttons):** tùy chỉnh visual và nhãn hiển thị của các nút CTA trên trang sản phẩm (như nút mở/xem trước cá nhân hóa, nút thêm vào giỏ hàng và nút chia sẻ thiết kế).

**Phạm vi triển khai:**
- [x] Lưu cấu hình theo từng cửa hàng, mô phỏng trực tiếp Desktop/Mobile, làm nổi bật vùng liên kết khi di chuột và cảnh báo rời trang chưa lưu.
- [x] **Global Settings:** tùy biến phông chữ (tìm kiếm, lọc nhóm và tải phông riêng), cỡ chữ, bộ bảng màu preset kèm 6 màu hệ thống và bộ phong cách UI Styling dùng chung.
- [x] **Preview Behavior:** chế độ mở theo thiết bị, giữ ảnh cố định khi cuộn trên máy tính, 4 quyền chỉnh ảnh tải lên, 3 chế độ phóng to kèm bật trên Mobile và nhóm hành vi đa trang (kiểu thanh trang, phân tách trang, ghim thanh trang, nhân bản thiết kế, áp dụng cho mọi trang).
- [x] **Option Styles:** tách 2 tab cấu hình cho Khung tùy chọn (Header & Box kèm hiệu ứng nền) và Ô mẫu Swatch (hình dáng, viền, kích thước, dấu tích chọn, chế độ Tooltip cấp cửa hàng, thu gọn nhóm, thanh cuộn và định vị khối tùy chọn trên trang).
- [x] **CTA Button Styles:** tùy chỉnh nhãn, biểu tượng, màu nền/chữ/viền, cỡ chữ và bo góc cho nút hành động chính và nút chia sẻ.

## 2. Context & Usecases

Trên một trang sản phẩm cá nhân hóa hoàn chỉnh có rất nhiều thành phần xuất hiện cạnh nhau: khung bao tùy chọn, tiêu đề mục, ô nhập văn bản, lưới ô chọn ảnh/màu, thanh chuyển trang in, thanh công cụ chỉnh ảnh và các nút kêu gọi hành động. Nếu Seller phải tự phối màu thủ công cho từng thành phần rời rạc thì vừa tốn thời gian vừa dễ lệch tông với theme Shopify của cửa hàng.

Các tình huống sử dụng chính:
- **Đồng bộ Design System toàn Widget trong vài thao tác:** Seller mở Global Settings, chọn bảng màu gần nhất với thương hiệu (ví dụ Rose Bloom hoặc Ocean Blue), chọn phông chữ của cửa hàng và chọn phong cách UI Styling (như Soft hoặc Bold) để mọi nút bấm, ô nhập, ô mẫu và khung cá nhân hóa lập tức đồng bộ phong cách.
- **Tối ưu trải nghiệm xem trước cho sản phẩm ảnh và sản phẩm nhiều mặt in:** Seller bật giữ ảnh cố định khi cuộn trên máy tính, bật 4 quyền phóng to/xoay/kéo/co giãn ảnh tải lên, chọn kiểu phóng to khi nhấp chuột và bật thanh điều hướng trang ghim cố định cùng tùy chọn cho phép Buyer nhân bản thiết kế sang trang khác.
- **Tinh chỉnh chi tiết khung cá nhân hóa và nút CTA để tăng tỷ lệ bấm:** Seller vào Option Styles để đổi tiêu đề khung, bật hiệu ứng nền chuyển sắc nhẹ, chọn kiểu ô Swatch tròn kèm vị trí dấu tích đang chọn; sau đó vào CTA Button Styles để chỉnh nhãn, biểu tượng và màu nổi bật cho nút hành động chính.

## 3. Expected Results

Sau khi thiết lập Product Page Settings, Seller đạt được:
- **Giao diện Widget đồng bộ như một phần nguyên bản của theme cửa hàng:**
  - **Nhất quán từ cấp hệ thống:** Global Settings đảm bảo phông chữ, 6 token màu và phong cách UI đồng điệu xuyên suốt mọi thành phần của Widget.
  - **Linh hoạt khi cần tạo điểm nhấn:** Option Styles và CTA Button Styles cho phép tinh chỉnh riêng tiêu đề khung, hiệu ứng nền, dấu chọn ô mẫu và nút hành động nổi bật.
- **Trải nghiệm tương tác tối ưu cho cả sản phẩm đơn trang lẫn nhiều mặt in:**
  - **Quan sát rõ, chỉnh ảnh dễ:** giữ ảnh cố định khi cuộn, phóng to soi chi tiết và cấp đúng 4 quyền căn chỉnh ảnh tải lên cho Buyer.
  - **Hỗ trợ mượt cho Artwork nhiều trang:** chủ động chọn kiểu điều hướng trang, phân tách trang và các thao tác sao chép/áp dụng thiết kế nhanh giữa các trang.

## 4. Userflows

### 4.1 Nhóm 1: Thiết lập toàn cục (`Global Settings`)

| Phông chữ & Bảng màu (`Typography` & `Colors`) | Chọn bảng màu mẫu (`Color Preset`) | Chọn bộ phong cách giao diện (`UI Styling`) |
|---|---|---|
| ![Panel Global Settings gồm Typography, Colors với 6 token màu và UI Styling](images/01-global-settings-typography-colors.png) | ![Dropdown Color Preset với các bảng màu MakeIt Theme, Amber Minimal, Ocean Blue, Rose Bloom](images/02-global-settings-color-presets.png) | ![Panel Styling hiển thị bản xem trước đồng bộ Buttons, Label, Swatch, Personalize box cho từng phong cách Bold, Soft](images/03-global-settings-ui-styling.png) |
| Mở mục thiết lập toàn cục (`Global Settings`) để chọn phông chữ chính/phụ (`Font` / `Primary text`, `Secondary text` hỗ trợ lọc `Serif`/`Sans Serif`/`Handwritten` và `Upload font`), cỡ chữ (`Text size`) và 6 token màu hệ thống (`Primary`, `Secondary`, `Background`, `Surface`, `Text`, `Border`). | Bấm mục bảng màu mẫu (`Preset`) để tìm và áp nhanh các bộ phối màu chuẩn (như `MakeIt Theme`, `Amber Minimal`, `Amethyst`, `Ocean Blue`, `Rose Bloom`, `Sage Garden`, `Caffeine`, `Coral Sunset`, `Clean Slate`, `Midnight`), hoặc bấm từng màu để chỉnh tự do bằng bộ chọn HEX và độ trong suốt (`%`). | Mở mục phong cách giao diện (`UI Styling`) để chọn preset phong cách (như `Bold`, `Soft`, ...) tự động áp đồng bộ độ đậm viền, bóng đổ và bo góc lên `Buttons`, `Label`, `Swatch` và `Personalize box`. |

### 4.2 Nhóm 2: Cách Buyer xem preview (`Preview Behavior`)

| Giữ cố định, Chỉnh ảnh tải lên & Phóng to | Hành vi sản phẩm nhiều trang (`Pages behavior`) | Toàn cảnh bảng `Preview image & interaction` |
|---|---|---|
| ![Cấu hình Sticky preview, 4 quyền Preview with upload image và Zoom preview](images/05-preview-behavior-main.png) | ![Cấu hình Pages behavior gồm Navigation style, Separation style và 3 công tắc hành vi trang](images/06-preview-behavior-pages.png) | ![Toàn bộ các mục trong bảng Preview image & interaction](images/07-preview-behavior-full-panel.png) |
| Mở mục cách Buyer xem preview (`Preview behavior`) để bật/tắt `Sticky preview`, chọn 4 quyền thao tác ảnh tải lên (`Allow zoom`, `Allow rotate`, `Allow move`, `Resize to fit preview area`) và chọn chế độ phóng to (`No zoom`, `Zoom on hover`, `Zoom on click`, kèm `Enable zoom on mobile`). | Cuộn xuống khối hành vi đa trang (`Pages behavior`) để chọn kiểu thanh điều hướng (`Navigation style`: `Underline` / `Section`), kiểu phân tách (`Separation style`: `Divider`, ...) và 3 công tắc tiện ích (`Sticky page navigation`, `Allow duplicate design`, `Allow apply design to all`). | Toàn bộ cài đặt cách Buyer xem preview và đa trang nằm trong một panel cuộn liền mạch và phản ánh trực tiếp trên khung xem trước bên phải. |

### 4.3 Nhóm 3 & 4: UI cho list option và cho từng option (`Option Styles`) & UI cho các CTA buttons (`CTA Button Styles`)

| Tab `Box` của `Option style` (`Header` & `Box`) | Tab `Swatch` của `Option style` | Nhóm `CTA button styles` (`Primary` & `Share`) |
|---|---|---|
| ![Toàn bộ bảng Option style tab Box gồm Header và Box kèm Background effect](images/09-option-styles-box-full-panel.png) | ![Toàn bộ bảng Option style tab Swatch gồm Swatch appearance, Selection indicator, Tooltip, Option behavior và Option form location](images/10-option-styles-swatch-full-panel.png) | ![Toàn bộ bảng CTA button styles gồm Primary button và Share button](images/12-cta-button-styles-full-panel.png) |
| Tab khung chứa (`Box`) tùy chỉnh phần đầu khung (`Header`: vị trí, biểu tượng, nhãn, màu nền/viền/chữ, bo góc) và thân khung (`Box`: màu nền, viền, bo góc, công tắc hiệu ứng nền `Background effect` và `Effect style`). | Tab ô chọn (`Swatch`) tùy chỉnh hình dáng/viền/kích thước ô mẫu (`Swatch appearance`), màu và vị trí dấu tích chọn (`Selection indicator`), chế độ `Tooltip`, hành vi thu gọn/cuộn (`Option behavior`) và vị trí chèn khối tùy chọn (`Option form location (Developer)`). | Nhóm nút hành động (`CTA button styles`) tùy biến nhãn chữ, công tắc biểu tượng (`Show icon` + chọn `Icon`), màu nền/chữ, cỡ chữ, viền (`Show border` + `Border color`) và bo góc 4 mức cho nút chính (`Primary button`) và nút chia sẻ (`Share button`, có công tắc bật/tắt riêng). |

## 5. Business Rules & Data

### 5.1 Chi tiết nhóm 1: `Global Settings` (Đồng bộ Design System)
| Khối | Cài đặt | Chức năng & quy tắc |
|---|---|---|
| `Typography` | `Font` (`Primary text`, `Secondary text`) | Chọn phông chữ dùng chung cho tiêu đề và nội dung Widget; mở bộ chọn phông gồm `Recently used`, `Uploaded fonts`, `All fonts`, lọc theo nhóm (`Serif`, `Sans Serif`, `Handwritten`), tìm kiếm và nút `Upload font`. |
| `Typography` | `Text size` | Chọn thang cỡ chữ tổng thể (ví dụ `Small`, `Medium`, `Large`) để đồng bộ tỷ lệ chữ trên toàn bộ khối tùy chọn. |
| `Colors` | `Preset` | Bộ bảng màu phối sẵn (như `MakeIt Theme`, `Amber Minimal`, `Amethyst`, `Ocean Blue`, `Rose Bloom`, `Sage Garden`, `Caffeine`, `Coral Sunset`, `Clean Slate`, `Midnight`); chọn preset tự điền đồng loạt 6 token màu bên dưới. |
| `Colors` | 6 token màu: `Primary`, `Secondary`, `Background`, `Surface`, `Text`, `Border` | Tinh chỉnh từng vai trò màu bằng mã HEX, độ trong suốt (`%`), màu dùng gần đây (`Recently used`) hoặc bảng `Solid colors`; mọi thành phần chưa ghi đè cục bộ sẽ tự cập nhật theo 6 token này. |
| `UI Styling` | Preset phong cách (như `Bold`, `Soft`, ...) | Áp dụng đồng bộ hệ thống đường viền, độ bo góc và hiệu ứng nổi/phẳng cho 4 nhóm thành phần cốt lõi (`Buttons`, `Label`/Input, `Swatch`, `Personalize box`). |

### 5.2 Chi tiết nhóm 2: `Preview Behavior` (`Preview image & interaction`)
| Khối | Cài đặt | Chức năng & quy tắc |
|---|---|---|
| Hiển thị khung cá nhân hóa | Chế độ mở theo thiết bị (`Desktop` & `Mobile`: `Modal` \| `On Product page`) | Cấu hình độc lập cách mở khung cá nhân hóa trên từng thiết bị: mở cửa sổ nổi (`Modal`) hoặc nhúng trực tiếp trên trang sản phẩm (`On Product page`). |
| `Sticky preview` | Công tắc `Keep the preview visible while scrolling` | Giữ khung ảnh xem trước trượt cố định theo màn hình khi Buyer cuộn qua danh sách tùy chọn dài. **Chỉ áp dụng cho chế độ `On Product page` trên Desktop**; tự động tắt cố định trên Mobile. |
| `Preview with upload image` | 4 công tắc độc lập: `Allow zoom`, `Allow rotate`, `Allow move`, `Resize to fit preview area` | Kiểm soát đúng các nút công cụ Buyer được phép dùng khi căn chỉnh ảnh tải lên trên Live Preview (chỉ hiện sau khi Buyer đã tải ảnh). |
| `Zoom preview` | `No zoom` (mặc định) \| `Zoom on hover` \| `Zoom on click` + `Enable zoom on mobile` | Chọn cơ chế phóng to `2×` để Buyer soi chi tiết thiết kế (`Zoom on hover` phóng khi di chuột trên Desktop; `Zoom on click` mở khung phóng lớn có kéo trượt). Công tắc `Enable zoom on mobile` chỉ khả dụng khi đã bật chế độ Zoom. |
| `Pages behavior` | `Navigation style` (`Underline` \| `Section`), `Separation style` (`Divider`, ...), `Sticky page navigation`, `Allow duplicate design`, `Allow apply design to all` | Cấu hình cách điều hướng và thao tác trên sản phẩm có nhiều Page in ấn: chọn kiểu tab/mục chuyển trang, kiểu đường ngăn cách giữa các trang, ghim cố định thanh chuyển trang khi cuộn, cho phép Buyer nhân bản nội dung thiết kế hiện tại hoặc áp dụng nhanh thiết kế sang toàn bộ các trang còn lại. |

### 5.3 Chi tiết nhóm 3: `Option Styles` (Tab `Box` & Tab `Swatch`)
| Tab / Khối | Cài đặt | Chức năng & quy tắc |
|---|---|---|
| `Box` → `Header` | `Position` (như `Inside`), `Icon` (như `Sparkles`), `Label` (mặc định `Personalized`), `Background color`, `Border color`, `Text color`, `Corner radius` (4 mức) | Tùy biến dải tiêu đề nhận diện của hộp cá nhân hóa trên trang sản phẩm. |
| `Box` → `Box` | `Background color`, `Border`, `Corner radius` (4 mức), `Background effect` (bật/tắt) + `Effect style` (như `Gradient`) | Tùy biến thân khung bao quanh danh sách tùy chọn và hiệu ứng nền trang trí (chỉ mở chọn `Effect style` khi bật `Background effect`). |
| `Swatch` → `Swatch appearance` | `Shape` (`Square` \| `Round` \| `Custom` \| `Circle`, mặc định `Round`), `Border color`, `Size` (`Small` \| `Medium` \| `Large` \| `Custom` trong khoảng `16px–64px`, mặc định `Medium`) | Quy định hình dáng, màu viền và kích thước đồng nhất cho toàn bộ ô chọn ảnh/màu/chữ. |
| `Swatch` → `Selection indicator` | `Checkmark color`, `Checkmark position` (như `Inside`) | Định dạng màu sắc và vị trí dấu tích đánh dấu ô Swatch đang được chọn. |
| `Swatch` → `Tooltip` | `Tooltip type` (`No tooltip` \| `Option value` \| `Custom`, kèm kiểu hiển thị) | Quản lý chế độ bật/tắt và hiển thị Tooltip cho Swatch ở cấp cửa hàng; nội dung Custom Tooltip riêng cho từng giá trị được cấu hình tại **Campaign Option Set (`per-swatch`)** (không dùng một chuỗi cố định chung toàn cửa hàng). |
| `Swatch` → `Option behavior` | `Allow collapse each option` · `Show scrollbar` | Cho phép thu gọn từng mục tùy chọn dạng Accordion và hiển thị thanh cuộn cho danh sách tùy chọn dài (`Show scrollbar` chỉ khả dụng khi có ít nhất 1 thiết bị dùng chế độ `Modal`). |
| `Swatch` → `Option form location (Developer)` | `Location` (`Auto` \| `Inside form` \| `Before form` \| `After form`) + ô `CSS selector` | Xác định vị trí chèn khối tùy chọn vào trang sản phẩm Shopify. `Auto` tự đặt trước nút thêm vào giỏ và ẩn ô `CSS selector`; chọn 1 trong 3 chế độ thủ công bắt buộc nhập `CSS selector` hợp lệ (để trống sẽ khóa nút `Save`). |

### 5.4 Chi tiết nhóm 4: `CTA Button Styles`
| Khối | Cài đặt | Chức năng & quy tắc |
|---|---|---|
| Các nút CTA hành động (`Primary button`, `Add to cart` / `Preview Personalization`) | `Button label` (nhãn nút, ví dụ `Personalized` / `Preview Personalization` / `Add to cart`), `Show icon` + chọn `Icon` (như `Sparkles`), `Background color`, `Text color`, `Font size`, `Show border` + `Border color`, `Corner radius` (4 mức) | Định dạng toàn diện visual và trải nghiệm của các nút kêu gọi hành động thuộc luồng cá nhân hóa trên trang sản phẩm; các ô phụ (`Icon`, `Border color`) chỉ hiện khi công tắc tương ứng (`Show icon`, `Show border`) được bật. |
| `Share button` | Công tắc bật/tắt `Share button` + cùng bộ thuộc tính (`Button label`, `Show icon` + `Icon`, `Background color`, `Text color`, `Font size`, `Show border` + `Border color`, `Corner radius`) | Khi tắt, nút chia sẻ ẩn hoàn toàn khỏi trang sản phẩm; khi bật, hiển thị nút chia sẻ với bộ kiểu dáng riêng đã thiết lập. |

## 6. Decisions

| Chủ đề | Quyết định |
|---|---|
| `Global Settings` làm nguồn đồng bộ Design System | Thay vì chỉnh màu/phông rời rạc ở từng mục, `Global Settings` quản lý `Typography`, 6 token `Colors` (kèm `Preset`) và `UI Styling` để đồng bộ nhanh nhiều thành phần cùng lúc. |
| `Sticky preview` theo chế độ & thiết bị | Chỉ áp dụng cho chế độ `On Product page` trên Desktop; tự động tắt cố định trên Mobile (chốt 08/11/2026). |
| 4 quyền thao tác ảnh tải lên | Chuẩn hóa 4 quyền (`Allow zoom`, `Allow rotate`, `Allow move`, `Resize to fit preview area`). |
| `Swatch Tooltip` | Storefront Settings quản lý chế độ hiển thị Tooltip cấp cửa hàng; nội dung Custom Tooltip từng ô được cấu hình riêng trong Campaign Option Set (chốt 08/11/2026). |
| Ràng buộc `Option form location (Developer)` | Khóa nút `Save` nếu chọn chế độ khác `Auto` mà để trống `CSS selector`. |
| Điểm cần hoàn thiện UI & copy Figma trước khi code | (1) Sửa lỗi chính tả nhỏ trên thiết kế Figma: `Seperation style` → `Separation style`, `Sycn store styles` → `Sync store styles`; (2) Bổ sung phần tách rõ cài đặt giữa nút `Preview Personalization` / `Personalize` và nút `Add to cart` trong bảng `CTA button styles` (hiện bản Figma mới thể hiện `Primary button` và `Share button`); (3) Chốt đầy đủ danh sách giá trị của các dropdown `Tooltip type` (`No tooltip` / `Option value` / `Custom`), `Checkmark position`, `Header Position` và `Separation style`. |

## 7. References

- **Tài liệu cùng mảng Settings:** [6.1 Tổng quan Storefront Settings](../overview.md) · [6.1.2 Thiết lập Cart Page](../cart-page/product-spec.md)
- **Mảng hiển thị tương ứng trên Storefront thật:** [6.2.1 Product Page Widget & Live Preview](../../widget/product-page/product-spec.md)
- **Tài liệu nghiên cứu đối chiếu:** [Implementation Audit](research/00-implementation-audit.md) · [Preview Behavior](research/01-preview-behavior.md) · [Widget Appearance](research/02-widget-appearance.md) · [Button Styles](research/03-button-styles-and-cart.md)
- **Tài liệu liên quan:** [Step 3: Setup Option Sets](../../../campaign/step3-option-set/product-spec.md) · [Cài đặt cấp cửa hàng (General Settings)](../../../store-setup/general-settings/product-spec.md) · [FEATURE-MAP.md](../../../../FEATURE-MAP.md)
