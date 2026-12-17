# Split-layer view — anatomy plan

Hình bóc tách cho `docs/artifacts/plugin-editor-anatomy`. Đối tượng là **chính Artwork Editor**
(bản dựng từ FE-build) nhìn như bốn bản mạch xếp lớp trong không gian 3D, không phải cỗ máy và
không phải năm ô tuần tự.

Bốn tệp thuộc phạm vi này:

| Tệp | Vai trò |
|---|---|
| `stack-view.mjs` | Dựng markup: `stackMarkup(editorHTML)` → `#stack-stage` |
| `stack.css` | Vẽ bốn bản mạch, dây nối, cột đọc, thanh tách lớp |
| `stack-runtime.js` | Gắn `initStack` / `updateStack`, đo cổng, vẽ dây, phát `stack-select` |
| `anatomy-plan.md` | Hợp đồng và cách kiểm chứng (tệp này) |

Trang cha sở hữu Editor và nội dung nghiệp vụ (`#business-detail`, `#flow-steps`). Hình này chỉ
vẽ và không bao giờ đổi trạng thái nghiệp vụ.

## 1. Bốn lớp

| `data-plane` | Tên trên hình | Giữ gì |
|---|---|---|
| `interface` | UI Editor | Đúng cây DOM Editor do trang cha bơm vào (`editorHTML`) |
| `host` | MakeIt · điều phối | Đọc khai báo, chuyển thao tác, giữ bản đang chỉnh |
| `plugin` | Plugin Dynamic Image | Tính cấu hình mới, kiểm tra hai phía, chọn ảnh, tạo phần Tóc |
| `document` | MakeIt · Artwork | Artwork gốc của Seller và hình đã ghép |

Mỗi lớp là một bản mạch phẳng có độ dày, cạnh vát và dải cổng; độ dày và khoảng tách tạo chiều
sâu. Không có ốc, không có vỏ máy, không có mũi tên đánh số tuần tự.

Kích thước (desktop): bản UI `1440 × 720` đúng bằng khung Editor nguồn nên UI hiện **1:1**; ba
bản dưới cao `214px`; nghiêng `16°`, xoay ngang `4°`, viễn cảnh `3200px`. Camera chiếm **toàn bộ
chiều ngang** khung hình — không còn cột bên (trang cha đã có `#business-panel` bên dưới). Mặc
định mở `spread = 0.55` để thấy cả bốn lớp ngay; nút **Khép** vẫn đưa về 0.

## 2. Vùng xử lý trên ba lớp dưới

`data-node` là hợp đồng duy nhất để runtime tìm vùng và để dây nối bám vào.

| `data-node` | Lớp | Nhãn | Tên kỹ thuật (phụ) | Việc thật |
|---|---|---|---|---|
| `schema` | host | Khai báo | `DynamicMediaPersonalizeTab` | Đọc khai báo của Plugin để biết bảng có trường gì. Chỉ đọc khi mở bảng. |
| `route` | host | Điều phối | `DynamicImagePersonalizeTab` | Nhận `setting_key/event_key/value`, chuyển đúng sự kiện vào công cụ Tóc. |
| `candidate` | host | Giữ bản đang chỉnh | — | Giữ bản nháp đang sửa, tách khỏi bản đang dùng. |
| `draft` | plugin | Tính cấu hình mới | `changeConfiguration` | Trả toàn bộ cấu hình ứng viên; không ghi thẳng vào state MakeIt. |
| `validate` | plugin | Kiểm tra hai phía | MakeIt + Plugin | Bật chọn ảnh mà chưa có nguồn ⇒ **invalid**: vẫn lưu nháp, nhưng chặn sinh Option Set và xuất bản. |
| `resolve` | plugin | Chọn ảnh | — | Chỉ ảnh thuộc đúng nguồn đang chọn mới có hiệu lực; không lấy ảnh đầu tiên thay thế. |
| `output` | plugin | Tạo Tóc | — | Không có ảnh hợp lệ thì **không** trả `GraphicDocument` mới. |
| `document` | document | Artwork | `ArtworkBoardCard` | Giữ ảnh gốc (`designAssetURL`), lưu bản nháp; phần đang dùng giữ lần hợp lệ gần nhất. |
| `canvas-output` | document | Ghép hình | `ArtworkCanvasStage` | Ghép `GraphicDocument` gần nhất vào bố trí; bản nháp invalid không thay hình đang dùng. |

`interface` không có `data-node`: nó là cả cây Editor.

## 3. Ranh giới nghiệp vụ đã sửa

- **Không** đặt dưới Editor: `Ảnh mặc định`, `Kiểu hiển thị` (Image Swatch / Dropdown). Đó là
  cấu hình **Option Set**, không phải control của Editor. `stack-view.mjs` không còn dựng hai
  control này, không còn cổng `default`/`display`.
- Opacity nằm trong tab Design của Editor; tên kỹ thuật hiển thị là **`actualOpacity`** và chỉ
  xuất hiện như chú thích phụ.
- Editor giữ: chọn ảnh Tóc (bật/tắt), danh sách nguồn, opacity, vị trí/kích thước, Save.
- Tầng dưới diễn giải theo **spec quy hoạch**: `initialize / changeConfiguration /
  validateConfiguration / resolve / GraphicDocument` là tên trong spec, chưa phải API đã có
  trong FE-build. Hình không tuyên bố chúng đã chạy thật.

## 4. Dòng chạy do trang cha quyết định

Runtime **không** có lộ trình cố định. Mỗi lần `updateStack`, nó đọc `context.flow`:

```js
flow: [{ node, owner, title, input, output, detail, status }]
```

- `node` là khóa trong bảng trên (hoặc `ui-control` / `ui-canvas` của trang).
- `status`: `ok` · `warning` · `blocked` · `bypass`.
- `bypass`: bước có đi qua Plugin nhưng **không** cấu hình nó (ví dụ opacity). Bước `bypass`
  bị bỏ khỏi đường vẽ và làm lớp Plugin mờ đúng như thực tế.
- `ui-control` là cú bấm của Seller, không có bản mạch riêng: runtime bỏ qua và lấy vùng đầu
  tiên làm điểm vào.
- `ui-canvas` được hiểu là `canvas-output` (Seller nhìn kết quả đã ghép).

Dây được dựng lại mỗi khi chuỗi `flow` đổi:

1. **Một** cổng vào: control ứng với `context.eventKey` (bảng `EVENT_PORT` trong runtime). Control
   đó nối tới `route`, riêng `opacity` nối thẳng `document`.
2. **Chuỗi** giữa các vùng liên tiếp trong `flow`.
3. **Một** dây khai báo `schema → vùng đầu` chỉ ở trạng thái mở bảng, khi `schema` không nằm
   trong chuỗi và vùng đầu chưa có dây nào khác.
4. Nếu cổng vào đã nối thẳng tới một vùng, dây chuỗi vào đúng vùng đó bị bỏ để không chồng hai
   mũi tên.

Vì vậy thao tác opacity chỉ vẽ `opacity → document → canvas-output`, không kéo qua Plugin; thao
tác đổi nguồn vẽ đủ `route → draft → validate → resolve → output → document → canvas-output`.

## 5. Hợp đồng context

`initStack()` gọi một lần; `updateStack(context)` gọi sau **mỗi** thao tác.

| Khóa | Kiểu | Nghĩa |
|---|---|---|
| `eventKey` | string | Thao tác đang hiện; quyết định cổng vào (`source` → `sources`, `toggle-personalize` → `enable`, `opacity` → `opacity`) |
| `activeNode` | string | Khóa vùng đang chọn |
| `mode` | `design` \| `personalize` | Tab đang mở |
| `enabled` | bool | Bật chọn ảnh Tóc |
| `sourceNames` | string[] | Nguồn Seller đã chọn |
| `appliedNames` | string[] | Nguồn của bản đang dùng |
| `assetURL` | string \| null | Ảnh hiệu lực để ghép; `null` khi chưa có |
| `designAssetURL` | string | Ảnh gốc của Seller, **luôn giữ** |
| `opacity` | 0…1 | Độ hiện của ảnh (runtime vẫn chấp nhận 0…100 để phòng) |
| `valid` | bool | Kết quả kiểm tra |
| `validationState` | `valid` \| `invalid` \| `""` | Ưu tiên hơn `valid` |
| `revision` | number | Số bản nháp host đang giữ |
| `issue` | string | Một câu về lỗi hiện tại |
| `bypass` | bool | Trang tự khẳng định thao tác bỏ qua Plugin |
| `message` | string | Câu đọc cho trình đọc màn hình |
| `traceStep` | number | Số bước đã chạy |
| `flow` | array | Đường chạy thật (mục 4) |

## 6. Ảnh

- `designAssetURL` → pad **Artwork** (`document`) và ảnh gốc trong Editor. Không bao giờ xóa vì
  `assetURL` trống.
- `assetURL` → pad **Ghép hình** (`canvas-output`) và lớp Tóc đang hiển thị.
- Không có `assetURL`: ẩn lớp Tóc, **không** vẽ chân dung/tóc giả, không lấy ảnh thay thế.
- `[data-hair-img]` là **PNG trong suốt thật** do trang cha cấp; runtime chỉ đặt `src` và
  `opacity`, không dựng hình người.
- UI dự phòng trong `stack-view.mjs` chỉ là khung rỗng (thanh trên, rail, bảng trắng). Trang cha
  bơm Editor thật nên không cần hình vẽ thay thế ở bất kỳ lớp nào.

## 7. Cổng trên Editor

Trang cha gắn `data-stack-port` lên đúng phần tử; runtime đo hình chữ nhật thật của phần tử đó.
Thiếu cổng, runtime lùi về `data-node="ui-panel"` hoặc `data-node="ui-canvas"`.

| `data-stack-port` | Phần tử thật | Nối tới |
|---|---|---|
| `tab-design`, `tab-personalize` | Hai tab trong bảng thuộc tính | `route` |
| `sources` | Khối nguồn ảnh (CollectionSourcesSection) | `route` |
| `enable` | Công tắc cho người mua chọn ảnh | `route` |
| `opacity` | Control `actualOpacity` ở tab Design | `document` (thẳng, bỏ qua Plugin) |
| `position` | Badge kích thước khung Artwork | `document` |
| `save` | Nút Save | `document` |

Mọi control đi qua `route` trước, trừ control opacity của tab Design: thao tác đó cập nhật
document trực tiếp và không cấu hình Plugin. Vì vậy một thao tác chỉ có **một** cổng vào, và
runtime không vẽ `hair`/`preview` như cổng hành động — kết quả đã hiện ngay trên lớp UI.

Ghi chú tích hợp: bản `editor-ui.mjs` hiện tại **chưa** có `data-stack-port` và `data-node`, nên
mọi dây đang bám vào fallback hoặc không vẽ. Đây là việc phía trang cha, không phải lỗi hình.

## 8. API runtime

```js
initStack();                       // gắn #stack-stage một lần
updateStack(context);              // sau mỗi thao tác
window.__stack.setSpread(0…1, instant?)
window.__stack.select(nodeKey)
window.__stack.refresh()           // đo lại sau khi Editor được thay
window.__stack.routes              // xem mục 9
window.__stack.flowKeys()          // chuỗi vùng đang vẽ
```

Chọn vùng (chuột hoặc bàn phím) phát:

```js
window.dispatchEvent(new CustomEvent("stack-select", { detail: { node } }));
```

## 9. Hợp đồng kiểm chứng dây nối

Mỗi phần tử `.stack-connector` mang:

```html
<path class="stack-connector" data-from="port:opacity" data-to="document" data-role="direct">
```

- `data-from`: khóa vùng, hoặc `port:<id>` cho cổng Editor.
- `data-to`: khóa vùng đích.
- `data-role`: `port` · `direct` · `back` · `chain` · `init`.

`window.__stack.routes` là mảng cùng thứ tự, mỗi phần tử:

```js
{
  from: "port:opacity",
  to: "document",
  role: "direct",
  active: true,
  done: false,
  start: { x, y },   // viewport, tính bằng getBoundingClientRect()
  end:   { x, y },
  unit: "viewport"
}
```

Chuyển sang toạ độ SVG của `[data-links]`:

```js
const cam = document.querySelector("[data-camera]").getBoundingClientRect();
const sx = point.x - cam.left;
const sy = point.y - cam.top;   // viewBox = "0 0 cam.width cam.height"
```

Đầu nguồn là **điểm neo trên hình chữ nhật thật** của control Editor. Đầu đích của bản dưới là
**tâm chấm cổng `.stk-pad-dot`** của pad, không phải mép hình chữ nhật đã bị xoay 3D — nhờ vậy
điểm rơi luôn nằm trên cổng thật. Cùng một hàm `portEl()` phục vụ cả vẽ và xuất `routes`, nên
không có đường tra cứu thứ hai.

### Cách kiểm

Với mỗi trạng thái (`khép` / `tách 50` / `mở hết`) × mỗi theme (`light` / `dark`):

1. Lấy `window.__stack.routes`.
2. So `start` với `getBoundingClientRect()` của `[data-stack-port="<id>"]` (hoặc fallback) —
   sai số ≤ 1px.
3. So `end` với `getBoundingClientRect()` của `[data-node="<to>"]` — sai số ≤ 1px.
4. Kiểm `data-from`/`data-to` của path khớp cặp trong `routes`.
5. Kiểm không có path rỗng khi cả hai đầu còn hiển thị.

Đây là kiểm chứng **điểm neo trên DOM**, không phải "ống dẫn kim loại" — hình không có ống.

## 10. Bàn phím, chuyển động, vòng lặp

- `↑` / `↓` tách/khép (Shift ×3), `Home` / `End` về hai đầu, `Space` đảo trạng thái khi focus
  vào stage, `←` / `→` chuyển vùng trong chuỗi đang vẽ, `Esc` khép.
- Dưới `720px`: bỏ viễn cảnh và mọi phép xoay, bốn bản thành danh sách phẳng theo thứ tự UI →
  host → plugin → document; khung Editor giữ đúng bề rộng của nó (không scale shell) và chiều
  cao hình để tự do.
- `prefers-reduced-motion`: mọi chuyển động thành tức thời.
- Vòng `requestAnimationFrame` chỉ chạy khi còn chênh lệch đích; `IntersectionObserver`
  (`rootMargin: 140px`) dừng vẽ khi hình ra khỏi màn hình.
- `ResizeObserver` + `document.fonts.ready` đo lại; `MutationObserver` trên `#editor-mount`
  dựng lại dây sau khi trang cha render lại Editor.

## 11. Chụp ảnh 1× và 4×

Chọn theo thứ tự (đều nằm trong `#stack-stage`):

```js
document.querySelector("#stack-stage");
document.querySelectorAll(".stack-plane[data-plane]");
document.querySelectorAll("[data-node], [data-stack-port]");
document.querySelector('[data-stack-control="spread"]');
document.querySelectorAll(".stack-connector");
window.__stack.setSpread(1, true); window.__stack.select("draft");
```

Kế hoạch ảnh:

| Ảnh | Trạng thái | Lệnh |
|---|---|---|
| 1× khép | mặc định | `setSpread(0, true)` |
| 1× mở | mở hết | `setSpread(1, true)` |
| 4× lớp Plugin | mở, chọn `draft` | `setSpread(1, true); select("draft")` |
| 4× cổng + dây | mở, chọn `resolve` | `select("resolve")` |
| 1× dark | khép | `body[data-theme="dark"]` |

Chụp bằng `element.screenshot()` trên `#stack-stage` (không chụp cả trang) để giữ đúng khung.

## 12. Giới hạn

- Tên module và API phụ là tên trong **spec quy hoạch** hoặc component FE-build đã đọc; không có
  module nào được tuyên bố là đã chạy end-to-end.
- Hình không mô phỏng gọi mạng, không tạo Option Set, không tạo đơn, không tạo tệp in.
- Mọi thay đổi trạng thái do trang cha quyết định; runtime chỉ đọc context.