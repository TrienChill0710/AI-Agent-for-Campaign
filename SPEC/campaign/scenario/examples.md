# Ví dụ kiểm chứng Scenario

Thuộc [spec Scenario](product-spec.md). Các tên/định danh dưới đây là dữ liệu minh họa để đối chiếu, không phải Artwork mẫu bắt buộc hoặc enum kỹ thuật.

Các ví dụ này xác định số option, liên kết, Group, Option Conditional và các tham số trong [spec chính](product-spec.md). Phân biệt thiếu cấu hình với capability chưa hỗ trợ theo mục 4.2; [phụ thuộc nguồn](working-notes.md) không phải nơi lấy thêm default. Mỗi ví dụ có tương tác/capability đã được hỗ trợ, trừ khi đầu vào nêu rõ trường hợp chưa hỗ trợ.

## 1. Một Textbox có nhiều khả năng

**Đầu vào:** Page Front có một Layout. Textbox Name không shared, bật content/font/color, không bật pattern; mỗi khả năng chọn tài nguyên có một Collection hợp lệ. Content mặc định là Alex; color mặc định là Red hợp lệ trong Color Collection.

**Kết quả:**

| Option | Dữ liệu | Đích |
|---|---|---|
| Name content | Text content | Content của Name, không gồm Prefix/Surfix |
| Name font | Font reference từ Font Collection cho phép | Font của Name |
| Name color | Color reference từ Color Collection cho phép | Text color của Name |

- Có ba option; không sinh Select Layout hoặc Swatch Option chọn Collection. Option content mặc định Required, Initial value = Alex; option color lấy default Red của Artwork.
- Thumbnail của từng Swatch value chọn asset là thumbnail image của đúng asset nguồn.
- Nếu dùng pattern thay color, tạo content/font/pattern. Curve Text không sinh pattern.
- AI không thêm chọn font weight, stroke hoặc shadow chỉ vì các thuộc tính đó có trong Design.

**Dữ liệu xung đột:** Nếu Artwork cũ còn bật cả color và pattern, sinh thêm Name pattern → text fill pattern, thành bốn option. Buyer chọn Pattern P → fill dùng P; chọn Red → fill dùng Red và P không còn hiệu lực; chọn Pattern Q → fill dùng Q. Preview và Printfile cùng phản ánh fill cuối. Artwork phải chặn tạo mới trạng thái bật đồng thời này.

## 2. Shared Layer có nhiều thành viên

**Đầu vào:** Page Front có Layout One và Two. Liên kết shared S có hai layer thành viên trong One và một thành viên trong Two. Personalize Settings chung bật content/font/color, mỗi nguồn chọn có một Collection. Các layer thành viên đang nằm trong Group Artwork.

**Kết quả:**

- Một Select layout của Front và ba option content/font/color dùng chung cho S: tổng bốn option.
- Không tạo chín option theo ba layer hoặc sáu option theo hai Layout.
- Ba option shared nằm ngoài Group; không có bản sao hoặc tham chiếu trong Group nguồn.
- Không cần Option Conditional theo Layout cho S vì S có ở mọi Layout của Front.
- Đổi giá trị một option áp cho mọi thành viên S trong Layout hiện tại và giữ cùng giá trị khi đổi Layout.

**Biến thể:** thêm Layout Three không có thành viên S. Ba option shared chỉ hiện khi Layout là One hoặc Two; vẫn chỉ có một bộ option shared.

## 3. Nhân vật riêng có hai Collection

**Đầu vào:** Page Front có One và Two. Nhân vật B chỉ có ở Two, gồm Textbox B-name bật content và Dynamic Image B-shirt bật chọn ảnh. B-shirt dùng Hè = {h1, h2}, Đông = {d1, d2}; không shared. Một Group B chứa cả hai nguồn.

| Option | Nguồn / đích | Option Conditional |
|---|---|---|
| Select layout Front | Layout của Front | Không phụ thuộc |
| B-name | Content của Textbox B-name | Layout Front = Two |
| B-season | Custom Swatch Option Hè/Đông | Layout Front = Two |
| B-shirt Hè | {h1, h2} → ảnh B-shirt | Layout Front = Two AND B-season = Hè |
| B-shirt Đông | {d1, d2} → ảnh B-shirt | Layout Front = Two AND B-season = Đông |

- Có năm option trong bộ quản lý; Buyer chỉ thấy một nhánh shirt tại một thời điểm có lựa chọn season hợp lệ.
- Group B chứa bốn option riêng; Select layout ở ngoài. Swatch Option B-season đứng trước hai nhánh shirt. Hai nhánh ghi vào cùng B-shirt.
- Chọn h2 → đổi Đông chọn d1 → quay lại Hè: khôi phục h2.
- Nhập tên Lan ở Two → chuyển One → quay lại Two: khôi phục Lan.
- Nếu mua One, không đưa B-name hoặc B-shirt vào Order/Printfile. B-season không đưa vào Order/Printfile ở mọi Layout.
- Select Layout Front là Swatch Option, Required = true. B-name là option nội dung, Required mặc định true; khi Layout One làm B-name ẩn thì bỏ qua Required. B-season là Custom Swatch Option chọn Collection, Required mặc định true; khi B-season bị ẩn thì bỏ qua Required. Default chỉ lấy Layout được lưu; không có thì chưa chọn. Collection lấy nhánh chứa asset default hợp lệ; không có asset default thì Collection và item đều chưa chọn để Seller setup.

## 4. Group lồng nhau và Quote

**Đầu vào:** cây Group Gia đình → Bố/Mẹ → Tóc/Áo; có các option riêng của Bố và Mẹ. Quote là Dynamic Image dùng chung các Layout, chỉ cho phép một Collection. Một option shared khác nằm trong Group Tóc của Bố.

**Kết quả:**

- Tạo Group Bố và Group Mẹ, không tạo Group Gia đình/Tóc/Áo.
- Option shared tách khỏi Group; không tham chiếu ngược trong Group Bố.
- Buyer thấy danh sách phẳng theo Option Order; không tiêu đề Group/accordion.
- Quote sinh chọn ảnh, không sinh Text input. Nếu Quote tắt cá nhân hóa thì không có option Quote.
- Với cấu trúc không có phụ thuộc bổ sung, có thể dùng Layout → Quote → các option nhân vật hoặc Quote → Layout → các option nhân vật.
- Nếu Quote chỉ xuất hiện ở một Layout thì không áp biến thể đặt Quote trước Swatch Option Layout đang điều khiển nó.

## 5. Swatch Option chung của AI

**Đầu vào:** một nhân vật có Hair và Shirt, đều bật chọn ảnh; mỗi khả năng có Collection Hè và Đông. Ngữ cảnh hình ảnh/tài nguyên thể hiện hai phong cách tương ứng. Các nhánh có cùng phạm vi Layout.

**Kết quả hợp lệ khi AI đề xuất Swatch Option chung:**

- Một Custom option Style với values Hè/Đông.
- Style = Hè điều khiển Hair-Hè và Shirt-Hè; Style = Đông điều khiển Hair-Đông và Shirt-Đông.
- Giữ bốn option nhánh với đúng tập item, đúng đích Hair/Shirt. Không gộp hai element thành một khả năng hoặc Shared Layer.
- Swatch Option chung đứng trước cả hai tập nhánh; không giữ Swatch Option Collection riêng cạnh tranh với nó.
- Option Conditional theo Layout vẫn phải thỏa đồng thời.

**Collection không đối xứng:** Hair có Hè/Đông, Shirt chỉ có Hè. AI phải giữ Swatch Option Collection riêng cho Hair và Shirt, không tạo Swatch Option chung. Không tự ẩn Shirt hoặc dùng lại áo Hè khi chọn Đông.

## 6. Nhiều Page

**Đầu vào:** Front có Layout F1/F2; Back có B1/B2. Một layer X chỉ ở F2, một layer Y chỉ ở B1; không shared với nhau.

**Kết quả:**

- Hai Select layout riêng: Front và Back.
- X phụ thuộc Select layout Front = F2; Y phụ thuộc Select layout Back = B1.
- Đổi Front không đổi lựa chọn Layout hoặc dữ liệu của Back.
- Order/Printfile dùng dữ liệu có hiệu lực của Layout đã chọn trên từng Page.
- Hai layer tên giống nhau ở hai Page vẫn độc lập; không gộp theo tên.

## 7. Các khả năng đặc thù

| Đầu vào | Kết quả cần có | Kết quả không hợp lệ |
|---|---|---|
| Star Map Date and Location ON, Style OFF | Một cụm Star Map Search, có Date + Location, đúng layer | Hai text tùy ý không có liên kết tọa độ/ngày hoặc thêm Time picker |
| Star Map cả hai ON, Style chỉ cho Dark và custom A | Star Map Search + Select style với đúng Dark/custom A | Lấy toàn bộ preset hoặc bỏ cấu hình custom A |
| QR chỉ bật Upload icon/logo | Một Image Upload tới icon, giữ frame Design | Tạo Link hoặc cho Buyer đổi frame/dot/corner |
| Word Search Personalize text ON | Word tags, đúng quy tắc tách từ và dữ liệu danh sách | Text area không bảo toàn cấu trúc từ hoặc thêm chọn shape chưa được cấp |
| Vector Placeholder Single Color, upload và color ON, một Color Collection | Vector Upload và chọn màu, đúng placeholder | Chọn Vector Library hoặc tạo min/max image width cho Vector Upload |
| Group/Mask/Character không có khả năng cá nhân hóa bên trong | Không tạo option từ chính đối tượng | Tự tạo Swatch Option nhân vật hoặc chọn Character asset |

## 8. Image Placeholder sinh option theo số effect

Cùng một placeholder không shared, một Page có một Layout; Upload image đang bật:

| Apply effects / tập Seller chọn | Option được sinh | Kết quả |
|---|---|---|
| OFF | Một Image Upload | Không có option chọn effect, không áp effect |
| ON, chỉ Watercolor | Một Image Upload | Tự áp Watercolor khi Buyer upload; không có option chọn effect |
| ON, Watercolor và Pencil drawing | Image Upload + một Swatch Option chọn effect | Hai value theo thứ tự Watercolor, Pencil drawing; default Watercolor, option effect liên kết đúng placeholder và mặc định Required |

- Tắt Upload image thì không sinh cả Upload lẫn chọn effect.
- Hai effect được Seller chọn là hai lựa chọn cho Buyer, không phải yêu cầu tự áp kết hợp cả hai.
- Không sinh option chọn tool hoặc tự chạy Remove background/Face cut-out từ cấu hình cũ.
- Với Shared Layer có tập hai effect trên nhiều Layout, vẫn chỉ một Image Upload và một Swatch Option chọn effect dùng chung; giữ Option Conditional theo các Layout có thành viên.
- Effect được chọn hoặc effect tự áp phải đi cùng dữ liệu ảnh có hiệu lực để Preview và Printfile nhất quán. Không có value Original/No effect.
- Nếu Artwork lưu default Pencil drawing nhưng danh sách khi sinh là Watercolor rồi Pencil drawing, Default value vẫn là Watercolor. Khi thứ tự nguồn là Pencil drawing rồi Watercolor, option mới sinh có default Pencil drawing; không dùng quy tắc default asset để ghi đè ngoại lệ này.
- Khi Apply effects OFF, không áp effect; đây là cấu hình của Seller, không phải value No effect cho Buyer trong Swatch Option.
- Trước upload, nếu không bị ẩn bởi Option Conditional khác: với Watercolor và Pencil drawing, Swatch Option đã hiển thị và chọn Watercolor; Buyer có thể chọn Pencil drawing dù chưa có ảnh. Chưa chạy xử lý effect; sau khi upload ảnh hợp lệ, áp Pencil drawing lên ảnh đó.
- Với chỉ Watercolor, trước và sau upload đều không có Swatch Option chọn effect; ảnh upload được tự áp Watercolor. Apply effects OFF cũng không có option chọn effect dù đã upload ảnh.
- Không có trường chỉnh tham số effect như độ mạnh cho Seller hoặc Buyer; không sinh thêm option tham số này.
- Nếu Option Conditional của Layout ẩn placeholder và các option tương ứng, Swatch Option effect vẫn bị ẩn theo quy tắc đó; hiển thị trước upload không ghi đè Option Conditional.

## 9. Option Conditional ẩn input và trả về mặc định

**Đầu vào:** Layout hiện tại có Textbox Name, content mặc định Alex. Buyer nhập Lan. Một Custom Swatch Option điều khiển việc hiển thị option Name.

- Khi Option Conditional không thỏa: input Name biến mất, bỏ qua Required; content của Name trở về Alex. Giá trị Lan không tiếp tục tác động Preview/Printfile ở trạng thái này.
- Không xóa element Name hoặc reset font/color nếu các thuộc tính đó vẫn có option có hiệu lực.
- Nếu thiết kế mặc định của Name là rỗng, kết quả content sau khi trả về mặc định là rỗng.
- Khi input Name hiện lại trong cùng lần Customization, khôi phục Lan vào input và áp lại Lan vào Preview. Việc về Alex khi input bị ẩn không xóa giá trị Lan được giữ tạm.
- Trường hợp nhánh Collection khác đang có hiệu lực: dùng giá trị nhánh đang chọn; không để nhánh ẩn trả thuộc tính chung về mặc định và ghi đè nhánh đó.

## 10. Ngôn ngữ Option Label và Group

**Đầu vào:** Store dùng tiếng Anh; Artwork có tên Group Bố và các layer Tên, Áo bằng tiếng Việt.

**Kết quả:** AI đề xuất Option Label và tên Group bằng tiếng Anh, chẳng hạn Name, Outfit và Dad. Tên/định danh nguồn vẫn giữ nguyên; không đổi ngôn ngữ đầu ra theo tên layer hoặc ngôn ngữ tài liệu spec. Ví dụ này không quy định một bản dịch cố định cho mọi Artwork.

## 11. Kiểm chứng lỗi và tính toàn vẹn

| Tình huống | Kết quả đã xác định |
|---|---|
| AI gọi lỗi liên tiếp bốn lần | Sau ba lỗi đầu tiếp tục retry nền; sau lỗi thứ tư hiển thị lỗi/Retry; giữ bộ hiện tại, không tự dùng Scenario cơ bản |
| Seller hủy cảnh báo thay bộ | Bộ hiện tại giữ nguyên cả cấu hình và chỉnh sửa |
| AI thêm value không có trong nguồn | Kết quả không hợp lệ, không Apply |
| AI nhân đôi shared option để đưa vào hai Group | Kết quả không hợp lệ, không Apply |
| AI bỏ điều kiện Layout khi thêm Swatch Option chung | Kết quả không hợp lệ, không Apply |
| A phụ thuộc B, B phụ thuộc A | Không áp bộ có vòng phụ thuộc |
| AI dùng tên giống nhau để đổi liên kết nguồn | Kết quả không hợp lệ; Option Label không quyết định danh tính |
| Seller Retry sau lỗi AI | Bắt đầu chu kỳ đếm mới; lỗi thứ tư của chu kỳ mới hiện lỗi/Retry |
| AI trả kết quả vi phạm ràng buộc | Không Apply; chỉ rõ vi phạm và có Retry; không gọi vòng AI tự sửa |
| Chưa gán nguồn lựa chọn hoặc Collection chưa có item | Giữ cấu trúc option và liên kết đã biết, nguồn/values chưa có để trống cho Seller setup; không bịa item hoặc bỏ capability |
| Asset default được tham chiếu đã xóa hoặc nằm ngoài tập được phép | Chặn lần sinh, chỉ rõ Page/element/khả năng lỗi; yêu cầu sửa nguồn, không tự chọn thay |
| Không khai báo asset default, nguồn vẫn có item hợp lệ | Chưa chọn asset, không báo lỗi default mất; Buyer cần chọn khi Required |
| Artwork đổi từ phiên bản A sang B trong lúc sinh hoặc xem | Kết quả từ A không được Apply; thông báo thay đổi và yêu cầu sinh lại B |
| Cancel hoặc bắt đầu tác vụ mới, kết quả cũ đến muộn | Bỏ kết quả cũ, không ghi đè tác vụ mới hoặc bộ đang dùng |
| Start from scratch khi đang có bộ đã lưu | Cảnh báo thay toàn bộ; hủy giữ nguyên; xác nhận mới mở Editor trống |
| Artwork hoàn toàn tĩnh | Không gọi AI, thông báo không có option từ Artwork và cho Start from scratch |

## 12. Chính sách khởi tạo và quyền chỉnh sửa

- Page không có Layout mặc định, thứ tự Layout là One rồi Two: default Select Layout vẫn chưa chọn; Seller tiếp tục setup, không tự chọn One hoặc Layout đang thử preview.
- Collection theo thứ tự Hè rồi Đông, không có asset default: Swatch Option Collection và các option item đều chưa chọn. Không tự chọn Hè hoặc item đầu tiên để hoàn thiện bộ đề xuất.
- Asset default hợp lệ nằm ở Collection Đông: chọn Collection Đông và item đó; nhánh Hè chưa chọn. Một asset item không có quan hệ quản lý đồng thời với cả Hè và Đông. Cùng file được upload thành hai item là hai định danh khác nhau.
- Text chỉ có font/color bật: sinh hai option chỉnh font/color cho content cố định, không sinh Text Input. Vector Single Color chỉ có Allow adjust color bật: sinh chọn màu cho vector cố định, không tự bật chọn mẫu hoặc upload.
- Text không có cấu hình phụ: Trim text, Allow emojis, Capitalization, Regex, Placeholder, CTA và Display font giữ trạng thái trống/chưa cấu hình; không tự bật Trim text hoặc gán False cho Allow emojis, không tự chọn Inter. Nguồn xác định kiểu nhiều dòng thì giữ đúng khả năng đó; nếu chưa chọn kiểu hiển thị thì Seller chọn trong Editor. Không suy từ nội dung mẫu hoặc sở thích hệ thống.
- Seller chọn bộ đề xuất có trường còn trống: Editor giữ nguyên trường đó và cho setup tiếp; không tự điền mặc định qua serializer hoặc UI control. Preview không hiển thị dữ liệu giả cho phần chưa cấu hình.
- Seller chọn một Scenario rồi sửa Option Label, Group, Option Order, Option Conditional hoặc cấu hình option theo Editor: lưu các chỉnh sửa đó; mở lại không tự chạy AI hoặc khôi phục bộ đề xuất ban đầu. Quyền chỉnh này không bị giới hạn vào bốn phần AI được phép làm.

## 13. Star Map chỉ kế thừa dữ liệu đã lưu

- Artwork lưu Date 2020-06-15 và Location Paris: giữ đúng hai giá trị.
- Artwork chưa lưu Date/Location: cả hai trường trống trong Scenario, không tự điền hôm nay hoặc New York, dù thời điểm sinh có ngày khác nhau giữa UTC và múi giờ trình duyệt.
- Chỉ Date được lưu: giữ Date, Location để trống; Seller chọn địa điểm trước khi kiểm tra Preview hoàn chỉnh. Trường hợp ngược lại giữ Location và để Date trống.
- Nếu Artwork đã lưu New York và một ngày hợp lệ thì giữ đúng dữ liệu đó; không coi thiếu trường là quyền sinh thêm giá trị.
- Khi đủ dữ liệu, bầu trời tính lúc 00:00 giờ địa phương của Location. Khi chưa đủ, thể hiện trạng thái cần setup, không render một bầu trời mẫu như thể đã cấu hình xong.

## 14. QR và Word Search

- QR Link lưu text `Happy Birthday`: dùng text đó, không ép thành URL. Nội dung không thể tạo QR hợp lệ phải báo lỗi, không thay bằng URL mẫu để cho qua.
- Artwork có icon Star, logo upload đang Required nhưng Buyer chưa upload: Preview giữ Star, trạng thái upload vẫn chưa hoàn thành Required. Seller đặt upload không Required thì có thể tiếp tục với icon Artwork.
- QR Artwork không có icon, Buyer chưa upload: không tự chèn YOUR LOGO làm nội dung in.
- Word Search nhập `Love, LOVE, Family`: còn hai từ Love và Family theo thứ tự xuất hiện đầu tiên, thông báo đã gộp từ trùng.
- Một từ không xếp vừa Grid/Shape: chỉ rõ từ đó, yêu cầu sửa trước khi mua; không tăng Grid, bỏ từ hoặc áp kết quả thiếu từ.
- Crossword chỉ bật nhập từ: sinh đầu vào danh sách từ, không tự sinh font/color. Danh sách hợp lệ đổi thì tạo lại; các giới hạn chưa định nghĩa không được suy từ cảnh báo Design.

## 15. Thiếu tham số, thiếu capability và nguồn hỏng

**Bộ đang dùng:** Option Set Saved đã lưu, gồm chỉnh sửa Option Label và Option Conditional của Seller.

| Đầu vào khi yêu cầu sinh | Kết quả kỳ vọng |
|---|---|
| Textbox T có capability text, đích content và các tương tác Editor hỗ trợ; thiếu default/kiểu hiển thị/cấu hình phụ | Có option content của T; trường thiếu giữ trống, không tự chọn Text Input hoặc dữ liệu mẫu. Có thể chọn bộ vào Editor để setup; bộ Saved chỉ bị thay sau xác nhận. |
| Dynamic Image I đã khai báo capability asset và đích ảnh, chưa gán Collection | Có cấu trúc option chọn ảnh, nguồn/values chưa cấu hình. Không tạo Collection giả, item mẫu hoặc Swatch Option chọn Collection khi chưa biết có nhiều Collection. |
| Collection C đã được cho phép nhưng chưa có item | Giữ option/nguồn C với values rỗng và trạng thái cần setup; không đồng nhất với C đã bị xóa. |
| C được tham chiếu nhưng đã bị xóa hoặc thuộc Store không được phép | Báo lỗi nguồn/phạm vi của I, không Apply; giữ Saved. Không thay bằng một Collection đầu tiên khác. |
| Artwork có T hợp lệ và Word Cloud W đang bật nhưng chưa có định nghĩa dữ liệu hoặc đích W | Báo Page/Layout/element W và capability cần định nghĩa; không gọi AI để bịa tags/đoạn văn, không trả thành công chỉ với T. Saved giữ nguyên. |
| Calendar K đã có cấu trúc dữ liệu nhưng tương tác/render adapter của nó chưa được tích hợp | Báo capability chưa hỗ trợ, không giả thành Text Input/Date picker khác; giữ Saved và không coi thiếu adapter là một field Seller có thể nhập để chữa. |
| Calendar K được nguồn xác nhận Personalize OFF | Không sinh option cho K. Khả năng khác hợp lệ vẫn được xét; không bịa option ngày từ thuộc tính Design. |
| Cùng capability mới sau khi nguồn và adapter đã được khai báo hợp lệ | Dùng quy tắc chung để sinh đúng dữ liệu/đích, giữ cấu hình thiếu trống; không đòi một bộ default mới theo tên element. |

Đây là cùng một hợp đồng đầu vào cho element hiện tại và mới; không có quy tắc loại Word Cloud/Calendar/Song Selector vĩnh viễn khỏi Scenario. Tên element trong ví dụ không xác nhận khả năng đó đã được triển khai trong code hiện tại.

## 16. Lưu, mở lại và chọn đúng bộ đề xuất

1. Sinh option T với kiểu hiển thị chưa chọn, Trim text chưa cấu hình, Allow emojis được nguồn khai báo false và Initial value được nguồn khai báo chuỗi rỗng. Một tham số số hợp lệ theo nguồn có giá trị 0. Sau Apply → lưu → đóng → mở lại: các trường chưa cấu hình vẫn chưa cấu hình; false, chuỗi rỗng và 0 đã khai báo giữ đúng giá trị. Không tự chọn type, font hoặc CTA để qua API.
2. Hai Scenario có cùng nguồn nhưng Option Order khác nhau: chọn A thì Preview/danh sách phản ánh A; chọn B thì phản ánh B. Use this scenario ở B rồi lưu/mở lại phải giữ B, không nạp một bộ mock chung hoặc quay về A.
3. Seller sửa Option Label của B rồi đóng/mở lại: giữ chỉnh sửa, không tự gọi AI. Seller chọn tạo lại rồi hủy cảnh báo thay bộ: vẫn giữ B đã chỉnh.
4. Trong lúc sinh tác vụ R1, Seller Cancel rồi bắt đầu R2. R1 trả sau R2: kết quả R1 không thay Scenario đang xem hoặc bộ Editor của R2.
5. Apply bộ B trong lúc lỗi lưu: không báo lưu thành công và không mất bộ đã lưu trước đó; giữ chỉnh sửa ở Editor để thử lại theo luồng Option Set. Bấm Apply lặp không nhân đôi đồ thị.
6. Artwork tĩnh có thể Start from scratch vào Editor trống theo luồng hiện có. Engine không tạo option giả và không thêm yêu cầu phải có ít nhất một option liên kết mới được Publish; kiểm tra Campaign vẫn theo spec Campaign/Editor.
