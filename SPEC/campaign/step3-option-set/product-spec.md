# Đặc tả sản phẩm — Step 3: Setup Option Sets, Multi-Page & Logic

- **Tính năng:** Step 3: Option Set, Multi-Page & Logic (`5.4` trong [FEATURE-MAP.md](../../../FEATURE-MAP.md))
- **Đối tượng sử dụng:** Seller (tổ chức, tùy chỉnh danh sách tùy chọn và điều kiện hiển thị) · Buyer (tương tác trực tiếp trên Storefront)
- **Trạng thái:** `production` (nền tảng và giao diện Option Set đơn trang) · `ready-for-dev` (luồng Multi-Page Option List, `ScenarioPicker` gắn engine thật, tự động lưu khi đóng `×`, công tắc `Custom tooltip` theo từng ô swatch và cảnh báo phụ thuộc điều kiện)
- **Cập nhật:** 2026-12-05
- **Thiết kế Figma:** [Create Kampaign — 3. Setup option sets](https://www.figma.com/design/4AvNnaaNPtHSowvSxdGsLg/Create-Kampaign?node-id=121-13087&m=dev)

## 1. Overview

Step 3 là không gian giúp Seller tổ chức và kiểm soát toàn bộ danh sách tùy chọn cá nhân hóa sẽ hiển thị cho Buyer trên Storefront. Thay vì phải dựng lại từng ô nhập hay bảng chọn từ đầu, hệ thống đọc cấu trúc trang, bố cục và các quyền cá nhân hóa đã bật trong Artwork để gợi ý kịch bản khởi tạo, sau đó cho Seller toàn quyền đổi kiểu hiển thị, sắp xếp thứ tự, cấu hình ràng buộc nhập liệu và thiết lập điều kiện ẩn/hiện theo từng trang.

Không gian chỉnh sửa gồm 2 tab chính:
- **Thiết lập (Setup):** nơi Seller quản lý danh sách tùy chọn cá nhân hóa, đổi kiểu hiển thị, cấu hình cài đặt chi tiết và thiết lập điều kiện ẩn/hiện để tùy biến trải nghiệm mua hàng theo đúng ý muốn.
- **Xem thử như Buyer (Buyer preview):** nơi mô phỏng trọn vẹn trải nghiệm cá nhân hóa và khung xem trước thực tế như Buyer trên Storefront, giúp Seller trực tiếp thao tác thử và đánh giá xem bố cục cùng phản hồi đã tối ưu, đúng ý trước khi xuất bản hay chưa.

Danh sách tùy chọn trong Option Set gồm 2 loại chính tách bạch rõ vai trò:
- **Tùy chọn gắn với thành phần thiết kế trong Artwork:** do MakeIt tự động sinh ra dựa trên các cài đặt cá nhân hóa mà Seller đã bật ở tab cá nhân hóa trong Artwork. Mỗi tùy chọn tác động trực tiếp đến thành phần tương ứng trên thiết kế, nên khi Seller hoặc Buyer chọn giá trị thì khung xem trước cập nhật ngay theo giá trị đó (đồng thời dữ liệu được lưu vào đơn hàng và xuất ra Printfile). Loại tùy chọn này không thể xóa hoàn toàn: khi gỡ bỏ khỏi danh sách, hệ thống chỉ xóa mềm (ẩn khỏi danh sách hiện tại) và đưa thành phần quay về mục thêm từ thiết kế để Seller có thể thêm lại bất cứ lúc nào.
- **Tùy chọn dạng tùy chỉnh (Custom Option):** do Seller tự tạo mới hoặc nhân bản để bổ sung lựa chọn ngoài thiết kế, không tạo ra tác động hay làm thay đổi khung xem trước vì không gắn trực tiếp với thành phần nào trên Artwork (và không đưa vào đơn hàng hay Printfile). Công dụng chính của loại này là thiết lập điều kiện ẩn/hiện cho các tùy chọn khác, ví dụ chọn giới tính Nam thì hiện nhóm kiểu tóc nam, chọn Nữ thì hiện nhóm kiểu tóc nữ.

**Phạm vi triển khai:**
- [x] Màn hình khởi tạo và chỉnh sửa Option Set cho Artwork đơn trang gồm quản lý danh sách, tìm kiếm, kéo thả thứ tự, tương tác đồng bộ 3 vùng và lưu/áp dụng mẫu cấu hình cùng loại.
- [x] Cấu hình đầy đủ 8 kiểu hiển thị tùy chọn (nhập 1 dòng, nhập nhiều dòng, danh sách thả xuống, thả xuống kèm ảnh, ô chọn ảnh/vector, ô chọn chữ, tải ảnh, tải vector), đổi ảnh đại diện giá trị và ẩn/hiện từng giá trị.
- [x] Thiết lập điều kiện ẩn/hiện đơn lẻ hoặc hàng loạt và chế độ xem thử trực tiếp như Buyer (kèm nhảy nhanh về chỉnh sửa từng mục).
- [x] Tự động lưu toàn bộ cấu hình khi đóng modal và cập nhật trạng thái hoàn tất Step 3 trên Campaign Overview.
- [x] Bổ sung công tắc bật/tắt chú giải riêng cho từng giá trị ô chọn, cảnh báo phụ thuộc dây chuyền khi xóa/ẩn nguồn điều kiện và cảnh báo khi ghi đè điều kiện hàng loạt.
- [x] Mở rộng trọn bộ luồng cho Artwork nhiều trang: thanh chuyển trang trên khung xem trước, danh sách tùy chọn phân tách theo từng trang, chọn trang đích khi thêm tùy chọn và cô lập phạm vi bố cục cùng điều kiện trong từng trang.

## 2. Context & Usecases

Một Artwork cá nhân hóa phức tạp (như tranh gia đình 4 người nhiều mặt in) có thể chứa hàng chục lớp tùy chỉnh: chọn bố cục, kiểu tóc, màu áo, tên riêng, lời chúc, ảnh cá nhân. Nếu đưa toàn bộ thành một danh sách phẳng dài không có điều kiện ẩn/hiện và không phân theo mặt in, Buyer sẽ bị rối và giảm tỷ lệ chuyển đổi.

Các tình huống sử dụng chính:
- **Nhận bộ tùy chọn khởi tạo rồi tinh chỉnh nhanh theo trải nghiệm mua hàng:** Seller chọn một kịch bản gợi ý ở màn mở đầu, đổi kiểu hiển thị từ danh sách thả xuống sang ô chọn ảnh trực quan, kéo thả sắp xếp lại thứ tự, đổi nhãn dễ hiểu cho Buyer và gắn giới hạn ký tự cho ô nhập tên.
- **Ẩn/hiện thông minh bằng tùy chọn tùy chỉnh và điều kiện:** Seller tạo một tùy chọn tùy chỉnh chọn Giới tính (Nam / Nữ), sau đó chọn hàng loạt nhóm tùy chọn kiểu tóc Nam và gán điều kiện chỉ hiện khi Buyer chọn Nam để bảng lựa chọn luôn gọn gàng.
- **Quản lý rõ ràng sản phẩm in nhiều mặt (trước, sau, gáy):** Trên Artwork nhiều trang, Seller thu gọn/mở rộng từng phần trang ở cột trái, chuyển nhanh giữa các mặt in trên thanh tab trang bên phải và kiểm tra riêng từng trang mà không lo trộn lẫn điều kiện giữa mặt trước và mặt sau.
- **Tái sử dụng bộ cài đặt quen dùng và kiểm thử như Buyer:** Seller lưu các thiết lập lặp lại (như quy tắc ô nhập tên) thành mẫu dùng lại cho các tùy chọn cùng loại, sau đó chuyển sang chế độ xem như Buyer để thử thao tác thực tế và bấm nhảy thẳng về chỉnh sửa bất kỳ mục nào chưa ưng ý.

## 3. Expected Results

Sau khi hoàn tất Step 3, Seller có được:
- **Bộ tùy chọn cá nhân hóa trực quan, tối ưu tỷ lệ chuyển đổi trên Storefront:**
  - **Đa dạng 8 kiểu hiển thị đúng ngữ cảnh:** ô nhập 1 dòng/nhiều dòng có lọc ký tự, danh sách thả xuống hoặc thả xuống kèm ảnh, ô chọn ảnh/vector/chữ có ảnh đại diện và chú giải riêng, khung tải ảnh/vector kèm hướng dẫn rõ ràng.
  - **Hiển thị thông minh theo điều kiện:** ẩn gọn các tùy chọn không liên quan, bỏ qua kiểm tra bắt buộc khi bị ẩn và giữ tạm giá trị Buyer đã nhập nếu tùy chọn hiện lại trong cùng phiên.
  - **Rõ ràng theo từng mặt in:** Artwork nhiều trang tách biệt rõ danh sách tùy chọn, bộ chọn bố cục và điều kiện trong từng trang.
- **Thao tác dựng và bảo trì nhanh trên bộ tùy chọn lớn:** đồng bộ 3 vùng khi di chuột để nhận diện ngay lớp tương ứng trên Artwork, thao tác hàng loạt (bắt buộc, nhân bản, xóa, gán điều kiện), lưu mẫu cài đặt cùng loại và tự động lưu khi đóng.
- **An tâm trước khi xuất bản:** kiểm thử trọn vẹn tương tác thực tế ngay trong chế độ xem như Buyer và bảo toàn chỉnh sửa khi quay lại hoặc khi Artwork thay đổi.

## 4. Userflows

### 4.1 Khởi tạo Option Set (`ScenarioPicker`), Workspace đơn trang & quản lý danh sách

| Bước 1: Đang tạo từ Artwork (`Loading`) | Bước 2: Chọn kịch bản gợi ý (`ScenarioPicker`) | Bước 3: Không gian chỉnh sửa (`Populated Workspace`) |
|---|---|---|
| ![Trạng thái đang phân tích Artwork để dựng Option Set](images/option-set-start-02-building-loading.png) | ![Màn hình chọn kịch bản gợi ý hoặc Start from scratch](images/option-set-start-03-scenarios.png) | ![Workspace chính sau khi nạp danh sách tùy chọn từ Artwork](images/option-set-start-04-auto-generated-workspace.png) |
| Mở từ nút bắt đầu (`Start`) của Step 3 trên Overview sẽ chạy phân tích Artwork (ẩn thanh chuyển 2 tab `Setup \| Preview as buyer`; bấm hủy `Cancel` hoặc `×` để quay lại). | Xem trước từng kịch bản gợi ý bên khung phải rồi bấm dùng kịch bản (`Use this scenarios`) hoặc bắt đầu trống (`Start from scratch`). | Thanh trên cùng có 2 tab chính: `Setup` (bố cục 3 vùng gồm cột trái `Option` / `Add`, ảnh xem trước giữa `Preview image` và cột xem trước tùy chọn phải `Option preview`) và `Preview as buyer` (xem thử thực tế như Buyer). Đóng `×` tự động lưu toàn bộ cấu hình. |

| Quản lý & tìm kiếm (`Tab: Option`) | Thêm từ thiết kế (`Add > From design element`) | Tạo tùy chọn tùy chỉnh (`Add > Custom`) |
|---|---|---|
| ![Danh sách Option với thumbnail, bộ đếm và tìm kiếm](images/option-set-panel-02-option-list.png) | ![Danh sách thành phần khả dụng từ Artwork có nút thêm](images/option-set-panel-07-add-from-design-element.png) | ![Chọn 1 trong 8 loại Custom Option chia 3 nhóm](images/option-set-panel-09-add-custom-types.png) |
| Tìm kiếm theo tên, tích chọn hàng loạt (`Select all` / `Deselect all`), kéo thả thứ tự (`⋮⋮`) hoặc bấm vào một dòng để mở bảng chi tiết `Setting \| Condition`. Gỡ tùy chọn từ thiết kế chỉ xóa mềm về lại tab `Add > From design element`. | Chứa các thành phần đã bật cá nhân hóa trong Artwork nhưng chưa có (hoặc vừa bị xóa mềm) khỏi danh sách `Option`; di chuột bấm `+` để thêm lại ngay mà vẫn giữ Seller ở tab `Add`. | Chọn 1 trong 8 loại chia theo 3 nhóm (`Text`, `Option selector`, `Upload`) để tạo tùy chọn bổ sung không gắn Artwork (chuyên dùng điều hướng `Condition`); hệ thống tạo mới và mở thẳng bảng `Setting`. |

### 4.2 Đồng bộ 3 vùng, thao tác hàng loạt & mẫu cài đặt (`Setting Template`)

| Đồng bộ 3 vùng khi hover (`Layer ↔ Artwork ↔ Preview`) | Thao tác hàng loạt (`Multi-select`) | Lưu & áp dụng mẫu (`Save / Use template`) |
|---|---|---|
| ![Hover vào Option preview làm mờ Artwork và highlight layer liên kết kèm popover Layout](images/option-set-interaction-02-hover-option-preview.png) | ![Thanh chọn hàng loạt với Add condition, Mark as required, Duplicate và Remove](images/option-set-interaction-08-batch-mark-required.png) | ![Lưu mẫu cấu hình Setting bằng Save as template và chọn lại trong Use template](images/option-set-template-04-use-template-list.png) |
| Di chuột vào cột trái hoặc cột phải đều làm mờ nền Artwork để làm nổi bật đúng lớp liên kết kèm thông tin lớp nguồn (`From layer`) và các bố cục chứa lớp (`Displayed on layout`), đồng thời hiện các nút đổi tên, nhân bản, xóa. | Tích chọn nhiều mục để gán điều kiện chung (`Add condition`), bật/tắt bắt buộc hàng loạt (toggle 2 lần nhấn), nhân bản hàng loạt (sinh Custom Option mới) hoặc xóa hàng loạt. | Trên tiêu đề bảng `Setting`, bấm lưu mẫu (`Save as template`) để lưu riêng cấu hình `Setting` và áp dụng lại cho các tùy chọn cùng loại qua nút dùng mẫu (`Use template`, hỗ trợ đổi tên/xóa mẫu). |

### 4.3 Cấu hình 8 kiểu tùy chọn (`Setting`) & đổi ảnh đại diện (`Change thumbnail`)

| Nhóm chữ (`Text input` / `Text area`) | Nhóm danh sách (`Dropdown` / `Dropdown swatch`) | Nhóm ô chọn (`Image/Vector Swatch` & `Text Swatch`) |
|---|---|---|
| ![Cấu hình đầy đủ của Text input và mở Regex khi Restrict input = Custom](images/option-set-text-05-restrict-custom-regex.png) | ![Mở rộng danh sách Dropdown với Show all, Reorder và Hide value](images/option-set-dropdown-02-show-all-and-reorder.png) | ![Cấu hình Image Swatch đồng bộ thứ tự kéo thả và Text Swatch chọn Display font](images/option-set-swatch-02-all-settings-and-reorder.png) |
| Chuyển đổi giữa 1 dòng (`Text input`) và nhiều dòng (`Text area` thêm giới hạn dòng và ký tự mỗi dòng), kiểu viết hoa, độ dài tối đa (`0/N`), lọc ký tự (`Restrict input` gồm biểu thức `Regex` tự xóa ký tự khớp) và các cờ bổ sung. | Chuyển qua lại trong họ chọn (`Dropdown`, `Dropdown swatch`, `Image swatch`, `Text swatch`); hỗ trợ `Show all` khi `> 5` giá trị, kéo thả đổi thứ tự và ẩn/hiện từng giá trị (khóa ẩn giá trị cuối cùng). | Tùy chọn từ thiết kế không thêm/xóa giá trị lẻ; tùy chọn `Custom` có thêm nút `+ Add new` (chèn lên đầu) và nút xóa (giữ tối thiểu 1 giá trị). Riêng `Text Swatch` ẩn ảnh đại diện và thêm chọn phông hiển thị (`Display font`). |

| Đổi ảnh/màu đại diện (`Change thumbnail`) | Tải ảnh (`Image Upload`) | Tải vector (`Vector Upload`) |
|---|---|---|
| ![Popup Change thumbnail hỗ trợ Image thumbnail và Color thumbnail](images/option-set-thumbnail-02-edit-modal.png) | ![Cấu hình Image Upload với Min/Max width và Initial image](images/option-set-upload-02-image-all-enabled.png) | ![Cấu hình Vector Upload với nhãn, Button CTA và Help text](images/option-set-upload-06-vector-all-enabled.png) |
| Di chuột vào ảnh đại diện của một giá trị để mở cửa sổ đổi ảnh (`Image thumbnail`: tải lên, chọn Clipart, kéo vị trí, thu phóng) hoặc chuyển sang ô màu đơn sắc (`Color thumbnail`). | Tùy chỉnh nhãn nút (`Button CTA`), giới hạn chiều rộng tối thiểu/tối đa (`Min./Max. Image width`, chỉ theo chiều rộng) và ảnh khởi tạo (`Initial image` tối đa `5 MB`). | Tùy chỉnh nhãn nút (`Button CTA`), bắt buộc, văn bản hướng dẫn và lớp CSS tùy chỉnh (không áp giới hạn chiều rộng hay ảnh khởi tạo của ảnh bitmap). |

### 4.4 Điều kiện ẩn/hiện (`Condition`) & xem thử như Buyer (`Preview as buyer`)

| Thiết lập điều kiện (`Show … When …`) | Gán điều kiện hàng loạt (`Setup condition`) | Xem thử như Buyer (`Preview as buyer`) |
|---|---|---|
| ![Khối Show When kết hợp nhiều điều kiện bằng And và Or](images/option-set-condition-05-multiple-when-and-or.png) | ![Màn Setup condition hàng loạt liệt kê các option đã chọn trong khối Show](images/option-set-condition-07-multiselect-setup.png) | ![Chế độ Preview as buyer mô phỏng Storefront kèm icon Edit nhảy nhanh về Setting](images/option-set-preview-buyer-02-hover-edit.png) |
| Khối hiển thị (`Show`) nối xuống điều kiện (`When`), kết hợp nhiều nhánh bằng `And` / `Or`; danh sách chọn nguồn tự loại bỏ các tùy chọn đang nằm ở `Show` và tự đổi bộ toán tử theo kiểu tùy chọn nguồn. | Chọn nhiều tùy chọn rồi bấm `Add condition` để gán chung một bộ điều kiện `When` (nếu có mục đã cài điều kiện cũ sẽ ghi đè kèm cảnh báo nhẹ). | Chuyển từ tab `Setup` sang tab xem thử như Buyer (`Preview as buyer`) để ẩn cột quản lý, hiện bố cục 2 cột như Storefront thật giúp Seller trực tiếp nhập chữ, chọn giá trị, tải ảnh, kiểm tra điều kiện ẩn/hiện; di chuột bấm bút chì (`Edit`) để nhảy thẳng về tab `Setting` của mục đó. |

### 4.5 Biến thể Artwork nhiều trang (`Multi-Page Option List`)

| `ScenarioPicker` có thanh `Page tab-bar` | Workspace chia `Page section` & cuộn `Page tab-bar` | Popover chọn trang đích (`Select page to add option`) |
|---|---|---|
| ![ScenarioPicker cho Artwork nhiều Page với thanh Page tab-bar ở cạnh trên khung phải](images/option-set-page-03-start-scenarios.png) | ![Workspace nhiều Page với Page section cột trái và Page tab-bar tràn ngang khung phải](images/option-set-page-04-workspace-with-pages.png) | ![Popover Select page to add option bật cạnh nút thêm với nút + Add theo từng trang](images/option-set-page-17-add-custom-page-dropdown.png) |
| Thanh chuyển trang (`Page tab-bar`) hiện ảnh thu nhỏ và tên từng Page ở cạnh trên khung xem trước để kiểm tra gợi ý của riêng từng trang (hỗ trợ 3 trạng thái cuộn ngang `>`, `<` & `>`, `<`). | Cột trái xếp dọc từng `Page section` (có thu gọn/mở rộng `^`, kéo thả đổi thứ tự `⋮⋮`, trạng thái trống `No options yet` và multi-select độc lập từng trang). | Khi thêm tùy chọn từ `Add > From design element` hoặc `Add > Custom`, mở popover chọn trang (`Select page to add option`) kèm nút `+ Add` để gắn đúng vào trang đích. |

## 5. Business Rules & Data

### 5.1 Hai tab chính của Editor, hai loại tùy chọn và `Setting Template`
- **Hai tab chính trên thanh đầu trang Editor:**
  - **Tab `Setup`:** không gian làm việc 3 vùng gồm cột quản lý trái (`Option` / `Add`), ảnh xem trước giữa (`Preview image`) và cột xem trước tùy chọn phải (`Option preview`), nơi Seller tổ chức danh sách, chỉnh cấu hình `Setting` và thiết lập điều kiện ẩn/hiện `Condition`.
  - **Tab xem thử như Buyer (`Preview as buyer` / Buyer preview):** ẩn cột quản lý bên trái để hiển thị giao diện 2 cột giống Storefront thực tế, cho Seller trực tiếp tương tác (nhập chữ, chọn giá trị, tải ảnh, kiểm tra nhánh điều kiện và Live Preview) để đánh giá xem trải nghiệm đã tối ưu và đúng ý chưa; di chuột vào từng tùy chọn hiện nút `Edit` để quay thẳng về bảng `Setting` của tùy chọn đó bên `Setup`.
- **Hai loại tùy chọn trong danh sách (`From design element` vs. `Custom`):**
  - **Tùy chọn gắn với thành phần trong Artwork (`From design element`):**
    - Do MakeIt tự động sinh ra dựa trên các cài đặt cá nhân hóa mà Seller đã bật ở tab `Personalize` trong Artwork Editor.
    - Liên kết trực tiếp với Layout hoặc Layer tương ứng trên Artwork: khi chọn hoặc nhập giá trị, khung xem trước cập nhật ngay theo giá trị được chọn; dữ liệu lưu vào đơn hàng và xuất ra Printfile.
    - Không có nút `+ Add new` hay xóa từng giá trị lẻ (chỉ đổi nhãn hiển thị, đổi thumbnail, kéo thả `Reorder` và `Hide`/`Show`).
    - **Không thể xóa hoàn toàn (xóa mềm):** khi Seller bấm `Remove` khỏi tab `Option`, hệ thống chỉ ẩn/gỡ tùy chọn khỏi danh sách hiện tại và đưa thành phần đó quay về danh sách `Add > From design element` để có thể thêm lại bất cứ lúc nào.
  - **Tùy chọn dạng tùy chỉnh (`Custom Option`):**
    - Do Seller tự tạo mới từ `Add > Custom` hoặc tạo ra khi `Duplicate` một tùy chọn bất kỳ.
    - **Không tác động đến khung xem trước (Live Preview):** không gắn với thành phần nào trên Artwork, **không hiển thị trong Order và không đưa vào Printfile** (`D5`).
    - Chủ yếu dùng để thiết lập điều kiện ẩn/hiện (`Condition`) cho các tùy chọn khác (ví dụ: chọn giới tính `Nam` thì hiện nhóm kiểu tóc nam; chọn `Nữ` thì hiện nhóm kiểu tóc nữ).
    - Cho phép `+ Add new` (chèn giá trị mới lên đầu danh sách) và xóa từng giá trị lẻ (khóa nút xóa khi còn `1` giá trị cuối); bấm `Remove` sẽ xóa hẳn Custom Option khỏi Option Set.
- **Quy tắc `Duplicate` (đơn lẻ và hàng loạt):** tạo bản sao nằm liền kề bên dưới ở trạng thái đang chọn, sao chép nguyên `Setting` và danh sách `Value`, luôn mang bản chất **`Custom Option`** (không liên kết Artwork) và **không sao chép `Condition`**.
- **Quy tắc `Hide`/`Show` giá trị và `Default value`:**
  - Khóa nút `Hide` khi chỉ còn duy nhất `1` giá trị đang hiển thị.
  - Các giá trị đã bị `Hide` không xuất hiện trong dropdown `Default value`; nếu ẩn đúng giá trị đang chọn làm `Default value`, hệ thống tự đặt lại về `None`.
  - Cho phép để trống nhãn tên của `Swatch value` trên kiểu `Image swatch` (hiển thị chỉ bằng ảnh hoặc ô màu).
- **Quy tắc `Setting Template`:** chỉ lưu các thông số của tab `Setting` (không lưu `Condition`); danh sách `Use template` chỉ hiển thị mẫu có **cùng `Type`**; bấm `Delete` mẫu sẽ xóa ngay không hỏi xác nhận và không làm thay đổi các tùy chọn đã áp dụng mẫu đó trước đây.

### 5.2 Chức năng chi tiết từng cài đặt (`Setting`) theo 8 kiểu tùy chọn

#### Cài đặt dùng chung cho mọi kiểu tùy chọn
| Cài đặt | Chức năng & hành vi |
|---|---|
| `Option label` | Tiêu đề của tùy chọn hiển thị phía trên ô nhập hoặc bảng chọn trên Storefront để Buyer biết cần nhập/chọn thông tin gì; đồng bộ trực tiếp với tên dòng trong cột `Option`. |
| `Mark option as required` | Đánh dấu tùy chọn là bắt buộc (hiện dấu `*` đỏ cạnh nhãn); chặn Buyer thêm sản phẩm vào giỏ hàng nếu chưa hoàn thành (tự động bỏ qua kiểm tra khi tùy chọn đang bị ẩn bởi `Condition`). |
| `Show help text` | Bật ô nhập dòng mô tả hướng dẫn ngắn hiển thị ngay bên dưới tùy chọn trên Storefront (ví dụ: gợi ý định dạng chữ hoặc lưu ý chọn ảnh rõ mặt). |
| `Custom CSS classes` | Gắn tên lớp CSS tùy chỉnh vào khối tùy chọn trên Storefront để Seller hoặc lập trình viên định dạng giao diện riêng nâng cao thông qua Custom CSS của cửa hàng. |

#### Nhóm nhập chữ (`Text input` & `Text area`)
| Cài đặt | Phạm vi áp dụng | Chức năng & hành vi |
|---|---|---|
| `Type` | Cả 2 kiểu | Chuyển đổi qua lại giữa `Text input` (ô nhập 1 dòng cho tên, năm, chữ ngắn) và `Text area` (ô nhập nhiều dòng cho lời chúc, đoạn trích dẫn). |
| `Placeholder` | Cả 2 kiểu | Văn bản gợi ý mờ hiển thị bên trong ô nhập trước khi Buyer gõ; tự biến mất ngay khi Buyer bắt đầu nhập nội dung. |
| `Initial value` | Cả 2 kiểu | Giá trị điền sẵn khi trang vừa mở; áp dụng trực tiếp lên khung xem trước ngay lập tức và được ghi nhận vào đơn hàng nếu Buyer giữ nguyên không sửa. |
| `Capitalization (letter case)` | Cả 2 kiểu | Tự động chuẩn hóa định dạng hoa/thường của nội dung Buyer nhập theo 4 chế độ: `—` giữ nguyên như Buyer gõ, `Aa` viết hoa chữ cái đầu mỗi từ, `AA` viết HOA toàn bộ, `aa` viết thường toàn bộ. |
| `Max. length` | Cả 2 kiểu | Giới hạn tổng số ký tự tối đa Buyer được nhập và hiển thị bộ đếm tiến độ (`0/N`) ở góc ô nhập (để trống = không giới hạn). |
| `Max. number of lines` | Chỉ `Text area` | Giới hạn số dòng tối đa Buyer được phép xuống dòng trong ô nhập nhiều dòng (để trống = `Unlimited`). |
| `Max. characters per line` | Chỉ `Text area` | Giới hạn số ký tự tối đa trên mỗi dòng nhằm giữ bố cục chữ cân đối trên Artwork (để trống = `Unlimited`). |
| `Restrict input` & `Regex expression` | Cả 2 kiểu | Kiểm soát nhóm ký tự được phép nhập gồm 6 chế độ: `No restriction` (không hạn chế), `Only numbers (with spaces)` (chỉ số kèm khoảng trắng), `Only numbers (no spaces)` (chỉ số không khoảng trắng), `Only letters (with spaces)` (chỉ chữ kèm khoảng trắng), `Only letters (no spaces)` (chỉ chữ không khoảng trắng) và `Custom` (mở ô nhập `Regex expression`: mọi ký tự khớp biểu thức chính quy sẽ tự động bị loại bỏ khỏi nội dung Buyer nhập). |
| `Allow emojis` | Cả 2 kiểu | Cho phép Buyer nhập biểu tượng cảm xúc (emoji); khi tắt, hệ thống chặn/loại bỏ emoji để tránh lỗi ô vuông hoặc mất ký tự trên phông chữ in. |
| `Add chains to nameplate` | Cả 2 kiểu | Tự động thêm ký tự `{` và `}` vào đầu và cuối chuỗi văn bản để nối hình dây chuyền/móc xích hai bên tên (chuyên dùng cho các phông chữ khắc bảng tên nameplate). |
| `Trim text` | Cả 2 kiểu | Tự động loại bỏ khoảng trắng thừa ở đầu và cuối chuỗi trước khi hiển thị lên khung xem trước và lưu vào đơn hàng. |

#### Nhóm danh sách & ô chọn (`Dropdown`, `Dropdown swatch`, `Image/Vector Swatch`, `Text Swatch`)
| Cài đặt | Phạm vi áp dụng | Chức năng & hành vi |
|---|---|---|
| `Type` | Cả 4 kiểu | Chuyển đổi tự do giữa 4 kiểu hiển thị: `Dropdown` (danh sách thả xuống dạng chữ), `Dropdown swatch` (danh sách thả xuống kèm ảnh/màu đại diện), `Image swatch` (lưới ô chọn bằng ảnh/vector/màu) và `Text Swatch` (lưới nút chọn dạng chữ). |
| `Placeholder` | Chỉ `Dropdown` & `Dropdown swatch` | Văn bản gợi ý hiển thị trong thanh chọn thả xuống khi chưa có giá trị mặc định được chọn (ví dụ: *"Chọn kiểu tóc..."*). |
| `Dropdown value` / `Swatch value` | Cả 4 kiểu | Quản lý tập giá trị hiển thị cho Buyer: sửa tên từng giá trị, kéo thả `Reorder` đổi thứ tự (đồng bộ ngay trên `Option preview`), bật/tắt `Hide`/`Show` từng giá trị (thu gọn `5` giá trị đầu và hiện `Show all` / `Hide less` khi có `> 5` giá trị). Riêng `Custom Option` có thêm nút `+ Add new` (chèn lên đầu) và nút xóa từng giá trị. |
| `Change thumbnail` | Chỉ `Dropdown swatch` & `Image/Vector Swatch` | Di chuột vào ô ảnh đại diện của từng giá trị để đổi ảnh (`Image thumbnail`: tải ảnh lên, chọn từ thư viện Clipart, kéo chỉnh vị trí, thu phóng) hoặc đổi sang ô màu đơn sắc (`Color thumbnail`). |
| `Custom tooltip` (`D7`) | Nhóm Swatch | Công tắc bật/tắt trong bảng `Setting` (mặc định tắt); khi bật, mỗi dòng `Swatch value` mở thêm ô nhập nội dung chú giải riêng (`per-swatch`) hiển thị khi Buyer di chuột vào ô chọn ở chế độ tooltip tùy chỉnh của Storefront. |
| `Display font` | Chỉ `Text Swatch` | Chọn phông chữ hiển thị cho văn bản bên trong các nút `Text Swatch` (mở bộ chọn phông có tìm kiếm và `Upload font`), giúp Buyer thấy đúng sắc thái chữ ngay trên nút chọn. |
| `Default value` | Cả 4 kiểu | Chỉ định một giá trị đang hiển thị được chọn sẵn khi trang vừa mở (hoặc `None` để Buyer tự chọn); tự loại bỏ các giá trị đang `Hide` và đặt lại về `None` nếu giá trị mặc định bị ẩn. |

#### Nhóm tải tệp (`Image Upload` & `Vector Upload`)
| Cài đặt | Phạm vi áp dụng | Chức năng & hành vi |
|---|---|---|
| `Button CTA` | Cả 2 kiểu | Tùy chỉnh nhãn chữ hiển thị trên nút tải tệp dành cho Buyer (mặc định `Upload photo` với `Image Upload` và `Upload your vector` với `Vector Upload`). |
| `Min. Image width (px)` | Chỉ `Image Upload` | Tích chọn để quy định chiều rộng ảnh tối thiểu tính bằng pixel; giúp chặn ảnh độ phân giải quá thấp gây mờ khi in (chỉ kiểm tra theo chiều rộng, bỏ tích hoặc để trống = không giới hạn theo `D4`). |
| `Max. Image width (px)` | Chỉ `Image Upload` | Tích chọn để quy định chiều rộng ảnh tối đa tính bằng pixel (chỉ kiểm tra theo chiều rộng, bỏ tích hoặc để trống = không giới hạn theo `D4`). |
| `Initial image` | Chỉ `Image Upload` | Tích chọn để tải lên một ảnh mẫu hiển thị sẵn trong khung xem trước trước khi Buyer tải ảnh riêng (tối đa `5 MB`, hỗ trợ thay ảnh `Replace image`; bỏ tích sẽ xóa ảnh mẫu). |

### 5.3 Quy tắc Điều kiện ẩn/hiện (`Condition`), `Multi-Page` và `Auto-save`
- **Toán tử theo kiểu tùy chọn nguồn trong khối `When`:**
  - `Text input` / `Text area`: `is any of`, `equals`, `has at least`, `has exactly` + ô nhập giá trị.
  - `Swatch` / `Dropdown` / `Dropdown swatch` / `Text Swatch`: `is any of` + chọn giá trị từ danh sách của tùy chọn nguồn.
  - `Image Upload` / `Vector Upload`: `has an image uploaded` / `has no image uploaded`.
- **Thực thi trên Storefront (`D1`) và phụ thuộc dây chuyền (`D2`, `D3`):**
  - Khi điều kiện `When` chưa thỏa mãn: ẩn hoàn toàn tùy chọn đích khỏi giao diện Storefront và bỏ qua kiểm tra `Required`; thuộc tính Artwork không còn tùy chọn hiệu lực quay về mặc định thiết kế trong khi vẫn giữ tạm giá trị Buyer đã nhập để khôi phục nếu tùy chọn hiện lại trong cùng phiên (chi tiết tại [Scenario](../scenario/product-spec.md)).
  - Xóa tùy chọn nguồn đang nằm trong `When` của tùy chọn khác: modal xác nhận xóa liệt kê các tùy chọn bị phụ thuộc và tự xóa nhánh `When` tham chiếu nếu Seller xác nhận xóa.
  - Ẩn/xóa một giá trị đang nằm trong `When` của tùy chọn khác: hiện huy hiệu cảnh báo trên tab `Condition` của tùy chọn phụ thuộc.
  - Gán điều kiện hàng loạt (`Multi-select → Add condition`) lên các mục đã có điều kiện riêng: ghi đè kèm cảnh báo nhẹ trên màn hình `Setup condition`.
- **Quy tắc phạm vi cho Artwork nhiều trang (`Multi-Page`):**
  - Mỗi Page có `Page section` riêng (kể cả Page tĩnh chưa có tùy chọn vẫn giữ section `No options yet` + `Add option` và xuất hiện trên `Page tab-bar`), hỗ trợ thu gọn `^` và kéo thả đổi thứ tự hiển thị Page `⋮⋮` (không đổi thứ tự Page gốc trong Artwork).
  - `Select layout` và `Condition` cô lập hoàn toàn trong phạm vi từng Page; mọi `Custom Option` bắt buộc thuộc một Page cụ thể.
  - Multi-Select chỉ hoạt động trong 1 Page tại một thời điểm; `Find options...` lọc gom theo Page section khớp từ khóa; `Duplicate` tạo bản sao ngay bên dưới trong cùng Page.
- **Tự động lưu & bảo toàn chỉnh sửa (`D8`):** đóng modal từ Editor bằng nút `×` tự động lưu toàn bộ cấu hình (không cần nút `Save` riêng); mở lại giữ nguyên chỉnh sửa đã lưu (không tự chạy lại AI hay ghi đè Scenario).

## 6. Decisions

| Chủ đề | Quyết định |
|---|---|
| `D1`: Condition trên Storefront | Ẩn hoàn toàn tùy chọn đích khi điều kiện `When` chưa thỏa mãn và bỏ qua kiểm tra `Required` khi đang ẩn. |
| `D2`: Phụ thuộc dây chuyền | Cảnh báo danh sách tùy chọn phụ thuộc trong modal xóa nguồn (tự xóa nhánh `When` khi xác nhận) và hiện huy hiệu cảnh báo trên tab `Condition` khi giá trị nguồn bị ẩn/xóa. |
| `D3`: Gán điều kiện hàng loạt | Ghi đè điều kiện cũ kèm cảnh báo nhẹ khi dùng `Multi-select → Add condition`. |
| `D4`: Giới hạn kích thước `Image Upload` | Chỉ giới hạn theo chiều rộng (`Min./Max. Image width`), bỏ trống = không giới hạn. |
| `D5`: Vai trò `Custom Option` | Chỉ làm công tắc điều hướng `Condition` trên Storefront; không hiển thị trong Order và không đưa vào Printfile. |
| `D6`: Màn mở đầu `ScenarioPicker` | Giữ màn hình chọn kịch bản gợi ý (`ScenarioPicker` / `Start from scratch`) trước khi vào Option Set Editor. |
| `D7`: `Custom Tooltip` theo công tắc | Đặt 1 công tắc bật/tắt trong bảng `Setting` của Swatch; chỉ khi bật mới hiện ô nhập tooltip riêng cho từng dòng `Swatch value`. |
| `D8`: Tự động lưu khi đóng (`Auto-save`) | Giữ thanh tiêu đề chỉ có nút `×` (không thêm nút `Save`), tự động lưu toàn bộ cấu hình khi đóng modal từ Editor. |
| `D9`–`D11`: UX Multi-Page theo Figma `23/11/2026` | Cột trái chia `Page section` có `^` thu gọn và `⋮⋮` đổi thứ tự hiển thị; khung phải có thanh `Page tab-bar` cuộn 3 trạng thái; cả `Add > From design element` và `Add > Custom` đều mở popover `Select page to add option` (`+ Add`). |
| Điểm ẩn cần PO chốt (`Q1`, `Q2`) | **(Q1)** Khi nhấn `+` ở `Add > From design element` trên Artwork nhiều Page, cho phép đặt hiển thị ở Page section bất kỳ (vẫn nối dữ liệu về layer Page gốc) hay khóa chỉ chọn đúng Page gốc chứa layer; **(Q2)** khung `Preview image` trong Workspace hiển thị Mockup gắn Page hay Artwork thuần của Page, và màn `Preview as buyer` nhiều Page hiển thị theo `Page tab-bar` hay cuộn dọc theo từng Page section. |

## 7. References

- **Tài liệu cùng phân hệ:** [Tổng quan Campaign](../overview.md) · [Step 1: Add Artwork & Mockup](../step1/product-spec.md) · [Step 2: Link Shopify Products](../step2/product-spec.md) · [Tự động sinh Scenario từ Artwork](../scenario/product-spec.md)
- **Tài liệu liên quan:** [Storefront Settings](../../storefront/settings/product-page/product-spec.md) · [Storefront Buyer Widget](../../storefront/widget/product-page/product-spec.md)
- **Tài liệu nền tảng:** [FEATURE-MAP.md](../../../FEATURE-MAP.md) · [CONTEXT.md](../../../CONTEXT.md) · [DOMAIN-MODEL.md](../../../DOMAIN-MODEL.md)
