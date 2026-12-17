# Đặc tả sản phẩm — Mockup Library, Upload & Templates

- **Tính năng:** Mockup Library, Upload & Templates (`4.1` trong [FEATURE-MAP.md](../../../FEATURE-MAP.md))
- **Đối tượng sử dụng:** Seller (quản lý kho Mockup, tải ảnh sản phẩm riêng và chọn mẫu từ kho có sẵn)
- **Trạng thái:** `production`
- **Cập nhật:** 2026-12-06
- **Thiết kế Figma:** [Create Mockup](https://www.figma.com/design/7XDSh4JU2qckzxElXhd7Hv/Create-Mockup)

## 1. Overview

Mockup Library là điểm vào giúp Seller quản lý tập trung toàn bộ ảnh sản phẩm mẫu của cửa hàng và nhanh chóng khởi tạo Mockup mới từ ảnh chụp riêng hoặc kho mẫu dựng sẵn của MakeIt. Mọi ảnh sản phẩm Seller tải lên đều được lưu bền vững theo tài khoản để tái sử dụng qua nhiều lần tạo Mockup mà không phải tải lại.

Phân hệ bao phủ hai không gian làm việc liền mạch:
- **Quản lý danh sách Mockup:** hiển thị màn hình chào mừng hướng dẫn khi tài khoản chưa có Mockup nào và chuyển sang lưới quản lý đầy đủ khi đã có dữ liệu, hỗ trợ tìm kiếm, sắp xếp, đổi tên trực tiếp, mở chỉnh sửa và xóa an toàn.
- **Cửa sổ chọn nguồn ảnh tạo Mockup mới:** cho phép Seller vừa tải ảnh chụp sản phẩm của riêng mình vừa chọn thêm từ 5 danh mục mẫu có sẵn của MakeIt, hỗ trợ tích chọn chéo nhiều ảnh cùng lúc để đưa vào trình chỉnh sửa Canvas.

**Phạm vi triển khai:**
- [x] Màn hình chào mừng hướng dẫn kèm video minh họa khi tài khoản chưa có Mockup nào.
- [x] Lưới quản lý Mockup có cuộn vô tận, tìm kiếm theo tên, sắp xếp 4 chiều, đổi tên trực tiếp, mở chỉnh sửa và chặn xóa khi Mockup đang gắn với Campaign.
- [x] Cửa sổ chọn nguồn ảnh gồm thư viện ảnh sản phẩm đã tải lên bền vững theo tài khoản và kho mẫu 5 danh mục sản phẩm POD.
- [x] Tải lên hàng loạt ảnh sản phẩm kèm kiểm tra định dạng/dung lượng, thanh tiến trình, bảng tổng kết kết quả tải và hỗ trợ chọn chéo giữa 2 tab.

## 2. Context & Usecases

Seller kinh doanh nhiều dòng sản phẩm POD (nhiều màu áo, nhiều kiểu cốc, nhiều góc chụp) thường cần nhập hàng loạt ảnh sản phẩm mới rồi quay lại tìm, đổi tên và cập nhật kho Mockup thường xuyên. Đồng thời, Seller mới bắt đầu cũng muốn dùng ngay kho mẫu sẵn có của MakeIt để ra mắt sản phẩm nhanh mà chưa cần tự chụp ảnh.

Các tình huống sử dụng chính:
- **Khởi tạo bộ Mockup đầu tiên cho tài khoản mới:** Seller chưa có Mockup nào nhìn thấy màn hình chào mừng kèm video giới thiệu ngắn, bấm tạo Mockup đầu tiên rồi chọn vài mẫu áo trong danh mục quần áo nam hoặc tải ngay bộ ảnh sản phẩm của riêng mình.
- **Tải hàng loạt ảnh sản phẩm theo màu sắc và chọn kết hợp với mẫu sẵn có:** Seller kéo thả 20 ảnh áo chụp thật vào tab ảnh tải lên, theo dõi bảng tổng kết báo rõ tệp nào thành công hay lỗi, sau đó tích chọn chéo vài ảnh vừa tải cùng 2 mẫu túi từ kho mẫu để mở chung trong một phiên Canvas Editor.
- **Tìm kiếm, đổi tên và dọn dẹp thư viện Mockup:** Seller gõ từ khóa tìm bộ áo hoodie, đổi tên trực tiếp trên thẻ Mockup để dễ nhận diện khi chọn ở Campaign, và xóa các Mockup nháp cũ (hệ thống tự chặn nếu Mockup vẫn đang dùng trong một Campaign).

## 3. Expected Results

Sau khi sử dụng Mockup Library, Upload & Templates, Seller đạt được:
- **Khởi tạo bộ Mockup nhanh cho mọi dòng sản phẩm POD:**
  - **Bắt đầu ngay từ kho mẫu 5 danh mục:** quần áo nam, quần áo nữ, quần áo trẻ em, phụ kiện và đồ trang trí nhà cửa.
  - **Tái sử dụng ảnh chụp riêng:** tải ảnh một lần lưu bền vững trong tài khoản, chọn chéo linh hoạt nhiều ảnh để dựng nhanh một loạt Mockup cùng lúc.
- **Quản lý kho Mockup lớn gọn gàng và an toàn:**
  - **Tra cứu tức thì:** tìm kiếm, sắp xếp 4 chiều, cuộn mượt theo đợt và nút cuộn nhanh lên đầu trang khi thư viện lớn.
  - **Bảo vệ chiến dịch đang chạy:** ngăn chặn rủi ro xóa nhầm các Mockup đang gắn với Campaign.

## 4. Userflows

### 4.1 Màn hình chào mừng, Danh sách Mockup & Xóa an toàn

| Trạng thái trống (`Welcome Onboarding`) | Danh sách Mockup (`Mockup List Grid`) | Xác nhận xóa Mockup (`Delete this mockup?`) |
|---|---|---|
| ![Màn hình chào mừng khi chưa có Mockup kèm nút Create your first mockup](images/01-welcome-onboarding.png) | ![Lưới Mockup 4 cột với ô tìm kiếm, sắp xếp và nút tạo mới](images/02-mockup-list-grid.png) | ![Hộp thoại xác nhận Delete this mockup với nút Cancel và Delete](images/05-delete-confirm-modal.png) |
| Hiển thị khi tài khoản có `0` Mockup (cả lần đầu vào lẫn khi vừa xóa hết Mockup hiện có), gồm khung video giới thiệu và nút `Create your first mockup`. | Lưới `4` cột tải theo đợt `20` mục/lần (cuộn vô tận), có tìm kiếm theo tên (`Enter`), sắp xếp `Sort by`, di chuột lên thẻ để đổi tên trực tiếp hoặc xóa. | Khi xóa Mockup không gắn Campaign, mở hộp thoại xác nhận `Delete this mockup?` (bấm ra ngoài không đóng); nếu Mockup đang gắn Campaign thì hệ thống chặn xóa và yêu cầu gỡ liên kết trước. |

### 4.2 Cửa sổ chọn nguồn ảnh (`Select mockup`: Upload & Templates)

| Trạng thái tải ảnh mới (`Product photo uploaded`) | Thư viện ảnh đã tải & Chọn chéo (`Cross-tab Selection`) |
|---|---|
| ![Modal Select mockup ở trạng thái chưa có ảnh với vùng kéo thả và 5 danh mục mẫu bên trái](images/03-select-mockup-upload.png) | ![Modal Select mockup hiển thị các ảnh đã tải lên kèm nút Upload image và nút Add to editor](images/04-select-mockup-populated.png) |
| Khi chưa tải ảnh nào, tab `Product photo uploaded` hiện vùng kéo thả kèm ghi chú định dạng `PNG`/`JPG`, tối đa `5 MB`/ảnh và `200` ảnh/lần (gồm cả thư mục); cột trái liệt kê 5 danh mục mẫu có sẵn. | Các ảnh đã tải được lưu bền vững để chọn lại nhiều lần; Seller tích chọn nhiều ảnh từ cả tab ảnh tải lên lẫn 5 danh mục mẫu (giữ nguyên lựa chọn khi đổi tab) rồi bấm `Add to editor` để mở Canvas Editor. |

## 5. Business Rules & Data

### 5.1 Quản lý danh sách Mockup (`Welcome` & `Mockup List Grid`)
- **Điều kiện hiển thị màn hình chào mừng (`Welcome Onboarding`):** hiển thị động khi số lượng Mockup hiện có của tài khoản bằng `0` (áp dụng cả tài khoản mới lẫn khi xóa hết Mockup).
- **Tìm kiếm & Sắp xếp:**
  - Ô `Search mockup name...` thực hiện tìm kiếm tương đối (`partial`/`fuzzy match`) khi nhấn `Enter`; nếu không có kết quả hiển thị trạng thái `No results`.
  - Dropdown `Sort by` mặc định `Newest edited`, gồm 4 chế độ: `Newest edited`, `Oldest edited`, `Alphabetical (A-Z)`, `Alphabetical (Z-A)` (áp dụng trực tiếp lên kết quả tìm kiếm nếu đang lọc).
- **Lưới & cuộn vô tận (`Infinite Scroll`):** tải ban đầu `20` Mockup (lưới `4` cột × `5` hàng), cuộn xuống cuối tải thêm `+20` mục/đợt; khi tải quá `40` mục (`> 2` đợt), hiện nút `↑ Back to top`.
- **Thao tác trên từng thẻ Mockup:**
  - **Mở chỉnh sửa:** bấm vào thẻ để mở Canvas Editor; nếu tải thất bại báo toast `"Failed to load mockup. Please try again."` và quay lại danh sách.
  - **Đổi tên trực tiếp (`Inline Rename`):** di chuột lên thẻ bấm biểu tượng bút chì để sửa ngay; giới hạn tối đa `100` ký tự, không cho để trống (báo lỗi inline `"Mockup name cannot be empty"` và giữ tiêu điểm), cho phép trùng tên giữa các Mockup; nhấn `Enter` hoặc nút xác nhận để lưu (không hiện toast, tự cập nhật vị trí theo `Sort by`), nhấn `Escape` để hủy, bấm ra ngoài vẫn giữ tiêu điểm ô nhập cho tới khi xác nhận hoặc hủy.
  - **Xóa Mockup:** chặn xóa nếu Mockup đang liên kết với bất kỳ Campaign nào; nếu hợp lệ thì mở modal `Delete this mockup?` (click lớp phủ ngoài không đóng), bấm `Delete` sẽ xóa thẻ, dồn lưới, báo toast `"Mockup deleted"` (tối đa `3` toast xếp chồng FIFO) và quay về màn hình chào mừng nếu danh sách trở về `0`.

### 5.2 Cửa sổ `Select mockup` (Tải ảnh & Kho mẫu)
- **Hai nguồn ảnh & chọn chéo (`Cross-tab Selection`):**
  - `Product photo uploaded` (mặc định mở): lưu trữ bền vững toàn bộ ảnh Seller đã tải từ các lần trước; khi đã có ảnh, hiện nút `Upload image` để tải thêm.
  - `Or choose templates`: 5 danh mục mẫu dựng sẵn gồm `Men's clothing`, `Women's clothing`, `Kids' clothing`, `Accessories` và `Home & Living`.
  - Seller có thể chọn cùng lúc nhiều ảnh từ cả hai nguồn; thanh dưới cùng giữ dải ảnh thu nhỏ đã chọn khi chuyển qua lại giữa các tab và bật nút `Add to editor` / `Continue` khi có tối thiểu `1` ảnh được chọn.
- **Quy tắc kiểm tra tệp tải lên & tổng kết:**
  - Chấp nhận **`PNG`, `JPG`/`JPEG`**, dung lượng tối đa **`5 MB`/tệp**, số lượng tối đa **`200` tệp/lần tải** (hỗ trợ kéo thả thư mục); không cho phép tải chồng chéo nhiều đợt cùng lúc.
  - Trong khi tải hiển thị `"X uploading..."` kèm thẻ skeleton và thanh tiến trình từng ảnh; khi hoàn tất hiển thị popup `Upload Summary` ở góc dưới (`"Upload success"` / `"Upload failed"` / `"X success, Y failed"`, tối đa `4` dòng có thanh cuộn, không chặn thao tác). Ảnh tải thành công mặc định ở trạng thái chưa tích chọn (`unchecked`).
- **Hủy modal (`Cancel` / `×`):** đóng ngay và hủy danh sách đang tích chọn; toàn bộ ảnh đã tải thành công trước đó vẫn được lưu giữ trong tab `Product photo uploaded`.

## 6. Decisions

| Chủ đề | Quyết định |
|---|---|
| Giới hạn tải ảnh Mockup | Thống nhất `PNG`/`JPG`, tối đa `5 MB`/tệp và `200` tệp/lần tải (đồng bộ với [Campaign Step 1](../../campaign/step1/product-spec.md)). |
| Bảo vệ toàn vẹn khi xóa | Chặn xóa mọi Mockup đang được liên kết trong Campaign, yêu cầu gỡ liên kết trước. |
| Lưu trữ bền vững ảnh sản phẩm | Ảnh tải ở `Product photo uploaded` lưu bền vững theo tài khoản để tái sử dụng cho nhiều lần tạo Mockup. |
| Ghi chú chuẩn hóa nhãn UI Figma | Màn hình lưới Mockup trên Figma đang dùng text mẫu `Feature Name` và `+ New Library`, bản production chuẩn hóa thành `Mockup` và `+ New Mockup`; danh mục `Kid's clothing` chuẩn hóa thành `Kids' clothing`. |

## 7. References

- **Tài liệu cùng phân hệ:** [Tổng quan Mockup](../overview.md) · [4.2 Multi-Print Area & Canvas Editor](../canvas-and-print-area/product-spec.md) · [4.3 Masking](../masking/product-spec.md) · [4.4 Transform Tools](../transform-tools/product-spec.md) · [4.5 Live Test & Preview](../live-test-preview/product-spec.md)
- **Tài liệu phân tích & biên chi tiết:** [FLOW-rud-mockup-list](../flows-and-analysis/FLOW-rud-mockup-list.md) · [FLOW-create-new-mockup](../flows-and-analysis/FLOW-create-new-mockup.md) · [EDGE-CASES-mockup-management](../edge-cases/EDGE-CASES-mockup-management.md) · [EDGE-CASES-create-new-mockup](../edge-cases/EDGE-CASES-create-new-mockup.md)
- **Tài liệu nền tảng:** [FEATURE-MAP.md](../../../FEATURE-MAP.md) · [Campaign Step 1](../../campaign/step1/product-spec.md)
