# User Flow: Warp

## Metadata

- **Feature:** Warp — Print Area Transformation (Mockup Editor)
- **Date:** 2026-03-20
- **Related Stories:** [Warp Tool](../transform-tools/product-spec.md), [Transform Reset](../transform-tools/product-spec.md), [Transform Conflict Warning](../transform-tools/product-spec.md)
- **Figma Screens:**
  - [Warp Section](https://www.figma.com/design/7XDSh4JU2qckzxElXhd7Hv/Create-Mockup?node-id=2388-37921&m=dev)
  - [Warp Panel Detail](https://www.figma.com/design/7XDSh4JU2qckzxElXhd7Hv/Create-Mockup?node-id=2388-37921&m=dev)
- **Analysis Reference:** [ANALYSIS-warp.md](./ANALYSIS-warp.md)
- **Demo Videos:**
  - [warp-demo.mov](../demo-transform-tools/warp-demo.mov) — 4-point bezier mesh interaction
  - [warp-double-click-demo.mov](../demo-transform-tools/warp-double-click-demo.mov) — anchor point creation
  - ![warp-point-bezier-demo.png](../demo-transform-tools/warp-point-bezier-demo.png) — visual reference
- **Upstream Flow:** [FLOW-create-new-mockup.md](./FLOW-create-new-mockup.md) — user đã vào Canvas Editor (step 7–8)

---

## Entry Point

- **User arrives from:** Canvas Editor — đang ở trong màn hình chỉnh sửa mockup
- **Preconditions:**
  - User đã đăng nhập vào hệ thống
  - User đang ở màn hình **Canvas Editor** (Screen 1)
  - Mockup đã được tạo và mở
  - **Print Area đang được select** trên canvas → Floating toolbar hiển thị
- **Initial state:**
  - Screen 1 — Canvas Editor active
  - Floating toolbar hiển thị: Test with artwork, Skew, Perspective, **Warp**, Add mask, Copy, ⋮
  - Right panel: properties của Print Area
  - Left panel: Layers (Print Area, Mockup Image, Background)

---

## Happy Path

> **Scenario:** Seller uốn cong print area để khớp bề mặt mockup (VD: ngực áo cong), sau đó apply và tiếp tục edit.

### Step 1: Mở Warp Screen

1. User click **Print Area** trên canvas (nếu chưa select) → System highlight Print Area, floating toolbar hiển thị
2. User click **"Warp"** trên floating toolbar
   → System **check conflict**: nếu mockup đã có Skew hoặc Perspective → hiển thị popup warning (ref [Transform Conflict Warning](../transform-tools/product-spec.md))
   - User chọn **Apply** → xoá vĩnh viễn transform cũ ngay lập tức + vào Warp screen
   - User chọn **Cancel** → đóng popup, ở lại Canvas Editor
   → System **navigate** sang màn hình Warp riêng biệt (Screen 2)
   → Layout thay đổi: top-nav đổi thành "Warp" + "Done", left panel ẩn, canvas mở rộng, Warp panel mở bên phải
   → **Tooltip/Onboarding** xuất hiện mỗi lần mở:
   - Title: "Warp"
   - Video placeholder (nội dung TBD)
   - Description: _"Warp helps you adjust your print area to fit the shape of the mockup"_
   - Buttons: "View tutorial" + "Got It"

3. User click **"Got It"**
   → Tooltip dismiss
   → Warp panel kích hoạt: 3 sliders (Strength / H Bend / V Bend, tất cả 0°)
   → Canvas hiển thị: Print area với **mesh grid 3×3** — **16 control point handles** (4 corners + 12 edge/interior) tại mỗi grid intersection, tất cả đều **interactive/draggable**
   → Grid lines nối giữa các handles

### Step 2: Điều chỉnh Warp (3 modes — chọn bất kỳ, không theo thứ tự)

> Sau khi Warp screen active, user có **3 cách thao tác song song** — có thể dùng 1 mode, kết hợp nhiều modes, hoặc xen kẽ tùy ý:

#### Mode A — Drag Mesh Grid Handles (Direct Manipulation)

> **Default Control Points (3×3 mesh):**
> - **16 handles** tại mỗi grid intersection (circles xanh, draggable)
> - 4 corners + 8 edge handles + 4 interior handles
> - Tất cả handles đều interactive — drag bất kỳ handle để warp
> - Grid lines nối giữa các handles, distort real-time

- User **hover** vào bất kỳ **mesh handle** (blue circle) trên canvas → Cursor đổi (📋 TBD)
- User **drag mesh handle** → vùng grid xung quanh distort real-time
  → Các handles khác giữ nguyên vị trí cho đến khi được drag
  → Canvas auto-apply real-time
  → Sliders cập nhật giá trị approximation gần nhất (bidirectional sync)

#### Mode B — Sliders / Stepper (Global Transform)

> **Slider Data (confirmed):**
>
> | Slider | Default | Min | Max | Step | Tác động |
> |--------|---------|-----|-----|------|----------|
> | **Strength** | 0° | −45° | +45° | 1° | Biên độ warp tổng thể — scale factor cho toàn bộ deformation |
> | **H Bend** | 0° | −45° | +45° | 1° | Uốn cong 2 cạnh dọc (trái/phải). Dương = convex, âm = concave |
> | **V Bend** | 0° | −45° | +45° | 1° | Uốn cong 2 cạnh ngang (trên/dưới). Dương = convex, âm = concave |
>
> - Reset link: **disabled** (khi tất cả 0° + không có anchor + mesh handles tại vị trí mặc định)
> - Warp **không có presets** (khác Skew)

- User **kéo slider** hoặc **click [±] stepper** → giá trị thay đổi (step 1°)
  → Canvas auto-apply real-time: tất cả mesh handles di chuyển → grid distort tổng thể
  → Stepper value đồng bộ
  → Khi đạt ±45° → nút tương ứng disabled

#### Mode C — Double-click Thêm Anchor Points (Local Distortion)

- User **double-click** bên trong print area (mesh)
  → System tạo **anchor point mới** tại vị trí click
  → Anchor hiển thị dạng điểm neo tròn nổi bật trên lưới (theo thiết kế Figma)
  → 4 bezier handles dạng chữ thập (↑↓←→) xuất hiện xung quanh anchor

- User **drag anchor point** → vùng grid xung quanh bị local distort
  → Sliders **không thay đổi** (anchor = local override)
  → Grid lines cục bộ cong/nén theo anchor

- User **drag bezier handle của anchor** → uốn cong grid lines cục bộ
  → Fine-tune hướng distortion quanh anchor

### Step 3: Apply & Quay về Editor

- User click **"Done"** (top-right, pink button)
  → System **final apply** warp data (slider values + mesh handle positions + anchor data) vào mockup
  → Navigate về **Screen 1: Canvas Editor**
  → Print area trên canvas hiển thị với warp đã apply
  → Floating toolbar, left panel, right panel quay về trạng thái ban đầu
  → **Result:** Warp đã được lưu vào mockup. User tiếp tục edit hoặc Save.

---

## Alternative Paths

### Path A — Điều chỉnh bằng Stepper [±]

- **Trigger:** User muốn tăng/giảm chính xác từng degree
- **Flow:**
  1. User click **[+]** hoặc **[−]** trên stepper của Strength / H Bend / V Bend
  2. Giá trị thay đổi 1° mỗi click, canvas auto-apply real-time
  3. Khi đạt ±45° → nút tương ứng disabled (icon đổi dạng disabled-look)
- **Result:** Điều chỉnh chính xác từng degree, step = 1°

### Path B — Reset về Default

- **Trigger:** User muốn bỏ tất cả warp + anchors, về trạng thái ban đầu
- **Flow:**
  1. User click **"Reset"** (text link bên phải title "Warp" trong panel)
  2. Tất cả sliders về 0°
  3. Mesh handles về vị trí mặc định (3×3 grid vuông)
  4. **Xóa tất cả custom anchor points**
  5. Grid lines về rectangular
  6. Canvas auto-apply: print area về hình gốc
  7. Reset link chuyển sang `disabled` (sliders 0° + không có anchor + mesh handles default)
- **Result:** Print area về dạng hình chữ nhật ban đầu, tất cả anchors bị xóa

### Path C — Thêm nhiều Anchor Points

- **Trigger:** User cần local distort ở nhiều vùng khác nhau (VD: vai + ngực + bụng)
- **Flow:**
  1. User double-click vị trí thứ 1 → anchor A1 xuất hiện
  2. User drag A1 + handles → local distort vùng 1
  3. User double-click vị trí thứ 2 → anchor A2 xuất hiện
  4. Khi thêm anchor thứ **6+** → toast warning: _"Too many anchor points may reduce visual quality."_ (soft limit, không chặn)
  5. User vẫn có thể tiếp tục thêm anchor
- **Result:** Nhiều vùng local distort độc lập, mỗi anchor ảnh hưởng grid cục bộ

### Path D — Xóa Anchor (Undo)

- **Trigger:** User muốn xóa anchor point đã tạo
- **Flow:**
  1. User nhấn **⌘Z** (Undo)
  2. Undo lần lượt bước thao tác cuối cùng (VD: undo drag anchor → undo tạo anchor)
  3. Anchor biến mất khi undo đến bước double-click
- **Result:** Anchor bị xóa. Không có right-click menu hay cách xóa khác

### Path E — Xem Tutorial

- **Trigger:** User muốn xem video hướng dẫn (tooltip đang hiển thị)
- **Flow:**
  1. User click **"View tutorial"** trong tooltip
  2. System mở link tutorial (📋 destination TBD — tương tự Skew/Perspective)
- **Result:** User xem tutorial. Tooltip vẫn còn hiển thị

### Path F — Thoát bằng Browser Back

- **Trigger:** User click nút back trên browser khi đang trong Warp screen
- **Flow:**
  1. User click browser back button
  2. System hiển thị **popup xác nhận rời trang** (ref [Save Mockup & Leave Page Confirmation](../transform-tools/product-spec.md) EC#6/#7):
     - ① **"Rời trang"** → navigate về Screen 1, warp changes discarded
     - ② **"Tiếp tục edit"** → đóng popup, giữ nguyên Warp screen
  3. Tương tự cho: đóng tab, nhập URL khác, tắt browser
- **Result:** User được bảo vệ khỏi mất changes accidental

### Path G — Setup Warp cho Mockup Variant khác

- **Trigger:** User muốn áp warp khác nhau cho từng mockup variant
- **Flow:**
  1. Tại Warp screen — chỉ đang edit 1 mockup variant
  2. User click **"Done"** → apply warp cho mockup hiện tại → về Screen 1
  3. User click vào mockup variant khác trong **Mockup Wrap** (bottom thumbnail strip)
  4. User click **"Warp"** trên toolbar lần nữa
  5. Warp screen mở với giá trị của variant mới (0° + no anchors nếu chưa set)
- **Result:** Mỗi mockup variant có warp riêng biệt, độc lập nhau

---

## Edge Cases

| # | Scenario | Trigger | Expected Behavior |
|---|----------|---------|-------------------|
| 1 | **Stepper đạt min/max** | Slider đạt ±45° | Nút [−] (nếu min) hoặc [+] (nếu max) chuyển sang `disabled`. Slider bị chặn tại boundary |
| 2 | **Reset khi đã mặc định** | User click Reset khi sliders 0° + không có anchor | Reset link ở trạng thái `disabled` → click không làm gì |
| 3 | **Anchor soft limit (>5)** | User double-click thêm anchor thứ 6+ | Toast warning 1 lần: _"Too many anchor points may reduce visual quality."_ Không chặn — user vẫn thêm được |
| 4 | **Control point boundary** | User drag handle ra ngoài print area | Handle snap về edge print area. Không có xử lý ngoài print area |
| 5 | **Undo/Redo** | User nhấn ⌘Z / ⌘⇧Z | Undo/Redo lần lượt: slider change, preset, handle drag, anchor creation. Khi stack rỗng → icon disabled (opacity 50%) |
| 6 | **Apply fail (API error)** | Click "Done" nhưng server error | Toast error bottom-right, auto-dismiss 3s: _"Failed to apply warp. Please try again."_ User vẫn ở Warp screen |
| 7 | **Tooltip hiện mỗi lần** | User vào Warp screen lần 2, 3... | Tooltip luôn xuất hiện. Dismiss = "Got It". Không persistence flag |
| 8 | **Zoom trong Warp screen** | User dùng Zoom dropdown (bottom toolbar) | Canvas zoom bình thường. Slider/panel không bị ảnh hưởng |
| 9 | **Mockup-swap không khả dụng** | User muốn đổi mockup variant trong Warp screen | Mockup Wrap ẩn. Phải Done → về Screen 1 → switch variant → mở Warp lại |
| 10 | **Warp + Skew/Perspective conflict** | User đã apply Skew/Perspective, click "Warp" | **REPLACE:** Popup warning (ref [Transform Conflict Warning](../transform-tools/product-spec.md)). Apply → xoá vĩnh viễn transform cũ ngay lập tức + vào Warp. Cancel → ở lại editor |
| 11 | **Handle = warp control, không resize** | User drag handle trong Warp screen | `BorderElement state=warp/perspective`: handles = mesh grid warp controls. User **không thể resize** print area trong Warp mode |
| 12 | **Slider ↔ Canvas bidirectional sync** | User drag handle rồi drag slider | Slider drag → mesh handles di chuyển. Mesh handle drag → sliders cập nhật approximation. Anchor drag → sliders không đổi |
| 13 | **Grid lines distort = visual feedback** | User nhìn grid khi drag handle | Grid lines giữa các handles distort real-time, cung cấp visual feedback cho user. Handles là interactive, grid lines là feedback |
| 14 | **Xóa anchor chỉ qua Undo** | User muốn xóa 1 anchor cụ thể | Không có context menu. ⌘Z lần lượt undo các thao tác gần nhất cho đến khi anchor creation bị undo |
| 15 | **Drag 1 point, các point khác giữ nguyên** | User drag 1 corner/bezier/anchor | Chỉ point đang drag di chuyển. Tất cả các point khác giữ nguyên vị trí cho đến khi được drag |

---

## Error Handling

| Error | Trigger | User Sees | Recovery |
|-------|---------|-----------|----------|
| Apply Warp failed (API error) | Timeout hoặc server error khi click "Done" | Toast error 3s: _"Failed to apply warp. Please try again."_ | User retry click "Done" |
| Anchor soft limit exceeded | Thêm anchor thứ 6+ | Toast warning: _"Too many anchor points may reduce visual quality."_ Không chặn | User tự quyết giảm bớt (undo) hoặc giữ |
| Browser back với pending changes | Click back trong browser | Popup xác nhận rời trang | Chọn "Rời trang" hoặc "Tiếp tục edit" |
| Tutorial video unavailable | Click "View tutorial" khi URL chưa có | Toast: _"Tutorial coming soon."_ (TBD) | User bỏ qua, tự thao tác |
| Conflict transform warning | Click "Warp" khi đã có Skew/Perspective | Popup warning (ref Transform Conflict Warning): "Replace current adjustments?" | Apply (xoá config cũ ngay + vào Warp) hoặc Cancel (đóng popup) |

---

## Notes

### Confirmed Rules

- ✅ **"Done" = Apply + Navigate back** — final apply warp data vào mockup + về Canvas Editor
- ✅ **Auto-apply real-time** — mỗi thao tác (slider drag, stepper click, handle drag, anchor drag) apply lên canvas ngay lập tức
- ✅ **Tooltip mỗi lần** — hiển thị mỗi khi navigate vào Warp screen, không persistence
- ✅ **Mỗi mockup variant có warp riêng** — Done cái này mới setup cái khác được
- ✅ **Mesh Grid 3×3 Interactive** — 16 control point handles tại mỗi intersection (4 corners + 12 edge/interior), tất cả draggable
- ✅ **Grid lines** nối giữa các handles, distort real-time khi drag
- ✅ **Double-click = tạo anchor** — anchor + 4 bezier handles chữ thập. Max 5 (soft limit)
- ✅ **Xóa anchor = chỉ Undo (⌘Z)** — không có context menu
- ✅ **Slider range: ±45° cho cả 3 sliders**, step 1°
- ✅ **Warp không có presets** — chỉ sliders + canvas handles
- ✅ **Sliders = global, Anchors = local override** — bidirectional sync slider ↔ mesh handles, nhưng anchor không ảnh hưởng sliders
- ✅ **Control points constrained trong print area** — handle snap về edge nếu drag ra ngoài
- ✅ **Conflict Skew/Perspective = REPLACE** — popup warning ref Transform Conflict Warning
- ✅ **Reset** — xóa tất cả anchors + mesh handles về vị trí mặc định (3×3 grid vuông) + sliders về 0°
- ✅ **Drag 1 point** — các points khác giữ nguyên vị trí
- ✅ **BorderElement state=warp/perspective** — handles = warp controls, không phải resize
- ✅ **Anchor visual** — theo thiết kế Figma (xem màn hình Warp trong file Figma)
- ✅ **Bottom toolbar simplified**: Undo, Redo, Zoom, Help only

### Pending / TBD

- 📋 **Video tutorial URL** — chưa có, tương tự Skew/Perspective
- 📋 **Transition animation** Screen 1 → Screen 2 — cần Designer define (fade/slide/instant)
- 📋 **Hover/drag state** cho handles — cursor change? handle scale up? color change? (ref ANALYSIS-warp W5)
- 📋 **Slider → pixel offset mapping** — cần Dev confirm mapping chính xác slider value (°) → pixel offset cho handles

### Quy tắc hành vi bổ sung

- **Mesh Grid 3×3:** Hiển thị lưới `3×3` gồm 16 điểm điều khiển tại các giao điểm (4 góc + 12 điểm biên/trong); tất cả đều kéo được trực tiếp.
- **Anchor Points:** Mỗi điểm neo cục bộ đi kèm 4 tay nắm đường cong Bezier điều chỉnh vùng ảnh hưởng tại chỗ.
- **Real-time preview**: hiển thị biến dạng trực tiếp mượt mà ngay khi người dùng kéo điểm lưới hoặc chỉnh thanh trượt.

---

## Mermaid Overview

```mermaid
flowchart TD
    A([Canvas Editor\nPrint Area Selected]) -->|Click Warp| CHK{Conflict Check}
    CHK -->|No existing transform| B[Warp Screen]
    CHK -->|Has Skew/Perspective| WARN{Popup Warning\nref Transform Conflict Warning}
    WARN -->|Apply| B
    WARN -->|Cancel| A

    B --> C{Tooltip}
    C -->|Got It| D[Warp Panel Active\n3 Sliders + Canvas Handles]
    C -->|View Tutorial| T[Open Tutorial URL\n📋 TBD]
    T --> D

    D --> E{Chọn cách input}
    E -->|Drag Mesh Handle| F[Direct Manipulation\nGrid Distort Real-time]
    E -->|Kéo Slider\nStrength/H/V| G[Global Transform\nMesh Handles di chuyển]
    E -->|Click ±| H[Tăng/Giảm 1°]
    E -->|Double-click\ntrong mesh| J[Tạo Anchor Point\n+ 4 Bezier Handles]

    F --> K[Canvas Auto-Apply\nGrid Lines Distort]
    G --> K
    H --> K

    J --> L{Anchor count}
    L -->|≤ 5| M[Anchor Active\nDrag = Local Distort]
    L -->|> 5| N[Toast Warning\n+ Anchor vẫn tạo]
    N --> M
    M --> K

    K -->|Tiếp tục edit| D
    K -->|Click Reset| R[Sliders 0°\nHandles mặc định\nXóa tất cả Anchors]
    R --> D

    K -->|Click Done| AP[Final Apply\nWarp Data → Mockup]

    B -->|Browser Back| BP{Popup xác nhận}
    BP -->|Rời trang| X[Canvas Editor\nChanges discarded]
    BP -->|Tiếp tục edit| D

    AP --> Y([Canvas Editor\nWarp Applied ✅])

    style A fill:#dcfce7,stroke:#86efac
    style Y fill:#dcfce7,stroke:#86efac
    style WARN fill:#fff7ed,stroke:#fb923c
    style N fill:#fef3c7,stroke:#fcd34d
    style BP fill:#fff7ed,stroke:#fb923c
    style X fill:#f3f4f6,stroke:#d1d5db
    style J fill:#e0f2fe,stroke:#7dd3fc
    style M fill:#e0f2fe,stroke:#7dd3fc
```

---

## Knowledge Pointers

| Doc ID | Relevance |
|--------|-----------|
| [ANALYSIS-warp](./ANALYSIS-warp.md) | Figma analysis — screens, components, interaction states, edge cases, canvas interaction rules |
| [FLOW-create-new-mockup](./FLOW-create-new-mockup.md) | Upstream flow — Canvas Editor entry point |
| [Save Mockup & Leave Page Confirmation](../transform-tools/product-spec.md) | Popup xác nhận rời trang (EC#6/#7) — reuse cùng pattern |
| [Transform Conflict Warning](../transform-tools/product-spec.md) | Transform conflict warning — REPLACE logic cho Skew/Perspective/Warp |
| [FLOW-skew](./FLOW-skew.md) | Skew flow — cùng pattern dedicated screen, auto-apply, Done/Reset |
| [FLOW-perspective](./FLOW-perspective.md) | Perspective flow — cùng pattern |
| ![warp-point-bezier-demo.png](../demo-transform-tools/warp-point-bezier-demo.png) | Visual reference cho 4-point bezier mesh |
