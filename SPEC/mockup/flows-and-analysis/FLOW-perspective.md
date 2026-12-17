# User Flow: Perspective

## Metadata

- **Feature:** Perspective — Print Area 3D Transformation (Mockup Editor)
- **Date:** 2026-03-19
- **Related Stories:** [Perspective Tool](../transform-tools/product-spec.md), [Transform Reset](../transform-tools/product-spec.md), [Transform Conflict Warning](../transform-tools/product-spec.md)
- **Figma Screens:**
  - [Perspective Section](https://www.figma.com/design/7XDSh4JU2qckzxElXhd7Hv/Create-Mockup?node-id=2332-45745&m=dev)
- **Analysis Reference:** [ANALYSIS-perspective.md](./ANALYSIS-perspective.md)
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
  - Floating toolbar hiển thị: Test with artwork, Skew, **Perspective**, Warp, Add mask, Copy, ⋮
  - Right panel: properties của Print Area (Alignment, Transform, Appearances, Artwork placement, Artwork fill)
  - Left panel: Layers (Print Area, Mockup Image, Background)

---

## Happy Path

> **Scenario:** Seller điều chỉnh print area dùng sliders để perspective match với góc nghiêng của mockup, sau đó apply và tiếp tục edit.

### Step 1: Mở Perspective Screen

1. User click **Print Area** trên canvas (nếu chưa select) → System highlight Print Area, floating toolbar hiển thị
2. User click **"Perspective"** trên floating toolbar
   → System **navigate** sang màn hình Perspective riêng biệt (Screen 2)
   → Layout thay đổi: top-nav đổi thành "Perspective" + "Done", left panel ẩn, canvas mở rộng, Perspective panel mở bên phải
   → **Tooltip/Onboarding** xuất hiện mỗi lần mở:
   - Title: "Perspective"
   - Video placeholder (nội dung TBD)
   - Description: _"Perspective helps you adjust your design to match the angle of the mockup"_
   - Buttons: "View tutorial" + "Got It"

3. User click **"Got It"**
   → Tooltip dismiss
   → Perspective panel kích hoạt: X Rotate (0°), Y Rotate (0°), Z Rotate (0°), FoV (0) + Reset

### Step 2: Điều chỉnh Perspective (2 modes — chọn bất kỳ, không theo thứ tự)

> Sau khi Perspective screen active, user có **2 cách thao tác song song** — có thể dùng 1 mode hoặc xen kẽ tùy ý:

#### Mode A — Sliders / Stepper (Global Transform)

> **Slider Data — 4 sliders (confirmed):**
>
> | Slider | Label | Range | Default | Unit | Step | Thumb Position |
> |--------|-------|-------|---------|------|------|----------------|
> | X Rotate | "X Rotate" | −45° → +45° | 0° | degree (°) | 1° | Giữa (range âm/dương) |
> | Y Rotate | "Y Rotate" | −45° → +45° | 0° | degree (°) | 1° | Giữa (range âm/dương) |
> | Z Rotate | "Z Rotate" | −180° → +180° | 0° | degree (°) | 1° | Giữa (range âm/dương) |
> | FoV | "FoV" | 0 → 90 | 0 | **unitless** (không có °) | 1 | **Đầu trái** (range bắt đầu từ 0) |
>
> ⚠️ **Lưu ý:** FoV là unitless — stepper hiển thị `0` (không có °). Thumb bắt đầu từ đầu trái (khác 3 sliders kia ở giữa).

4. User **kéo slider X Rotate** sang phải
   → Giá trị tăng theo từng degree (0° → +45°)
   → Canvas **auto-apply real-time**: print area hiển thị perspective transform ngay lập tức
   → Stepper value đồng bộ hiển thị giá trị mới
   → Reset link chuyển sang `active` (vì X ≠ 0°)

5. User click **[+]** trên Stepper của Y Rotate slider
   → Y Rotate tăng 1° mỗi lần click
   → Canvas auto-apply real-time
   → Khi Y Rotate đạt +45° → nút [+] chuyển sang `disabled` (icon đổi)

6. User **kéo slider FoV** sang phải (tăng từ 0 lên ~30)
   → Canvas preview cập nhật: perspective effect mạnh hơn
   → Stepper hiển thị `30` (không có °)

#### Mode B — Drag Corner Handle trên Canvas

- User **drag 1 corner handle** trên canvas
  → 3 corners còn lại **giữ nguyên** vị trí
  → Slider values cập nhật tương ứng (hệ thống tính ngược từ vị trí corners → X/Y/Z/FoV)
  → Canvas auto-apply real-time

### Step 3: Apply & Quay về Editor

- User click **"Done"** (top-right, pink button)
  → System **final apply** giá trị X/Y/Z/FoV vào mockup data
  → Navigate về **Screen 1: Canvas Editor**
  → Print area trên canvas hiển thị với perspective đã apply
  → Floating toolbar, left panel, right panel quay về trạng thái ban đầu (Screen 1 layout)
  → **Result:** Perspective đã được lưu vào mockup. User tiếp tục edit hoặc Save.

---

## Alternative Paths

### Path A — Điều chỉnh bằng Stepper [±]

- **Trigger:** User muốn tăng/giảm chính xác từng unit thay vì kéo slider
- **Flow:**
  1. User click **[+]** hoặc **[−]** trên stepper của bất kỳ slider nào
  2. Giá trị thay đổi 1 unit mỗi click, canvas auto-apply real-time
  3. X/Y Rotate: disabled khi đạt ±45°. Z Rotate: disabled khi đạt ±180°. FoV: disabled khi đạt 0 (min) hoặc 90 (max)
- **Result:** Điều chỉnh chính xác, step = 1

### Path B — Drag Corner Handle trên Canvas

- **Trigger:** User muốn điều chỉnh perspective trực tiếp trên canvas
- **Flow:**
  1. User hover vào **corner handle** trên print area → cursor đổi (cùng behavior với Skew)
  2. User **drag** corner handle → canvas reflect perspective real-time
  3. 3 corners còn lại **giữ nguyên** vị trí
  4. Sliders X/Y/Z/FoV đồng bộ cập nhật giá trị (hệ thống tính ngược)
- **Result:** Perspective được set theo drag gesture trực tiếp trên canvas. Chỉ 4 corner handles khả dụng (không có edge handles trong Perspective mode)

### Path C — Reset về Default

- **Trigger:** User muốn bỏ tất cả perspective, về trạng thái ban đầu
- **Flow:**
  1. User click **"Reset"** (text link bên phải title "Perspective" trong panel)
  2. X=0°, Y=0°, Z=0°, FoV=0 — tất cả về default
  3. Canvas auto-apply: print area về trạng thái flat (không perspective)
  4. Reset link chuyển sang `disabled` sau khi reset
- **Result:** Print area về dạng phẳng ban đầu

### Path D — Xem Tutorial

- **Trigger:** User muốn xem video hướng dẫn (tooltip đang hiển thị)
- **Flow:**
  1. User click **"View tutorial"** trong tooltip
  2. System mở link tutorial (📋 destination TBD — xem PENDING-sprint-general.md #14)
- **Result:** User xem tutorial. Tooltip vẫn còn hiển thị (không auto-dismiss khi click tutorial)

### Path E — Dismiss Tooltip và thao tác trực tiếp

- **Trigger:** User đã quen với Perspective, muốn bỏ qua tooltip
- **Flow:**
  1. Tooltip xuất hiện khi vào Perspective screen (mỗi lần)
  2. User click **"Got It"** → Tooltip dismiss
  3. User thao tác trực tiếp trên Perspective panel hoặc canvas
- **Result:** Tooltip ẩn đi, Perspective panel active hoàn toàn

### Path F — Thoát bằng Browser Back

- **Trigger:** User click nút back trên browser khi đang trong Perspective screen và có pending changes
- **Flow:**
  1. User click browser back button
  2. System hiển thị **popup xác nhận rời trang** (ref [Save Mockup & Leave Page Confirmation](../transform-tools/product-spec.md) EC#6/#7 — cùng popup pattern):
     - ① **"Rời trang"** → navigate về Screen 1 (Canvas Editor), perspective changes discarded
     - ② **"Tiếp tục edit"** → đóng popup, giữ nguyên Perspective screen
  3. Tương tự cho: đóng tab, nhập URL khác, tắt browser
- **Result:** User được bảo vệ khỏi mất changes accidental

### Path G — Setup Perspective cho Mockup Variant khác

- **Trigger:** User muốn áp perspective khác nhau cho từng mockup variant
- **Flow:**
  1. Tại Perspective screen (Screen 2) — chỉ đang edit 1 mockup variant
  2. User click **"Done"** → apply perspective cho mockup hiện tại → về Screen 1
  3. User click vào mockup variant khác trong **Mockup Wrap** (bottom thumbnail strip)
  4. User click **"Perspective"** trên toolbar lần nữa
  5. Perspective screen mở với giá trị X/Y/Z/FoV của variant mới (0/0/0/0 nếu chưa set)
  6. User điều chỉnh + Done
- **Result:** Mỗi mockup variant có perspective riêng biệt, độc lập nhau

### Path H — Conflict với Skew/Warp (Replace)

- **Trigger:** User click "Perspective" trên toolbar nhưng mockup hiện tại đã có Skew hoặc Warp transform
- **Flow:**
  1. System detect mockup đã có transform từ tool khác
  2. **Popup warning** xuất hiện: Title: _"Replace current adjustments?"_ + Body: _"Applying this will reset your existing [Skew/Warp] settings."_ (ref [Transform Conflict Warning](../transform-tools/product-spec.md))
  3. User chọn **Apply** → system **xoá vĩnh viễn** transform cũ (Skew/Warp) ngay lập tức → navigate vào Perspective screen
  4. User chọn **Cancel** → đóng popup, ở lại Canvas Editor (Screen 1) — transform cũ giữ nguyên
- **Result:** Chỉ 1 transform tool active tại 1 thời điểm — REPLACE policy. Confirm = xoá config cũ ngay, không khôi phục

---

## Edge Cases

| # | Scenario | Trigger | Expected Behavior |
|---|----------|---------|-------------------|
| 1 | **Stepper đạt min/max** | X/Y = ±45°, Z = ±180°, FoV = 0 hoặc 90 | Nút [−] (nếu min) hoặc [+] (nếu max) chuyển sang `disabled` — icon đổi sang disabled-look. Click bị bỏ qua. Slider stop tại boundary |
| 2 | **Reset khi tất cả = default** | User click Reset khi X=0° Y=0° Z=0° FoV=0 | Reset link ở trạng thái `disabled` → click không làm gì |
| 3 | **Undo trong Perspective screen** | User nhấn ⌘Z | Undo bước thao tác cuối cùng (VD: undo drag slider, undo drag corner handle). Khi stack rỗng → Undo icon disabled (opacity 50%) |
| 4 | **Redo trong Perspective screen** | User nhấn ⌘⇧Z sau Undo | Redo bước vừa undo. Redo icon disabled khi không có gì để redo |
| 5 | **Apply fail (API error)** | Click "Done" nhưng server error | Toast error bottom-right, auto-dismiss 3s: _"Failed to apply perspective. Please try again."_ User vẫn ở Perspective screen, giá trị giữ nguyên để retry |
| 6 | **Tooltip hiện mỗi lần vào** | User vào Perspective screen lần 2, 3... | Tooltip/Onboarding luôn xuất hiện khi mở Perspective. Dismiss bằng "Got It". Không có persistence flag |
| 7 | **Video trong tooltip chưa có** | User click vùng video placeholder | Placeholder hiển thị (grey bg + play icon). Nếu URL chưa có → click không làm gì hoặc show toast: _"Tutorial coming soon."_ (📋 TBD khi có video) |
| 8 | **Zoom trong Perspective screen** | User dùng Zoom dropdown (bottom toolbar) | Canvas zoom in/out bình thường. Slider và panel không bị ảnh hưởng |
| 9 | **Mockup-swap không khả dụng** | User muốn đổi mockup variant trong Perspective screen | Mockup Wrap không hiển thị trong Perspective screen. User phải Done → về Screen 1 → switch variant → mở Perspective lại |
| 10 | **Perspective + Skew/Warp conflict** | User đã apply Skew hoặc Warp, sau đó click "Perspective" | ✅ **REPLACE (không cộng dồn).** Popup warning → Apply (xoá vĩnh viễn transform cũ ngay lập tức + vào Perspective) hoặc Cancel (đóng popup, về editor). Ref [Transform Conflict Warning](../transform-tools/product-spec.md) |
| 11 | **Drag handle = perspective (không phải resize)** | User drag corner handle trong Perspective screen | Handle behavior = perspective transform. 3 corners còn lại giữ nguyên. Canvas + sliders cập nhật real-time |
| 12 | **Done khi chưa thay đổi gì** | User vào Perspective, không chỉnh slider, click Done | ✅ **Done luôn enabled.** Exit mode → về Canvas Editor. Không lưu gì thêm |
| 13 | **FoV value hiển thị không có °** | User kéo FoV slider | Stepper hiển thị `30` (unitless), không phải `30°`. Khác với X/Y/Z hiển thị `30°` |
| 14 | **Edge handles ẩn trong Perspective mode** | Print area trong Screen 2 | Chỉ 4 corner handles (circles) hiển thị. 4 edge handles (pill) bị ẩn. Corner drag = perspective transform |

---

## Error Handling

| Error | Trigger | User Sees | Recovery |
|-------|---------|-----------|----------|
| Apply Perspective failed (API error) | Timeout hoặc server error khi click "Done" | Toast error bottom-right 3s: _"Failed to apply perspective. Please try again."_ User vẫn ở Perspective screen | User retry click "Done" |
| Browser back với pending changes | Click back trong browser | Popup xác nhận rời trang | Chọn "Rời trang" hoặc "Tiếp tục edit" |
| Tutorial video unavailable | Click "View tutorial" khi URL chưa có | Toast: "Tutorial coming soon." (TBD) | User bỏ qua, tự thao tác |

---

## Notes

### Confirmed Rules

- ✅ **"Done" = Apply + Navigate back** — final apply vào mockup data + về Canvas Editor. Done **luôn enabled**
- ✅ **Auto-apply real-time** — mỗi thao tác (slider drag, stepper click, corner handle drag) apply lên canvas ngay lập tức
- ✅ **Tooltip mỗi lần** — hiển thị mỗi khi navigate vào Perspective screen, không có persistence
- ✅ **Mỗi mockup variant có perspective riêng** — Done cái này mới setup cái khác được
- ✅ **Mỗi print area có perspective riêng** — Perspective mode chỉ apply cho 1 print area đang được select
- ✅ **Slider ranges confirmed:** X/Y: ±45°, Z: ±180°, FoV: 0→90 (unitless). Step = 1 cho tất cả
- ✅ **FoV unitless** — bỏ ° symbol khỏi FoV stepper. Thumb ở đầu trái (range 0→max)
- ✅ **Corner handle drag** — 3 corners còn lại giữ nguyên. Drag ảnh hưởng thông số của corner đó. Xử lý tương tự Skew (không có thiết kế riêng)
- ✅ **Stepper không nhập trực tiếp** — click vào ô giá trị = no action
- ✅ **4 corner handles only** — edge handles (pill) ẩn trong Perspective mode
- ✅ **Conflict policy = REPLACE** — Skew/Perspective/Warp không cộng dồn. Popup warning trước khi switch. Chỉ Skew/Warp trigger popup, Add mask và Test with artwork không bị ảnh hưởng
- ✅ **Browser back bảo vệ changes**: hiện cùng popup với Save Mockup & Leave Page Confirmation EC#6/#7
- ✅ **Bottom toolbar simplified**: chỉ có Undo, Redo, Zoom, Help — không có Pointer/Hand
- ✅ **Left panel ẩn trong Perspective screen**: không thể thêm print area, thay đổi layer khi đang perspective
- ✅ **Không có Presets** — khác với Skew (có 6 presets)

### Pending / TBD

- 📋 **Video tutorial URL** — chưa có, sẽ bổ sung sau (ref PENDING-sprint-general.md #14)
- 📋 **Transition animation** Screen 1 → Screen 2 — cần Designer define (fade/slide/instant)
- 📋 **Escape key behavior** — chưa define (tương tự Skew)
- 📋 **Presets** — scope không? Bổ sung phase sau?
- 📋 **BorderElement `state=perspective/warp`** — visual khác Skew? Cần Designer define

### Quy tắc hành vi bổ sung

- **4-corner independent drag:** Kéo từng góc độc lập (3 góc còn lại giữ nguyên vị trí), cập nhật biến dạng phối cảnh trực tiếp trên Canvas.
- **Undo/Redo:** Lịch sử riêng trong phiên Perspective; nhấn `Done` sẽ gộp vào lịch sử chung của Canvas, rời trang/quay lại bằng trình duyệt sẽ hủy các thay đổi chưa xác nhận.

---

## Mermaid Overview

```mermaid
flowchart TD
    A([Canvas Editor\nPrint Area Selected]) -->|Click Perspective| CHK{Đã có Skew/Warp?}
    CHK -->|Không| B[Perspective Screen]
    CHK -->|Có| WRN{Popup Warning\nReplace transform?}
    WRN -->|Apply| B
    WRN -->|Cancel| A

    B --> C{Tooltip}
    C -->|Got It| D[Perspective Panel Active]
    C -->|View Tutorial| T[Open Tutorial URL\n📋 TBD]
    T --> D

    D --> E{Chọn cách input}
    E -->|Kéo Slider X/Y/Z| G[Giá trị thay đổi]
    E -->|Kéo Slider FoV| GF[FoV thay đổi\nunitless 0-90]
    E -->|Click ±| H[Tăng/Giảm 1 unit]
    E -->|Drag Corner Handle| I[Perspective drag\n3 corners giữ nguyên]

    G --> J[Canvas Auto-Apply Preview]
    GF --> J
    H --> J
    I --> J

    J -->|Tiếp tục điều chỉnh| E
    J -->|Click Reset| R[X=0 Y=0 Z=0 FoV=0]
    R --> D

    J -->|Click Done| AP[Final Apply\nNavigate về Canvas Editor]

    B -->|Browser Back| BP{Popup xác nhận}
    BP -->|Rời trang| X[Canvas Editor\nChanges discarded]
    BP -->|Tiếp tục edit| D

    AP --> Y([Canvas Editor\nPerspective Applied ✅])

    style A fill:#dcfce7,stroke:#86efac
    style Y fill:#dcfce7,stroke:#86efac
    style WRN fill:#fff7ed,stroke:#fb923c
    style BP fill:#fff7ed,stroke:#fb923c
    style X fill:#f3f4f6,stroke:#d1d5db
```

---

## So sánh Perspective vs Skew — Tóm tắt

| Aspect | Skew | Perspective |
|--------|------|-------------|
| **Sliders** | 2 (H/V) | 4 (X/Y/Z Rotate + FoV) |
| **Presets** | ✅ 6 presets | ❌ Không có |
| **Slider Range** | ±45° (cả 2) | X/Y: ±45°, Z: ±180°, FoV: 0→90 |
| **FoV Unit** | N/A | Unitless (không có °) |
| **Handles** | 4 corner + 4 edge = skew | 4 corner only = perspective |
| **Corner Drag** | Ánh xạ → H/V | 3 corners fix, 1 drag → X/Y/Z/FoV |
| **Combined Limit** | ✅ Warn ≥50°, Red ≥60° | ❌ Không có combined limit |
| **Done/Reset/Tooltip/Browser back** | **Giống nhau** | **Giống nhau** |
| **Conflict policy** | REPLACE | REPLACE |

---

## Knowledge Pointers

| Doc ID | Relevance |
|--------|-----------|
| [ANALYSIS-perspective](./ANALYSIS-perspective.md) | Figma analysis — 2 screens, components, interaction states, edge cases, open questions |
| [ANALYSIS-skew](./ANALYSIS-skew.md) | Reference cho shared behaviors (General edge cases G1-G14) |
| [FLOW-create-new-mockup](./FLOW-create-new-mockup.md) | Upstream flow — Canvas Editor entry point |
| [FLOW-skew](./FLOW-skew.md) | Sister flow — cùng pattern dedicated screen mode |
| [Save Mockup & Leave Page Confirmation](../transform-tools/product-spec.md) | Popup xác nhận rời trang (EC#6/#7) — reuse cùng pattern |
| [PENDING-sprint-general](../transform-tools/product-spec.md) | Pending items: #14 video tutorial URL, #11 conflict popup design |
