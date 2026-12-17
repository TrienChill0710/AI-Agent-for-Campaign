# Đặc tả sản phẩm — Image Placeholder

- **Tính năng:** Image Placeholder (`3.8.2.1` trong [FEATURE-MAP.md](../../../../../FEATURE-MAP.md))
- **Đối tượng sử dụng:** Seller (thiết kế và cấu hình) · Buyer (tải ảnh cá nhân và chọn hiệu ứng ảnh trên Storefront)
- **Trạng thái:** `production` (Image Placeholder, tải ảnh kiểm thử, `Transform` & `Appearances`, `Tab: Personalize` & `Buyer preview`) · `ready-for-dev` (luồng `Apply effects` mới: 1 effect tự áp, từ 2 effects sinh Swatch Option chọn effect; bỏ `Apply tools`)
- **Cập nhật:** 2026-12-05
- **Thiết kế Figma:** [Create Artwork — Image](https://www.figma.com/design/vcGwy2vzC6VpcVLoghRrOE/Create-Artwork)

## 1. Overview

Image Placeholder là công cụ đặt một khung chờ hình ảnh lên Canvas cho phép Buyer tự tải ảnh cá nhân (chân dung, thú cưng, ảnh kỷ niệm) đúng vào vị trí và phạm vi khung đã thiết lập trên Storefront. Seller có thể nạp ảnh kiểm thử để căn chỉnh bố cục, điều chỉnh độ trong suốt/hòa trộn và bật bộ hiệu ứng nghệ thuật cho ảnh tải lên, đồng thời kiểm thử trực tiếp cảm giác tải ảnh ngay trên Canvas.

**Phạm vi triển khai:**
- [x] Khởi tạo khung chờ ảnh tại tâm bố cục kèm hướng dẫn làm quen lần đầu cho Seller.
- [x] Tải ảnh kiểm thử từ máy tính hiển thị vừa khít khung không đổi kích thước gốc và gỡ ảnh kiểm thử khi cần.
- [x] Chỉnh sửa vị trí, kích thước, góc xoay, độ mờ và chế độ hòa trộn cùng hành vi cắt ẩn phần tràn viền bố cục.
- [x] Mở cấu hình cá nhân hóa cho phép Buyer tải ảnh cá nhân kèm thẻ xem trước kéo di chuyển tự do trên Canvas.
- [x] Luồng áp hiệu ứng ảnh mới: chọn 1 hiệu ứng thì tự động áp khi Buyer tải ảnh, chọn từ 2 hiệu ứng trở lên thì mở tùy chọn chọn hiệu ứng cho Buyer (bỏ bộ công cụ phụ cũ).

## 2. Context & Usecases

Nhiều sản phẩm POD cá nhân hóa (tranh chân dung gia đình, ốp điện thoại in ảnh thú cưng, cốc sứ, khung nhạc Spotify hay ornament ảnh kỷ niệm) cần dành sẵn vùng khung cố định để Buyer tự tải ảnh riêng lên Storefront và tùy chọn biến ảnh thành tranh màu nước hoặc phác họa chì cho đồng điệu với Artwork.

Các tình huống sử dụng chính:
- **Đặt khung tải ảnh chân dung cố định kích thước:** Seller tạo khung chờ ảnh, căn kích thước khớp với khung trang trí hoặc mặt nạ của thiết kế, nạp thử một ảnh chân dung để kiểm tra bố cục và độ hòa trộn rồi gỡ ảnh thử trước khi bán.
- **Tự động chuyển ảnh Buyer sang một phong cách nghệ thuật cố định:** Seller bật quyền tải ảnh và chọn duy nhất một hiệu ứng (như tranh màu nước) để mọi ảnh Buyer tải lên tự động áp phong cách đó mà không thêm bước chọn.
- **Cho Buyer tự chọn giữa nhiều hiệu ứng ảnh:** Seller chọn từ 2 hiệu ứng trở lên (như màu nước, phác họa chì) để Storefront mở thêm dải chọn hiệu ứng cho Buyer xem trực tiếp trên ảnh vừa tải.

## 3. Expected Results

Sau khi sử dụng Image Placeholder, Seller có được:
- **Tạo được đa dạng ý tưởng sản phẩm in ảnh cá nhân:**
  - **Khung ảnh chân dung hoặc thú cưng giữ ảnh gốc:** đặt vừa khít vào bố cục khung hình, mặt nạ cắt hoặc mẫu thẻ bài hát Spotify.
  - **Ảnh cá nhân tự động chuyển tranh nghệ thuật:** áp sẵn 1 hiệu ứng cố định đồng điệu với phong cách tranh, áo thun hoặc thiệp.
  - **Ảnh cá nhân đa phong cách cho Buyer tự chọn:** cung cấp từ 2 hiệu ứng trở lên để Buyer tự so sánh và chọn phong cách yêu thích trên Storefront.
- **Căn chỉnh bố cục chính xác ngay trong Editor:** nạp và gỡ ảnh kiểm thử trực tiếp để đánh giá tỷ lệ, độ mờ và hòa trộn mà không sợ ảnh kiểm thử bị giữ lại thành ảnh cố định trên Storefront.
- **Mở trải nghiệm tải ảnh mượt mà cho Buyer trên Storefront:** cấu hình đã kiểm thử trực tiếp trên Canvas, hỗ trợ `Shared Layer` và sẵn sàng sinh tùy chọn tải ảnh (và tùy chọn chọn hiệu ứng nếu bật từ 2 hiệu ứng) trong Campaign.

## 4. Userflows

### 4.1 Khởi tạo khung chờ ảnh (`Image Placeholder`) và tải ảnh kiểm thử

| Bước 1: Mở mục ảnh (`Image`) & xem hướng dẫn | Bước 2: Tạo khung chờ ảnh trên Canvas | Bước 3: Tải ảnh kiểm thử (`Upload image`) |
|---|---|---|
| ![Onboarding khi chọn Add Image Placeholder](../images/02-add-image-placeholder-onboarding.png) | ![Image Placeholder trống trên Canvas kèm Floating Toolbar và tab Design](../images/03-image-placeholder-selected-design-tab.png) | ![Image Placeholder sau khi điền ảnh kiểm thử](../images/06-image-placeholder-filled-with-test-image.png) |
| Từ thanh công cụ bên trái mở mục ảnh (`Image`) và chọn thêm khung chờ ảnh (`Add Image Placeholder`); lần dùng đầu hoặc khi di chuột hiện thẻ hướng dẫn (`Onboarding`). | Tạo khung chờ (`SHOPPER'S IMAGE HERE`) tại tâm bố cục (`Layout`) kèm nút tải ảnh (`Upload image`) trên thanh công cụ nổi và các thông số kích thước, độ mờ, hòa trộn ở cột phải. | Chọn tệp ảnh từ máy tính để lấp vừa khít khung mà không làm thay đổi kích thước `W × H` (chỉ phục vụ xem thử trong phiên). Khi đã có ảnh thử, thanh công cụ nổi chỉ hiển thị nút gỡ ảnh (`Remove image`). |

### 4.2 Cấu hình cá nhân hóa (`Personalize`) và khung xem trước (`Buyer preview`)

| Bước 1: Bật quyền tải ảnh & hiệu ứng (`Apply effects`) | Bước 2: Thử tải, đổi hoặc xóa ảnh trên xem trước | Bước 3: Kéo di chuyển khung xem trước (`Buyer preview`) |
|---|---|---|
| ![Màn hình Personalize của Image Placeholder kèm Layer Switcher và Buyer preview](../images/10-personalize-placeholder-screen-default.png) | ![3 trạng thái ô Upload image trong Buyer preview: trống, đã tải, di chuột đổi hoặc xóa](../images/09-personalize-placeholder-buyer-preview-states.png) | ![Kéo di chuyển thẻ Buyer preview trên Canvas](../images/27-buyer-preview-draggable-canvas.png) |
| Chuyển sang tab cá nhân hóa (`Personalize`) để bật tải ảnh (`Upload image`) và chọn hiệu ứng (`Apply effects`: 1 hiệu ứng tự áp, từ 2 hiệu ứng mở dải chọn cho Buyer). | Ô tải ảnh trong khung xem trước (`Buyer preview`) kế thừa ảnh thử từ tab thiết kế, cho phép bấm đổi ảnh (`Replace image`) hoặc xóa để quay về trạng thái trống (`Upload photo (0/1)`). | Nắm kéo thanh tiêu đề của khung xem trước (`Buyer preview`) sang vị trí bất kỳ trên Canvas khi thẻ che khuất vùng thiết kế. |

## 5. Business Rules & Data

### 5.1 Định dạng tệp, ảnh kiểm thử và hành vi trên Canvas
- **Định dạng và dung lượng (đồng bộ với `Assets > Clipart`):** cả ảnh kiểm thử của Seller và ảnh Buyer tải lên đều nhận `PNG`, `JPG`, `WebP`, tối đa `20 MB`/tệp.
- **Tính chất ảnh kiểm thử:** ảnh Seller tải vào `Image Placeholder` chỉ phục vụ kiểm thử bố cục và hiệu ứng trong phiên làm việc (`session-only preview`), không trở thành ảnh cố định trên Storefront.
- **Thao tác gỡ ảnh kiểm thử (`Remove image`):** khi `Image Placeholder` đã có ảnh thử, Floating Toolbar chỉ hiển thị `Remove image` (không có `Change image`). Gỡ ảnh sẽ đưa khung về nhãn `SHOPPER'S IMAGE HERE` nhưng giữ nguyên kích thước, vị trí, `Appearances` và cấu hình `Tab: Personalize`.
- **Không giới hạn số lượng & `Shared Layer`:** Seller có thể đặt không giới hạn số lượng `Image Placeholder` trên cùng một Layout; mỗi phần tử cấu hình độc lập và hỗ trợ `Shared Layer` để đồng bộ giữa các Layout trong cùng Page.
- **Cắt viền Layout & định vị ngoài khung nhìn:** phần ảnh kéo tràn ra ngoài rìa Layout bị cắt ẩn theo viền nhưng vẫn giữ khung điều khiển; khi đối tượng trượt khỏi khung nhìn, thanh `Your content is out of view` hiện nút `Show` để đưa camera về lại.

### 5.2 Quy tắc `Tab: Personalize` và ánh xạ sang Option cho Buyer
- Khi tắt `Upload image` (`OFF`): `Apply effects` tự động tắt và bị khóa kèm gợi ý `Enable Upload photo first to use Photo effects.` (bật lại trong cùng phiên sẽ tự khôi phục các hiệu ứng đã chọn trước đó). Phần tử không sinh tùy chọn cho Buyer trên Storefront.
- Luồng mới **chỉ có `Apply effects`, không có `Apply tools`**:

| Cấu hình trên `Image Placeholder` | Tùy chọn tương ứng sinh ra cho Buyer trên Storefront & `Buyer preview` |
|---|---|
| `Upload image` OFF | Không sinh tùy chọn tải ảnh hay chọn hiệu ứng (phần tử trở thành vùng tĩnh). |
| `Upload image` ON, `Apply effects` OFF | Tạo `1` tùy chọn **`Image Upload`** cho phép Buyer tải ảnh cá nhân, không áp hiệu ứng. |
| `Upload image` ON, `Apply effects` ON, chọn đúng `1` effect | Tạo `1` tùy chọn **`Image Upload`**; hệ thống tự động áp hiệu ứng duy nhất đó ngay khi Buyer tải ảnh. |
| `Upload image` ON, `Apply effects` ON, chọn `>= 2` effects | Tạo `1` tùy chọn **`Image Upload`** và `1` tùy chọn **`Swatch Option`** chọn hiệu ứng riêng (mặc định chọn hiệu ứng đầu tiên theo thứ tự, hiển thị sẵn ngay cả trước khi Buyer tải ảnh, không có lựa chọn `Original`/`No effect`). |

## 6. Decisions

| Chủ đề | Quyết định |
|---|---|
| Định dạng & dung lượng tệp | Đồng bộ theo `Assets > Clipart`: `PNG`, `JPG`, `WebP`, tối đa `20 MB`/tệp. |
| Quy tắc `Apply effects` (bỏ `Apply tools`) | Chỉ cung cấp `Apply effects`: chọn `1` hiệu ứng thì tự áp dụng; chọn từ `2` hiệu ứng trở lên mới sinh `Swatch Option` chọn hiệu ứng riêng (không có `Original`/`No effect`). |
| Floating Toolbar khi đã có ảnh thử | Chỉ hiển thị nút `Remove image` (không hiển thị `Change image`); muốn đổi ảnh thử thì gỡ ảnh cũ rồi tải mới. |
| Vai trò ảnh kiểm thử | Chỉ mang tính xem thử trong phiên của Seller, không hiển thị cố định cho Buyer trên Storefront. |

## 7. References

- **Tổng quan phân hệ:** [Tổng quan Elements](../../overview.md) · [Tổng quan Artwork](../../../overview.md)
- **Công cụ ảnh động liên quan:** [Dynamic Image](../dynamic-image/product-spec.md)
- **Thư viện tài nguyên liên quan:** [Clipart Library](../../../../assets/clipart/product-spec.md)
- **Quy tắc sinh Option cho Image Placeholder:** [SPEC/campaign/scenario/product-spec.md](../../../../campaign/scenario/product-spec.md#53-quy-tắc-khởi-tạo-tham-số-tối-thiểu-và-đặc-thù-các-element)
- **Tài liệu nền tảng:** [FEATURE-MAP.md](../../../../../FEATURE-MAP.md) · [CONTEXT.md](../../../../../CONTEXT.md) · [DOMAIN-MODEL.md](../../../../../DOMAIN-MODEL.md)
