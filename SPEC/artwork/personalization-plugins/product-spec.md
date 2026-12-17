# Đặc tả sản phẩm — Personalization Plugin Platform

- **Tính năng:** Personalization Plugin Platform (`3.9` trong [FEATURE-MAP.md](../../../FEATURE-MAP.md))
- **Đối tượng sử dụng:** Đội ngũ MakeIt và Plugin Developer (xây dựng, đóng gói công cụ mới) · Seller (cài đặt và cấu hình trên Artwork) · Buyer (sử dụng kết quả cá nhân hóa trên Storefront)
- **Trạng thái:** `ready-for-dev`
- **Cập nhật:** 2026-12-05

## 1. Overview

Personalization Plugin Platform là nền tảng mở rộng công cụ cá nhân hóa trong Artwork Editor, cho phép xây dựng và tích hợp thêm các phần tử cá nhân hóa mới theo một bộ hợp đồng thống nhất thay vì nối mã thủ công vào từng khu vực của MakeIt. Mọi công cụ đạt chuẩn plugin đều tự động kết nối xuyên suốt từ thiết kế trên Canvas, liên kết thư viện Assets, sinh tùy chọn trong Option Set, hiển thị Live Preview đến xuất Printfile.

Nền tảng phục vụ đồng thời hai giải pháp cốt lõi:
- **Built-in Plugin cho bộ công cụ lõi của MakeIt:** chuẩn hóa các công cụ cốt lõi (Text, Image, Vector và 9 Personalize Elements) theo khả năng tùy biến 3 tầng (nhiều nhóm thiết lập, mỗi nhóm có kho mẫu dựng sẵn và cho phép tải tài nguyên mở rộng riêng).
- **Open Plugin Protocol cho Seller và đội ngũ phát triển:** mở giao thức chuẩn để Seller hoặc đối tác tự xây dựng công cụ cá nhân hóa đặc thù và đưa lên nền tảng MakeIt vận hành theo cùng quy tắc chung (giai đoạn đầu triển khai thử nghiệm nội bộ trong team MakeIt với **Dynamic Image** làm plugin kiểm chứng đầu tiên).

**Phạm vi triển khai:**
- [x] Chuẩn hóa hợp đồng plugin gồm nhận diện, phiên bản tương thích, khai báo thiết lập thiết kế, khả năng cá nhân hóa, nguồn tài nguyên Assets và ánh xạ sang Option Set.
- [x] Kiểm chứng kiến trúc plugin nội bộ giai đoạn đầu trên bài toán **Dynamic Image** xuyên suốt từ Artwork Editor, Option Set, Live Preview đến đầu ra Printfile.
- [x] Cung cấp bộ thành phần giao diện chuẩn trên Artwork Editor và bộ loại tùy chọn chuẩn trên Storefront để plugin không phải tự dựng giao diện riêng.
- [x] Lưu ảnh chụp trạng thái dữ liệu và mô tả đồ họa tại thời điểm Buyer đặt hàng nhằm bảo toàn Printfile khi plugin hoặc tài nguyên thay đổi, đồng thời hỗ trợ Seller chọn giữ bản cũ hoặc cập nhật theo Artwork mới khi tạo lại Printfile.
- [x] Cung cấp môi trường thử nghiệm độc lập kèm dữ liệu mẫu (Artwork, Clipart, lựa chọn Buyer giả lập và Printfile thử) cùng quy trình quản lý phiên bản an toàn cho sản phẩm đang bán.
- [x] Mở rộng lộ trình phân phối và cổng nộp plugin cho Seller/Developer bên ngoài sau khi hoàn tất kiểm chứng giai đoạn đầu.

## 2. Context & Usecases

Nhu cầu cá nhân hóa POD liên tục phát sinh các công cụ mới (bản đồ, lịch, âm nhạc, ô chữ, hiệu ứng ảnh hay kịch bản riêng từng ngách sản phẩm). Nếu mỗi công cụ mới đều phải viết luồng tích hợp riêng vào Artwork Editor, Assets, Campaign, Storefront và Printfile, tốc độ ra mắt công cụ sẽ chậm và dễ phát sinh sai lệch giữa bản xem trước và tệp in. Đồng thời, Seller muốn hiện thực hóa ý tưởng riêng mà không phải chờ đợi yêu cầu hỗ trợ hay hiểu sâu kỹ thuật vận hành toàn hệ thống.

Các tình huống sử dụng chính:
- **Đội ngũ MakeIt ra mắt nhanh công cụ cá nhân hóa mới:** nhóm phát triển đóng gói một công cụ mới theo hợp đồng plugin chuẩn, thử nghiệm trên môi trường mẫu với dữ liệu giả lập rồi kích hoạt để công cụ tự tham gia đầy đủ luồng Artwork, Option Set, Live Preview và Printfile.
- **Seller dùng công cụ mở rộng như công cụ gốc của MakeIt:** Seller chọn công cụ trong Artwork Editor, chỉnh phần thiết kế và bật các quyền cá nhân hóa trên cùng giao diện chuẩn quen thuộc mà không cần biết viết mã.
- **Tạo nhiều phần tử cùng loại hoặc liên kết nhiều thành phần trong một công cụ:** Seller đặt hai vùng Dynamic Image độc lập (như kiểu tóc và mũ) hoặc một cụm Calendar gồm nhiều thành phần con cùng cập nhật theo một ngày duy nhất mà không bị nhầm dữ liệu.
- **Bảo vệ đơn hàng đã đặt khi nâng cấp công cụ hoặc sửa Artwork:** khi plugin ra phiên bản mới, sản phẩm đang bán vẫn giữ nguyên phiên bản ổn định cho tới khi Seller xem tác động và chủ động cập nhật; đơn hàng đã đặt giữ nguyên bản chụp lúc mua trừ khi Seller chủ động chọn cập nhật theo Artwork mới khi tạo lại Printfile.

## 3. Expected Results

Sau khi triển khai Personalization Plugin Platform, MakeIt và Seller có được:
- **Mở rộng nhanh hệ sinh thái công cụ cá nhân hóa mà không làm phình chi phí tích hợp:**
  - **Chuẩn hóa công cụ lõi 3 tầng:** mọi công cụ tích hợp sẵn đều có nhóm thiết lập rõ ràng, kho mẫu dựng sẵn và khả năng tải thêm tài nguyên mở rộng.
  - **Sẵn sàng cho công cụ đặc thù theo ngách:** tạo nền tảng giao thức chung để mở rộng sang plugin của đối tác và Seller trong giai đoạn tiếp theo.
- **Trải nghiệm nhất quán giữa Seller và Buyer trên toàn hệ thống:**
  - **Phía Seller:** dùng chung thành phần giao diện chuẩn trên Artwork Editor, liên kết trực tiếp với Assets và tự động sinh đúng tùy chọn trong Option Set.
  - **Phía Buyer:** tương tác qua các kiểu tùy chọn quen thuộc trên Storefront, thấy bản xem trước khớp tệp in mà không gián đoạn khi thao tác nhanh.
- **An toàn dữ liệu cho Campaign đang bán và đơn hàng đã chốt:** phiên bản plugin được ghim theo sản phẩm đang bán, lỗi của một plugin được cô lập rõ ràng và dữ liệu đơn hàng luôn tái tạo lại được Printfile chính xác.

## 4. Userflows

### 4.1 Luồng tổng quan từ tạo plugin đến đơn hàng và Printfile

| Bước 1: Tạo & kiểm thử plugin theo hợp đồng | Bước 2: Seller thiết lập trên Artwork Editor | Bước 3: Option Set, Live Preview & Printfile |
|---|---|---|
| ![Giao diện Artwork Editor với Plugin Dynamic Image ở Tab Design](artifacts/plugin-editor-anatomy/shots/stack-editor-design.png) | ![Mô phỏng tách lớp 4 tầng: UI Editor, MakeIt Orchestrator, Plugin Runtime và Artwork Document](artifacts/plugin-editor-anatomy/shots/stack-apart-light.png) | ![Chi tiết Inspector giải thích hợp đồng giao tiếp của từng thành phần](artifacts/plugin-editor-anatomy/shots/component-inspector-desktop.png) |
| Đội ngũ xây dựng plugin khai báo đầy đủ thông tin nhận diện, thiết lập thiết kế (`Design`), quyền cá nhân hóa (`Personalize`), nguồn thư viện và quy tắc ánh xạ tùy chọn rồi kiểm chứng trên môi trường thử nghiệm mẫu. | Seller thêm công cụ vào Canvas bằng bảng điều khiển chuẩn của MakeIt; bộ điều phối (`Orchestrator`) nhận cấu hình từ giao diện và truyền xuống phần xử lý của plugin (`Plugin Runtime`) để cập nhật tài liệu Artwork. | Khi sang Campaign, MakeIt tự sinh tùy chọn liên kết đúng từng phần tử; Buyer tương tác trên Storefront để cập nhật Live Preview và lưu ảnh chụp dữ liệu lúc đặt hàng phục vụ xuất Printfile. |

### 4.2 Tương tác giữa tùy chọn liên kết, tùy chọn tùy chỉnh và bảo toàn đơn hàng

| Nhánh 1: Phối hợp tùy chọn tự sinh & `Custom option` | Nhánh 2: Cập nhật Artwork hoặc nâng cấp phiên bản plugin |
|---|---|
| `Custom option` (như chọn Giới tính) không liên kết trực tiếp phần tử và không tự làm thay đổi Artwork, nhưng dùng làm nguồn điều kiện (`Condition`) để ẩn/hiện đúng tùy chọn đã liên kết phần tử (như tùy chọn kiểu tóc Nam/Nữ trỏ vào `Dynamic Image`). | Khi Artwork thay đổi sau khi đã chỉnh Option Set, MakeIt báo rõ phần bị ảnh hưởng để Seller chủ động cập nhật mà giữ nguyên các chỉnh sửa cũ. Khi plugin có phiên bản mới, sản phẩm đang bán tiếp tục chạy bản đã cấu hình cho tới khi Seller xác nhận nâng cấp. |

## 5. Business Rules & Data

### 5.1 Ranh giới plugin, giao diện chuẩn và liên kết phần tử
- **Ranh giới một plugin:** mỗi plugin tạo một **công cụ đầy đủ** gồm cả phần thiết kế (`Design`) và phần cá nhân hóa (`Personalize`), không chỉ gắn thêm tùy chọn vào phần tử có sẵn. Một plugin có thể định nghĩa nhiều loại phần tử con liên quan trong cùng một công cụ (như cụm `Calendar` hoặc `Spotify`).
- **Giao diện chuẩn trên Artwork Editor:** plugin bắt buộc sử dụng bộ thành phần giao diện chuẩn của MakeIt, không tự dựng UI riêng. Plugin được quyền chọn nhóm, thứ tự và khai báo cho từng thiết lập gồm: tên và hướng dẫn, loại điều khiển chuẩn, giá trị mặc định, giới hạn hợp lệ và điều kiện hiển thị hoặc bắt buộc.
- **Giao diện chuẩn trên Storefront:** plugin sử dụng các loại `Option` chuẩn của MakeIt; plugin khai báo danh sách loại tùy chọn tương thích và chỉ định 1 loại mặc định khi sinh vào `Option Set` (Seller có thể đổi sang loại tương thích khác).
- **Tính độc lập và liên kết nhiều phần tử:**
  - Hai phần tử cùng loại đặt trên Canvas mặc định độc lập hoàn toàn về tùy chọn và dữ liệu (không đổi lẫn nhau).
  - Một công cụ có thể khai báo quy tắc để 1 tùy chọn duy nhất cập nhật đồng bộ nhiều phần tử con (như chọn 1 ngày cập nhật cả ngày, tháng, năm và lưới lịch).
  - Không giả định `1` phần tử hay `1` thiết lập luôn sinh đúng `1` tùy chọn; hợp đồng hỗ trợ linh hoạt các quan hệ cần thiết đã kiểm chứng.
  - `Custom option` luôn đứng độc lập, không liên kết phần tử và chỉ tác động gián tiếp thông qua điều kiện hiển thị (`Condition`).

### 5.2 Khai báo nguồn `Personalize library` từ Assets và đồng bộ sản phẩm đang bán
- **`Personalize library`:** gồm 5 thư viện chuẩn trong `Assets` là `Clipart`, `Vector`, `Color`, `Font` và `Pattern`.
- **Thông tin khai báo cho từng nguồn:**
  - Tên nguồn hiển thị cho Seller.
  - Loại dữ liệu thư viện tương ứng.
  - Trạng thái bắt buộc kèm điều kiện (ví dụ nguồn Clipart chỉ bắt buộc khi bật công tắc `Personalize image`).
  - Cho phép Seller chọn 1 hay nhiều Library/Collection.
- **Đồng bộ sản phẩm đang bán:** khi Seller thêm tệp mới vào một Collection đang gắn trên sản phẩm đã xuất bản, tệp mới chỉ hiển thị cho Buyer sau khi Seller chủ động thao tác **Sync** từ Assets.

### 5.3 Bộ thông tin hợp đồng plugin và 5 module kiến trúc
- **8 nhóm thông tin bắt buộc trong hợp đồng plugin:**
  - **Nhận diện và tương thích:** mã plugin ổn định (không đổi khi đổi tên hiển thị), tác giả, phiên bản, phiên bản MakeIt tương thích, danh sách công cụ/loại phần tử và nhật ký thay đổi (`changelog`).
  - **Design Settings:** mã thiết lập, kiểu dữ liệu, mặc định, biên hợp lệ và tác động hiển thị.
  - **Personalize Settings:** mã khả năng, kiểu dữ liệu Buyer nhập/chọn, giới hạn và nguồn dữ liệu.
  - **Ánh xạ Option và liên kết:** loại tùy chọn mặc định/tương thích, liên kết tới đúng thực thể phần tử (`Element instance`) và đích áp dụng.
  - **Áp giá trị và render:** quy tắc kết hợp cấu hình thiết kế, giá trị Buyer và trả về kết quả đồ họa nhất quán giữa Editor, Storefront và Printfile.
  - **Tài nguyên và quyền truy cập:** danh sách tài nguyên sử dụng, giới hạn quyền và vòng đời tài nguyên.
  - **Lưu trữ và phiên bản:** cấu trúc dữ liệu, khả năng di trú phiên bản (`migration`) và gắn phiên bản plugin với đơn hàng.
  - **Xử lý lỗi và cô lập:** trạng thái plugin thiếu/không tương thích, lỗi render, hủy kết quả phản hồi chậm khi Buyer đổi lựa chọn nhanh để không ghi đè lựa chọn mới hơn.
- **5 module quy hoạch nền tảng:**
  - **Quản lý plugin:** nhận diện, phiên bản, kiểm tra khai báo tự động qua bộ công cụ và môi trường Sandbox kiểm thử.
  - **Artwork và thiết lập:** gắn công cụ vào Canvas và dựng bảng thuộc tính chuẩn.
  - **Assets và Sync:** cung cấp nguồn thư viện và đồng bộ có kiểm soát sang sản phẩm đang bán.
  - **Option và điều phối:** sinh Option Set, áp điều kiện và chuyển giá trị Buyer đến đúng phần tử.
  - **Đồ họa và dữ liệu đơn:** vẽ Live Preview và tạo Printfile qua bộ máy đồ họa chung của MakeIt.

### 5.4 Bảo toàn đơn hàng và cơ chế `Regenerate Printfile`
- **Mặc định dùng bản chụp thời điểm đặt hàng (`Order Snapshot`):** khi Buyer đã đặt hàng, mọi chỉnh sửa sau đó trên Assets, Artwork hoặc phiên bản plugin không được tự động làm thay đổi Printfile của đơn hàng đó; hệ thống đọc lại ảnh chụp dữ liệu và mô tả đồ họa đã lưu lúc đặt hàng để vẽ Printfile.
- **Tùy chọn khi Seller chủ động tạo lại Printfile (`Regenerate Printfile`):** trong màn hình quản lý đơn hàng, khi Seller chủ động bấm tạo lại Printfile, hệ thống cho phép chọn giữa **giữ bản chụp lúc đặt hàng** hoặc **cập nhật theo phiên bản Artwork mới nhất** (phục vụ tình huống Seller cần sửa lỗi chính tả hoặc bố cục trên Artwork cho đơn đã đặt).

## 6. Decisions

| Chủ đề | Quyết định |
|---|---|
| Định hướng 2 giải pháp lõi | Kết hợp Built-in Plugin (tùy biến 3 tầng cho các công cụ lõi) và Open Plugin Protocol cho Seller/Developer; giai đoạn 1 kiểm chứng nội bộ trong team MakeIt với **Dynamic Image** là plugin đầu tiên. |
| Ranh giới một plugin | Plugin tạo một công cụ hoàn chỉnh (gồm cả `Design` và `Personalize`) và có thể định nghĩa nhiều loại phần tử con liên quan trong cùng công cụ. |
| Giao diện Seller và Buyer | Bắt buộc dùng thành phần UI chuẩn của MakeIt trên Artwork Editor và các loại `Option` chuẩn trên Storefront; không cho plugin tự dựng UI riêng. |
| Khai báo nguồn Assets & Sync | Chuẩn hóa 5 nguồn `Personalize library` (`Clipart`, `Vector`, `Color`, `Font`, `Pattern`); tệp mới thêm chỉ lên Storefront của sản phẩm đang bán sau khi Seller chủ động **Sync**. |
| Bảo toàn đơn hàng & `Regenerate Printfile` | Mặc định xuất Printfile từ snapshot tại thời điểm đặt hàng; khi Seller chủ động bấm `Regenerate Printfile` thì cho chọn giữ snapshot lúc đặt hoặc cập nhật theo Artwork mới nhất. |
| Quản lý phiên bản plugin | Sản phẩm mới dùng phiên bản mới; sản phẩm đang bán tiếp tục giữ phiên bản đã cấu hình cho tới khi Seller xem tác động và xác nhận nâng cấp. |
| Các mục mở cho giai đoạn sau POC | Chưa chốt hình thức phân phối/marketplace công khai, chính sách chia doanh thu, quyền gọi dịch vụ bên ngoài/AI và cơ chế cho bên thứ ba nộp plugin; sẽ quyết định sau khi hoàn tất kiểm chứng Dynamic Image POC. |

## 7. References

- **Tài liệu kỹ thuật & kiểm chứng cùng thư mục:**
  - [Đề xuất kiến trúc & hướng build](architecture-proposal.md)
  - [Lát cắt kiểm chứng Dynamic Image POC](dynamic-image-poc.md)
  - [Đối chiếu hệ thống hiện tại](current-system-assessment.md)
  - [Mô phỏng tương tác 5 lớp Plugin Editor](artifacts/plugin-editor-anatomy/README.md)
- **Tài liệu cùng phân hệ và liên quan:** [Tổng quan Artwork](../overview.md) · [Tổng quan Elements](../elements/overview.md) · [Option Set](../../campaign/step3-option-set/product-spec.md)
- **Tài liệu nền tảng:** [FEATURE-MAP.md](../../../FEATURE-MAP.md) · [CONTEXT.md](../../../CONTEXT.md) · [DOMAIN-MODEL.md](../../../DOMAIN-MODEL.md)
