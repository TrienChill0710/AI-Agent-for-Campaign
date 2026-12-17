# Ma trận sinh option từ Artwork

Tài liệu thuộc [Scenario](product-spec.md). Các dòng dưới đây kiểm kê toàn bộ element và khả năng đã được xác định trong nguồn sản phẩm. “Option sinh ra” mô tả kết quả nghiệp vụ; không phải enum hoặc schema kỹ thuật đã có sẵn.

Mọi dòng áp dụng [phân loại đầu vào](product-spec.md#51-phân-công-trách-nhiệm-hệ-thống-vs-ai-và-phân-loại-5-trường-hợp-đầu-vào): thiếu tham số thì giữ trống; thiếu định nghĩa/tương tác của capability thì báo phụ thuộc nguồn, không tự bỏ dòng hoặc bịa dữ liệu. [Phụ thuộc tích hợp](working-notes.md) chỉ rõ trách nhiệm từng nguồn. Required của option nội dung, Select Layout, text Initial value, asset default, giới hạn nguồn và thumbnail asset đã có quy tắc tại [spec chính](product-spec.md#53-quy-tắc-khởi-tạo-tham-số-tối-thiểu-và-đặc-thù-các-element); không coi các phần này là câu hỏi mở.

## 1. Dạng khả năng dùng chung

| Dạng | Khi nào sinh | Dữ liệu và liên kết | Tham số cần xác định |
|---|---|---|---|
| Nhập text | Cho phép Buyer đổi nội dung | Chuỗi → thuộc tính content của element; không gồm Prefix/Surfix | Type, Initial value, Placeholder, Capitalization, Max. length, giới hạn dòng, Restrict input/Regex, Required, Allow emojis, Trim text, Add chains to nameplate |
| Chọn tài nguyên | Cho phép chọn asset từ nguồn Seller cấp | Asset reference → thuộc tính tương ứng; giữ Collection/item ID | Type, Values, nhãn/thumbnail từng value, Default value, Required, thứ tự, Custom tooltip, Display font nếu là Text Swatch |
| Upload | Cho phép Buyer cung cấp file | File reference và dữ liệu xử lý đi cùng → đúng đích upload | Type, Button CTA, Initial image nếu hỗ trợ, Required, giới hạn file và kích thước, cấu hình effects nếu có |
| Dữ liệu nhiều trường | Khả năng cần nhiều giá trị phối hợp | Một cụm dữ liệu → cùng khả năng, ví dụ Date + Location | Cấu trúc trường, default, validation từng trường và toàn cụm; không ép thành text rời |
| Danh sách từ | Cho phép Buyer cung cấp words/names | Danh sách có thứ tự → nội dung element | Cách tách từ, chuẩn hóa, trùng lặp, min/max số từ, min/max ký tự/từ, quy tắc generate |
| Select Layout | Page có hơn một Layout | Layout reference → Layout đang chọn của đúng Page | Swatch Option, Required = true; Values là các Layout; Layout mặc định được lưu; thiếu thì chưa chọn, không tự chọn Layout đầu tiên |
| Swatch Option chọn Collection | Khả năng có nhiều Collection được phép | Custom value → Option Conditional của các nhánh; không ghi vào Artwork | Required mặc định true; Type, Values, Option Label, Default value; ánh xạ từng value tới Collection đích |

Các dạng này không tạo thêm quyền cá nhân hóa. Element mới dùng lại dạng phù hợp và cung cấp đủ đầu vào theo [spec Scenario](product-spec.md).

## 2. Textbox và Special Text

Nguồn: [Textbox — Personalize](../../artwork/elements/text/textbox/product-spec.md), [Special Text](../../artwork/elements/text/special-text/product-spec.md).

| Element / khả năng | Điều kiện sinh | Option sinh ra và đích áp dụng | Value / tham số riêng |
|---|---|---|---|
| Textbox — content | `Personalize text` bật | Nhập text → content | Buyer chỉ sửa content; Initial value lấy content Artwork, không gồm Prefix/Surfix; Required mặc định true. Giữ kiểu tương tác nguồn cho phép; nếu chưa cấu hình kiểu hiển thị thì để Seller setup. |
| Textbox — font | Font cá nhân hóa bật và nguồn hợp lệ | Chọn font → font của Textbox | Chỉ font được cấp qua Font Collections; font mặc định của layer được giữ trong lựa chọn theo spec nguồn. Giữ kiểu hiển thị nguồn đã khai báo; chưa chọn kiểu thì để Seller setup, không tự chọn Dropdown. Nhiều Collection tạo Swatch Option chọn Collection và các nhánh riêng của khả năng font. |
| Textbox — color | Text color bật | Chọn màu → text fill color | Chỉ màu trong Color Collections được phép; không sinh công cụ chọn màu tự do chỉ vì tab Design có color picker. Tách Collection theo khả năng color; không bật đồng thời với Text pattern. Dữ liệu xung đột áp lựa chọn sau thay thế lựa chọn trước. |
| Textbox — pattern | Text pattern bật | Chọn pattern → text fill pattern | Chỉ Pattern Collections được phép; tách Collection theo khả năng pattern. Không bật đồng thời với Text color; dữ liệu xung đột áp lựa chọn sau thay thế lựa chọn trước. Thumbnail mỗi Swatch value lấy thumbnail image của asset. |
| Special Text (`Circle`, `Arch`/`Angle`/`Rise`/`Wave`/`Flag`, `Distort`) — content/font/color/pattern | Khả năng tương ứng bật | Như Textbox, mỗi khả năng độc lập | Giữ hiệu ứng thiết kế của Special Text; không biến các thông số hình học (`Effect`, `Curve`, `Circle`, `Distort`) thành option. |

Một Textbox bật content/font/color tạo ba option trước khi tách Collection. Nếu chọn pattern thay color thì tạo content/font/pattern. Với dữ liệu xung đột còn cả color/pattern, sinh đủ bốn option và dùng một fill theo lựa chọn Buyer thực hiện sau. `Personalize text` OFF nhưng font/color/pattern còn bật hợp lệ vẫn sinh các option tương ứng cho chữ cố định.

## 3. Image

Nguồn: [Image Placeholder](../../artwork/elements/image/image-placeholder/product-spec.md) · [Dynamic Image](../../artwork/elements/image/dynamic-image/product-spec.md).

| Element / khả năng | Điều kiện sinh | Option sinh ra và đích áp dụng | Value / tham số riêng |
|---|---|---|---|
| Static Image / Clipart tĩnh | Không có khả năng đang bật | Không sinh | Không suy ra chọn ảnh chỉ vì file có nguồn Clipart Library. |
| Dynamic Image — chọn clipart | Personalize image bật, có Clipart sources hợp lệ | Chọn image → ảnh của element | Một Collection: một option; N Collection: một Custom Swatch Option + N option nhánh. Values là đúng item được phép của từng Collection. |
| Dynamic Image — chưa liên kết hoặc nguồn rỗng | Chưa có đủ nguồn hợp lệ | Giữ capability/đích đã biết, để nguồn và values chưa cấu hình cho Seller setup | Không tự tạo value mẫu hoặc bỏ option; nếu có tham chiếu đã bị xóa thì báo lỗi nguồn thay vì coi như chưa cấu hình. |
| Image Placeholder — upload | Upload image bật | Image Upload → nội dung ảnh của placeholder | Giữ Transform/mask của thiết kế; Button CTA, Initial image và kích thước theo mục 5.5 spec chính. Ảnh test không tự trở thành initial image. |
| Image Placeholder — một effect | Upload bật, Apply effects bật, đúng một effect được Seller chọn | Tự áp effect cho ảnh upload; chỉ sinh Image Upload, không sinh option chọn effect | Effect cố định đi cùng dữ liệu ảnh để Preview/Printfile tái tạo đúng kết quả. |
| Image Placeholder — nhiều effect | Upload bật, Apply effects bật, từ hai effect được Seller chọn | Image Upload + một Swatch Option chọn effect liên kết placeholder | Values là đúng tập effect được phép, không có Original/No effect; Default value là value đầu tiên theo thứ tự danh sách khi sinh option, không lấy default effect khác từ Artwork. Không phải Custom option hoặc Collection. Required theo option nội dung; hiển thị cả trước upload, tuân theo Option Conditional khác. Chưa có ảnh thì chưa xử lý effect; không có cấu hình tham số effect bổ sung. |
| Image Placeholder — Apply tools | Không thuộc luồng mới | Không sinh option chọn tool, không tự áp tool | Cấu hình tool cũ không tạo thêm khả năng trong Scenario mới. |
| Image Placeholder — upload tắt | Upload image tắt | Không sinh Upload hoặc chọn effect | Apply effects OFF và disabled theo nguồn; không cung cấp Apply tools trong luồng mới. |

Spec Option Set cho phép Image Upload cấu hình Min./Max. Image width, không có giới hạn chiều cao; empty hoặc không bật giới hạn là không hạn chế. `Initial image` do Seller cấu hình có giới hạn 5MB; không dùng con số này để tự quy định giới hạn mọi file Buyer upload.

## 4. Vector

Nguồn: [Vector Placeholder](../../artwork/elements/vector/vector-placeholder/product-spec.md) · [Dynamic Vector](../../artwork/elements/vector/dynamic-vector/product-spec.md).

| Element / khả năng | Điều kiện sinh | Option sinh ra và đích áp dụng | Value / tham số riêng |
|---|---|---|---|
| Static Vector | Không có khả năng đang bật | Không sinh | Có Color trong Design không tự mở quyền đổi màu. |
| Dynamic Vector — chọn mẫu | Personalize vector bật, Vector sources hợp lệ | Chọn vector → mẫu của element | Tách Collection như Dynamic Image. Không thay thành upload. |
| Dynamic Vector — color | Single Color, nguồn màu hợp lệ, Allow adjust color bật | Chọn màu → màu đơn sắc của element | Values lấy Color sources được phép. Là khả năng độc lập: chọn mẫu OFF nhưng color ON hợp lệ vẫn sinh option đổi màu cho vector cố định. |
| Dynamic Vector — Full Color | Allow adjust color không khả dụng | Không sinh chọn màu | Chọn mẫu vẫn sinh nếu đang bật. |
| Vector Placeholder — upload | Upload vector bật | Vector Upload → nội dung vector | Không có Vector sources vì file do Buyer cung cấp. Không sao chép Initial image hoặc min/max width của Image Upload sang loại này. |
| Vector Placeholder — color | Single Color, nguồn màu hợp lệ, Allow adjust color bật | Chọn màu → màu đơn sắc của vector | Khi upload và color cùng bật, sinh cả hai khả năng; giữ Color mode của nguồn. Upload OFF nhưng color ON hợp lệ vẫn sinh option màu cho vector cố định. |
| Vector Placeholder — Full Color | Allow adjust color không khả dụng | Không sinh chọn màu | Upload vẫn sinh nếu đang bật. |

Không tự mở thêm chọn màu cho từng thành phần SVG ở Full Color. Giới hạn file vector và pipeline định dạng thuộc spec Vector/Upload; không suy ra từ giới hạn initial image.

## 5. Special Elements

| Element / khả năng | Điều kiện sinh | Option sinh ra và đích áp dụng | Dữ liệu, tham số và nguồn |
|---|---|---|---|
| Star Map — Date and Location | Toggle Date and Location bật | Một cụm Star Map Search gồm Date + Location → bầu trời của element | Date theo ngày; Location là địa điểm/tọa độ, autocomplete tối đa 5 gợi ý; tính bầu trời lúc 00:00 giờ địa phương. Không thêm Time picker. Required mặc định true; dùng Date/Location đã lưu trong Artwork; trường thiếu để trống cho Seller setup, không tự điền ngày hiện tại/New York. Seller edit/custom sau chọn Scenario; ràng buộc ngày lấy từ capability nguồn, giới hạn bổ sung chưa cấu hình giữ trống. |
| Star Map — Style | Toggle Style bật | Select style → theme của element | Values là preset và custom theme Seller tích chọn; giữ các tùy chỉnh của từng theme. Không lấy toàn bộ 15 preset nếu chỉ cho phép một phần. Không sinh Swatch Option Collection cho theme. |
| Star Map — cả hai tắt | Cả hai toggle tắt | Không sinh | Giữ thiết kế tĩnh; không sinh chọn ngày/địa điểm chỉ vì có giá trị Design. |
| QR Code — Link | Personalize link bật | Nhập link/text → dữ liệu mã QR | Không mặc định chỉ cho URL: nguồn cho phép URL hoặc text. Initial value từ Link Artwork. Không tự giới hạn ký tự; không render được thì báo lỗi trước mua, không thay bằng URL mẫu. |
| QR Code — icon/logo | Upload icon/logo bật | Image Upload → icon trung tâm QR | Ảnh clip theo frame Seller đã chọn; không mở quyền đổi frame, dot hoặc corner. Hai toggle độc lập; cả hai bật tạo hai option. Chưa upload thì giữ icon Artwork nếu có, không tự tính là đã thỏa Required; không dùng YOUR LOGO làm Initial image. |
| Word Search — words | Personalize text bật | Nhập danh sách word tags → từ trong puzzle | Tách bằng Space/Enter/dấu phẩy; chữ a–z/A–Z; cập nhật khi tags đổi; không tự đổi thành Text area mất cấu trúc. Gộp từ trùng không phân biệt hoa/thường và thông báo. Giữ Grid/Shape; không xếp vừa thì báo rõ từ lỗi, yêu cầu sửa, không âm thầm bỏ từ. Giới hạn số từ/độ dài lấy từ nguồn; chưa cấu hình giữ trống, không tự thêm mức min/max của Scenario. |
| Word Search — Personalize tắt | Personalize text tắt | Không sinh | Giữ từ Seller tạo trong Design. Không tự sinh chọn shape/font/color vì chúng có trong Design. |
| Crossword — words/names | `Personalize text` bật | Nhập danh sách thẻ từ (`Word Tags Input`) → lưới ô chữ Crossword | Buyer nhập danh sách từ chữ cái (tách bằng `Space`/`Enter`/`,`), tự chuẩn hóa in hoa, hỗ trợ `Latin Extended` khớp chính xác và tự xếp lại lưới khi danh sách hợp lệ thay đổi; giữ toàn bộ thiết lập trình bày ở tab Design (hình dáng, chất liệu ô, điểm Scrabble, viền, bóng đổ). Hỗ trợ `Shared Layer`. |
| Word Cloud — words | `Personalize text` bật | Cặp tùy chọn nhập từ khóa chính (`Enter main word`) và từ khóa phụ (`Enter other words`) → nội dung Word Cloud | `Initial value` lấy từ `Content` đã lưu trong Artwork; Live Preview và Printfile tự sắp lại đám mây từ theo `Word setting`, `Shape`, `Direction`, `Word warp` và bảng màu của Seller. Hỗ trợ `Shared Layer`. |
| Calendar — Date | Công tắc `Date` bật | `1` tùy chọn chọn ngày (`Date Picker`, định dạng `dd/mm/yyyy`) → cập nhật đồng bộ toàn bộ 5 thành phần lịch liên kết (`Weekday`, `Day`, `Month`, `Year`, `Date grid`) | Giữ cố định định dạng hiển thị, `Week start day`, `Checkmark`, `Highlight weekend`, phông và màu theo tab Design. Hỗ trợ `Shared Layer` (tách biệt với `Date and Location` của Star Map). |
| Spotify — Song | Công tắc `Song` bật | `1` tùy chọn tìm và chọn bài hát (`Your song` — tìm theo bài hát/nghệ sĩ) → cập nhật đồng bộ `Track Title`, `Artist Name`, `Song Code` và `Album Artwork` | Không ghi đè `Image Placeholder` nằm trong cùng `Template` (cấu hình tải ảnh riêng trên `Image Placeholder`). Hỗ trợ `Shared Layer`. |
| Moonphase — Date | Công tắc `Date` bật | `1` tùy chọn chọn ngày (`Date Picker`, định dạng `DD/MM/YYYY`) → tính góc pha thiên văn và hiển thị đúng 1 trong 8 pha trăng chuẩn | `Initial value` lấy từ `Date Input` lưu trong Artwork. |
| Moonphase — Style | Công tắc `Style` bật (`>= 2` style được chọn) | `1` tùy chọn chọn phong cách (`Image Swatch` / `Dropdown`) gồm các bộ 8 pha Seller đã tích chọn (kể cả bộ tải riêng qua `Add your moonphase`) | Nếu chỉ chọn `1` style duy nhất thì không cần mở tùy chọn chọn phong cách cho Buyer. Hỗ trợ `Shared Layer`. |
| Map — Location | Công tắc `Location` bật | `1` cụm tìm địa điểm (`Enter location`, gợi ý tối đa 5 địa điểm + kéo căn/phóng thu) cho mỗi vùng bản đồ (đơn hoặc đa mảnh) | `Initial value` lấy từ `Location` và mức zoom lưu trong Artwork; không lấy dữ liệu thử ở `Buyer preview`. |
| Map — Style | Công tắc `Style` bật | `1` tùy chọn chọn phong cách bản đồ (`Select style` — Swatch/Dropdown) gồm các mẫu mặc định và `Mapbox style URL` Seller đã tích chọn | Luôn giữ tối thiểu `1` style khi bật; hỗ trợ `Shared Layer`. |

Nguồn: [Star Map](../../artwork/elements/starmap/product-spec.md), [QR Code](../../artwork/elements/qr-code/product-spec.md), [Word Search](../../artwork/elements/word-search/product-spec.md), [Crossword](../../artwork/elements/crossword/product-spec.md), [Word Cloud](../../artwork/elements/word-cloud/product-spec.md), [Calendar](../../artwork/elements/calendar/product-spec.md), [Spotify](../../artwork/elements/spotify/product-spec.md), [Moonphase](../../artwork/elements/moonphase/product-spec.md), [Map](../../artwork/elements/map/product-spec.md), [tổng quan Elements](../../artwork/elements/overview.md), [Buyer Widget](../../storefront/widget/product-page/product-spec.md).

## 6. Cấu trúc và element mở rộng

| Đối tượng | Quy tắc |
|---|---|
| Page / Layout | Select layout riêng cho mỗi Page có nhiều Layout; Page có một Layout không sinh selector. |
| Shared Layer | Một bộ option cho các khả năng dùng chung, có thể gồm nhiều option và nhánh Collection; không phải một option duy nhất cho cả Shared Layer. |
| Group Artwork | Cung cấp ngữ cảnh cho AI tạo Group; không tự sinh một Customize Option hoặc Swatch Option nhân vật. |
| Character / Object | Xét các element cá nhân hóa bên trong theo nguồn; không tự sinh option chọn asset Character. Không suy ra quan hệ shared từ Character. |
| Mask / layer tĩnh | Không sinh option chỉ từ sự tồn tại của đối tượng. |
| Quote | Phân loại ý nghĩa phục vụ Option Label/Group/Option Order; kiểu option theo element thực tế. |
| Plugin / element mới | Cung cấp đủ khả năng theo bảng đầu vào chung, dùng lại dạng tương tác tương ứng. Không phụ thuộc tên loại element hoặc quyền AI tự tạo field. Contract kỹ thuật thuộc [Personalization Plugins](../../artwork/personalization-plugins/product-spec.md). |

## 7. Checklist khi bổ sung một khả năng

- Có dữ liệu đầu vào, điều kiện bật và đích áp dụng rõ ràng.
- Có loại dữ liệu, đích và tương tác được hỗ trợ; khai báo validation thuộc capability. Tham số setup chưa có được giữ trống, không phải lý do để tự thêm default.
- Có cách khai báo nguồn lựa chọn, default và quan hệ Collection khi sử dụng.
- Dùng lại nguyên tắc Page/Layout/Shared Layer/Group và Option Conditional.
- AI nhận được thông tin ngữ nghĩa nhưng không có quyền sửa dữ liệu nguồn hoặc tham số.
- Giá trị Buyer có thể áp nhất quán vào Preview và dữ liệu Order/Printfile.
- Có ít nhất một ví dụ khả năng bật, một ví dụ tắt và một ví dụ dữ liệu không hợp lệ.
