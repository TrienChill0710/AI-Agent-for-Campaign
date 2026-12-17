# Dynamic Image — Đề xuất kiểm chứng plugin đầu tiên

> **Status:** `ready-for-dev` (POC nội bộ đầu tiên của Personalization Plugin Platform)  
> **Quyết định PO:** giai đoạn thử đầu chỉ team MakeIt viết và dùng plugin; Dynamic Image là kịch bản thử đầu tiên. Mục tiêu về sau là người dùng tự viết và cài plugin.  
> **Liên quan:** [Product spec](product-spec.md) · [Kiến trúc](architecture-proposal.md) · [Option Set](../../campaign/step3-option-set/product-spec.md) · [Plugin Editor Anatomy](artifacts/plugin-editor-anatomy/README.md)

## 1. Mục tiêu

Chứng minh một plugin Dynamic Image có thể đi qua luồng chung từ Artwork đến option, buyer preview và đầu ra phục vụ in mà vẫn giữ thiết lập thiết kế và đúng ảnh buyer chọn. Đây là một phép thử nội bộ để tìm giới hạn contract, không chứng minh toàn bộ nền tảng sẵn sàng cho developer bên ngoài hoặc production.

Nguồn nghiệp vụ hiện có: [Đặc tả Dynamic Image](../elements/image/dynamic-image/product-spec.md) trong `SPEC/artwork/elements/image/` cần đối chiếu với quy hoạch/Figma hiện hành. Bản Personalize mô tả seller bật cho buyer chọn ảnh từ các collection; Design mô tả transform, opacity, blending; mỗi element cấu hình độc lập. Không mặc định mọi chi tiết BA draft đã được duyệt hoặc đã có trên production. Tài liệu dùng seller cho người thiết lập và buyer cho người mua.

**Cập nhật sau đối chiếu source:** Dynamic Image đang là biến thể của image có sẵn; core đã có layer plugin và cơ chế bake. Đề xuất thử personalization adapter trên image hiện hành, thay vì mặc định đăng ký Dynamic Image thành một layer kind mới. Option mapper hiện chưa dựa vào trạng thái personalize. Ngày 04/11/2026, anh cho biết logic vừa hỏi về storefront/printfile hiện chưa có; cách hiểu đang dùng là phần nối lựa chọn buyer đến tạo printfile cần được xây mới. Không từ đó suy ra toàn bộ storefront, order hay engine render chưa tồn tại. Xem [đánh giá nền hiện tại và source](current-system-assessment.md).

## 2. Kịch bản minh họa

1. Team tạo plugin Dynamic Image mẫu và đăng ký trong môi trường thử nội bộ. Seller thử thêm hai element, mỗi element có ID riêng.
2. Seller thiết lập kích thước, vị trí và hình thức, bật personalize và chọn collection ảnh cho từng element. Những chi tiết được phép cấu hình cần đối chiếu thiết kế hiện hành.
3. Khi vào Option Set, host tạo option phù hợp và binding tới đúng element theo khai báo plugin. Seller chỉnh label, type và condition theo quy tắc Option Set.
4. Buyer chọn ảnh hợp lệ → host gửi lựa chọn và cấu hình tới plugin → plugin trả kết quả được host dùng cập nhật preview. Element còn lại không bị thay đổi.
5. Tại thời điểm cần xác định trong luồng order, lưu snapshot gồm lựa chọn, thiết kế, phiên bản plugin và tham chiếu/bản sao asset phù hợp. Tạo output in từ snapshot và đối chiếu với preview.

Ví dụ này là đề xuất cho POC, không phải mô tả hệ thống hiện tại. Bước tạo output chỉ được coi là chứng minh nếu đi qua pipeline in thực tế hoặc được ghi rõ là mô phỏng và giới hạn.

## 3. Contract cần thử

| Thành phần | Plugin cung cấp / nhận | Host MakeIt chịu trách nhiệm |
|---|---|---|
| Identity | ID plugin, version, loại element, version contract. | Đăng ký plugin, kiểm tra tương thích, định tuyến tới đúng version. |
| Element và Design Settings | Schema và xử lý các thiết lập cần cho Dynamic Image; ID instance do host quản lý. | Lưu instance/config, cung cấp tài nguyên theo quyền và phối hợp canvas. |
| Personalize Settings | Khai báo khả năng chọn ảnh và ràng buộc về nguồn ảnh được hỗ trợ. | Lưu cấu hình seller, cấp dữ liệu nguồn hợp lệ theo ngữ cảnh. |
| Option và binding | Đề xuất option chọn ảnh từ nguồn đã cấu hình, mô tả đích nhận giá trị. | Sinh option, lưu chỉnh sửa seller, xử lý condition và gửi giá trị tới đúng instance. |
| Resolve / preview | Nhận design, personalize, ảnh đã chọn và thông tin tài nguyên được phép; trả kết quả hoặc lỗi có cấu trúc. | Kiểm tra input/output, điều phối render và tránh kết quả cũ ghi đè lựa chọn mới. |
| Snapshot / output | Khai báo dữ liệu và asset cần thiết để tái tạo; cung cấp output theo phương án thử. | Ghim version, lưu snapshot và asset theo chính sách; kiểm tra output, chuyển tới pipeline in. |

Đây là ranh giới trách nhiệm đề xuất, chưa chốt API hoặc schema. Nguồn ảnh cần được xác thực và giới hạn quyền; không mặc định plugin được truy cập toàn bộ thư viện hoặc tải URL tùy ý. Custom option không liên kết trực tiếp tới element: nếu dùng Custom option làm condition, chỉ option ảnh được liên kết mới gửi lựa chọn đến Dynamic Image.

## 4. Hướng build và thứ tự kiểm chứng

1. **Khảo sát nền thật:** theo dõi dữ liệu element, collection, option binding, preview và order/print hiện có; phân biệt prototype với production và ghi rõ điểm nối chưa có.
2. **Định nghĩa dữ liệu thử:** hai element, hai collection và ảnh có định danh ổn định; cấu hình design và personalize, option, binding, buyer input, plugin version và snapshot. Làm rõ asset/version phù hợp khi ảnh nguồn bị sửa hoặc xóa.
3. **Dựng host adapter và plugin nội bộ:** tích hợp qua điểm nối được xác nhận. Kiểm tra giới hạn môi trường thực thi, quyền dữ liệu và validation. Cách đăng ký/cài cho team nội bộ có thể tối giản; không suy ra trải nghiệm cài cho khách hàng đã hoàn chỉnh.
4. **Đi qua preview:** tạo option từ cấu hình, chọn ảnh, render đúng element; kiểm tra hai instance, chỉnh design, đổi nhanh lựa chọn và lỗi tải ảnh. Giữ thay đổi seller khi Artwork được cập nhật theo Option Set spec.
5. **Thử đầu ra in:** so sánh ứng viên plugin trả mô tả ảnh có cấu trúc cho engine MakeIt với render plugin trên môi trường server cô lập nếu cần. Đo khả năng đáp ứng biến đổi hình ảnh, tài nguyên và chất lượng; không mặc định phương án nào khả thi trước khi thử.
6. **Đánh giá giới hạn:** tổng hợp kết quả, phần mô phỏng và khoảng trống; đối chiếu Text và Calendar để xem contract có quá phụ thuộc vào Dynamic Image không trước khi chuẩn hóa rộng.

## 5. Các kiểm tra có ý nghĩa

- Chọn ảnh A cho element 1, ảnh B cho element 2 → mỗi element hiển thị đúng ảnh và giữ design riêng; reload vẫn khôi phục đúng cấu hình đã lưu trong môi trường thử.
- Seller thay đổi thiết kế → preview và output dùng thiết kế mới cùng lựa chọn buyer hợp lệ; không ghi đè thiết kế gốc bởi buyer input.
- Custom option điều khiển hiển thị option ảnh → bản thân Custom option không làm đổi Artwork. Hành vi giá trị của option bị ẩn đang chờ chốt ở Option Set.
- Chọn ảnh nhanh A rồi B, A trả về muộn → kết quả cuối phải là B. Lỗi tải ảnh/render được báo rõ, không giả là thành công.
- Asset bị thay/xóa, plugin được nâng cấp hoặc bị thiếu sau order → đo khả năng tái tạo từ snapshot; ghi rõ tình huống thất bại và cách xử lý còn phải quyết định.
- Cùng snapshot, so sánh nội dung ảnh, bố cục, opacity/blending và biến đổi giữa preview và output in theo tiêu chuẩn chấp nhận sẽ thống nhất với team in.

## 6. Đề xuất luồng mới từ lựa chọn buyer đến printfile — 04/11/2026

Đây là **phương án thiết kế để thảo luận**, chưa được implement hoặc duyệt. Phạm vi xác nhận ở phần đầu tài liệu là cách hiểu từ trao đổi với anh; những thành phần hiện hữu cần được team đối chiếu. Theo định hướng sản phẩm, buyer checkout qua Shopify bình thường và MakeIt tạo printfile **sau checkout**.

### Các bước đề xuất

| Bước | Dữ liệu vào → kết quả | Cần xây hoặc kiểm chứng |
|---|---|---|
| 1. Chuẩn bị campaign | Artwork + Design/Personalize Settings + Option Set đã publish → cấu hình và binding có phiên bản. | Đọc đúng collection đã bật, tạo option theo năng lực thực tế; giữ chỉnh sửa của seller và ID đích ổn định. |
| 2. Buyer chọn ảnh | Lựa chọn option → kiểm tra theo cấu hình campaign → cập nhật đúng element trong preview tạm. | Bảo toàn vị trí, kích thước và hiệu ứng; hai element độc lập; lựa chọn mới nhất thắng. Không ghi lựa chọn tạm vào Artwork gốc. |
| 3. Trước khi thêm vào giỏ | Cấu hình đã publish + lựa chọn hợp lệ → **snapshot bất biến** cho lần personalize đó và một mã tham chiếu. | Đề xuất server kiểm tra quyền shop, campaign, binding và ảnh thuộc nguồn cho phép; lưu đúng phiên bản/tài nguyên cần để tái tạo. Cơ chế gắn mã vào đúng item giỏ hàng Shopify còn cần kiểm chứng. |
| 4. Sau checkout | Thông tin order/item từ Shopify + mã tham chiếu → liên kết order item với snapshot đã xác thực. | Thiết kế cách nhận và xác minh sự kiện, chống xử lý trùng và liên kết nhầm shop, sản phẩm, item hoặc snapshot; không tin payload do trình duyệt tự gửi. |
| 5. Tạo file | Snapshot đã khóa → áp lựa chọn lên bản sao Artwork → bake/render → kiểm tra → lưu printfile và gắn kết quả với order. | Đề xuất dùng lại core bake/RenderSpec khi đáp ứng yêu cầu, có worker hoặc cơ chế bất đồng bộ; không giả định renderer hay hàng đợi đã có. Mỗi retry phải dùng cùng snapshot. |
| 6. Theo dõi kết quả | Trạng thái xử lý → seller/team biết file sẵn sàng hoặc lỗi cần xử lý. | Đề xuất các trạng thái `pending`, `processing`, `ready`, `failed` và khả năng retry; trải nghiệm seller, thời hạn và chính sách xử lý sự cố cần chốt. |

Nếu giá trị hoặc tài nguyên chưa hợp lệ, hệ thống cần báo lỗi; không được đánh dấu đã tạo thành công file thiếu hoặc sai ảnh. Mốc tạo snapshot trước giỏ là phương án đề xuất để không phụ thuộc việc buyer còn mở trình duyệt sau checkout; kiểm tra thêm việc sửa lựa chọn trong giỏ, thời hạn giữ dữ liệu và cách Shopify truyền tham chiếu trước khi chốt. Không tự suy ra checkout bị chặn khi render lỗi; quy tắc đó còn chờ PO.

### Dữ liệu tối thiểu để thử

Ví dụ dưới đây mô tả quan hệ, **không phải API hoặc schema đã chốt**:

```text
snapshot S1, version 1
  shop + campaign version + product/variant đã chọn
  artwork/layout version + design settings + personalize settings
  option binding: hair-choice → element E1
  buyer choice: hair-choice → asset A, phiên bản hoặc bản sao A1
  element E1: vị trí, kích thước, xoay, opacity và blending
  plugin/contract version + thông tin render cần thiết
  print target: kích thước, định dạng, độ phân giải theo sản phẩm

Shopify order / line item → snapshot S1 → printfile + trạng thái
```

Với hai Dynamic Image, lưu binding và asset riêng cho từng element. Tham chiếu asset phải đủ ổn định để đơn cũ không đổi theo thư viện; nếu hệ thống chưa có version bất biến, cần đánh giá giữ bản sao được phép. Khi áp ảnh, cập nhật **cả định danh asset lẫn dữ liệu nguồn/kích thước** tương ứng: core baker ưu tiên asset ID, nên chỉ đổi URL preview có thể tạo output từ ảnh cũ. Đây là rủi ro cần test, chưa kết luận là bug của production.

### Ranh giới plugin và tiêu chí thử

- Plugin/adapter đề xuất option, kiểm tra giá trị theo capability và chuyển lựa chọn hợp lệ thành thay đổi cho đúng element. Host MakeIt điều phối option/condition, quản lý snapshot, xác thực tài nguyên, order, render và lỗi. Cách biểu diễn đầu ra và runtime vẫn là đề xuất để Tech Lead thẩm định.
- Một option có thể ảnh hưởng nhiều thành phần nếu rule cho phép; một element có thể nhận nhiều option. Custom option có thể làm condition nhưng không tự sửa Artwork. Quy tắc option bị ẩn và giá trị cũ vẫn chưa chốt.
- **Đường thành công:** chọn ảnh A/B cho hai element → preview đúng → thêm vào giỏ → nhận order thử → chạy xử lý sau checkout → file có A/B đúng vị trí, đúng phiên bản và thông số in thống nhất với team.
- **Tái lập:** sau khi thêm vào giỏ, đổi/xóa ảnh thư viện hoặc cập nhật plugin → đơn thử vẫn dùng snapshot phù hợp hoặc báo lỗi rõ; không âm thầm đổi sang ảnh khác.
- **Độ tin cậy:** hai item trong một order có lựa chọn khác nhau không bị lẫn; sự kiện order lặp không tạo file/trạng thái trùng; retry không thay đổi lựa chọn; snapshot sai shop hoặc asset không hợp lệ bị từ chối.
- **Giới hạn:** kết quả thử nội bộ cần nêu rõ phần storefront, Shopify, order hoặc renderer nào được mô phỏng. Chỉ gọi là printfile sẵn sàng sản xuất sau khi được kiểm tra với pipeline và tiêu chuẩn in thật.

Cần Tech Lead xác định điểm tích hợp hiện có, cơ chế lưu/chuyển snapshot và điều kiện kỹ thuật; team in xác định định dạng, kích thước, độ phân giải và sai lệch chấp nhận giữa preview và file in. Các quyết định về trải nghiệm khi ảnh không hợp lệ, sửa lựa chọn trong giỏ và xử lý order lỗi cần đưa PO xem xét.

## 7. Chưa chốt hoặc cần kiểm chứng

- Design/personalize settings, danh sách collection, default và behavior OFF/ON trong BA draft cần đối chiếu Figma/quy hoạch mới. Không suy ra tất cả hành vi của draft là quyết định PO.
- Option type chính xác, default/initial image, xử lý option ẩn và ảnh không còn hợp lệ cần nối quyết định của Option Set.
- Cách xác định ảnh và bản sao bất biến, quyền sử dụng tài nguyên, thời điểm snapshot, giới hạn dung lượng và thời gian lưu.
- Những phần storefront, order và render có thể tái sử dụng và môi trường tích hợp phù hợp cần được xác định cùng Tech Lead. Logic mới cần được thiết kế và chứng minh; không coi output mô phỏng là printfile production.
- Điều kiện để mở cho developer bên ngoài, cơ chế phân phối, quyền và bảo mật vẫn chưa chốt.
