# Nguồn và phạm vi kiểm chứng — PDP Storefront

> **Status:** `ready-for-dev`
>
> **Nguồn:** toàn page PDP Storefront trong [Figma](https://www.figma.com/design/3XuvY9tydmlYj0jpKh8x1n/Storefront-Settings).
>
> **Snapshot đã rà soát:** `2422436030242202491`, cập nhật `2026-11-16T12:32:32Z`.

## Phạm vi nguồn

Lần trích xuất đã thu thập đầy đủ **54.450 node**, không còn nhánh chờ tải hoặc lỗi thu thập. Hồ sơ nguồn có **44 ảnh**: 25 Mobile, 13 Desktop, 5 bảng thành phần và 1 Concept. Audit hồ sơ nguồn đạt **complete in scope**, stage **reviewed**.

Bản đặc tả chỉ diễn giải nghiệp vụ trong Storefront Widget: **Customize Options → Customization → Live Preview trên ảnh có personalization**. Ảnh sản phẩm không có personalization giữ nguyên.

Ảnh tham khảo chụp cả trang Shopify nên có thể chứa thông tin sản phẩm và hành động mua hàng. Những phần đó là ngữ cảnh, không phải phạm vi MakeIt. Phạm vi này đã được PO xác nhận trong [product spec](product-spec.md#1-overview).

## Bằng chứng theo hành trình

| Nghiệp vụ | Bằng chứng | Giới hạn |
|---|---|---|
| **Storefront Widget** | Customize Options cùng ảnh Preview có personalization trong trang sản phẩm | Phần Shopify xuất hiện trong ảnh chỉ là ngữ cảnh |
| **Cung cấp nội dung** | Văn bản, lựa chọn có sẵn, ngày, bài hát và ảnh | Chưa đủ điều kiện hợp lệ và cách xử lý lỗi cho từng loại |
| **Live Preview** | Theo dõi kết quả trên ảnh có personalization và kiểm tra chi tiết | Chưa chốt bắt đầu lại và một số cách tiếp tục Customization |
| **Chỉnh ảnh** | Điều chỉnh và xác nhận; thay/xóa ảnh | Chưa chốt hệ quả khi rời chưa xác nhận hoặc thay/xóa ảnh |
| **Chất lượng ảnh** | Cảnh báo ảnh có nguy cơ mờ, xử lý ảnh và thông báo tăng độ phân giải | Chưa chốt ngưỡng, phân biệt AI style/enhance/upscale và nhánh thất bại |
| **Dữ liệu Customization** | Giá trị đã chọn và ảnh phản ánh lựa chọn hiện tại | Không dùng hình ảnh thêm giỏ làm bằng chứng cho nghiệp vụ widget |

## Danh mục ảnh Buyer

Các ảnh gần giống nhau được giữ để truy vết các thời điểm Customization khác nhau. Một ảnh đơn lẻ không đủ xác nhận điều kiện chuyển bước hoặc quy tắc nghiệp vụ.

| Ảnh Mobile | Tình huống tham khảo |
|---|---|
| [01](images/mobile-01.png) | Tìm hiểu sản phẩm và bắt đầu Customization |
| [02](images/mobile-02.png) | Customization và đối chiếu kết quả |
| [03](images/mobile-03.png) | Chỉnh ảnh |
| [04](images/mobile-04.png) | Chỉnh ảnh có cảnh báo chất lượng |
| [05](images/mobile-05.png) | Chỉnh ảnh không có cảnh báo |
| [06](images/mobile-06.png) | Kiểm tra kết quả khi tiếp tục Customization |
| [07](images/mobile-07.png) | Tiếp tục lựa chọn nội dung |
| [08](images/mobile-08.png) | Nhập tên và đối chiếu kết quả |
| [09](images/mobile-09.png) | Kiểm tra chi tiết |
| [10](images/mobile-10.png) | Kiểm tra chi tiết ở mức phóng lớn hơn |
| [11](images/mobile-11.png) | Chưa cung cấp ảnh |
| [12](images/mobile-12.png) | Đã cung cấp ảnh |
| [13](images/mobile-13.png) | Một thời điểm trong chuỗi xử lý ảnh; bản thân ảnh chưa xác nhận kết quả xử lý |
| [14](images/mobile-14.png) | Kiểm tra kết quả có ảnh cá nhân |
| [15](images/mobile-15.png) | Được thông báo đã tăng độ phân giải ảnh |
| [16](images/mobile-16.png) | Tổng thể Customization đã có nội dung |
| [17](images/mobile-17.png) | Tổng thể trước khi cung cấp nội dung |
| [18](images/mobile-18.png) | Chọn ngày |
| [19](images/mobile-19.png) | Chưa chọn ngày và bài hát |
| [20](images/mobile-20.png) | Chọn nội dung có sẵn |
| [21](images/mobile-21.png) | Đã chọn ngày |
| [22](images/mobile-22.png) | Bắt đầu tìm bài hát |
| [23](images/mobile-23.png) | Kết quả tìm bài hát |
| [24](images/mobile-24.png) | Đã chọn bài hát |
| [25](images/mobile-25.png) | Tiếp tục Customization đã có nội dung |

| Ảnh Desktop | Tình huống tham khảo |
|---|---|
| [01](images/desktop-01.png) | Customization trong ngữ cảnh trang sản phẩm Shopify |
| [02](images/desktop-02.png) | Chọn nội dung có sẵn |
| [03](images/desktop-03.png) | Chọn ngày |
| [04](images/desktop-04.png) | Đã chọn ngày, tiếp tục với bài hát |
| [05](images/desktop-05.png) | Tìm/chọn bài hát |
| [06](images/desktop-06.png) | Chỉnh ảnh không có cảnh báo chất lượng |
| [07](images/desktop-07.png) | Tiếp tục Customization |
| [08](images/desktop-08.png) | Một thời điểm chưa đủ bằng chứng để kết luận kết quả xử lý ảnh |
| [09](images/desktop-09.png) | Tham chiếu chuỗi xử lý ảnh cùng ghi chú thiết kế liên quan |
| [10](images/desktop-10.png) | Chỉnh ảnh có cảnh báo chất lượng |
| [11](images/desktop-11.png) | Được thông báo đã tăng độ phân giải ảnh |
| [12](images/desktop-12.png) | Tham chiếu Live Preview trong ngữ cảnh trang Shopify; hành động mua hàng ngoài phạm vi |
| [13](images/desktop-13.png) | Bắt đầu hành trình Customization |

Nguồn bổ sung: [Concept](images/concept.png), [Banner header](images/banner-header.png), [CTA](images/cta.png), [Input](images/input.png), [Swatch option](images/swatch-option.png), [Box personalized](images/box-personalized.png). Các bảng này là ảnh tham chiếu gốc; thuộc tính hình thức không được dùng để xác lập thêm nghiệp vụ.

## Cách diễn giải bằng chứng

- Đã đối chiếu ảnh với dữ liệu nguồn, giữ riêng nội dung đang thể hiện, nội dung ẩn và ghi chú thiết kế.
- Hồ sơ giữ 288 record interaction, 7 native annotation và 43 comments toàn file, trong đó 8 comments thuộc cây page. Những bản ghi này hỗ trợ diễn giải ý định, không chứng minh ứng dụng đã thực thi nghiệp vụ.
- Comment đã resolved không mặc định là quyết định PO. Cập nhật trực tiếp giá trị Customize Option không tự thay thế xác nhận chỉnh ảnh.
- Quy tắc đã chốt về Page/Layout/Collection/Shared Layer và dữ liệu đặt hàng được dẫn tại [product spec](product-spec.md#5-business-rules--data).

## Giới hạn

Audit đạt xác nhận tính đầy đủ/truy vết của lần trích xuất theo phạm vi, không xác nhận mọi nghiệp vụ đã chốt hoặc đã triển khai. Nội dung Concept được đọc từ ảnh do dữ liệu nguồn không trả thân văn bản.

Chưa kiểm thử ứng dụng trên Shopify trong công việc tài liệu này. Các câu hỏi nghiệp vụ còn mở được tập trung tại [product spec](product-spec.md#6-decisions).
