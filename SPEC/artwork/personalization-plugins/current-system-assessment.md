# Đối chiếu source MakeIt — Personalization Plugin và Dynamic Image

> **Trạng thái:** khảo sát source tĩnh, 03/11/2026; chưa chạy end-to-end, chưa xác minh deployment hoặc production. Đây là đầu vào cho discovery, không phải Engineering Handoff hay quyết định kiến trúc đã duyệt.
>
> **Thông tin mới 04/11/2026:** Khi được hỏi về storefront và nơi tạo printfile, anh Hoàng Anh cho biết logic vừa hỏi hiện chưa có. Em đang hiểu đây là phần nối lựa chọn của buyer đến tạo printfile, và sẽ thiết kế như một phần cần xây mới. Chưa suy rộng thành toàn bộ storefront, order hay các thành phần render đều chưa tồn tại; phạm vi chính xác còn cần đối chiếu cùng team.

## Nguồn đã đối chiếu

- Frontend `MakeIT-POD/fe-editor`, nhánh `dev`, commit `f97688dd151e15957e00cc4181124809debf701e`.
- Backend `MakeIT-POD/be-editor`, nhánh `dev`, commit `b5bfbddbc99df3a18ab926942c5a967ec5832b01`.
- Tài liệu upstream `main`, commit `b50dd2487c20cf741991a964c9abede31607b719`; story Dynamic Image là Draft.
- `MakeIT-POD/core`, nhánh mặc định `main`, commit `c6c5246d98206ce0058b2dec970a572b17985fa0`, release 2.1.0; frontend lockfile đang khóa core 2.1.0. Tên version khớp, chưa kiểm tra byte-for-byte package đã phát hành với commit source.

Các bản source được giữ riêng trong workspace `makeit-upstream/`; khảo sát không thay đổi prototype hoặc upstream. Branch/commit là trạng thái lúc lấy source, không chứng minh code đó đã deploy. Không suy diễn kết luận cho các repo/dịch vụ chưa được cung cấp.

## Kết quả ảnh hưởng tới hướng build

### 1. MakeIt đã có nền layer plugin ở mức code nội bộ

Core có `ArtworkLayerPluginDefinition`, `PLUGIN_API_VERSION`, `createLayerSet`, serialize/deserialize, bake ra RenderSpec và testkit. Frontend đang lắp các layer có sẵn cùng QR Code vào `artworkLayerSet`, đồng thời đăng ký UI QR riêng. Tham chiếu: [core layer types](https://github.com/MakeIT-POD/core/blob/c6c5246d98206ce0058b2dec970a572b17985fa0/src/artwork/layers/types.ts#L41), [core LayerSet](https://github.com/MakeIT-POD/core/blob/c6c5246d98206ce0058b2dec970a572b17985fa0/src/artwork/layers/layerSet.ts#L32), [FE layer set](https://github.com/MakeIT-POD/fe-editor/blob/f97688dd151e15957e00cc4181124809debf701e/src/lib/artwork/layerSet.ts#L1), [FE UI registry](https://github.com/MakeIT-POD/fe-editor/blob/f97688dd151e15957e00cc4181124809debf701e/src/components/artwork/editor/layerKinds.ts#L1), [QR definition](https://github.com/MakeIT-POD/fe-editor/blob/f97688dd151e15957e00cc4181124809debf701e/src/layerPlugins/qrcode/data/definition.ts#L1).

Đây là nền cần tận dụng, **chưa phải personalization plugin platform**: contract layer tập trung vào loại layer, lưu/tải và bake; tài liệu core đặt personalization cho plugin ngoài phạm vi. Plugin hiện được ghép vào lúc build, chạy cùng quyền ứng dụng; không có bằng chứng ở các phần này về cài plugin của seller, sandbox, quản lý quyền, version theo installation hay quy trình order. Tài liệu core có thông tin tiến độ cũ, nên đối chiếu với code FE đang thực sự đăng ký thay vì coi dòng trạng thái trong tài liệu là trạng thái toàn hệ thống. [Core spec](https://github.com/MakeIT-POD/core/blob/c6c5246d98206ce0058b2dec970a572b17985fa0/docs/layer-plugin-spec.md).

### 2. Dynamic Image hiện là biến thể của image có sẵn

Core nhận diện Dynamic Image là image có `config.dynamic = true`, không phải layer plugin độc lập. `createLayerSet` giữ sẵn `image` và từ chối trùng `type`. Vì vậy POC không nên mặc định biến Dynamic Image thành kind mới rồi đăng ký đè `IMAGE`. Hướng nên thử: một **personalization adapter/capability cho image hiện có**, giữ dữ liệu/element hiện hành, dùng phần tạo ảnh và render có sẵn; kiểm tra song song interface này có dùng được cho plugin kind mới như QR. Đây là đề xuất cần Tech Lead kiểm tra, chưa chứng minh API hoàn chỉnh. [Image schema](https://github.com/MakeIT-POD/core/blob/c6c5246d98206ce0058b2dec970a572b17985fa0/src/artwork/layers/image/schema.ts#L33) · [LayerSet uniqueness](https://github.com/MakeIT-POD/core/blob/c6c5246d98206ce0058b2dec970a572b17985fa0/src/artwork/layers/layerSet.ts#L94).

### 3. Artwork Editor có cấu hình và buyer preview trong editor

Frontend có tab chọn collection, toggle personalize, lấy danh sách ảnh và buyer preview. Khi chọn ảnh, preview tạo layer tạm với `src` và kích thước ảnh mới; `latest pick wins` tránh kết quả đo ảnh cũ ghi đè lựa chọn mới. Điều này là **buyer preview trong Artwork Editor**, chưa chứng minh storefront thực hoạt động hay giá trị đã được lưu vào order. [Personalize tab](https://github.com/MakeIT-POD/fe-editor/blob/f97688dd151e15957e00cc4181124809debf701e/src/components/artwork/editor/panels/shared/personalize/DynamicMediaPersonalizeTab.tsx#L41) · [Preview state](https://github.com/MakeIT-POD/fe-editor/blob/f97688dd151e15957e00cc4181124809debf701e/src/components/artwork/editor/panels/shared/buyerPreview/useDynamicBuyerPreviewState.ts#L68).

Backend có mô hình lưu personalization và collection; validation Dynamic Image nhận `enabled` và `collectionIds`, kiểm tra collection theo shop. Trong frontend config có `allowUpload` và `selectedCollections`; cần lần tiếp luồng lưu/đọc qua API bằng test tích hợp trước khi khẳng định hai biểu diễn đã được đồng bộ đúng. Core dành riêng các key backend `elementType` và `personalization`; plugin không được tự ghi đè chúng. [Backend validation](https://github.com/MakeIT-POD/be-editor/blob/b5bfbddbc99df3a18ab926942c5a967ec5832b01/src/modules/artwork/services/layer-personalization.service.ts#L40) · [core reserved keys](https://github.com/MakeIT-POD/core/blob/c6c5246d98206ce0058b2dec970a572b17985fa0/src/artwork/serialization/artworkSerialization.ts#L78).

### 4. Option Set có mảnh nền, chưa nối đủ theo quy hoạch

Backend có endpoint trả option draft từ Artwork và mapper cho Dynamic Image → `IMAGE_SWATCH`, kèm source layer/shared layer. Nhưng mapper hiện dựa vào loại layer, **không đọc trạng thái personalization/collection**, và test nêu rõ vẫn map khi personalization disabled. Nó cũng tạo một item tham chiếu asset layer, không phải danh sách toàn bộ ảnh của collection. Không xem endpoint này là lời giải hoàn chỉnh cho quy tắc PO đã thống nhất: chỉ tạo đầu vào từ khả năng personalize được bật, không mặc định 1:1 và Custom option không trực tiếp tác động Artwork. [Endpoint](https://github.com/MakeIT-POD/be-editor/blob/b5bfbddbc99df3a18ab926942c5a967ec5832b01/src/modules/campaigns/campaign.controller.ts#L63) · [mapper](https://github.com/MakeIT-POD/be-editor/blob/b5bfbddbc99df3a18ab926942c5a967ec5832b01/src/modules/campaigns/utils/default-option-set.mapper.ts#L42) · [test](https://github.com/MakeIT-POD/be-editor/blob/b5bfbddbc99df3a18ab926942c5a967ec5832b01/src/modules/campaigns/utils/default-option-set.mapper.spec.ts#L6).

Trong component Option Set đã đọc, frontend hiện dùng `MOCK_OPTION_SCENARIOS`, `MOCK_SCENARIO_OPTIONS` và `MOCK_DESIGN_ELEMENTS`; đoạn này chưa chứng minh kết nối endpoint default option. Không suy ra toàn bộ Campaign hoặc toàn hệ thống chỉ dùng mock. [FE state](https://github.com/MakeIT-POD/fe-editor/blob/f97688dd151e15957e00cc4181124809debf701e/src/components/campaign/option-sets/useOptionSetsState.ts#L33).

### 5. Có RenderSpec/bake; phần nối lựa chọn buyer đến printfile cần xây mới

Theo thông tin anh cung cấp ngày 04/11/2026, logic vừa hỏi hiện chưa có; cách hiểu làm việc là phần nối từ lựa chọn buyer đến tạo printfile cần xây mới. Kết luận này không phủ nhận các thành phần riêng đã có. Phạm vi chi tiết của từng phần storefront, order và render vẫn cần đối chiếu với team.

Core image baker tạo mô tả render từ ảnh lưu trữ, giữ contain-fit, vị trí, xoay, lật, opacity và blending. Đầu vào cần tham chiếu asset hợp lệ và kích thước; URL ngoài/blob/data không được chấp nhận như stored asset. Đây là nền đáng thử cho output in, không tự chứng minh engine production, chất lượng in hay cả hành trình order. Trong backend endpoint có tên regenerate được khảo sát, `findPrintFiles` chỉ truy xuất URL `printFile` đã lưu; không thấy lệnh tạo lại trong chính hàm này. Không kết luận hệ thống khác không tồn tại. [Image bake](https://github.com/MakeIT-POD/core/blob/c6c5246d98206ce0058b2dec970a572b17985fa0/src/artwork/layers/image/bake.ts#L7) · [Asset resolution](https://github.com/MakeIT-POD/core/blob/c6c5246d98206ce0058b2dec970a572b17985fa0/src/artwork/bake/assets.ts#L50) · [order method](https://github.com/MakeIT-POD/be-editor/blob/b5bfbddbc99df3a18ab926942c5a967ec5832b01/src/modules/orders/order.service.ts#L297).

Một điểm kiểm thử cần ưu tiên: preview helper đổi `src` và kích thước nhưng giữ các trường khác của layer; baker ưu tiên `artworkAssetId`/`assetId` trước media path từ `src`. Nếu dùng lại nguyên layer preview để bake, cần xác minh asset ID cũng được cập nhật để output không tham chiếu ảnh cũ. Đây là **rủi ro theo code paths**, chưa chứng minh bug thực tế hay luồng production dùng helper đó. [Preview helper](https://github.com/MakeIT-POD/fe-editor/blob/f97688dd151e15957e00cc4181124809debf701e/src/components/artwork/editor/panels/shared/buyerPreview/previewSource.ts#L19) · [asset precedence](https://github.com/MakeIT-POD/core/blob/c6c5246d98206ce0058b2dec970a572b17985fa0/src/artwork/bake/assets.ts#L56).

## Kiểm tra sâu hợp đồng lưu và tạo option — 03/11/2026

Thông tin anh Hoàng Anh cung cấp: team đang từng bước kiến trúc lại các personalize tools thành plugin và công việc chưa hoàn thiện. Khảo sát này bám theo nền team đã xây; các điểm dưới đây là phần cần phối hợp kiểm chứng, không mặc định thay thế thiết kế của team.

### Đường lưu: hai biểu diễn cần kiểm tra bằng chạy thật

- Editor Dynamic Image cập nhật `config.allowUpload` và `config.selectedCollections`. Test serialization của core cho thấy khi bật, payload update ví dụ giữ `type: IMAGE` với hai trường đó; khi tắt, danh sách được làm rỗng. FE gọi serializer này trong luồng lưu Artwork. [Editor](https://github.com/MakeIT-POD/fe-editor/blob/f97688dd151e15957e00cc4181124809debf701e/src/components/artwork/editor/panels/shared/personalize/DynamicMediaPersonalizeTab.tsx#L41) · [Test payload](https://github.com/MakeIT-POD/core/blob/c6c5246d98206ce0058b2dec970a572b17985fa0/src/artwork/serialization/__tests__/artworkSerialization.personalize.test.ts#L100) · [FE save](https://github.com/MakeIT-POD/fe-editor/blob/f97688dd151e15957e00cc4181124809debf701e/src/lib/artwork/artworkSaveRequest.ts#L44).
- Ở nhánh backend đã rà, loại `dynamic-image` có đường xử lý riêng cho `config.personalization.enabled` và `collectionIds`; service xác thực và có code lưu vào bảng personalization cùng bảng liên kết collection, rồi dựng lại khi đọc. Khi payload không chứa `personalization`, validation cho phép bỏ qua. [Validation](https://github.com/MakeIT-POD/be-editor/blob/b5bfbddbc99df3a18ab926942c5a967ec5832b01/src/modules/artwork/services/layer-personalization.service.ts#L40) · [Lưu](https://github.com/MakeIT-POD/be-editor/blob/b5bfbddbc99df3a18ab926942c5a967ec5832b01/src/modules/artwork/services/layer-personalization.service.ts#L279) · [Đọc lại](https://github.com/MakeIT-POD/be-editor/blob/b5bfbddbc99df3a18ab926942c5a967ec5832b01/src/modules/artwork/services/layer-personalization.service.ts#L449).
- **Khoảng trống cần kiểm chứng:** hai code path và test đã xem thể hiện kiểu layer và cấu trúc dữ liệu khác nhau. Chưa thấy cầu nối chuyển giữa chúng trong các đoạn đã rà. Không kết luận dữ liệu chắc chắn mất: FE có thể lưu cấu hình theo biểu diễn `IMAGE` riêng, hoặc có adapter khác/chênh phiên bản chưa được xác định. Đặc biệt, bảng personalization riêng có được cập nhật từ thao tác editor thông thường hay không vẫn chưa được chứng minh.
- Test ưu tiên trong môi trường tích hợp: tạo Dynamic Image, bật và chọn hai collection, lưu, tải lại và kiểm tra cả payload, response, trạng thái UI, layer type và dữ liệu backend; lặp lại với tắt/bật, chỉnh sửa, hai element và shared layer. So sánh kết quả thực tế với contract team đang triển khai trước khi sửa hay chọn một biểu diễn chuẩn.

### Điểm nối option và kết quả in

- Endpoint option mặc định **trả bản nháp, không tự lưu**. Mapper hiện gắn option với source layer/shared layer nhưng chọn loại theo layer, không kiểm tra `enabled`, và image swatch có một item lấy tham chiếu asset layer. Vì vậy cần một bước riêng xác định capability nào đang bật và lấy danh sách ảnh hợp lệ từ collection; cách hợp nhất với các chỉnh sửa seller là phần thiết kế cần xác nhận. [Endpoint](https://github.com/MakeIT-POD/be-editor/blob/b5bfbddbc99df3a18ab926942c5a967ec5832b01/src/modules/campaigns/campaign.controller.ts#L63) · [Mapper](https://github.com/MakeIT-POD/be-editor/blob/b5bfbddbc99df3a18ab926942c5a967ec5832b01/src/modules/campaigns/utils/default-option-set.mapper.ts#L42).
- Endpoint mang tên `print-files/regenerate` gọi `findPrintFiles`, hàm này chỉ đọc trường URL printfile đã lưu trong các dòng đã xem. Chưa xác định được nơi render và snapshot thật; không được dùng endpoint đó làm bằng chứng file được tạo lại. [Controller](https://github.com/MakeIT-POD/be-editor/blob/b5bfbddbc99df3a18ab926942c5a967ec5832b01/src/modules/orders/order.controller.ts#L169) · [Service](https://github.com/MakeIT-POD/be-editor/blob/b5bfbddbc99df3a18ab926942c5a967ec5832b01/src/modules/orders/order.service.ts#L297).

### Điều kiện để kết thúc chặng khảo sát và bắt đầu POC tích hợp

1. Có một kết quả save–reload thực tế cho Dynamic Image ở baseline đã ghi ở trên và đối chiếu với team để thống nhất biểu diễn dữ liệu.
2. Xác định đúng điểm gọi option draft và quy tắc lấy ảnh từ collection; ghi rõ phần đang dùng dữ liệu mẫu.
3. Thiết kế và kiểm chứng phần nối lựa chọn buyer, dữ liệu order và tạo printfile như công việc mới; xác định thành phần sẵn có và người phụ trách cùng team. POC phải phân biệt output thử với pipeline in dùng thật.
4. Chốt cùng Tech Lead điểm mở rộng thích hợp trên kiến trúc plugin đang làm, bao gồm khả năng tương thích dữ liệu cũ. Quy tắc sản phẩm có ảnh hưởng đến seller hoặc buyer đưa anh Hoàng Anh quyết định.

Chưa chạy test tích hợp: các bản source khảo sát chưa cài dependency, và chưa xác định được môi trường FE–BE có dữ liệu shop/collection tương ứng. Các test hiện tại được dùng làm bằng chứng về ý định và payload tại từng code path, không phải bằng chứng end-to-end.

## Đề xuất lát cắt kiểm chứng tiếp

1. **Khóa baseline và hợp đồng hiện tại:** dùng đúng phiên bản core frontend đang dùng; test lưu/tải Dynamic Image, toggle ON/OFF, collection và shared layer qua FE–BE. Làm rõ mapping giữa hai biểu diễn cấu hình.
2. **Thêm lớp capability nội bộ cho Dynamic Image:** khai báo nguồn ảnh, giá trị buyer và đích element; dùng `image` có sẵn cho thiết kế và bake. Phân biệt hợp đồng loại layer hiện có và hợp đồng personalization cần mở rộng; không thay thế registry core.
3. **Option draft có nguồn:** đọc cấu hình đã lưu, chỉ đề xuất option khi capability bật và có dữ liệu hợp lệ; giữ source ID/shared ID, không ghi đè cấu hình seller. Thiết kế xử lý nhiều option/nhiều element mà không cố định 1:1; điều kiện chi tiết và option bị ẩn theo quyết định Option Set.
4. **Resolve và preview:** buyer chọn asset có ID, nguồn, kích thước và version phù hợp; host kiểm tra quyền shop/collection và gửi tới đúng element. Kết quả hợp nhất thiết kế gốc, personalize setting và input; kiểm tra hai element và lựa chọn liên tiếp. Editor preview là bằng chứng một phần, vẫn cần điểm nối storefront thật.
5. **Snapshot và output:** thí nghiệm giữ đúng asset ID tương ứng với ảnh mới, khóa nguồn dữ liệu và version; chạy bake/render từ snapshot, so nội dung, transform, opacity, blending với preview. Nếu chưa tiếp cận được pipeline in thật, gọi rõ là output mô phỏng, không khẳng định production printfile.
6. **Khả năng tổng quát:** so contract với Text, Calendar và plugin kind QR; đo các giới hạn trước khi đề xuất mở cho developer ngoài. Cơ chế cài đặt, cách ly và cấp quyền là công việc riêng chưa được chứng minh bởi registry nội bộ.

## Câu hỏi cho Tech Lead / team in

- Những thành phần storefront, order, render hoặc hạ tầng nào đã có và có thể tích hợp với logic mới? Ai phụ trách và có test/tiêu chuẩn đối chiếu nào?
- Bản FE và BE hiện hành map `allowUpload` / `selectedCollections` với `personalization.enabled` / `collectionIds` ra sao khi lưu, reload, tắt/bật hoặc clone? Khi shared layer dùng nhiều layout thì đồng bộ thế nào?
- Định danh asset nào bất biến đủ cho render đơn cũ; có cần giữ bản sao, và khi asset bị thay/xóa thì xử lý thế nào?
- Có thể dùng chung contract capability giữa builtin image và layer plugin mới mà vẫn giữ compatibility và quyền ở từng môi trường không?
- Khi bake thiếu layer hoặc lỗi asset, pipeline in phát hiện và chặn thành phẩm thiếu nội dung như thế nào? Quy định retry/alert cần được team in xác nhận.
