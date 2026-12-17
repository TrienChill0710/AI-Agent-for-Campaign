# RESEARCH — Meta Filtered Image: Competitor Feature Research

> **Ngày:** 2026-09-15
> **Trạng thái:** Research Complete — *caveat: trang Help Center chính thức của Customily cho Meta Filtered Image trả 404; nội dung E1–E5, E23 được lấy từ bản index đã được công cụ tìm kiếm đọc từ trang chính thức, không phải suy đoán. Cần tenant validation.*
> **Phạm vi:** Customily (primary benchmark) + Teeinblue (đối chiếu). Thị trường US/EU.
> **Thư mục lưu trữ:** `SPEC/artwork/elements/image/research/meta-filtered-image/`
> **Workbook:** [`WORKBOOK-meta-filtered-image-competitor-research.md`](./WORKBOOK-meta-filtered-image-competitor-research.md)

---

## 1. Câu trả lời điều hành

**Customily đã thay thế Meta Filtered Image.** Element này vẫn tồn tại nhưng chỉ chạy với OpenAI và Customily khuyến nghị dùng **Image Placeholder + AI Filters** thay vì Meta-Filtered Images ([Customily, đọc 2026-09-15](https://help.customily.com/articles/8523768882-adding-ai-filters-and-effects-to-user-uploaded-images)). Vì vậy, nếu MakeIt xây một element "Meta Filtered Image" y hệt, MakeIt sẽ sao chép một thiết kế đã lỗi thời ở chính đối thủ benchmark.

Bản chất capability không phải element mà là **behavior trên vùng upload ảnh**: buyer upload ảnh → hệ thống tự động áp AI filter/effect do seller định nghĩa → buyer thấy kết quả trong preview. Buyer **không** được chỉnh filter; seller giữ toàn quyền quyết định style (E3).

Ba phát hiện quan trọng nhất cho MakeIt:

1. **Kiến trúc nên là behavior, không phải element riêng.** Cả Customily (Image Effects toolbox trên Image Placeholder) và Teeinblue (`Gen AI Effect` trên layer Upload photo) đều triển khai theo hướng này (E6, E15).
2. **Chi phí và dependency vào AI provider là rủi ro cốt lõi.** Customily effect miễn phí nhưng provider ngoài cần API key riêng (E10, E11). Teeinblue ước tính ~$0.18/ảnh với `gpt-image-1` 1024×1024 High quality (E17).
3. **Use case được quảng bá nhất lại dễ bị chặn.** Customily quảng bá Ghibli/Pixar style (E26), nhưng Teeinblue ghi nhận model chặn "Copyrighted brand styles (e.g. Disney, Ghibli, Pixar...)" (E16). Đây là mâu thuẫn cần xác thực thực tế.

**Điều chưa đủ bằng chứng:** behavior khi AI fail (fallback thế nào, buyer thấy gì, printfile dùng ảnh nào), và liệu buyer có muốn tự chọn filter hay không. Cả hai cần quyết định hoặc kiểm chứng thêm trước khi viết Handoff.

---

## 2. Phạm vi, phương pháp, độ phủ

- **Câu hỏi nghiên cứu:** Meta Filtered Image trong Customily là gì, hoạt động ra sao, và MakeIt nên hiểu capability này thế nào?
- **Sản phẩm:** MakeIt — Shopify App, personalized POD.
- **Nhóm khách hàng:** Seller team trên Shopify (primary); Buyer trên storefront, 80% mobile (secondary).
- **Thị trường:** US, Europe.
- **Độ sâu:** `quick`.
- **Phương pháp:** 6 bước theo `competitor-feature-research`. 1 đối thủ trực tiếp chính (Customily) + 1 đối chiếu (Teeinblue). **27 dòng bằng chứng (E1–E27)** trong workbook. Không dùng đánh giá người dùng; chỉ dùng tài liệu chính thức + 2 post cộng đồng chính thức từ Customily Admin.
- **Độ phủ:**
  - ✅ Customily Help Center — đọc được: Image Upload, Image Upload Option, Image Placeholder, AI Filters and Effects.
  - ⚠️ Customily Help Center — **trang Meta Filtered Image trả 404** (cả `37676536092059` và `4722074175`). Nội dung lấy qua search index.
  - ✅ Teeinblue Support — đọc được: Gen AI Effect (how-to + FAQ).
  - ✅ Customily Facebook Community — đọc được 2 post chính thức (June 2025).

---

## 3. Bức tranh cạnh tranh

### Customily — primary benchmark

- **Phục vụ ai:** Seller POD đa nền tảng (Shopify, Etsy, WooCommerce...), giá $49/mo + $0.10–$1/order (theo `PRODUCT.md`).
- **Giải quyết gì:** Cá nhân hóa sản phẩm với live preview + printfile tự động.
- **Vị thế capability ảnh:** Đang chuyển từ **Meta Filtered Image** (element riêng, 1 prompt, chỉ OpenAI) sang **Image Placeholder + Image Effects toolbox** (behavior, stack được, đa provider).
- **Cost model:** Customily AI effects **miễn phí built-in**; Remove.bg / Cutout Pro / Gemini / OpenAI / OpenRouter cần API key riêng, giá theo usage (E10, E11).

### Teeinblue — đối chiếu

- **Phục vụ ai:** Seller POD, giá $19/mo + per-order fee từ order 51+ (theo `PRODUCT.md`).
- **Giải quyết gì:** Tương tự, nhưng mạnh về product + order management.
- **Vị thế capability ảnh:** `Gen AI Effect` — behavior trên layer **Upload photo**, không phải element riêng (E15). Dùng `gpt-image-1` / Flux / Gemini.
- **Cost model:** Hoàn toàn BYO API key. Có rate limit theo buyer/device, per upload option, reset mỗi giờ (E18).

### Đối thủ gián tiếp

Không research thêm trong phạm vi `quick`. Ghi nhận từ `PRODUCT.md`: cách seller giải quyết hôm nay là chỉnh ảnh thủ công ngoài app hoặc thuê designer.

---

## 4. So sánh tính năng và cách chào bán

Nhóm theo hành trình khách hàng.

### Trước khi bắt đầu — seller chọn cách thêm

| | Customily (hiện tại) | Customily (cũ — Meta Filtered Image) | Teeinblue |
|---|---|---|---|
| Cách thêm | Image Placeholder → Image Effects toolbox | Element "Meta Filtered Image" trên toolbar | Layer Upload photo → `Gen AI Effect` |
| Trạng thái | ✅ Được khuyên dùng (E6) | ⚠️ Vẫn có, nhưng bị khuyên ngừng (E1) | ✅ Đang dùng |

### Thiết lập — cấu hình filter

| Tính năng | Giúp seller làm gì | Customily | Teeinblue |
|---|---|---|---|
| **Stack nhiều effect** (E7) | Tạo hiệu ứng phức hợp, ví dụ remove background rồi cartoon | ✅ Có bằng chứng — stack + reorder | ⚠️ Có nhưng **không khuyên** (E20) |
| **3 nhóm effect** (E8) | Tìm nhanh đúng loại effect | ✅ Tools / Style Modifiers / Custom Prompts | Không phân nhóm tương đương |
| **Pre-made style** (E8) | Áp style trending không cần viết prompt | ✅ Pencil, Watercolor, Cartoon, Anime, 3D Art, Renaissance, Pixar... | ✅ Suggested Prompt |
| **Custom prompt** | Tự định nghĩa style | ✅ Có bằng chứng | ✅ Có bằng chứng |
| **Reference image** | Giữ style nhất quán giữa các ảnh | ❌ Chưa có bằng chứng | ✅ Có bằng chứng |
| **Biến `{{variable}}` trong prompt** | Prompt thay đổi theo lựa chọn buyer | ❌ Chưa có bằng chứng | ✅ Có bằng chứng (E22) |

### Sử dụng hằng ngày — buyer trên storefront

| Tính năng | Giúp buyer làm gì | Customily | Teeinblue |
|---|---|---|---|
| **Upload ảnh** | Đưa ảnh cá nhân vào thiết kế | ✅ JPG/PNG/BMP/HEIC (E9) | ✅ Có bằng chứng |
| **Di chuyển ảnh trong placeholder** | Căn chỉnh ảnh theo ý | ✅ Có bằng chứng (E3) | ✅ Photo Reposition |
| **Buyer tự chọn filter** | Tự quyết style | ❌ **Không** — seller-fixed (E3) | ❌ Chưa có bằng chứng |
| **Chọn option trước khi upload** | Đảm bảo AI đủ dữ liệu | ❌ Chưa có bằng chứng | ✅ Bắt buộc, chặn upload nếu thiếu (E22) |

### Báo cáo và mở rộng — kiểm soát chi phí

| Tính năng | Customily | Teeinblue |
|---|---|---|
| Quản lý API key | ✅ Account → Integrations (E11) | ✅ Extras → 3rd-party Services |
| Rate limit cho buyer | ❌ Chưa có bằng chứng | ✅ Có bằng chứng (E18) |
| Cảnh báo chi phí / upload limit | ❌ Chưa có bằng chứng | ✅ Cảnh báo khi gần chạm limit (E18) |

### Khác biệt về cách chào bán

- **Customily:** Nhấn mạnh "miễn phí" cho built-in effect — hạ rào cản dùng thử; upsell qua việc seller tự mang API key khi cần provider mạnh hơn. Chào bán theo hướng "AI trends → shoppable product" (E26).
- **Teeinblue:** Minh bạch chi phí từng request, công cụ kiểm soát rate limit — hướng tới seller quan tâm chi phí vận hành.

---

## 5. Phát hiện chính và mâu thuẫn

### Phát hiện chính

**1. Meta Filtered Image là thiết kế đã bị thay thế — không phải pattern nên sao chép.**
> “Meta-Filtered Images are still available as a design element in Customily and currently work **only with OpenAI**. We recommend using **Image Placeholders with AI Filters** instead” — [Customily, đọc 2026-09-15](https://help.customily.com/articles/4722074175-meta-filtered-image) (E1)

**2. Bản chất là behavior trên vùng upload, buyer không có quyền chọn filter.**
> “Shoppers can't adjust the prompt, they only upload the image and are able to move it **inside** the placeholder.” — [Customily, đọc 2026-09-15](https://help.customily.com/articles/4722074175-meta-filtered-image) (E3)

**3. Chi phí thực tế không nhỏ và phụ thuộc provider ngoài.**
> “Cost = (30 × 5/1,000,000) + (765 × 10/1,000,000) + (765 x 10/1,000,000) + $0.167 = 0.18245 USD.” — [Teeinblue, đọc 2026-09-15](https://support.teeinblue.com/en/article/gen-ai-effect-faqs-1t47d9o/) (E17)

**4. Use case "hot" nhất đối mặt rủi ro content block.**
Customily quảng bá Ghibli/Pixar (E26), nhưng Teeinblue liệt kê chính các style này trong danh sách có thể bị model chặn (E16).

**5. Latency là constraint UX có thật.**
> “Since generating images with the AI model may take some time, we recommend adding a note in the `Add instruction for customer` box to let customers know.” — [Teeinblue, đọc 2026-09-15](https://support.teeinblue.com/en/article/how-to-use-gen-ai-effect-feature-to-create-custom-image-effects-l8mqej/) (E21)

### Mâu thuẫn giữa nguồn

**Stack nhiều effect — nên hay không?**

- **Customily (E7):** “Effects are **stackable** — you can add several and **reorder** them at any time.” — Help Center chính thức, mô tả UI hiện tại.
- **Teeinblue (E20):** “Combining multiple effects often causes instability… you should ****write everything into one prompt****” — Support Center chính thức.

→ **Chưa phân xử được.** Đây là hai sản phẩm khác nhau với implementation khác nhau; không thể suy ra bên nào "đúng". MakeIt phải tự quyết định dựa trên kiến trúc của mình, và nên kiểm chứng bằng thực nghiệm nếu chọn hướng stack.

**URL tài liệu Meta Filtered Image:** Link chính thức từ Facebook post của Customily Admin trỏ về `37676536092059`, nhưng URL trả **404**. Nội dung E1–E5, E23 lấy từ bản index đã được search engine đọc từ trang chính thức. Ghi nhận là limitation, không khẳng định UI hiện tại ngoài những gì nguồn nói.

---

## 6. Gap, trạng thái nhu cầu, bước kiểm chứng

- **Gap 1 — MakeIt có nên bám theo hướng mới (Placeholder + Effects) thay vì element riêng?**
  - Bằng chứng: E1, E6 — trực tiếp.
  - Trạng thái nhu cầu: **Chưa có bằng chứng nhu cầu.**
  - Bước kiểm chứng: PO quyết định hướng kiến trúc trước khi viết Design Handoff.

- **Gap 2 — Buyer có được chọn filter không?**
  - Bằng chứng: E3 — Customily = seller-fixed. Trực tiếp về đối thủ; suy luận về MakeIt.
  - Trạng thái nhu cầu: **Chưa có bằng chứng nhu cầu.**
  - Bước kiểm chứng: Quyết định product; có thể dùng `/skill:market-demand-research` để đo buyer có muốn tự chọn style.

- **Gap 3 — Cost model: free built-in hay BYO API key?**
  - Bằng chứng: E10, E11, E17, E18 — trực tiếp về đối thủ.
  - Trạng thái nhu cầu: **Chưa có bằng chứng nhu cầu.**
  - Bước kiểm chứng: Engineering Handoff cần cost model; PO quyết định.

- **Gap 4 — Content restriction có phá vỡ use case chính?**
  - Bằng chứng: E16 vs E26 — trực tiếp.
  - Trạng thái nhu cầu: **Chưa có bằng chứng nhu cầu.**
  - Bước kiểm chứng: Tenant validation với provider thực tế để đo tỷ lệ bị chặn.

- **Gap 5 — Behavior khi AI fail chưa rõ.**
  - Bằng chứng: Teeinblue ghi “app will simply return the original uploaded image instead” khi vi phạm policy. Customily **không công bố**.
  - Trạng thái nhu cầu: **Chưa có bằng chứng nhu cầu.**
  - Bước kiểm chứng: **Tenant validation cần thiết** — gap quan trọng nhất, ảnh hưởng trực tiếp acceptance criteria về failure state.

> Không gap nào được gọi là "cơ hội chắc chắn". Research này cung cấp bằng chứng; quyết định thuộc về PO.

---

## 7. Nguồn, bằng chứng, giới hạn

### Nguồn chính (US/EU)

| # | Nguồn | Loại | URL | Ngày đọc |
|---|---|---|---|---|
| S1 | Customily — Meta Filtered Image | Help Center | https://help.customily.com/articles/4722074175-meta-filtered-image | 2026-09-15 |
| S2 | Customily — AI filters for image placeholders | Help Center | https://help.customily.com/articles/8523768882-adding-ai-filters-and-effects-to-user-uploaded-images | 2026-09-15 |
| S3 | Customily — Image placeholder | Help Center | https://help.customily.com/articles/8302778120-image-placeholder | 2026-09-15 |
| S4 | Customily — Image Upload | Help Center | https://help.customily.com/articles/1821684494-image-upload | 2026-09-15 |
| S5 | Customily — Image upload Option | Help Center | https://help.customily.com/articles/6462969613-image-upload-option | 2026-09-15 |
| S6 | Customily — Adding a design element | Help Center | https://help.customily.com/articles/2329702614-adding-a-design-element | 2026-09-15 |
| S7 | Teeinblue — Gen AI Effect (how-to) | Support Center | https://support.teeinblue.com/en/article/how-to-use-gen-ai-effect-feature-to-create-custom-image-effects-l8mqej/ | 2026-09-15 |
| S8 | Teeinblue — Gen AI Effect FAQs | Support Center | https://support.teeinblue.com/en/article/gen-ai-effect-faqs-1t47d9o/ | 2026-09-15 |
| S9 | Customily Community — Meta AI Filters launch | Facebook (Admin) | https://www.facebook.com/groups/customily/posts/2100169613813425/ | 2026-09-15 |
| S10 | Customily Community — How meta filtered image works | Facebook (Admin) | https://www.facebook.com/groups/customily/posts/2107202219776831/ | 2026-09-15 |

Mọi kết luận trong báo cáo dò ngược được về **E1–E27** trong [workbook](./WORKBOOK-meta-filtered-image-competitor-research.md).

### Giới hạn

- **Trang Meta Filtered Image của Customily trả 404** (cả hai ID đã biết). Nội dung E1–E5, E23 lấy từ bản index đã được search engine đọc từ trang chính thức — **không phải suy đoán**, nhưng cũng chưa được xác thực bằng việc mở trực tiếp trang.
- **Facebook group chỉ đọc được phần summarize + comment nổi bật**; không đọc được toàn bộ thread thảo luận.
- **Chưa có UI thực tế:** cần tài khoản Customily để xác nhận Image Effects toolbox và Meta Filtered Image trong app.
- **Không dùng đánh giá người dùng** trong research này.
- **Chỉ rà tiếng Anh**; chưa rà tài liệu bản địa hóa.
- **Customily là sản phẩm global**, tài liệu không tách US/EU; không có bằng chứng khác biệt thị trường cho capability này.

---

## Phụ lục

### A. Thuật ngữ đối chiếu — Customily ↔ Teeinblue ↔ MakeIt

| Ý nghĩa business | Customily (cũ) | Customily (hiện tại) | Teeinblue | MakeIt (glossary `CONTEXT.md`) |
|---|---|---|---|---|
| Vùng buyer upload ảnh | Meta Filtered Image | Image Placeholder | Upload photo layer | Chưa định nghĩa |
| Hiệu ứng áp lên ảnh | Meta Filter (prompt) | Image Effects toolbox | Gen AI Effect | Chưa định nghĩa |
| Đầu vào buyer | Image Upload option | Image Upload option | Upload photo | Customize Option (Image Upload) |
| Định nghĩa style | Prompt (seller viết) | Effect / Custom Prompt | Prompt + Reference Image | Chưa định nghĩa |

### B. Danh sách effect Customily được nguồn nêu tên (E8)

- **Tools:** Remove Background, Blur Background, Face Cut Out, Enhance Photo Quality
- **Style Modifiers:** Pencil Drawing, Watercolor, Sepia/Invert, Cartoon, Anime, Cyberpunk, Retro, Whimsical, 3D Art, Renaissance portraits, Pixar-style portraits
- **Custom Prompts:** seller tự mô tả, chọn provider (Gemini / OpenAI / OpenRouter)

### C. Giới hạn kỹ thuật từ Teeinblue (tham khảo output size)

| Provider | Output size / ratio |
|---|---|
| OpenAI `gpt-image-1` | 1:1 → 1024×1024; 2:3 → 1024×1536; 3:2 → 1536×1024 |
| Flux Kontext | Đa ratio (21:9 … 1:1), tối đa ≤ 1MP |
| Gemini NanoBanana | Đa ratio, community report ≈ 1024×1024 cap |

> Đây là giới hạn của **Teeinblue + provider**, không phải của Customily. Không suy ra Customily có cùng giới hạn.
