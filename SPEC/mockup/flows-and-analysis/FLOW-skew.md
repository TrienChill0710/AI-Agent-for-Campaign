# User Flow: Skew

## Metadata

- **Feature:** Skew — Print Area Transformation (Mockup Editor)
- **Date:** 2026-03-19
- **Related Stories:** [Skew Tool](../transform-tools/product-spec.md), [Transform Reset](../transform-tools/product-spec.md), [Transform Conflict Warning](../transform-tools/product-spec.md)
- **Figma Screens:**
  - [Skew Section](https://www.figma.com/design/7XDSh4JU2qckzxElXhd7Hv/Create-Mockup?node-id=1763-54509&m=dev)
  - [Skew Panel Detail](https://www.figma.com/design/7XDSh4JU2qckzxElXhd7Hv/Create-Mockup?node-id=1760-35276&m=dev)
- **Analysis Reference:** [ANALYSIS-skew.md](./ANALYSIS-skew.md)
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
  - Floating toolbar hiển thị: Test with artwork, **Skew**, Perspective, Warp, Add mask, Copy, ⋮
  - Right panel: properties của Print Area (Alignment, Transform, Appearances, Artwork placement, Artwork fill)
  - Left panel: Layers (Print Area, Mockup Image, Background)

---

## Happy Path

> **Scenario:** Seller điều chỉnh print area dùng preset để fit với hình dạng mockup, sau đó apply và tiếp tục edit.

### Step 1: Mở Skew Screen

1. User click **Print Area** trên canvas (nếu chưa select) → System highlight Print Area, floating toolbar hiển thị
2. User click **"Skew"** trên floating toolbar
   → System **navigate** sang màn hình Skew riêng biệt (Screen 2)
   → Layout thay đổi: top-nav đổi thành "Skew" + "Done", left panel ẩn, canvas mở rộng, Skew panel mở bên phải
   → **Tooltip/Onboarding** xuất hiện mỗi lần mở:
   - Title: "Skew"
   - Video placeholder (nội dung TBD)
   - Description: _"Skew helps you adjust your print area to fit the shape of the mockup"_
   - Buttons: "View tutorial" + "Got It"

3. User click **"Got It"**
   → Tooltip dismiss
   → Skew panel kích hoạt: Horizontal slider (0°), Vertical slider (0°), 6 Preset icons

### Step 2: Điều chỉnh Skew (3 modes — chọn bất kỳ, không theo thứ tự)

> Sau khi Skew screen active, user có **3 cách thao tác song song** — có thể dùng 1 mode, kết hợp nhiều modes, hoặc xen kẽ tùy ý:

#### Mode A — Chọn Preset

> **Preset Data — 6 presets (confirmed):**
>
> | # | Tên | H Slider | V Slider | Ghi chú |
> |---|-----|----------|----------|---------|
> | 1 | **Flat front** | 0° | 0° | Default — không skew |
> | 2 | **Slight left** | −15° | 0° | |
> | 3 | **Slight right** | +15° | 0° | |
> | 4 | **Strong left** | −24° | 0° | |
> | 5 | **Flat lay** | −15° | 0° | H slider = Slight left, nhưng CSS transform nội bộ khác (rotate + scale-y khác) |
> | 6 | **Back view** | −15° | 0° | H slider = Slight left + Flat lay, CSS transform nội bộ khác |
>
> ⚠️ **Lưu ý:** Preset #2, #5, #6 có cùng H=-15° V=0° trên slider UI, nhưng kết quả hiển thị khác nhau do CSS transform nội bộ khác (rotate + scale-y khác nhau — trích từ Figma component). Slider chỉ hiển thị giá trị skewX simplified.

> **Default Slider Values (khi vào Skew screen):**
> - **Horizontal (X rotate):** default **0°**, min **−45°**, max **+45°**, step 1°
> - **Vertical (Y rotate):** default **0°**, min **−45°**, max **+45°**, step 1°
> - Preset: **không có preset nào được select** (nếu mockup chưa từng skew)
> - Reset link: **disabled** (do H=0° V=0°)
> - Combined limit: **|H| + |V| — warn only** (không chặn). Visual: amber ≥ 50°, đỏ ≥ 60°

4. User **hover** vào một preset icon trong grid
   → Preset chuyển sang `hover` state
   → Tooltip nhỏ hiện tên preset (VD: "Slight Left")

5. User **click** preset "**Slight left**" (preset #2)
   → Preset chuyển sang trạng thái đã chọn (`selected`) theo thiết kế Figma
   → Slider Horizontal cập nhật −15°, Vertical giữ 0°
   → Reset link chuyển sang `active` (vì H ≠ 0°)
   → Canvas **auto-apply preview real-time**: print area hiển thị skew transform ngay lập tức

#### Mode B — Kéo Slider / Stepper (Fine-tune)

6. User **kéo slider Horizontal** sang trái/phải
   → Giá trị tick theo từng degree (−45° đến +45°)
   → Canvas auto-apply real-time khi kéo
   → Preset deselect (do giá trị khác với preset đã chọn)
   → Stepper value đồng bộ hiển thị giá trị mới

7. User click **[+]** trên Stepper của Vertical slider
   → Vertical tăng 1° mỗi lần click
   → Canvas auto-apply real-time
   → Khi Vertical đạt +45° → nút [+] chuyển sang `disabled` (icon đổi)

#### Mode C — Drag Corner Handle trên Canvas

- User **drag corner handle** (điểm kéo ở góc) trên print area
  → Canvas auto-apply real-time: print area skew transform theo hướng drag
  → Slider values cập nhật tương ứng (bidirectional sync)
  → Preset deselect (nếu giá trị khác preset)

### Step 3: Apply & Quay về Editor

- User click **"Done"** (top-right, pink button)
  → System **final apply** giá trị H/V vào mockup data
  → Navigate về **Screen 1: Canvas Editor**
  → Print area trên canvas hiển thị với skew đã apply
  → Floating toolbar, left panel, right panel quay về trạng thái ban đầu (Screen 1 layout)
  → **Result:** Skew đã được lưu vào mockup. User tiếp tục edit hoặc Save.

---

## Alternative Paths

### Path A — Điều chỉnh bằng Stepper [±]

- **Trigger:** User muốn tăng/giảm chính xác từng degree thay vì kéo slider
- **Flow:**
  1. User click **[+]** hoặc **[−]** trên stepper của Horizontal hoặc Vertical
  2. Giá trị thay đổi 1° mỗi click, canvas auto-apply real-time
  3. Khi đạt ±45° → nút tương ứng disabled (icon đổi dạng disabled-look)
- **Result:** Điều chỉnh chính xác từng degree, step = 1°

### Path B — Drag Handle trên Canvas

- **Trigger:** User muốn điều chỉnh skew trực tiếp trên canvas bằng tay
- **Flow:**
  1. User hover vào **corner dot** hoặc **mid-edge action** trên print area → cursor đổi
  2. User **drag** handle → canvas reflect skew real-time
  3. Slider Horizontal/Vertical đồng bộ cập nhật giá trị tương ứng
  4. Preset deselect nếu giá trị không khớp preset nào
- **Result:** Skew được set theo drag gesture trực tiếp trên canvas. Cả 4 corner + 4 edge đều trigger skew (không phải resize trong Skew screen)

### Path C — Reset về 0°

- **Trigger:** User muốn bỏ tất cả skew, về trạng thái ban đầu
- **Flow:**
  1. User click **"Reset"** (text link bên phải title "Skew" trong panel)
  2. H = 0°, V = 0°, tất cả presets deselect
  3. Canvas auto-apply: print area về trạng thái không skew
  4. Reset link chuyển sang `disabled` sau khi reset (H=0° V=0°)
- **Result:** Print area về dạng vuông góc ban đầu

### Path D — Xem Tutorial

- **Trigger:** User muốn xem video hướng dẫn (tooltip đang hiển thị)
- **Flow:**
  1. User click **"View tutorial"** trong tooltip
  2. System mở link tutorial (📋 destination TBD — xem ANALYSIS-skew checklist)
- **Result:** User xem tutorial. Tooltip vẫn còn hiển thị (không auto-dismiss khi click tutorial)

### Path E — Dismiss Tooltip và thao tác trực tiếp

- **Trigger:** User đã quen với Skew, muốn bỏ qua tooltip
- **Flow:**
  1. Tooltip xuất hiện khi vào Skew screen (mỗi lần)
  2. User click **"Got It"** → Tooltip dismiss
  3. User thao tác trực tiếp trên Skew panel hoặc canvas
- **Result:** Tooltip ẩn đi, Skew panel active hoàn toàn

### Path F — Thoát bằng Browser Back

- **Trigger:** User click nút back trên browser khi đang trong Skew screen và có pending changes (H/V ≠ 0 hoặc đã chỉnh nhưng chưa Done)
- **Flow:**
  1. User click browser back button
  2. System hiển thị **popup xác nhận rời trang** (ref [Save Mockup & Leave Page Confirmation](../transform-tools/product-spec.md) EC#6/#7 — cùng popup pattern):
     - ① **"Rời trang"** → navigate về Screen 1 (Canvas Editor), skew changes discarded
     - ② **"Tiếp tục edit"** → đóng popup, giữ nguyên Skew screen
  3. Tương tự cho: đóng tab, nhập URL khác, tắt browser
- **Result:** User được bảo vệ khỏi mất changes accidental

### Path G — Setup Skew cho Mockup Variant khác

- **Trigger:** User muốn áp skew khác nhau cho từng mockup variant
- **Flow:**
  1. Tại Skew screen (Screen 2) — chỉ đang edit 1 mockup variant
  2. User click **"Done"** → apply skew cho mockup hiện tại → về Screen 1
  3. User click vào mockup variant khác trong **Mockup Wrap** (bottom thumbnail strip)
  4. User click **"Skew"** trên toolbar lần nữa
  5. Skew screen mở với giá trị H/V của variant mới (0° nếu chưa set)
  6. User điều chỉnh + Done
- **Result:** Mỗi mockup variant có skew riêng biệt, độc lập nhau

---

## Edge Cases

| # | Scenario | Trigger | Expected Behavior |
|---|----------|---------|-------------------|
| 1 | **Combined limit warn zone (≥60°)** | User tăng H và V đến tổng ≥ 60° | Slider **vẫn di chuyển** — không chặn. Slider chuyển sang trạng thái cảnh báo đỏ. Toast warning 1 lần (không repeat): _"Skew angle is very high — print area may appear distorted."_ Canvas hiển thị transform thực tế. User tự quyết giữ hoặc Reset |
| 2 | **Combined limit warning zone (50–59°)** | H+V đạt từ 50° đến <60° | Slider chuyển sang trạng thái cảnh báo vàng. Tooltip inline bên dưới slider: _"Approaching max skew angle"_ |
| 3 | **Stepper đạt min/max** | H hoặc V = ±45° | Nút [−] (nếu min) hoặc [+] (nếu max) chuyển sang `disabled` — icon đổi sang disabled-look. Click bị bỏ qua. Slider bị chặn tại boundary |
| 4 | **Reset khi H=0 V=0** | User click Reset khi cả 2 slider đang ở 0° | Reset link ở trạng thái `disabled` (greyed text) → click không làm gì |
| 5 | **Chọn preset → fine-tune → preset deselect** | User click preset, sau đó kéo slider | Preset deselect (về `normal` state). Slider giữ giá trị user đang kéo. Không auto-snap về preset |
| 6 | **Undo trong Skew screen** | User nhấn ⌘Z | Undo bước thao tác cuối cùng (VD: undo chọn preset, hoặc undo drag slider 1 step). Undo stack chứa ít nhất 20 bước. Khi stack rỗng → Undo icon disabled (opacity 50%) |
| 7 | **Redo trong Skew screen** | User nhấn ⌘⇧Z sau Undo | Redo bước vừa undo. Redo icon disabled khi không có gì để redo |
| 8 | **Apply fail (API error)** | Click "Done" nhưng server error | Toast error bottom-right, auto-dismiss 3s: _"Failed to apply skew. Please try again."_ User vẫn ở Skew screen, giá trị giữ nguyên để retry |
| 9 | **Tooltip hiện mỗi lần vào** | User vào Skew screen lần 2, 3... | Tooltip/Onboarding luôn xuất hiện khi mở Skew. Dismiss bằng "Got It". Không có persistence flag. |
| 10 | **Video trong tooltip chưa có** | User click vùng video placeholder | Placeholder hiển thị (grey bg + play icon). Nếu URL chưa có → click không làm gì hoặc show toast: _"Tutorial coming soon."_ (📋 TBD khi có video) |
| 11 | **Zoom trong Skew screen** | User dùng Zoom dropdown (bottom toolbar) | Canvas zoom in/out bình thường. Slider và panel không bị ảnh hưởng |
| 12 | **Mockup-swap không khả dụng** | User muốn đổi mockup variant trong Skew screen | Mockup Wrap không hiển thị trong Skew screen. User phải Done → về Screen 1 → switch variant → mở Skew lại |
| 13 | **Skew + Warp/Perspective conflict — Replace với warning popup** | User đã apply Warp hoặc Perspective, sau đó click "Skew" trên toolbar | **✅ Confirmed: REPLACE (không cộng dồn).** Flow: (1) System check nếu mockup đã có Perspective hoặc Warp → **hiển thị popup cảnh báo**: "Replace current adjustments?" + "Applying this will reset your existing [tool] settings." (2) User chọn **Apply** → xoá vĩnh viễn transform cũ ngay lập tức + vào Skew screen. (3) User chọn **Cancel** → đóng popup, ở lại Canvas Editor. Transform cũ giữ nguyên. Ref [Transform Conflict Warning](../transform-tools/product-spec.md) |
| 14 | **Drag handle sang resize (nhầm)** | User drag handle trong Skew screen | **Handle behavior = skew** trong Skew screen (không phải resize). Không có resize action. Canvas cập nhật skew real-time |
| 15 | **Preset tooltip khi hover** | User hover preset icon | Tooltip hiện tên preset (VD: "Flat Front", "Slight Left"). Tên preset cụ thể cần Designer confirm (ref ANALYSIS-skew Q6) |

---

## Error Handling

| Error | Trigger | User Sees | Recovery |
|-------|---------|-----------|----------|
| Apply Skew failed (API error) | Timeout hoặc server error khi click "Done" | Toast error bottom-right 3s: _"Failed to apply skew. Please try again."_ User vẫn ở Skew screen | User retry click "Done" |
| Combined limit — over (warn only) | H+V ≥ 60° | Slider/thumb đổi đỏ, toast warning 1 lần: _"Skew angle is very high — print area may appear distorted."_ **Slider không bị chặn** | User tự Reset hoặc giữ giá trị |
| Combined limit — warning zone | H+V 50–59° | Slider amber color, tooltip _"Approaching max skew angle"_ | User nhận biết đang gần limit — điều chỉnh hoặc Reset |
| Browser back với pending changes | Click back trong browser | Popup xác nhận rời trang | Chọn "Rời trang" hoặc "Tiếp tục edit" |
| Tutorial video unavailable | Click "View tutorial" khi URL chưa có | Toast: "Tutorial coming soon." (TBD) | User bỏ qua, tự thao tác |

---

## Notes

### Confirmed Rules

- ✅ **"Done" = Apply + Navigate back** — final apply vào mockup data + về Canvas Editor
- ✅ **Auto-apply real-time** — mỗi thao tác (slider drag, stepper click, preset click, handle drag) apply lên canvas ngay lập tức không cần confirm riêng
- ✅ **Tooltip mỗi lần** — hiển thị mỗi khi navigate vào Skew screen, không có persistence
- ✅ **Mỗi mockup variant có skew riêng** — Done cái này mới setup cái khác được
- ✅ **Slider range: ±45° mỗi axis**, combined limit: **|H| + |V| — warn only (không chặn)**. Visual: amber ≥50°, đỏ ≥60°
- ✅ **Stepper step = 1°** mỗi click, discrete
- ✅ **4 corner dots + 4 mid-edge actions** = skew drag (không phải resize) trong Skew screen
- ✅ **Reset link** nằm trong Skew panel (top-right của section "Skew"), không phải top-nav
- ✅ **Browser back bảo vệ changes**: hiện cùng popup với Save Mockup & Leave Page Confirmation EC#6/#7
- ✅ **Bottom toolbar simplified**: chỉ có Undo, Redo, Zoom, Help — không có Pointer/Hand
- ✅ **Left panel ẩn trong Skew screen**: không thể thêm print area, thay đổi layer khi đang skew
- ✅ **6 preset names** (confirmed): Flat front (0°,0°), Slight left (−15°,0°), Slight right (+15°,0°), Strong left (−24°,0°), Flat lay (−15°,0°), Back view (−15°,0°)
- ✅ **Preset #2, #5, #6** cùng H slider value (−15°) nhưng CSS transform nội bộ khác → kết quả visual khác nhau

### Pending / TBD

- 📋 **Video tutorial URL** — chưa có, sẽ bổ sung sau (ref ANALYSIS-skew Checklist)
- 📋 **Transition animation** Screen 1 → Screen 2 — cần Designer define (fade/slide/instant)
- 📋 **Preset tên chính xác** (6 presets) — cần Designer confirm (ref ANALYSIS-skew Q6)

### Assumptions cần confirm

- ✅ **Skew + Warp/Perspective = REPLACE** — Confirm Apply → xoá config cũ ngay lập tức. Cancel → giữ nguyên. Ref [Transform Conflict Warning](../transform-tools/product-spec.md)
- ❓ **BorderElement `state=skew`** — visual handle khác gì so với default? (ref ANALYSIS-skew Q9)

### Quy tắc hành vi bổ sung

- **Combined limit enforcement:** **Chỉ cảnh báo — không khóa cứng.** Hệ thống hiển thị cảnh báo ở mức `≥ 50°` (vàng) và `≥ 60°` (đỏ + toast 1 lần), cho phép người dùng tự quyết định giữ hoặc Reset.
- **Undo/Redo trong Skew screen:** Có lịch sử Undo/Redo riêng trong phiên Skew; nhấn `Done` sẽ gộp thay đổi vào lịch sử chung của Canvas, nhấn `Back` trình duyệt sẽ hủy các thay đổi chưa xác nhận.

---

## Mermaid Overview

```mermaid
flowchart TD
    A([Canvas Editor\nPrint Area Selected]) -->|Click Skew| B[Skew Screen]
    B --> C{Tooltip}
    C -->|Got It| D[Skew Panel Active]
    C -->|View Tutorial| T[Open Tutorial URL\n📋 TBD]
    T --> D

    D --> E{Chọn cách input}
    E -->|Click Preset| F[Preset Selected\nSliders cập nhật]
    E -->|Kéo Slider H/V| G[Giá trị thay đổi]
    E -->|Click ±| H[Tăng/Giảm 1°]
    E -->|Drag Handle Canvas| I[Skew kéo trực tiếp]

    F --> J[Canvas Auto-Apply Preview]
    G --> J
    H --> J
    I --> J

    J -->|Combined < 50°| J
    J -->|50° ≤ Combined < 60°| W[Warning: Slider amber\nTooltip: Approaching max]
    W --> J
    J -->|Combined ≥ 60°| OL[Over limit: Slider đỏ\nToast warning 1 lần\nSlider vẫn di chuyển]
    OL --> J

    J -->|Click Reset| R[H=0 V=0\nPreset deselect]
    R --> D

    J -->|Click Done| AP[Final Apply\nNavigate về Canvas Editor]

    B -->|Browser Back| BP{Popup xác nhận}
    BP -->|Rời trang| X[Canvas Editor\nChanges discarded]
    BP -->|Tiếp tục edit| D

    AP --> Y([Canvas Editor\nSkew Applied ✅])

    style A fill:#dcfce7,stroke:#86efac
    style Y fill:#dcfce7,stroke:#86efac
    style OL fill:#fee2e2,stroke:#fca5a5
    style W fill:#fef3c7,stroke:#fcd34d
    style BP fill:#fff7ed,stroke:#fb923c
    style X fill:#f3f4f6,stroke:#d1d5db
```

---

## Knowledge Pointers

| Doc ID | Relevance |
|--------|-----------|
| [ANALYSIS-skew](./ANALYSIS-skew.md) | Figma analysis — 2 screens, components, interaction states, edge cases, open questions |
| [FLOW-create-new-mockup](./FLOW-create-new-mockup.md) | Upstream flow — Canvas Editor entry point |
| [Save Mockup & Leave Page Confirmation](../transform-tools/product-spec.md) | Popup xác nhận rời trang (EC#6/#7) — reuse cùng pattern |
| [ANALYSIS-skew Checklist](./ANALYSIS-skew.md) | Pending items: video URL, transition animation, preset names |
