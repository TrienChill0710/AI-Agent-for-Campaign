# Đề xuất kiến trúc — Personalization Plugin Platform

> **Status:** Draft để nghiên cứu và thảo luận; không phải quyết định kiến trúc được duyệt hay Engineering Handoff.  
> **Ngày:** 2026-11-03  
> **Product spec:** [Personalization Plugin Platform](product-spec.md)

## 1. Câu hỏi và khuyến nghị

Làm sao để developer ngoài MakeIt xây tool personalize mới, trong khi Artwork Editor, Option Set, storefront và printfile vẫn hiểu nhau?

**Khuyến nghị ban đầu:** xây một **plugin host** (phần nền do MakeIt kiểm soát) và **plugin contract** có version. Plugin khai báo loại element, Design Settings, Personalize Settings, option mapping và cách tạo kết quả. MakeIt quản lý đời sống plugin, quyền, dữ liệu và các luồng chung; plugin xử lý logic riêng của tool trong môi trường được giới hạn.

Đề xuất công bố contract theo từng khả năng thực sự hỗ trợ; không ép mọi plugin dùng một kiểu element hoặc một UI. PO chọn **Dynamic Image là plugin thử đầu tiên**; tiếp tục đối chiếu Text và một case nhiều input hoặc nhiều thành phần như Calendar để tìm giới hạn của contract trước khi mở cho developer bên ngoài. Lát cắt Dynamic Image: [đề xuất POC](dynamic-image-poc.md).

**Cập nhật từ source 03/11/2026:** MakeIt đã có layer plugin API, `LayerSet`, bake và frontend registry; chúng được ghép lúc build và chưa bao gồm personalization plugin platform hay cách ly code ngoài. Dynamic Image hiện là biến thể image có sẵn, nên đề xuất trước mắt là bổ sung contract/capability personalization trên nền này và kiểm tra cả plugin kind mới, không dựng lại layer registry. Backend đã có mapper Option Set nhưng chưa xét personalization. Ngày 04/11/2026, anh cho biết logic vừa hỏi về storefront/printfile hiện chưa có; cách hiểu làm việc là đoạn nối lựa chọn buyer đến printfile cần xây mới, chưa kết luận mọi thành phần storefront/order/render đều chưa có. Bằng chứng và baseline: [đối chiếu source hiện tại](current-system-assessment.md); phương án lát cắt: [Dynamic Image POC](dynamic-image-poc.md).

Đây là hướng kiến trúc cần Tech Lead kiểm chứng với source, hạ tầng, chi phí và yêu cầu vận hành. PO đã chốt giai đoạn thử đầu chỉ dành cho team MakeIt viết và dùng plugin nội bộ. Mục tiêu dài hạn vẫn là cho người dùng code và cài plugin; thời điểm mở rộng chưa chốt. Không suy ra họ phải được chạy code tùy ý trong mọi môi trường ngay từ phiên bản đầu.

## 2. Bức tranh tổng thể

```text
Plugin developer
  └─ SDK + kiểm tra contract + công cụ thử → Plugin package (có version)
                                                    │
                         Registry / installation / compatibility / permissions
                                                    │
                ┌────────────────────── MakeIt host ┴─────────────────────┐
                │                                                         │
Artwork Editor ─┼─ lưu element + Design Settings + Personalize Settings   │
                │                   │                                     │
Option Set ─────┼─ tạo option + liên kết; seller chỉnh type / condition  │
                │                   │                                     │
Storefront ─────┼─ buyer input → điều kiện → đúng đích → preview          │
                │                   │                                     │
Orders / print ─┼─ snapshot đầu vào + version → render → printfile       │
                └─────────────────────────────────────────────────────────┘
```

Phần trong khung là trách nhiệm do MakeIt điều phối; các thao tác xử lý theo plugin phải chạy ở runtime phù hợp. Đường vẽ thể hiện quan hệ logic, không có nghĩa code chạy trong cùng process, hoặc đã tồn tại trong MakeIt.

**Điểm nối quan trọng:** runtime ở Editor, storefront và production có điều kiện khác nhau. Một plugin code chạy tốt trong trình duyệt không tự động chạy được ở server hoặc tạo file in chất lượng cao. Phải thiết kế và kiểm chứng từng môi trường.

## 3. Bản hợp đồng cần chuẩn hóa

Bảng dưới mô tả **thông tin và hành vi**, chưa khóa tên API hay JSON schema. Các trường bắt buộc/tùy chọn sẽ được chốt sau thí nghiệm.

| Nhóm | Nội dung đề xuất | Ví dụ / điều cần tránh |
|---|---|---|
| Identity | ID ổn định, tên, nhà phát triển, plugin version, SDK/contract version, capabilities, package integrity. | Tên hiển thị đổi không làm mất liên kết. |
| Element types | ID loại element, metadata, khả năng tạo, cấu trúc nhóm/con nếu được hỗ trợ, trạng thái và constraints. | Một plugin có thể khai báo nhiều loại; không giả định một tool = một layer. |
| Design schema | Setting ID, kiểu dữ liệu, default, ràng buộc, quan hệ phụ thuộc, loại control hoặc gợi ý hiển thị. | Text có font/color; QR có shape/logo; default phải tạo được hình mẫu có ý nghĩa. |
| Personalize schema | Capability ID, seller bật/tắt/cấu hình gì, giá trị buyer, giới hạn, nguồn, quan hệ với Design Settings, giá trị mẫu. | Không coi toàn bộ setting cá nhân hóa là một danh sách phẳng. |
| Option declaration | Quy tắc sinh nhóm option, option type được hỗ trợ, nhãn/giá trị ban đầu, validation chung/riêng, option source và đích binding. | Seller có thể sửa những cấu hình Option Set được phép; không ghi đè lại khi quay lại. |
| Binding | Định danh element instance/group, capability, đầu vào và đích; hỗ trợ mô hình nhiều đích và nhiều nguồn khi kịch bản yêu cầu. | Cần kiểm thử một ngày cập nhật nhiều phần Calendar, hai Text cùng loại hoạt động độc lập. |
| Resolve / validation | Kết hợp config seller, buyer values và tài nguyên; validate, trả lỗi có cấu trúc; định nghĩa thứ tự ưu tiên/default và output hợp lệ. | Không đoán cách xử lý giá trị ẩn, trống hoặc invalid; tuân rule Option Set đã chốt. |
| Render / output | Đầu vào, mục tiêu editor/storefront/print, kích thước và độ phân giải, tài nguyên, kiểu output, lỗi/giới hạn. | Preview và print có thể dùng đường xử lý khác nhau, nhưng phải có quy tắc nhất quán kiểm thử được. |
| Persistence / migration | Version schema lưu, cấu hình và tham chiếu tài nguyên, cơ chế upgrade/migration, khả năng tương thích ngược. | Không âm thầm nâng cấp Campaign hoặc dữ liệu order đã ghi. |
| Permissions / lifecycle | Phạm vi dữ liệu, mạng, tài nguyên, install/upgrade/disable/uninstall, resource quotas và failure behavior. | Không giả định code đáng tin chỉ vì đã cài hoặc được duyệt. |

Phân biệt **gói plugin**, **bản cài theo phạm vi** (store/tài khoản còn chờ chốt), **element instance** và **snapshot sử dụng trong Campaign/order**. Không dùng duy nhất một ID chung để thay thế bốn thứ.

## 4. Mô phỏng dữ liệu — ví dụ Text

Ví dụ minh họa logic, không phải API cuối:

```text
Plugin type: text          Plugin version: 1.0.0
Element: title-42          Design: { font: "Roboto", color: "black" }
Personalize:               { content: enabled, color: enabled }
Generated options:         name → title-42.content; color → title-42.color
Buyer input:               { name: "Anna", color: "red" }
Resolve/render:             title-42 + design + personalize + buyer input
Kết quả:                   Anna, font Roboto, màu đỏ
```

Option label, required, condition là cấu hình Option Set; chúng không trở thành Design Settings. Hai element text có ID khác nhau; đổi màu của một element không thay đổi element còn lại. Có thể cần một option gắn nhiều element hoặc nhiều option tác động một element: contract phải biểu diễn được điều này khi quy hoạch cho phép, thay vì ép một option = một element. Khi có xung đột nhiều nguồn ghi cùng thuộc tính, quy tắc cần được xác định và validate; chưa tự chọn ưu tiên.

**Custom option Giới tính** → điều kiện hiện/ẩn option Tóc nam/Tóc nữ → buyer chọn tóc → giá trị option tóc đã liên kết được gửi đến Dynamic Image. Giá trị Custom option không được gửi vào element như một binding. Hành vi giá trị của option bị ẩn vẫn chờ quy tắc Option Set.

## 5. Điều phối runtime và trải nghiệm

### 5.1. Host / plugin boundary

**MakeIt host** chịu trách nhiệm lưu Artwork/Campaign, quản lý version và cài đặt, điều phối option/condition, quyền, asset được cấp, điều phối render, tiếp nhận/kiểm tra output, trạng thái lỗi và trace. Không để plugin tự sửa trực tiếp dữ liệu/cấu hình ngoài phạm vi được cấp.

**Plugin** cung cấp khai báo settings/capabilities, logic validate/resolve/render theo contract, thông tin cần migrate và thông báo lỗi có cấu trúc. Không tự định nghĩa lại logic condition chung hoặc ngầm thay đổi option của seller.

Quyền update dữ liệu: plugin trả kết quả/đề xuất; host kiểm tra và áp dụng theo hợp đồng và quyền của thao tác. Kênh trao đổi cần schema validation, giới hạn kích thước và nguồn gửi.

### 5.2. UI và chạy code — lựa chọn cần thí nghiệm

| Phương án | Lợi ích | Giới hạn / lựa chọn đề xuất |
|---|---|---|
| **UI do host sinh từ schema**, plugin cung cấp settings + logic | Nhất quán giao diện, kiểm soát dữ liệu/quyền tốt hơn, ít việc cho developer. | Không đủ cho mọi thiết lập phong phú. **Đề xuất làm đường chính đầu tiên.** |
| **UI tùy biến trong vùng cách ly** | Cho plugin có UI phức tạp hơn. | Tăng độ phức tạp bảo mật, accessibility và tương thích; cân nhắc sau khi có kịch bản cần thật. Không hứa mọi UI tùy ý. |
| **Code chạy có giới hạn trong browser** | Phản hồi gần tức thời, giảm một số lượt gọi server. | Phải giới hạn quyền, tài nguyên và xử lý reload/lỗi. Web Worker đơn thuần không tự giải quyết mọi vấn đề mạng/dữ liệu hay bảo mật. |
| **Code render ở dịch vụ cô lập** | Tiếp cận tài nguyên render/print được kiểm soát và tách khỏi ứng dụng chính. | Chi phí, độ trễ, cần cách ly thực thi, kiểm soát mạng/secret và xử lý hàng đợi. **Đề xuất đánh giá cho print.** |

Dùng iframe riêng origin/sandbox, CSP, chính sách quyền và message bridge là **ứng viên** cho UI/browser, không phải bảo đảm an toàn tuyệt đối. Với code server không tin cậy, chỉ dùng process, worker thread, container hoặc `vm` theo tên gọi là chưa chứng minh cách ly đủ: cần mô hình đe dọa, giới hạn CPU/memory/thời gian, filesystem, mạng, token ngắn hạn và giải pháp cách ly phù hợp do Tech Lead thẩm định. Output SVG/HTML/assets phải được kiểm tra/làm sạch theo loại trước khi host sử dụng; tránh để output biến thành code chạy ngoài sandbox.

### 5.3. Storefront → preview

1. Buyer thay đổi option; host đánh giá validation và condition theo quy tắc chung.
2. Host chọn giá trị được phép áp dụng và binding của element; không gửi Custom option như giá trị element.
3. Host tạo yêu cầu render với version, design, personalize, input và asset references phù hợp.
4. Plugin xử lý và trả kết quả / lỗi; host xác nhận request còn mới nhất và output hợp lệ.
5. Host cập nhật preview; request cũ trả chậm không ghi đè input mới. Các trạng thái pending/error không được giả thành thành công.

Quy tắc hidden option, giá trị cũ và required chờ Option Set chốt. Nếu có dịch vụ ngoài như AI Effects, cần thiết kế cụ thể độ trễ, chi phí, quyền dữ liệu, retry và trạng thái pending; không giả định mọi xử lý đều synchronous hoặc tức thời.

## 6. Preview và printfile: nhất quán có kiểm chứng

**Vấn đề:** plugin có thể thay đổi phiên bản, font, clipart, mô hình AI, dữ liệu từ API hoặc môi trường render sau khi buyer đặt hàng. Chỉ lưu option/value hiện tại là không đủ để hứa tái tạo chính xác.

**Đề xuất:** tại mốc được xác định trong flow mua hàng, lưu một **snapshot có version** gồm cấu hình Artwork/element, Option Set & binding cần thiết, giá trị buyer hợp lệ, plugin package/version (kèm integrity), contract/schema version, asset/font reference bất biến hoặc bản sao phù hợp, và các tham số render cần thiết. Cần thiết kế ownership, retention, kích thước, quyền sử dụng và xóa dữ liệu. Với xử lý không deterministic (thời gian, random, API bên ngoài, AI), lưu seed/version chưa chắc đủ; có thể cần lưu output trung gian/final asset được duyệt hoặc đánh dấu không tái tạo được. Chính sách chính xác cần kiểm chứng theo từng capability.

**Đầu ra khai báo là một ứng viên đáng thử:** plugin tạo ra bản mô tả đồ họa có cấu trúc (ví dụ text, shape, image, vector) để engine MakeIt kiểm tra và render, thay vì luôn phải chạy code plugin ở dịch vụ in. Cách này có thể giảm bề mặt chạy code bên thứ ba ở máy chủ in nhưng không tự loại bỏ rủi ro của SVG, font, ảnh, URL, dữ liệu lớn hoặc thư viện render; nó cũng có thể không biểu diễn được mọi hiệu ứng. Không tin tưởng vô điều kiện output do browser buyer gửi lên: cần xác thực nguồn, validate dữ liệu/quyền và gắn kết với đơn hàng, có phương án khi buyer sửa payload hoặc đóng trang. So sánh phương án này với render plugin trong môi trường server cô lập qua POC, không coi một phương án đã được chốt.

Print chạy qua runtime được kiểm soát, sử dụng snapshot/asset đã chốt và xuất output theo yêu cầu sản xuất. Hệ thống kiểm tra lỗi và báo trạng thái order khi không thể tạo printfile; không âm thầm thay plugin, asset hay dùng ảnh preview chất lượng thấp làm printfile. Quyết định blocking, retry, fallback và thông báo cho seller còn mở.

**Kiểm thử:** với cùng snapshot, so sánh hình học, nội dung, tài nguyên và màu giữa seller preview, buyer preview và output in theo dung sai được định nghĩa; thêm test font thiếu, asset hỏng, plugin lỗi, nâng cấp, đơn cũ, retry và output không deterministic. Chênh lệch pixel hợp lý do anti-aliasing/độ phân giải cần tách khỏi khác biệt về nội dung hoặc bố cục.

## 7. Version, thay đổi và ngừng hoạt động

- Cần phân biệt **plugin version**, **contract version**, **data schema version** và **phiên bản snapshot**. Trước cài/nâng cấp, kiểm tra tương thích và tác động.
- Option có binding định danh ổn định. Khi Artwork/setting thay đổi, phát hiện những option bị ảnh hưởng; giữ chỉnh sửa và cho seller xem, chủ động cập nhật theo quyết định PO. Mapping chi tiết thêm/sửa/xóa và conflict cần được đặc tả.
- Đề xuất Campaign đang hoạt động và order sử dụng bản đã được ghim, không tự chuyển sang plugin mới. Cần xác định chính sách update bắt buộc khi có lỗ hổng hoặc yêu cầu pháp lý, quy trình thông báo và phục hồi.
- Tắt/gỡ plugin phải có màn hình đánh giá phụ thuộc, không xóa âm thầm Artwork, order hoặc dữ liệu buyer. Chưa quyết định cho phép gỡ ngay, giữ bản chạy cũ, thay thế hoặc chặn theo trường hợp.
- Migration phải chạy có version, kiểm tra trước/sau và có cách phục hồi; không chạy đè dữ liệu duy nhất. Plugin lỗi hoặc bị thu hồi cần kế hoạch cho Campaign đang bán và đơn cũ.

## 8. Hướng triển khai theo các lát cắt

Các giai đoạn là **đề xuất nghiên cứu**, không phải roadmap được duyệt.

**A. Kiểm chứng nền hiện có.** Lập sơ đồ dữ liệu và xác minh phần Artwork, option binding, storefront, order, render có thể tái sử dụng. Thiết kế phần nối lựa chọn buyer đến printfile như logic mới theo thông tin anh cung cấp; không suy từ tên file ra hành vi đầy đủ.

**B. Chốt contract bằng các case.** Mô tả Text (nhiều setting), Dynamic Image (nguồn clipart và condition) và Calendar (một input/nhiều thành phần), bao gồm Design / Personalize, validation, liên kết, output. Viết ví dụ dữ liệu, hợp đồng version và tiêu chí kiểm thử; kiểm tra những màn hình option đã chốt.

**C. Proof of concept nội bộ.** Dựng host adapter cùng một plugin ví dụ chạy trong môi trường thử, làm một lát dọc: thêm vào Artwork → chỉnh setting → sinh/điều khiển option → preview → tạo output in từ snapshot. Thử đầu ra khai báo với Text, Dynamic Image và một element tạo hình phức tạp; đánh giá khả năng biểu diễn hiệu ứng, kích thước đầu ra, font/ảnh, độ chính xác print và hiệu năng trên điện thoại thật. So sánh với server runtime cô lập cho những gì đầu ra khai báo không hỗ trợ. Có test hai instance, condition với Custom, lỗi, buyer gửi payload đã sửa và nâng cấp. Nếu runtime print chưa sẵn sàng, phải ghi rõ phần mô phỏng và giới hạn; không báo đã chứng minh production.

**D. Developer experience và private install.** SDK/schema, plugin validator, bộ test contract, tài liệu/ví dụ, sandbox, cài private, logs và recovery là các năng lực cần đánh giá theo giai đoạn. Giai đoạn thử đầu chỉ dành cho team nội bộ; chưa chốt khi nào thử bên ngoài. Trước khi mở rộng ra bên ngoài cần đánh giá threat model, phân quyền, dữ liệu buyer, load và chính sách vận hành.

**E. Mở rộng hệ sinh thái.** Dựa trên kết quả và quyết định business, xem xét public distribution, review, quản lý publisher, chia sẻ/thu phí và các capability mạnh hơn. Không mặc định phải làm marketplace trước khi chứng minh plugin hoạt động.

## 9. Bằng chứng nội bộ đã kiểm tra

Kiểm tra tĩnh local **prototype** 03/11/2026, không khẳng định production hoặc hành vi end-to-end:

- `FE-build/src/components/artwork/editor/layers/canvasItemRegistry.ts`: registry ánh xạ các layer kind như text, image, vector, starmap và crossword tới React canvas components qua import tĩnh. Đây là điểm nối có thể nghiên cứu cho adapter, **không chứng minh đã có runtime cài plugin động**.
- `FE-build/package.json` có dependencies `konva`, `react-konva`, `pixi.js`; cần đọc đường render cụ thể trước khi chọn output và adapter, không suy ra mọi element đều dùng cùng engine.
- `BE-build/src/modules/campaigns/contracts/option-origin.enum.ts` phân biệt `PERSONALIZE` và `CUSTOM`; `option-type.enum.ts` liệt kê option type. Chỉ xác nhận định nghĩa enum, chưa xác minh binding/condition/runtime.
- [Option Set product spec](../../campaign/step3-option-set/product-spec.md) ghi các rule đã chốt, riêng custom option đã được PO làm rõ tiếp trong hội thoại.

Prototype là local clone riêng, có thể khác production. Chưa kiểm tra đầy đủ storefront, print pipeline, bảo mật và database migration. Để định vị source prototype, dùng tìm file/text trực tiếp trong các clone riêng vì semantic index của workspace bot không bao phủ repo này.

## 10. Research tham chiếu và việc cần làm tiếp

Researcher đã khảo sát Figma, Shopify và Canva. Em đối chiếu trực tiếp ba nguồn và ghi các điểm có thể dùng làm đầu vào kiến trúc, **không áp nguyên trạng cách làm hoặc giới hạn của các nền tảng này cho MakeIt**:

- [Figma — How Plugins Run](https://developers.figma.com/docs/plugins/how-plugins-run/): logic plugin chạy trong sandbox trên main thread, không trực tiếp dùng browser APIs; iframe có thể cung cấp UI/browser APIs và trao đổi thông điệp với phần logic. Giới hạn mạng tùy cấu hình manifest có các phạm vi áp dụng cần đọc kỹ. Đây là tham khảo cho Editor, không chứng minh cách làm storefront hay print của MakeIt.
- [Shopify — Remote DOM](https://github.com/Shopify/remote-dom): cho phép môi trường cách ly mô tả cây giao diện để host hiển thị, hỗ trợ cả iframe và Web Worker; host cần cấu hình danh sách phần tử được phép. Worker không bảo đảm tự thân chặn mọi truy cập mạng hoặc không ảnh hưởng hiệu năng. Đây là tham khảo cho UI mở rộng, chưa chứng minh cần dùng thư viện này.
- [Canva — Creating App Elements](https://www.canva.dev/docs/apps/creating-app-elements/): app element có data và hàm render; tài liệu khuyến nghị cùng data trả cùng kết quả. Đây là đầu vào để thử contract và đầu ra khai báo. Trang này **không xác nhận** cơ chế chạy code hoặc render export phía server của Canva.

Researcher đã đính chính báo cáo, tách bằng chứng nguồn, diễn giải và đề xuất; bản nghiên cứu ở `/Users/anhpham99/Assistant Knowledge/research/plugin-architecture-for-personalization-elements.md`. Researcher đã sửa chi tiết về Remote DOM: README ghi rõ nếu không cấu hình `elements` thì tên phần tử không bị giới hạn, vì vậy host cần chủ động cấu hình policy thay vì dựa vào mặc định. Không coi WebAssembly tự thân bảo đảm cách ly hoàn toàn hoặc ấn định timeout, lưu font vĩnh viễn hay một cơ chế in cụ thể trước khi đánh giá. Nghiên cứu tham khảo ngày 03/11/2026; truy vấn đối chiếu: “Figma plugins architecture sandbox UI iframe manifest permissions official documentation” và “Shopify app extensions UI extensions sandbox capabilities version api official docs”.

| Việc cần kiểm | Ai/đầu vào | Kết quả mong muốn |
|---|---|---|
| Vẽ data flow và version thật của Artwork, Option Set, storefront, order/print | Tech Lead + source, dữ liệu không nhạy cảm | Danh sách điểm nối và khoảng trống; độ tin cậy theo từng môi trường. |
| Chốt 3 case Text, Dynamic Image, Calendar từ quy hoạch mới | PO/BA/Design | Bảng settings, input/output, multi-binding và quy tắc chưa chốt. |
| Threat model & isolation proof | Tech Lead / security | Ranh giới tin cậy, lạm dụng, quyền mạng/data, quotas và kiểm thử. |
| Chứng minh print tương ứng buyer preview | Tech Lead/print domain | Snapshot, phụ thuộc, parity tests và cách xử lý non-determinism. |
| Đưa các lựa chọn business lên PO theo từng nhóm | PO, sau khi có đề xuất và trade-off | Audience, private/public, quyền, policy version và phạm vi release. |

Tất cả là đề xuất; Tech Lead sở hữu thẩm định kiến trúc triển khai, PO quyết định product/business và scope.
