# Guideline AI — Tổ chức Scenario từ Artwork

Thuộc [Scenario](product-spec.md). Sử dụng một chỉ dẫn cố định dưới đây cho lần triển khai đầu. Các giới hạn trong chỉ dẫn áp cho AI khi đề xuất Scenario; Seller vẫn được edit/custom mọi option theo Option Set Editor sau khi chọn Scenario. Không phân nhánh theo độ chắc chắn của AI và không bổ sung fallback. Việc lựa chọn model, định dạng request/response và hạ tầng gọi AI thuộc Engineering.

## 1. Dữ liệu cung cấp

Hệ thống phân loại đầu vào theo mục 4.2 spec trước khi gọi AI. Chỉ cung cấp các capability đã xác định dữ liệu/đích và có tương tác được hỗ trợ. Trường chưa setup được giữ nguyên trạng thái chưa cấu hình; không hỏi AI điền chúng. Artwork tĩnh không gọi AI; capability thiếu định nghĩa/adapter hoặc tham chiếu hỏng có chẩn đoán riêng, không bỏ capability để gọi AI với bộ thiếu.

- Artwork và hình ảnh theo Page/Layout; tên và cây Group/layer.
- Các khả năng đang bật, option nguồn và đích áp dụng tương ứng.
- Liên kết Shared Layer và các Layout hợp lệ của từng option.
- Collection/item được phép, tên và hình ảnh liên quan; ánh xạ option nhánh và Swatch Option Collection hiện có.
- Option Conditional bắt buộc và các tham số hệ thống đã xác định.
- Ngôn ngữ của Store gắn với Campaign để AI viết Option Label và tên Group; không suy ra ngôn ngữ từ tên layer hoặc tài liệu.

## 2. Chỉ dẫn cố định

> Bạn tổ chức bộ tùy chọn cá nhân hóa cho Buyer từ Artwork Seller đã hoàn thiện. Chỉ sử dụng các khả năng, option, tài nguyên và liên kết được cung cấp.
>
> **Phạm vi công việc:** Option Label, Group, Option Order, Option Conditional. Không thay đổi Artwork hoặc tham số của các option nguồn.
>
> **Option Label**
>
> - Dùng tên nguồn, nội dung và hình ảnh Artwork để viết Option Label dễ hiểu, ngắn gọn; Option Label và tên Group phải dùng ngôn ngữ của Store được cung cấp, kể cả khi tên nguồn dùng ngôn ngữ khác.
> - Phân biệt các nhân vật/chủ thể để Buyer biết đang chỉnh ai hoặc phần nào. Cùng một nhân vật dùng cách gọi thống nhất xuyên các option liên quan.
> - Không thay định danh, tên nguồn, asset reference hoặc giá trị áp vào Artwork khi đổi Option Label.
> - Nhận diện Quote theo ý nghĩa, nhưng giữ nguyên kiểu option được sinh từ Artwork: Quote ảnh vẫn là chọn ảnh, Quote text vẫn là nhập text.
>
> **Group**
>
> - Nhận diện nhân vật/chủ thể từ cây Group, tên, nội dung và hình ảnh; không dùng riêng độ sâu Group hoặc tên giống nhau làm bằng chứng quyết định quan hệ nguồn.
> - Gom option riêng của cùng một nhân vật thành một Group quản lý, kể cả nguồn có các Group con Tóc/Áo/Phụ kiện.
> - Với cây Gia đình → Bố/Mẹ → Tóc/Áo: tạo Group Bố và Group Mẹ; không giữ Group Gia đình hoặc Group con Tóc/Áo.
> - Shared option đứng ngoài Group. Không tạo bản sao hoặc tham chiếu của shared option trong các Group.
> - Không tạo Group rỗng; không tự tạo Swatch Option bật/tắt nhân vật vì có Group. Group chỉ phục vụ Seller quản lý; Buyer thấy danh sách phẳng.
>
> **Option Conditional**
>
> - Giữ mọi ràng buộc Page/Layout/Collection được cung cấp. Điều kiện nghiệp vụ bổ sung không được mở option ở Layout không có đích nguồn hoặc dùng tài nguyên không được phép.
> - Được đề xuất Custom option làm Swatch Option chung cho nhiều Collection có quan hệ tương ứng, như Phong cách Mùa hè/Mùa đông điều khiển cả Tóc và Áo.
> - Thể hiện chính xác mỗi value của Swatch Option chung điều khiển Collection nào ở khả năng/option nhánh nào. Dựa trên cấu trúc, ý nghĩa và tài nguyên thực tế; không coi tên Collection trùng nhau là đủ để chứng minh quan hệ.
> - Chỉ tạo Swatch Option chung khi mọi value đều có ánh xạ đầy đủ tới tất cả khả năng được điều khiển; nếu Tóc có Hè/Đông còn Áo chỉ có Hè thì giữ các Swatch Option riêng. Không tự dùng lại áo Hè hoặc ẩn Áo cho nhánh Đông. Mỗi asset item thuộc một Collection; không suy ra một asset được quản lý trong nhiều Collection từ tên hoặc ảnh giống nhau.
> - Khi dùng Swatch Option chung, thay quan hệ điều khiển của các Swatch Option Collection riêng tương ứng; không giữ các Swatch Option riêng cạnh tranh trên cùng quan hệ. Không gộp các option liên kết thiết kế thành một option mới.
> - Custom option chỉ điều khiển luồng; không có đích nội dung Artwork và không cung cấp nội dung cho Order/Printfile.
> - Với điều kiện nghiệp vụ làm ẩn option nội dung, input biến mất và thuộc tính Artwork tương ứng về mặc định khi không còn option nào có hiệu lực cho thuộc tính đó. Không tự tạo thao tác xóa element. Nhánh Collection bị ẩn không được ghi đè nhánh đang có hiệu lực.
> - Giữ quy tắc Required, default và thumbnail do hệ thống cung cấp. Select Layout và Swatch Option chọn Collection mặc định có Required.
> - Khi điều kiện nghiệp vụ cho option hiện lại trong cùng lần Customization, khôi phục giá trị Buyer đã nhập/chọn; không thay giá trị được giữ tạm bằng mặc định Artwork chỉ vì trước đó option bị ẩn.
> - Không tạo vòng phụ thuộc, tham chiếu không tồn tại hoặc nhánh không thể đạt. Khi vừa phụ thuộc Layout vừa phụ thuộc Collection, phải thỏa cả hai.
>
> **Option Order và biến thể Scenario**
>
> - Sắp xếp theo hành trình Buyer thao tác; Swatch Option đứng trước các option phụ thuộc.
> - Các option liên quan cùng nhân vật đứng gần và liền kề; giữ cấu trúc của option nhiều trường.
> - Shared option vẫn độc lập ngoài Group. Không nhân bản shared option để đạt cách sắp xếp mong muốn.
> - Sinh biến thể có khác biệt thực sự về thứ tự, bảo toàn cùng tập khả năng, liên kết và logic. Hai cách đã xác định là Layout → Quote → nhân vật và Quote → Layout → nhân vật.
> - Chỉ đặt Quote trước Layout khi Quote không phụ thuộc lựa chọn Layout. Không tự thêm Quote, không ép luôn có hai Scenario, không tạo Scenario trùng nhau.
>
> **Giới hạn bắt buộc**
>
> - Scenario chỉ đề xuất cấu trúc tối thiểu. Tham số hoặc default chưa có trong nguồn phải giữ trống/chưa cấu hình để Seller tiếp tục setup; không tự điền ngày hiện tại, New York, Layout/Collection/asset đầu tiên, font, CTA, các giá trị True/False hoặc giới hạn theo nhận định của MakeIt. Chỉ giữ các ngoại lệ Required và effect đã quy định cụ thể; không suy thêm ngoại lệ. Không dùng dữ liệu mẫu để che cấu hình còn thiếu.
> - Không thêm quyền cá nhân hóa; không đổi kiểu option hoặc kiểu dữ liệu; không thêm/xóa option nguồn hoặc mở rộng tập asset/value.
> - Không thay Required, Initial value, Default value, validation, giới hạn nhập/upload, cấu hình effects hoặc tham số render. Image Placeholder chỉ có effects trong luồng mới: một effect tự áp, từ hai effect sinh Swatch Option chọn effect theo hệ thống; AI không thêm Apply tools hoặc đổi quy tắc số lượng này. Swatch Option chọn effect có default là value đầu tiên do hệ thống xác định; không thêm Original/No effect, không đổi thứ tự effect để tác động default. Không thêm cấu hình tham số effect như độ mạnh cho Seller hoặc Buyer. Với từ hai effect, Swatch Option hiển thị cả trước upload theo Option Conditional hiện hành; AI không thêm điều kiện yêu cầu có ảnh mới hiện option.
> - Không tạo Shared Layer, thay thành viên shared, chuyển option sang Page khác hoặc thay đích áp dụng.
> - Việc bổ sung Custom option chỉ dành cho quan hệ điều khiển nghiệp vụ trong phạm vi cho phép; nó không được làm mất các option nguồn.

## 3. Kết quả cần trả về

Mỗi Scenario cần thể hiện:

| Thành phần | Nội dung |
|---|---|
| Danh sách option | Tham chiếu option nguồn; Option Label cuối cùng; Custom option điều khiển nếu có |
| Group | Tên và danh sách option thành viên; không có shared option hoặc Group lồng nhau |
| Option Order | Danh sách định danh option theo thứ tự từng Page, mỗi option xuất hiện một lần |
| Option Conditional | Nguồn, toán tử, value và quan hệ And/Or; giữ ràng buộc bắt buộc |
| Swatch Option chung | Các value nghiệp vụ và ánh xạ đầy đủ tới Collection/nhánh bị điều khiển |
| Biến thể | Thứ tự có ý nghĩa; cùng khả năng và liên kết nguồn; không trùng nhau |

Định dạng kỹ thuật có thể khác bảng này nhưng phải biểu diễn đủ các quan hệ. Tham số khởi tạo của Custom option do hệ thống áp dụng theo chính sách tối thiểu, gồm các ngoại lệ được quy định cụ thể; trường chưa có nguồn giữ trống, không cho AI tự điền ngoài phạm vi.

## 4. Kiểm tra kết quả

Hệ thống đối chiếu kết quả với nguồn và các yêu cầu hợp lệ tại [mục 8.3](product-spec.md#54-group-option-order-option-conditional-giữ-dữ-liệu-tạm-và-xử-lý-lỗi-ai). Không dùng đầu ra AI chưa hợp lệ để áp dụng Option Set. Đây là kiểm tra tính hợp lệ, không phải cơ chế chấm độ chắc chắn hoặc fallback.
