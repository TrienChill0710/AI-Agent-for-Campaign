# Dynamic Image — bóc tách Artwork Editor theo source và spec Plugin

Mở `index.html` hoặc `index-dark.html` trực tiếp. Trang tự chứa CSS, JavaScript và ảnh PNG; không cần server, tài khoản, mạng hay chạy FE-build.

## Mục tiêu và ranh giới

Người xem thao tác trên UI Dynamic Image của Artwork Editor, rồi nhìn qua bốn lớp để hiểu component nào nhận sự kiện, MakeIt điều phối gì, Plugin trả gì và tài liệu nhận kết quả nào.

**UI bám FE-build; logic các lớp bên dưới theo quy hoạch Plugin.** Đây là tái dựng HTML để giải thích, không phải ứng dụng React/Konva thật hay bằng chứng Plugin runtime đã được triển khai.

Mặt Editor giữ nhãn tiếng Anh theo source, gồm top bar nổi 72px, tool rail 70px, Image presets 262px, board có checkerboard và selection handles, property panel 273px, Design/Personalize, Personalize image, các card Clipart sources, popover mắt, Back to design và Buyer preview. Vào Personalize ẩn rail và layout toolbar; canvas toolbar vẫn có, Undo/Redo bị tắt như FE. Preview tự mở khi vào Personalize, không thêm nút giả vào UI nguồn. Các control ngoài phạm vi giải thích bị vô hiệu hóa rõ ràng.

Ảnh dùng trực tiếp từ `assets/swatch image style (65), (66), (68), (123), (124).png`, được giữ nguyên trong `fixtures/` để dựng lại từ checkout sạch, rồi nhúng thành data URL. Collection và tên ảnh là fixture minh họa. Không còn chân dung, Tóc, Mũ vẽ giả thay tài nguyên nguồn.

## Các lớp và thao tác

![Giao diện Editor (Tab Design)](shots/stack-editor-design.png)

![Mô phỏng tách lớp 4 tầng (Light Mode)](shots/stack-apart-light.png)

![Mô phỏng tách lớp 4 tầng (Dark Mode)](shots/stack-apart-dark.png)

![Cửa sổ Component Inspector giải thích luồng dữ liệu](shots/component-inspector-desktop.png)

- **UI Editor:** control và vùng preview thực mà Seller thấy.
- **MakeIt điều phối:** đọc schema/UI declaration, nhận sự kiện, giữ cấu hình đang chỉnh.
- **Plugin Dynamic Image:** changeConfiguration → validate → resolve → GraphicDocument theo hợp đồng quy hoạch.
- **MakeIt Artwork:** giữ ảnh thiết kế, nhận cấu hình/đồ họa đủ điều kiện, ghép ảnh và duy trì Undo.

Bấm trực tiếp một trong chín ô xử lý để mở giải thích ngay trong preview: vai trò, thao tác đang xem, dữ liệu nhận và kết quả. Mỗi ô có tên theo việc nó làm và một câu mô tả dễ hiểu; tên file/component/API được cất trong mục xem thêm. Ô không tham gia thao tác hiện tại vẫn đọc được, đồng thời nói rõ không nhận dữ liệu mới. Cửa sổ mở theo yêu cầu khi bấm component, có nút đóng/Escape; không tự bật che Editor sau mỗi thao tác. Trên điện thoại, giải thích nằm trong một cửa sổ ở đáy màn hình.

Toàn bộ khối mô tả dưới preview, các mục mở rộng và footer cũ đã được bỏ theo yêu cầu người dùng. Phần giải thích và điều khiển xem các bước chỉ nằm trong preview. Thanh Tách lớp thay đổi khoảng cách, không sửa dữ liệu. Chế độ “Xem các bước liên quan” chỉ đổi điểm được giải thích; model đã xử lý thao tác khi người xem thực hiện.

Thử cả Design Opacity, bật/tắt personalize, xem nguồn bằng nút mắt, chọn ảnh trong Buyer preview, click nền để bỏ chọn, chọn lại ảnh, đóng Image presets, Undo và Save của bản mẫu. Save chỉ giữ cờ trong phiên trang, không lưu lên server hay sau khi reload.

## Quy tắc không được hiểu nhầm

- Chọn nguồn không phải chọn ảnh buyer. Tick thêm collection không thay ảnh thiết kế.
- Bật/tắt personalize xóa danh sách đã tick như FE hiện tại. Trong mô phỏng quy hoạch, việc cập nhật phụ thuộc này là kết quả Plugin trả.
- Bật nhưng thiếu nguồn: vẫn lưu nháp `invalid` cùng ValidationIssue; chặn sinh Option Set/xuất bản, không tự tắt switch hoặc tự chọn nguồn. Bản graphic hợp lệ cuối được giữ riêng.
- Ảnh thiết kế của MakeIt vẫn có để Seller chỉnh dù draft Plugin invalid. Đây không phải GraphicDocument mới từ Plugin.
- Buyer preview là vùng thử của Seller trong Editor, tách khỏi Artwork gốc. Không có ảnh hợp lệ thì Tóc trong preview ẩn; không lấy ảnh đầu tiên hoặc ảnh thiết kế thay thế.
- Có nhiều nguồn thì chưa tự chọn collection. Chọn collection lọc ảnh; đổi collection giữ ảnh theo mã nếu vẫn có, ngược lại xóa lựa chọn. Thêm lại nguồn không làm ảnh đã bị xóa tự xuất hiện lại.
- Opacity trong FE hiện tại thuộc cập nhật tài liệu MakeIt. Nó không nằm trong private config gửi changeConfiguration; không áp hai lần.
- Mở tab, xem nguồn, mở/đóng presets và bỏ/chọn lại layer không tăng revision hoặc tạo Undo. Undo chỉ khôi phục dữ liệu, không kéo UI quay về tab cũ.
- Tình huống nguồn bị từ chối nằm trong phần mở rộng: mô phỏng guard quyền/tài nguyên từ hợp đồng spec, không khẳng định UI lỗi này đã có trong FE. Không tự thêm nguồn khi tạo lỗi.

Option Set chỉ được giải thích ở ranh giới tiếp theo, không trộn các control Image Swatch/Dropdown/default của Option Set vào Editor. Artifact không xuất bản Campaign, kết nối Shopify, tạo đơn hay tạo printfile.

## Nguồn kiểm chứng

- `ui-source-audit.md`: source paths/lines và bố cục UI đã đối chiếu, gồm responsive và các khác biệt được nêu rõ.
- `logic-source-audit.md`: mục 07, P03/P05/P06/P07 và bảng Dynamic Image mục 11 của attachment **MakeIt — Kiến trúc và đặc tả nghiệp vụ Plugin**, cùng so sánh với FE/BE thực tế.
- `logic-review.md`: các lỗi được review trong quá trình ghép và tình trạng xử lý; lịch sử finding được giữ để không lặp lại cách diễn giải sai.
- `anatomy-plan.md`: concept, danh sách part từ UI, hình học tách lớp, motion và audit đầu nối.
- `.planning/artwork-editor-verification/evidence/runtime-baseline/new-artwork-editor.png`: ảnh Editor thật dùng đối chiếu shell; nguồn code hiện tại vẫn là authority của các panel.

Theo yêu cầu người dùng, **UI chính là object**, thay cho máy vật lý của skill anatomy. Tấm có mặt/mép thật và các part thuộc UI; không thêm ốc, LED, vạch hoặc dây giả để đủ chi tiết. Không dùng WebGL/ống/lathe, nên không tuyên bố chạy audit va chạm vật thể của kit. Audit phù hợp ở đây đo dây SVG với port DOM thật ở các trạng thái khép, giữa, mở trong hai theme; kiểm bằng thao tác để mép trang trí không chặn control.

## Kiểm chứng bản tích hợp

52 kiểm tra mô hình và 36 nhóm kiểm tra trình duyệt/đầu nối đạt. Có thao tác nguồn/ảnh/nháp lỗi/Undo, bố trí ảnh cùng model ở canvas và preview, điểm neo ở hai theme × ba độ tách, bàn phím, 390px, giảm chuyển động, hướng dẫn chạy/dừng và dừng khi ra khỏi màn hình. Đã đọc các ảnh 1× và panel 4× ở hai theme.

Vị trí, W/H, rotation và kích thước layout hiển thị cùng lấy từ `state.geometry`; không có thông số một nơi và hình một nơi. Mặt DOM tương tác được isolate thành nhóm compositing riêng trong assembly 3D, tránh Chrome đánh sai target click; bề mặt trang trí không bắt pointer. Tấm có khoảng Z tối thiểu lớn hơn bề dày, không xuyên nhau trong chuyển động tuyến tính.

## Cấu trúc và dựng lại

- `editor-ui.mjs`, `editor-ui.css`: renderer UI theo source; không chứa reducer nghiệp vụ thứ hai.
- `editor-model.mjs`: cấu hình nháp, last-valid, host opacity/asset, nguồn/ảnh preview, ValidationIssue và lời giải thích chung.
- `editor-live.js`: nối sự kiện UI vào model, đổi điểm giải thích, theme và điều khiển hướng dẫn.
- `stack-view.mjs`, `stack.css`, `stack-runtime.js`: hình tách lớp, connector gắn vào DOM port thật; chỉ đọc business context.
- `page.css`, `build.mjs`: trang và gói HTML tự chứa.
- `verify-editor.mjs`: kiểm tra nghiệp vụ và contract; `verify.mjs` là entry giữ ổn định.
- `verify-browser.mjs`: trình duyệt thật với Playwright có sẵn trong FE-build + Chrome; không phải dependency của HTML.
- `browser-results.json`, `shots/stack-*.png`: báo cáo và hình của bản tích hợp hiện tại.

Từ root repository:

```bash
node docs/artifacts/plugin-editor-anatomy/build.mjs
node docs/artifacts/plugin-editor-anatomy/verify.mjs
node docs/artifacts/plugin-editor-anatomy/verify-browser.mjs
```

Quy mô Figure. Ba agent được giao đúng profile `pi / magpie/auto/deepseek-v4.1-flash / max`: UI source, logic/spec review và visual stack. Parent ghép, sửa lỗi tích hợp, kiểm tra và commit artifact; không sửa runtime hoặc môi trường của FE-build/BE-build.
