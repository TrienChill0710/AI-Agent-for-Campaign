# Engineering Handoff — Engine Artwork → Scenario

> **Feature:** Campaign → Step 3 → Setup option sets → Scenario
>
> **Status:** `ready-for-dev`
>
> **Người nhận:** Developer / Tech Lead
>
> **Source of Truth:** [Scenario spec](product-spec.md) · [Ma trận capability](option-generation-matrix.md) · [Guideline AI](ai-guideline.md) · [Ví dụ nghiệm thu](examples.md)
>
> **Design hiện có:** [Create Kampaign](https://www.figma.com/design/4AvNnaaNPtHSowvSxdGsLg/Create-Kampaign) · [Ảnh Scenario trong spec](product-spec.md#4-userflows) · [Design System](../../../DESIGN.md)

## 1. Phạm vi triển khai và hợp đồng nghiệp vụ

Engine đọc capability Artwork, tạo cấu trúc option và các quan hệ bắt buộc, sau đó dùng AI tổ chức Option Label, Group, Option Order, Option Conditional. Kết quả là bộ đề xuất để Seller chọn và tiếp tục setup trong Editor. Không dùng engine này để tự hoàn thiện tham số thiếu, mở thêm quyền cá nhân hóa, tạo renderer cho element mới hoặc Publish Campaign.

Các quy tắc chính nằm ở spec; bảng sau xác định thông tin phải biểu diễn được trong hợp đồng tích hợp. Tech Lead chọn schema/API cụ thể, không đổi ý nghĩa dữ liệu để khớp giới hạn DTO hiện tại.

| Nhóm dữ liệu | Nội dung bắt buộc biểu diễn |
|---|---|
| Ngữ cảnh tác vụ | Campaign/Store được phép truy cập, Artwork và phiên bản nguồn, danh tính tác vụ hiện tại, ngôn ngữ Store cho AI. |
| Capability nguồn | Định danh Page/Layout/element/capability, trạng thái cho phép, kiểu dữ liệu, đích, quan hệ shared, nguồn lựa chọn/values, tập tương tác được hỗ trợ, ràng buộc đã khai báo. |
| Cấu hình | Giá trị đã lưu trong nguồn; phân biệt trường chưa cấu hình với false, 0, chuỗi rỗng và một value có tên None. Có thể chưa chọn kiểu hiển thị dù biết kiểu dữ liệu. |
| Kết quả sinh | Danh sách Scenario với ID riêng, option nguồn và Custom option, Group, Option Order theo Page, Option Conditional, ánh xạ Collection, phiên bản nguồn tương ứng. Mỗi Scenario có bộ dữ liệu riêng để xem/chọn. |
| Phần cần setup | Option/trường thiếu, vị trí nguồn hoặc Editor để hoàn thiện; không tự chuyển thành lỗi nguồn hoặc thêm dữ liệu thay thế. |
| Lỗi/phụ thuộc | Phân biệt nguồn hỏng, capability chưa được định nghĩa/tích hợp, Artwork đổi, lỗi gọi AI và đầu ra AI trái ràng buộc; đủ Page/element/capability hoặc trường liên quan để xác định nguyên nhân. |
| Áp vào Editor | Scenario được chọn của đúng tác vụ/phiên bản; xác nhận thay bộ nếu cần. Kết quả áp phải giữ cấu hình trống và các liên kết, không đánh dấu hoàn tất Storefront chỉ vì áp thành công. |

Không ép số Scenario thành hai hoặc ba; không tạo biến thể trùng để đủ số lượng. Không trả thành công một phần khi bỏ capability chưa hỗ trợ. Tập tham số mặc định duy nhất được gán ngoài cấu hình nguồn là các ngoại lệ Required/effect đã nêu rõ tại mục 5.5 và 5.7 của spec.

Dữ liệu đã có trước khi triển khai giữ nguyên khi mở lại. Không tự chạy AI, reset Editor, bổ sung default mới hoặc chuyển các false/0/chuỗi rỗng đã lưu thành chưa cấu hình.

## 2. Điểm tích hợp hiện tại và khác biệt cần xử lý

Đây là các điểm đã đọc trong local prototype, không phải cam kết engine đã tồn tại hoặc API hiện đã đáp ứng hợp đồng ở mục 1.

| Module | Hiện trạng đã xác nhận | Công việc cần xử lý |
|---|---|---|
| [ScenarioPicker.tsx](../../../FE-build/src/components/campaign/option-sets/ScenarioPicker.tsx) | Dùng MOCK_OPTION_SCENARIOS/MOCK_SCENARIO_OPTIONS; thông điệp hiển thị cố định ba Scenario; Preview nhận cùng nguồn mock. | Nhận kết quả sinh thực tế, số lượng động và dữ liệu của đúng Scenario đang chọn; thể hiện phần cần setup/lỗi theo spec và design hiện có. |
| [useOptionSetsState.ts](../../../FE-build/src/components/campaign/option-sets/useOptionSetsState.ts) | Loading chuyển pha bằng timer; applyScenario nạp MOCK_SCENARIO_OPTIONS; Start from scratch nạp mảng trống. | Thay timer/mock bằng vòng đời tác vụ; kiểm tra phiên bản, hủy, Retry, xác nhận thay bộ; khôi phục bộ lưu thay vì tạo lại. |
| [OptionSetsModal.tsx](../../../FE-build/src/components/campaign/option-sets/OptionSetsModal.tsx) | Điều phối ba phase loading/scenario/editor từ hook. | Tích hợp các trạng thái cần setup/phụ thuộc/lỗi; Cancel không làm mất bộ đang dùng; dùng design hiện có và yêu cầu trạng thái tại mục 8 của spec. |
| [options.ts](../../../FE-build/src/core/personalization/options/options.ts) | createOptionSettings tạo sẵn boolean, Display font, CTA và values theo type. | Luồng nạp Scenario phải giữ các trường chưa cấu hình, không gọi factory rồi vô tình bù default. Giữ riêng ngữ nghĩa của luồng tạo option thủ công/Setting Template hiện có. |
| [types.ts](../../../FE-build/src/core/personalization/options/types.ts) | CampaignOption yêu cầu type cụ thể. | Biểu diễn được option đủ capability nhưng chưa chọn kiểu hiển thị; Editor và Preview không coi đây là một type khác để giả lập cho đủ dữ liệu. |
| [campaign-option-set-selection.dto.ts](../../../BE-build/src/modules/campaigns/dto/request/campaign-option-set-selection.dto.ts) | type bắt buộc enum; settings cho phép object/null. | Hợp đồng lưu Draft cần giữ được trạng thái chưa chọn type/tham số. Điều chỉnh DTO/mô hình lưu hoặc lớp dữ liệu Draft phù hợp; không gán DROPDOWN/Text Input giả chỉ để qua validation. |
| [campaign-option.service.ts](../../../BE-build/src/modules/campaigns/services/campaign-option.service.ts) | Có reconcileOptionGraph và kiểm tra liên kết/asset/quyền truy cập. | Tích hợp việc áp/lưu đồ thị option với đầy đủ nguồn, mapping ID và điều kiện; giữ kiểm tra phạm vi Store/Artwork/asset. Không khẳng định service này đã có AI generator. |

Tech Lead quyết định nơi triển khai adapter capability, service AI, endpoint, schema và migration cần thiết. Mọi thay đổi lưu trữ cần kế hoạch tương thích dữ liệu cũ; không thay đổi schema bằng synchronize. Nếu dùng route/hạ tầng có sẵn, phải chứng minh đã đáp ứng hợp đồng và các phép kiểm chứng, không suy từ tên module.

## 3. Luồng xử lý và các bất biến

### Đọc nguồn và sinh cấu trúc

1. Xác thực quyền với Campaign/Store/Artwork trước khi tạo hoặc áp kết quả. Đọc snapshot/phiên bản đủ để phát hiện nguồn thay đổi sau đó.
2. Phân loại nguồn theo mục 4.2 spec. Artwork tĩnh không gọi AI. Nguồn thiếu tham số vẫn sinh cấu trúc; nguồn hỏng hoặc capability chưa có định nghĩa/adapter thì báo nguyên nhân và chặn lần sinh.
3. Với capability hợp lệ, sinh option đúng kiểu dữ liệu và đích; deduplicate theo liên kết Shared Layer thực tế, không theo tên layer/asset. Tạo Select Layout theo Page và các nhánh Collection theo nguồn đã biết.
4. Chỉ kế thừa giá trị nguồn, áp đúng ngoại lệ Required/effect. Tham số không có giữ chưa cấu hình qua toàn bộ các lớp. Thiếu nguồn Collection thì không tạo Collection/item/điều kiện tham chiếu mẫu để lấp chỗ trống.
5. Gọi AI bằng một guideline cố định, cung cấp đủ dữ liệu/ngữ cảnh và các ràng buộc bắt buộc. Chỉ nhận thay đổi trong bốn phần cho phép; mọi parameter và mapping nguồn do hệ thống bảo toàn.
6. Kiểm tra toàn bộ đồ thị trước khi đưa kết quả cho Seller: ID/đích hợp lệ, không mất/nhân option, không vòng phụ thuộc, Collection/shared/Page đúng, Swatch Option chung có ánh xạ đầy đủ, Option Order giữ phụ thuộc và Scenario không trùng.

Capability mới dùng lại hợp đồng khi đã có dữ liệu/đích và tương tác được hỗ trợ. Chỉ có tên Word Cloud/Calendar/Song Selector không đủ để tự chọn cấu trúc đầu vào, binding hoặc renderer. Nhánh capability chưa hỗ trợ là chẩn đoán phụ thuộc nguồn, không phải fallback hoặc lý do để trả một bộ thiếu option.

### AI lỗi, nguồn đổi và hủy

- Ba lỗi gọi AI đầu retry nền; sau lỗi thứ tư hiện lỗi/Retry. Seller Retry bắt đầu chu kỳ đếm mới. Kết quả AI trái ràng buộc không Apply, báo vi phạm và có Retry; không thêm vòng AI tự sửa hoặc fallback.
- Kết quả gắn với đúng tác vụ và phiên bản Artwork. Trước khi Apply phải phát hiện nguồn đã đổi; bộ cũ bị chặn và yêu cầu sinh lại. Không tin riêng trạng thái đã kiểm tra lúc bắt đầu.
- Cancel hoặc tác vụ mới thay thế tác vụ cũ: kết quả cũ trả về muộn không ghi đè lựa chọn, Preview hoặc bộ đang dùng. Trùng thao tác Apply không tạo hai bộ hoặc nhân đôi option.
- Giữ Option Set hiện tại cho đến khi Seller xác nhận thay. Việc sinh/xem kết quả không tự lưu đè bộ hiện tại hoặc Publish Campaign.

### Áp, lưu và mở lại

- Apply đúng Scenario Seller chọn, không lấy một bộ chung cho mọi Scenario. Việc thay đồ thị cần nhất quán: option, Group, thứ tự, điều kiện và ánh xạ ID không được lưu dở thành bộ hiện tại.
- Phân biệt validation cấu trúc/tham chiếu với validation hoàn thiện cấu hình. Bộ Draft có trường chưa setup được lưu/mở lại; kiểu dữ liệu/đích không xác định, ID sai, truy cập trái phạm vi hoặc đồ thị sai vẫn bị từ chối. Không bỏ kiểm tra enum/ownership/quan hệ toàn cục để cho type trống đi qua; hợp đồng lưu Draft phải biểu diễn đúng ngữ nghĩa này.
- Tham số thiếu được giữ rõ là chưa cấu hình trong Editor, request, lưu trữ, response và khi mở lại; không chỉ để UI hiển thị trống trong khi giá trị khác đã được lưu ngầm.
- Lưu rõ khác biệt giữa chưa cấu hình và false/0/chuỗi rỗng có ý nghĩa đã khai báo. Exact representation do Engineering quyết định; không mặc định rằng null và omitted luôn tương đương, đặc biệt khi cập nhật bộ đã tồn tại.
- Quy tắc đóng ×/lưu theo Option Set Editor hiện có. Lỗi lưu không được báo thành công hoặc làm mất bản đang dùng; giữ chỉnh sửa còn trên Editor và cho thử lưu lại theo luồng Editor.
- Mở lại bộ đã lưu không sinh lại, không nạp default từ factory/DTO/database và không tự áp các tham số mới lên dữ liệu cũ.
- Preview chỉ dùng dữ liệu đủ cấu hình của đúng Scenario; thể hiện phần cần setup. Kế thừa hình Artwork nguồn hợp lệ khác với tạo ảnh/nội dung mẫu cho phần thiếu.
- Khi đã setup và dùng với Buyer, giá trị có hiệu lực theo Layout/Collection/Option Conditional; ẩn thì trả thuộc tính về nguồn khi không còn option hiệu lực, hiện lại khôi phục lựa chọn trong cùng lần Customization. Preview và dữ liệu Order/Printfile phải dùng cùng kết quả có hiệu lực.

## 4. Kiểm chứng và điều kiện nghiệm thu

Dùng [examples.md](examples.md) làm fixture nghiệp vụ và đối chiếu trực tiếp với [ma trận](option-generation-matrix.md). Kiểm chứng cả hành vi thành công lẫn lỗi; typecheck hoặc chỉ hiển thị màn hình Scenario không chứng minh đã sinh từ Artwork.

| Phép kiểm chứng | Kết quả cần có |
|---|---|
| Một Artwork có text/font/color, nhiều Page/Layout và Shared Layer | Đủ capability, đúng Page/đích, shared chỉ một bộ, các option bị tắt không được tạo. |
| Nhiều Collection và Swatch Option chung không đối xứng | Giữ ID/nhánh nguồn; chỉ tạo selector chung khi ánh xạ đầy đủ; không dùng tên trùng để gộp. |
| Nguồn không có default/kiểu hiển thị/cấu hình phụ | Sinh cấu trúc, trường giữ trống trong Preview/Editor; không tự dùng phần tử đầu tiên hoặc default MakeIt. |
| Round-trip một bộ có chưa cấu hình, false, 0 và chuỗi rỗng đã khai báo | Lưu/mở lại giữ chính xác từng trạng thái; type chưa chọn không bị gán thành Dropdown để qua API. |
| Capability còn thiếu định nghĩa/adapter bên cạnh capability hợp lệ | Báo đúng Page/element/capability; không gọi AI để bịa, không trả thành công với capability bị bỏ; bộ hiện tại giữ nguyên. |
| Chưa gán Collection so với asset được tham chiếu đã xóa | Trường hợp đầu cho setup; trường hợp sau báo lỗi tham chiếu, không tự chọn asset khác. |
| Hai Scenario khác thứ tự/điều kiện | Chuyển lựa chọn đổi đúng Preview; Apply và lưu đúng bộ đã chọn. |
| Lỗi AI liên tiếp và kết quả AI sai mapping | Đúng chu kỳ retry bốn lỗi; kết quả sai không Apply, không vòng tự sửa/fallback; có chẩn đoán và Retry. |
| Artwork đổi sau khi sinh nhưng trước Apply | Apply từ chối bộ cũ kể cả UI chưa cập nhật cảnh báo; giữ bộ hiện tại và yêu cầu sinh lại. |
| Cancel rồi kết quả trả về muộn; Apply lặp | Không tác động tác vụ mới/bộ hiện tại; không nhân đôi đồ thị. |
| Thay bộ và lỗi lưu | Hủy xác nhận giữ nguyên; ghi lỗi không thành công giả, không mất cấu hình đã lưu. |
| Image effects OFF/một/từ hai effect và Shared Layer | Đúng số option, default effect theo ngoại lệ, không Tools/Original; trước upload hiện theo quy tắc và dùng đúng effect khi có ảnh. |
| Điều kiện ẩn/hiện và đổi Layout/Collection | Bỏ Required khi ẩn, chỉ giữ giá trị có hiệu lực; nhánh ẩn không ghi đè nhánh chọn; hiện lại khôi phục giá trị Buyer. |
| Quyền truy cập Campaign/Artwork/asset khác Store | Không đọc/sinh/áp dữ liệu trái phạm vi, không trả bộ trộn nguồn. |

Đầu ra Engineering cần có hợp đồng API/mô hình Draft đã xác định, chứng cứ round-trip với dữ liệu thiếu, kiểm chứng nguồn thật thay mock, cùng kết quả các phép thử liên quan. Luồng UI đối chiếu design hiện có và các trạng thái thiếu cấu hình/lỗi/Retry trong spec. Không diễn giải dữ liệu mẫu hoặc số Scenario trong ảnh thành quy tắc nghiệp vụ. Quyết định model, endpoint, cơ chế lưu Draft, versioning và giới hạn tài nguyên thuộc Engineering; ghi ngay tại ngữ cảnh triển khai sau khi chọn, không dùng các lựa chọn đó để đổi nghiệp vụ hoặc tạo default.

`ready-for-dev` thể hiện đây là bộ bàn giao để triển khai. Chỉ chuyển tính năng sang `production` sau khi engine, Editor, lưu/mở lại và các luồng ảnh hưởng được triển khai và kiểm chứng; local UI dùng mock không đáp ứng điều kiện này.
