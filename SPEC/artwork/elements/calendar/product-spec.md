# Đặc tả sản phẩm — Calendar

- **Tính năng:** Calendar (`3.8.9` trong [FEATURE-MAP.md](../../../../FEATURE-MAP.md))
- **Đối tượng sử dụng:** Seller (thiết kế bố cục lịch và cấu hình ngày mặc định) · Buyer (chọn ngày kỷ niệm để cập nhật toàn bộ lịch trên Storefront)
- **Trạng thái:** `ready-for-dev`
- **Cập nhật:** 2026-12-05
- **Thiết kế Figma:** [Create Artwork — Calendar](https://www.figma.com/design/vcGwy2vzC6VpcVLoghRrOE/Create-Artwork?node-id=9388-91055&m=dev)

## 1. Overview

Calendar là công cụ tạo lịch kỷ niệm tương tác trong Artwork Editor, giúp Seller biến một mốc ngày quan trọng thành điểm nhấn thẩm mỹ trên tranh, thiệp, cốc hay móc khóa. Seller có thể chèn nhanh khối lịch mặc định, chọn từ kho mẫu bố cục dựng sẵn hoặc tự lắp ghép từng thành phần ngày, tháng, năm, thứ và lưới lịch theo ý muốn; trên Storefront, Buyer chỉ cần chọn 1 ngày kỷ niệm duy nhất là toàn bộ thiết kế lịch tự tính và cập nhật đồng bộ.

**Phạm vi triển khai:**
- [x] Thêm khối lịch mặc định, chọn rời 5 thành phần lắp ghép (thứ, ngày, tháng, năm, lưới lịch tháng) hoặc chèn nhanh 14 mẫu bố cục lịch dựng sẵn.
- [x] Tùy chỉnh định dạng hiển thị, phông chữ và màu đơn sắc riêng cho từng thành phần thứ, ngày, tháng, năm theo mốc ngày chung.
- [x] Tùy chỉnh lưới lịch tháng gồm ngày đầu tuần, kiểu chữ tiêu đề và số ngày, dấu đánh dấu ngày kỷ niệm (mẫu sẵn hoặc tự tải biểu tượng) và tô nổi ngày cuối tuần.
- [x] Tách nhóm mẫu dựng sẵn để chỉnh sửa độc lập từng thành phần con và đồng bộ nhiều biến thể bố cục qua `Shared Layer`.
- [x] Mở cấu hình cá nhân hóa chọn ngày cho Buyer trên Storefront kèm kiểm thử trực tiếp trên Canvas để cập nhật đồng bộ toàn bộ thiết kế lịch.

## 2. Context & Usecases

Lịch kỷ niệm POD (tranh treo tường, thiệp cưới, cốc, móc khóa, ornament) có hàng loạt biến thể trình bày trên Etsy và Pinterest: lịch tháng khoanh trái tim ngày cưới, phóng to số tháng cạnh tiêu đề, tách riêng thứ/ngày/năm phối phông tương phản, hoặc dải tuần tối giản. Nếu dùng chữ hay ảnh tĩnh, Buyer không thể đổi sang ngày kỷ niệm của họ trên Storefront.

Các tình huống sử dụng chính:
- **Dựng nhanh từ mẫu dựng sẵn rồi tách lớp tinh chỉnh:** Seller chọn một mẫu bố cục lịch yêu thích, chèn thành nhóm lên Canvas rồi tách nhóm để chỉnh riêng phông chữ, cỡ chữ hoặc vị trí của tháng, năm và lưới lịch.
- **Tự phối bố cục từ 5 thành phần rời:** Seller ghép tháng kiểu chữ số La Mã, năm rút gọn hai số, ngày kèm hậu tố thứ tự cùng lưới lịch tháng để tạo áp phích hoặc thiệp kỷ niệm riêng.
- **Đánh dấu ngày kỷ niệm và cuối tuần trên lưới lịch:** Seller đổi ngày đầu tuần sang Chủ nhật, chọn hình trái tim (hoặc tải biểu tượng riêng) đánh dấu ngày cưới, chỉnh độ lớn dấu và tô màu tương phản cho hai ngày cuối tuần.

## 3. Expected Results

Sau khi sử dụng Calendar, Seller có được:
- **Tạo được lịch kỷ niệm với đa dạng phong cách, ý tưởng cá nhân hóa:**
  - **Lịch đánh dấu ngày đặc biệt:** lưới lịch tháng khoanh hình trái tim, hình tròn hoặc biểu tượng tự tải đúng ngày cưới, ngày sinh.
  - **Áp phích typography nổi bật:** phóng to số tháng, chữ số La Mã hoặc năm rút gọn cạnh lưới ngày.
  - **Bố cục lắp ghép tự do:** tách riêng thứ, ngày, tháng, năm và lưới lịch với phông chữ và màu sắc tương phản nhau.
  - **Dải lịch tối giản theo chủ đề:** phong cách biên lai, máy đánh chữ, lịch bàn cổ điển hoặc tô nổi màu riêng cho ngày cuối tuần.
- **Bắt đầu nhanh hơn từ kho mẫu của MakeIt:** sử dụng ngay 14 mẫu bố cục lịch được tổng hợp từ những thiết kế đẹp trên Pinterest, Etsy và các cửa hàng cá nhân hóa, có thể tách nhóm để chỉnh sâu từng khối ngày, tháng, năm và lưới lịch.
- **Mở trải nghiệm chọn ngày gọn nhẹ cho Buyer trên Storefront:** Buyer chỉ cần chọn 1 mốc ngày để cập nhật đồng bộ toàn bộ các thành phần lịch trên Live Preview và xuất chuẩn sang Printfile.

## 4. Userflows

### 4.1 Mở công cụ lịch (`Calendar`) và thêm các thành phần đơn

| Bước 1: Chọn công cụ lịch (`Calendar`) | Bước 2: Panel mẫu và thành phần rời | Bước 3: Thêm tháng (`Month`) & đổi định dạng (`Style`) |
|---|---|---|
| ![Left Toolbar More mở danh mục Element chứa Calendar](images/01-entry-point-calendar-tool.png) | ![Panel Calendar với CTA Add a Calendar, 5 Element và lưới Template](images/02-calendar-left-drawer-elements-templates.png) | ![Thành phần Month trên Canvas với dropdown Style gồm 5 định dạng](images/03-add-month-styles-dropdown.png) |
| Mở mục phần tử (`Element`) trên thanh công cụ bên trái và chọn lịch (`Calendar`). | Panel trái cung cấp nút thêm nhanh (`Add a Calendar`), 5 thành phần lắp ghép (`Weekday`, `Day`, `Month`, `Year`, `Date grid`) và lưới 14 mẫu bố cục (`Template`). | Chèn khối tháng (`Month`) lên Canvas và đổi định dạng hiển thị (`Style`) giữa tên đầy đủ, viết tắt, số, số đệm `0` hoặc chữ số La Mã. |

| Thêm năm (`Year`) & chọn định dạng | Thêm thứ (`Weekday`) & chọn định dạng | Thêm ngày (`Day`) & chọn định dạng |
|---|---|---|
| ![Thành phần Year với dropdown Style Full year và Short year](images/04-add-year-short-style.png) | ![Thành phần Weekday với dropdown Style Full name, Short name và Initial](images/05-add-weekday-styles-dropdown.png) | ![Thành phần Day với dropdown Style Number, Padded number và Ordinal](images/06-add-day-styles-dropdown.png) |
| Chèn khối năm (`Year`) và chuyển đổi kiểu hiển thị (`Style`) giữa năm đầy đủ (`2026`) hoặc rút gọn (`26`), sau đó chỉnh phông và màu đơn sắc (`Solid`). | Chèn khối thứ (`Weekday`) tự tính theo ngày mốc (`Calendar Input`) với 3 kiểu tên đầy đủ, viết tắt hoặc chữ cái đầu. | Chèn khối ngày (`Day`) với 3 kiểu số thường (`8`), số đệm (`08`) hoặc số thứ tự (`8th`). |

### 4.2 Dùng mẫu bố cục (`Template`) và tách nhóm (`Ungroup`) để chỉnh từng phần

| Bước 1: Chèn mẫu bố cục thành nhóm (`Group`) | Bước 2: Tách nhóm (`Ungroup`) để chỉnh từng thành phần |
|---|---|
| ![Chọn Template chèn Group lịch lên Canvas với nút Ungroup trên Floating Toolbar](images/07-add-template-group-and-ungroup.png) | ![Sau khi Ungroup, Seller chọn và chỉnh riêng từng thành phần lịch](images/08-ungroup-template-edit-element.png) |
| Chọn một mẫu trong lưới (`Template`) sẽ chèn cả bố cục thành một nhóm (`Group`) dùng chung ngày mốc (`Calendar Input`) và hỗ trợ đồng bộ nhiều biến thể qua `Shared Layer`. | Bấm tách nhóm (`Ungroup`) để chỉnh độc lập vị trí, định dạng, phông chữ và màu sắc của từng khối con; sau khi tách, toàn bộ vẫn tự đồng bộ theo cùng một mốc ngày. |

### 4.3 Tùy chỉnh lưới lịch tháng (`Date grid`)

| Bước 1: Đổi ngày đầu tuần (`Week start day`) | Bước 2: Chọn hoặc tải dấu đánh dấu (`Checkmark`) |
|---|---|
| ![Date grid chỉnh Week start day giữa Monday và Sunday](images/09-date-grid-week-start-day.png) | ![Bảng Choose checkmark mở ra khi chọn hình đánh dấu ngày kỷ niệm](images/10-date-grid-checkmark-picker.png) |
| Chuyển thứ tự 7 cột của lưới lịch (`Date grid`) bắt đầu từ thứ Hai (`Monday`) hoặc Chủ nhật (`Sunday`); vị trí các ngày trong tháng tự căn chỉnh lại tương ứng. | Chọn hình khoanh ngày kỷ niệm trong bảng mẫu (`Choose checkmark`) hoặc tải biểu tượng riêng (`Upload checkmark`), sau đó chỉnh màu đơn sắc và kích thước dấu (`Size`). |

| Bước 3: Tô nổi cuối tuần (`Highlight weekend`) | Bước 4: Đổi phông và màu chữ (`Date text` / `Week text`) |
|---|---|---|
| ![Mở mục Highlight weekend chọn các ngày cuối tuần và màu Solid](images/11-date-grid-highlight-weekend.png) | ![Mở bảng Fonts để đổi phông chữ cho Date text hoặc Week text](images/12-date-grid-typography-and-color.png) |
| Bấm `+` ở mục tô nổi cuối tuần (`Highlight weekend`) để tích chọn nhiều ngày trong tuần (mặc định thứ Bảy, Chủ nhật) và chọn màu đơn sắc làm nổi bật cột ngày đó. | Số ngày (`Date text`) và tiêu đề thứ (`Week text`) có bộ chọn phông (`Fonts`), tải phông riêng (`Upload font`), cỡ chữ và màu đơn sắc độc lập nhau. |

### 4.4 Cấu hình cá nhân hóa (`Personalize`) và khung xem trước (`Buyer preview`)

| Bước 1: Bật chọn ngày (`Date`) & mở xem trước | Bước 2: Thử chọn ngày trên lịch (`Buyer preview`) |
|---|---|
| ![Tab Personalize với công tắc Date đang bật và thẻ Buyer preview bên cạnh Canvas](images/13-personalize-tab-buyer-preview.png) | ![Date Picker mở ra trong Buyer preview để kiểm tra lịch cập nhật đồng bộ](images/14-buyer-preview-date-picker.png) |
| Quyền chọn ngày (`Date`) mặc định bật sẵn và mở khung xem trước (`Buyer preview`) nối trực tiếp với khối lịch đang chọn. | Chọn ngày mới trên lịch của khung xem trước (`Buyer preview`) sẽ tự tính và cập nhật đồng bộ toàn bộ thứ, ngày, tháng, năm và vị trí dấu đánh dấu trên lưới mà không ghi đè thiết kế gốc. |

## 5. Business Rules & Data

### 5.1 Danh mục thành phần (`Element`) và các định dạng `Style`

Mỗi thành phần lịch được thiết kế độc lập về vị trí, kích thước và kiểu chữ nhưng liên kết logic theo ngày chuẩn dương lịch (tính đúng số ngày trong tháng `28`/`29`/`30`/`31` theo năm nhuận và thứ tương ứng trong tuần):

| Thành phần | Vai trò | Danh sách `Style` trong tab `Design` (kèm ví dụ hiển thị với ngày `08/09/2026`) |
|---|---|---|
| **`Weekday`** | Hiển thị thứ trong tuần của ngày được chọn | `Full name` (`Tuesday`) · `Short name` (`Tue`) · `Initial` (`T`) |
| **`Day`** | Hiển thị số ngày trong tháng của ngày được chọn | `Number` (`8`) · `Padded number` (`08`) · `Ordinal` (`8th`) |
| **`Month`** | Hiển thị tháng của ngày được chọn | `Full name` (`September`) · `Short name` (`Sep`) · `Number` (`9`) · `Padded number` (`09`) · `Roman numeral` (`IX`) |
| **`Year`** | Hiển thị năm của ngày được chọn | `Full year` (`2026`) · `Short year` (`26`) |
| **`Date grid`** | Hiển thị bảng lưới tất cả ngày trong tháng chứa ngày được chọn, kèm hàng tiêu đề thứ và dấu `Checkmark` | Không dùng dropdown `Style`; cấu hình trực tiếp qua `Week start day`, `Date text`, `Week text`, `Checkmark` và `Highlight weekend` |

- **Kho `Template` (`14` mẫu bố cục):** gồm các mẫu phối hợp sẵn nhiều thành phần lịch (như `Ticket typewriter`, `Big month number`, `Script holiday`, `Bold poster`, `Side month`, `Planner table`, `Editorial year`, `Retro summer`, `Special day`, `Week strip`, `Handwritten circle`, `Our date`, `Mono receipt`, `Classic serif`). Khi bấm chọn, hệ thống chèn mẫu vào Canvas dưới dạng `Group`; sau khi `Ungroup`, từng thành phần con tiếp tục đồng bộ theo mốc ngày chung.

### 5.2 Quy tắc cài đặt `Tab: Design`

- **Mốc ngày mặc định (`Calendar Input`):** nhận giá trị ngày theo định dạng `dd/mm/yyyy` (mẫu mặc định `08/09/2026`). Thay đổi `Calendar Input` trên một thành phần cập nhật tức thì dữ liệu hiển thị (tháng, năm, thứ, ngày, bố cục lưới và ô đặt `Checkmark`) cho thiết kế lịch đó.
- **`Week start day` (`Date grid`):** hỗ trợ `Monday` (mặc định) và `Sunday`. Thay đổi lựa chọn làm xoay lại thứ tự 7 cột thứ trong tuần và tự động căn chỉnh lại vị trí các ngày trong tháng trên lưới.
- **`Date text` & `Week text` (`Date grid`) và `Text style` (thành phần đơn):**
  - Bảng `Fonts` hỗ trợ tìm kiếm, lọc nhanh (`Serif`, `Sans Serif`, `Handwritten`), mở rộng từng họ phông chữ để chọn độ đậm (`Regular`, `Bold`, ...), và nút `Upload font` (nhận `.ttf`, `.otf`, tối đa `10 MB`/tệp, đồng bộ Asset Libraries).
  - Cỡ chữ hỗ trợ hai chế độ: tự co giãn theo khung (`Auto`) hoặc nhập thủ công; đi kèm căn lề (`Left`, `Center`, `Right`) và ô chọn màu `Solid` (mặc định `#000000`, mở bảng `Choose color`; chưa hỗ trợ `Gradient`).
- **`Checkmark` (`Date grid`):**
  - Có thể thu gọn hoặc mở rộng bằng nút `-`/`+`.
  - Mặc định dùng hình `Circle`, màu `Solid` `#000000`, kích thước `30%` (thanh trượt `0%`–`100%`).
  - Bảng `Choose checkmark` gồm 3 nhóm: `Uploaded patterns`, `Recently used`, `All patterns` và nút `Upload checkmark` ở đáy (áp dụng chuẩn tệp đồ họa của Asset Libraries: `SVG`, `PNG`, `JPG`, `WebP`, tối đa `20 MB`/tệp).
- **`Highlight weekend` (`Date grid`):**
  - Mặc định thu gọn (`+`). Khi mở, dropdown cho phép tích chọn nhiều thứ từ `Monday` đến `Sunday` (mặc định `Saturday, Sunday`) và áp dụng màu `Solid` (mặc định `#EB2F96`) lên các cột/ô ngày thuộc những thứ đã chọn.
- **Floating Toolbar & `Shared Layer`:** thành phần đơn hiển thị `Create share layer`, `Fit to layout`, `Duplicate`, `Delete`, `More`; nhóm `Template` chưa tách hiển thị `Create multiple share layer` và `Ungroup`. Khi liên kết `Shared Layer` giữa nhiều Layout trong cùng Page, thiết lập cá nhân hóa và ngày Buyer đang chọn được giữ nguyên khi chuyển Layout.

### 5.3 Cấu hình `Tab: Personalize` và ánh xạ sang Option cho Buyer

- **Một công tắc `Date` dùng chung cho toàn bộ lịch:** `Tab: Personalize` không tách công tắc riêng cho `Style`, `Week start day`, `Checkmark`, `Highlight weekend`, phông chữ hay màu sắc; các thuộc tính này giữ cố định theo thiết kế Seller đã chốt ở tab `Design`.

| Cài đặt trong `Tab: Personalize` | Điều kiện & Trạng thái mặc định | Tùy chọn tương ứng sinh ra cho Buyer trên Storefront |
|---|---|---|
| **`Date`** (`Buyers can choose their own date to display on artwork`) | Luôn khả dụng; mặc định bật (`ON`) | Tạo `1` tùy chọn chọn ngày (`Date Picker` định dạng `dd/mm/yyyy` kèm lịch chọn tháng, năm, ngày). Khi tắt (`OFF`), toàn bộ lịch hiển thị tĩnh theo `Calendar Input` và không sinh tùy chọn cho Buyer. |

- **Đồng bộ trên Storefront & Printfile:** khi Buyer chọn ngày kỷ niệm mới qua `Date Picker`, toàn bộ các thành phần `Weekday`, `Day`, `Month`, `Year` và `Date grid` thuộc lịch đó cập nhật đồng bộ theo thời gian thực trên Live Preview, lưu giá trị ngày vào đơn hàng và dựng đúng tháng/năm/dấu đánh dấu khi xuất Printfile.
- **Chuẩn hóa nhãn giao diện khi triển khai:** Dùng nhãn `Element` trên Left Toolbar (thay cho nhãn cũ `More` trên mockup), đồng bộ đúng tiêu đề panel theo thành phần đang chọn (`Month`, `Year`, `Day`, `Weekday`, `Date grid` thay vì lặp nhãn `Weekday`), và giữ đồng bộ trạng thái đóng/mở của `Date text` và `Week text` trên `Date grid`.

## 6. Decisions

| Chủ đề | Quyết định |
|---|---|
| Kiến trúc lắp ghép & `Template` | Kết hợp nút `Add a Calendar`, 5 thành phần rời (`Weekday`, `Day`, `Month`, `Year`, `Date grid`) và `14` `Template` chèn dạng `Group` hỗ trợ `Ungroup` để chỉnh chi tiết từng phần. |
| Vị trí điều khiển Left Panel và Right Panel | Left Panel chỉ dùng để thêm thành phần hoặc chọn `Template`; toàn bộ thiết lập `Design` và `Personalize` đặt thống nhất tại Right Property Panel. |
| Chọn `Font` và màu `Solid` | Gộp họ chữ và độ đậm vào một bảng `Fonts` thống nhất có `Upload font`; toàn bộ chữ, `Checkmark` và `Highlight weekend` chỉ dùng màu `Solid`. |
| Bảng chọn `Choose checkmark` | Dùng bảng nổi 3 khu vực (`Uploaded patterns`, `Recently used`, `All patterns`) kèm nút `Upload checkmark` để Seller tự tải hình đánh dấu riêng. |
| Cá nhân hóa bằng một công tắc `Date` | Dùng duy nhất công tắc `Date` ở tab `Personalize` để Buyer chọn một ngày kỷ niệm và cập nhật đồng bộ toàn bộ các thành phần lịch liên kết. |

## 7. References

- **Tài liệu cùng phân hệ:** [SPEC/artwork/elements/overview.md](../overview.md) · [SPEC/artwork/overview.md](../../overview.md)
- **Tài liệu nền tảng:** [FEATURE-MAP.md](../../../../FEATURE-MAP.md) · [CONTEXT.md](../../../../CONTEXT.md) · [DOMAIN-MODEL.md](../../../../DOMAIN-MODEL.md)
